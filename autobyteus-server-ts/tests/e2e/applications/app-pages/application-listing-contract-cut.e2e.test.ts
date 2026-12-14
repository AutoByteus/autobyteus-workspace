/**
 * API-816-1: the signed listing must update an installed package even after a
 * contract cut removes it from the runnable catalog. Uses a built test node,
 * its own registry, encrypted configuration, a paired phone and loopback TLS.
 * API-816-2: a listing can change after the owner sees Reinstall. Verify again before writing.
 * Run after building the server: pnpm exec vitest run tests/e2e/applications/app-pages/application-listing-contract-cut.e2e.test.ts
 */
import fs from "node:fs";
import path from "node:path";
import { afterAll, expect, it } from "vitest";
import {
  APP_ID, BASE_FIELDS, disposeHarness, LISTING_ID, LISTING_PACKAGE_ID,
  packFixture, Publisher, Studio, V11_FIELDS, type Json,
} from "../helpers/listing-harness.js";

const unavailable = `{
  listUnavailableApplications {
    applicationId packageId installedVersion sourceKind removable listingId refusal detail
  }
}`;

const installedManifest = (node: Studio): string => {
  const records: Json[] = JSON.parse(fs.readFileSync(node.registryFile, "utf8"));
  const install = records.find((row) => row.packageId === LISTING_PACKAGE_ID)!;
  return path.join(install.rootPath, "applications", APP_ID, "application.json");
};

afterAll(disposeHarness, 60_000);

it("API-816-1 shows a refused listing install to a paired phone without diagnostics, then recovers it in place", async () => {
  const publisher = new Publisher();
  await publisher.start();
  let studio: Studio | undefined;
  try {
    publisher.publishListing([publisher.publish(await packFixture(BASE_FIELDS, APP_ID, true), "1.0.0")]);
    const node = await Studio.start({ label: "contract-cut", publisher });
    studio = node;
    expect((await node.install()).errors).toBeUndefined();
    const id = (await node.applicationId())!;
    expect((await node.save(id, [
      { key: "greeting", action: "SET_VALUE", value: "hola" },
      { key: "apiKey", action: "SET_SECRET", secret: "test-key-not-real" },
    ])).status).toBe(200);
    expect((await node.query(id, "writeNote", { text: "before the cut" })).status).toBe(200);

    // Recreate a previously accepted contract without changing the registry or data.
    await node.restart(() => {
      const file = installedManifest(node);
      const manifest = JSON.parse(fs.readFileSync(file, "utf8"));
      manifest.ui.frontendSdkContractVersion = "6";
      fs.writeFileSync(file, JSON.stringify(manifest));
    });

    expect(await node.applicationId()).toBeUndefined();
    const row = {
      applicationId: id, packageId: LISTING_PACKAGE_ID, installedVersion: "1.0.0",
      sourceKind: "LISTING", removable: true, listingId: LISTING_ID, refusal: "MADE_FOR_OLDER_AUTOBYTEUS",
    };
    const owner = await node.graphql(unavailable);
    expect(owner.data?.listUnavailableApplications).toContainEqual({ ...row, detail: expect.any(String) });
    const phone = await node.pairPhone();
    const paired = await node.graphql(unavailable, {}, { authorization: `Bearer ${phone}` });
    expect(paired.data?.listUnavailableApplications).toContainEqual({ ...row, detail: null });

    publisher.publishListing([publisher.publish(await packFixture(V11_FIELDS, APP_ID, true), "1.1.0")]);
    expect(node.itemOf(await node.view())).toMatchObject({
      installedPackageId: LISTING_PACKAGE_ID, installedVersion: "1.0.0", updateAvailable: true,
    });
    expect((await node.update()).errors).toBeUndefined();
    expect(await node.applicationId()).toBe(id);
    expect((await node.graphql(unavailable)).data?.listUnavailableApplications).toEqual([]);
    expect((await node.packages()).filter((item) => item.packageId === LISTING_PACKAGE_ID)).toHaveLength(1);
    expect((await node.query(id, "readNotes")).body.result.notes).toEqual(["before the cut"]);
    const fields = (await node.configuration(id)).body.fields;
    expect(fields.find((entry: Json) => entry.field.key === "greeting").state).toMatchObject({ source: "SAVED", value: "hola" });
    expect(fields.find((entry: Json) => entry.field.key === "apiKey").state).toEqual({ kind: "SECRET", secretState: "SET" });
  } finally {
    await studio?.stop();
    await publisher.stop();
  }
}, 180_000);

it("API-816-2 rechecks a signed Reinstall offer after damage and restores only the same version", async () => {
  const publisher = new Publisher();
  await publisher.start();
  let studio: Studio | undefined;
  try {
    const bytes = await packFixture(BASE_FIELDS, APP_ID, true);
    const original = publisher.publish(bytes, "1.0.0");
    publisher.publishListing([original]);
    const node = await Studio.start({ label: "repair", publisher });
    studio = node;
    expect((await node.install()).errors).toBeUndefined();
    const id = (await node.applicationId())!;
    expect((await node.save(id, [{ key: "apiKey", action: "SET_SECRET", secret: "test-key-not-real" }])).status).toBe(200);
    expect((await node.query(id, "writeNote", { text: "keep me" })).status).toBe(200);
    const secrets = node.vaultEntryIds();
    expect(secrets).toHaveLength(1);
    await node.restart(() => fs.writeFileSync(installedManifest(node), "{"));
    expect(await node.applicationId()).toBeUndefined();
    expect((await node.graphql(unavailable)).data?.listUnavailableApplications).toContainEqual(
      expect.objectContaining({ applicationId: id, refusal: "INVALID" }),
    );
    expect(node.itemOf(await node.view())).toMatchObject({ installedVersion: "1.0.0", version: "1.0.0" });
    const repair = () => node.graphql(
      "mutation($id: String!) { reinstallListedApplication(listingId: $id) { status items { listingId installedVersion } } }",
      { id: LISTING_ID },
    );

    // Do not refresh the client's list between the offer and the click.
    const rejected = async (entries: Json[], reason: string) => {
      publisher.publishListing(entries);
      const error = (await repair()).errors?.[0];
      expect(error?.extensions?.code).toBe("APPLICATION_PACKAGE_REFUSED");
      expect(error?.message).toContain(reason);
      expect(fs.readFileSync(installedManifest(node), "utf8")).toBe("{");
      expect(node.vaultEntryIds()).toEqual(secrets);
    };
    await rejected([publisher.publish(bytes, "1.1.0")], "Use Update");
    await rejected([publisher.publish(bytes, "0.9.0")], "no longer listed");
    await rejected([], "no longer listed");

    publisher.publishListing([original]);
    const repaired = await repair();
    expect(repaired.errors).toBeUndefined();
    expect(node.itemOf(repaired.data!.reinstallListedApplication)).toMatchObject({ installedVersion: "1.0.0" });
    expect(await node.applicationId()).toBe(id);
    expect((await node.graphql(unavailable)).data?.listUnavailableApplications).toEqual([]);
    expect((await node.query(id, "readNotes")).body.result.notes).toEqual(["keep me"]);
    expect(node.vaultEntryIds()).toEqual(secrets);
  } finally {
    await studio?.stop();
    await publisher.stop();
  }
}, 180_000);
