/**
 * Install, update and remove an application from the signed application listing, and install one from a file, through
 * the BUILT Studio server (autobyteus-46, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-012, AC-015).
 *
 * Purpose: the whole feature through its real entry points. A loopback HTTPS "publisher" serves a listing signed with a
 * test key and real package files (`.tar.gz` of the configuration fixture application); the node reads that listing
 * through the developer override (`AUTOBYTEUS_APPLICATIONS_LISTING_URL` / `_PUBLIC_KEY`) and trusts the publisher's
 * self-signed certificate through `NODE_EXTRA_CA_CERTS`. The journey:
 * - `applicationListing(refresh)` verifies and lists the entry; an install downloads, checks the SHA-256, unpacks and
 *   registers the application, which then lists, has its setup and takes a configuration with a secret (the vault holds
 *   one `app-config.*` entry);
 * - a listing with a higher version offers the update; Update keeps the application's identity, its saved value and
 *   its secret, and shows the new version's field; an update whose bytes do not match is refused, naming the checksum,
 *   leaving the previous version installed and working;
 * - Remove takes the application and its vault entry away, and the installed folder with it;
 * - a listing signed with another key is `UNVERIFIED` and installs nothing; an unreachable listing is `UNREACHABLE`;
 *   an entry that `requires` an unknown contract is refused as needing a newer AutoByteus;
 * - Install from a file by its path on the node: the node asks before it reads a file it has not checked, then installs
 *   it and leaves the file; the same application's file is refused until `replace` is sent; a replace keeps the
 *   configuration; a file holding two applications and a file with a link are refused, nothing installed; Remove clears
 *   the vault entry.
 * The owner gate on a real node (a paired phone's credential, AC-008), data survival across Update and Remove, a node
 * restart, a busy application, first-install refusals, folder installs, a node without internet and the size limit
 * are `application-listing-lifecycle.e2e.test.ts`; the harness both files use is `helpers/listing-harness.ts`.
 *
 * Boundary: the built server (`dist/app.js`, a child process) on a test-owned runtime root and its own database vault; no
 * model, no account, no real key, no internet (the "publisher" is loopback). Values are dummy only.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-catalog/application-listing.e2e.test.ts --no-watch
 */
import { generateKeyPairSync, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { create } from "tar";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildConfigurationProbePackage } from "../../../fixtures/application-configuration/build-package.mjs";
import {
  APP_ID,
  BASE_FIELDS,
  disposeHarness,
  LISTING_ID,
  packFixture,
  Publisher,
  Studio,
  tempFolder,
  V11_FIELDS,
  type Json,
} from "../helpers/listing-harness.js";

const SECRET = `dummy-listing-${randomBytes(8).toString("hex")}-unique`;

afterAll(disposeHarness, 60_000);

describe("application listing and file install through the built Studio server", () => {
  const publisher = new Publisher();
  let studio: Studio;
  let v10: Buffer;
  let v11: Buffer;
  let installedApplicationId = "";

  beforeAll(async () => {
    await publisher.start();
    v10 = await packFixture(BASE_FIELDS);
    v11 = await packFixture(V11_FIELDS);
    publisher.publishListing([publisher.publish(v10, "1.0.0")]);
    studio = await Studio.start({ label: "journey", publisher });
  }, 300_000);

  afterAll(async () => {
    await studio?.stop().catch(() => undefined);
    await publisher.stop();
  }, 60_000);

  it("API-46-01 lists the verified entry, installs it and runs it with a configuration and a secret (AC-001, AC-002, AC-012)", async () => {
    const view = await studio.view();
    expect(view.status).toBe("VERIFIED");
    expect(studio.itemOf(view)).toMatchObject({ name: "Configuration Probe", publisher: "Acme", version: "1.0.0", installedPackageId: null, updateAvailable: false, needsNewerAutoByteus: false });

    const installed = await studio.install();
    expect(installed.errors).toBeUndefined();
    expect(studio.itemOf(installed.data!.installListedApplication)).toMatchObject({ installedVersion: "1.0.0" });
    installedApplicationId = (await studio.applicationId())!;
    expect(installedApplicationId).toBeTruthy();
    expect((await studio.packages()).filter((entry) => entry.sourceKind === "LISTING")).toHaveLength(1);

    const fields = (await studio.configuration(installedApplicationId)).body.fields.map((entry: Json) => entry.field.key);
    expect(fields).toEqual(["greeting", "apiKey"]);
    expect((await studio.save(installedApplicationId, [
      { key: "greeting", action: "SET_VALUE", value: "hola" }, { key: "apiKey", action: "SET_SECRET", secret: SECRET },
    ])).status).toBe(200);
    expect(studio.vaultEntryIds()).toHaveLength(1);
  }, 120_000);

  it("API-46-02 offers the update of a higher version and keeps identity, value and secret (AC-004)", async () => {
    publisher.publishListing([publisher.publish(v11, "1.1.0")]);
    const view = await studio.view();
    expect(studio.itemOf(view)).toMatchObject({ version: "1.1.0", installedVersion: "1.0.0", updateAvailable: true });

    const updated = await studio.update();
    expect(updated.errors).toBeUndefined();
    expect(studio.itemOf(updated.data!.updateListedApplication)).toMatchObject({ installedVersion: "1.1.0", updateAvailable: false });
    expect(await studio.applicationId()).toBe(installedApplicationId);

    const configuration = await studio.configuration(installedApplicationId);
    const states = Object.fromEntries(configuration.body.fields.map((entry: Json) => [entry.field.key, entry.state]));
    expect(Object.keys(states)).toEqual(["greeting", "apiKey", "closing"]);
    expect(states.greeting).toMatchObject({ source: "SAVED", value: "hola" });
    expect(states.apiKey).toEqual({ kind: "SECRET", secretState: "SET" });
    expect(studio.vaultEntryIds()).toHaveLength(1);
    expect(fs.readdirSync(studio.packagesFolder).some((name) => name.endsWith(".old") || name.endsWith(".new"))).toBe(false);
  }, 120_000);

  it("API-46-03 refuses an update whose bytes do not match the listing, leaving the installed version working (AC-004 alternate, AC-003)", async () => {
    const entry = publisher.publish(v11, "1.2.0");
    publisher.publishListing([{ ...entry, sha256: "0".repeat(64) }]);
    const refused = await studio.update();
    expect(refused.errors?.[0]?.message).toContain("does not match the application listing (SHA-256). Nothing was installed.");
    expect(refused.errors?.[0]?.extensions?.code).toBe("APPLICATION_PACKAGE_REFUSED");
    const view = await studio.view(false);
    expect(studio.itemOf(view)).toMatchObject({ installedVersion: "1.1.0" });
    expect(await studio.applicationId()).toBe(installedApplicationId);
    expect((await studio.configuration(installedApplicationId)).body.fields).toHaveLength(3);
    expect(studio.vaultEntryIds()).toHaveLength(1);
  }, 120_000);

  it("API-46-04 refuses a package that holds two applications, leaving the installed version working (AC-003)", async () => {
    const root = path.join(tempFolder("two"), "package");
    buildConfigurationProbePackage({ destination: root, applicationId: APP_ID, fields: V11_FIELDS });
    buildConfigurationProbePackage({ destination: root, applicationId: "second-app", fields: BASE_FIELDS });
    const archive = path.join(tempFolder("two-archive"), "two.tar.gz");
    await create({ gzip: true, file: archive, cwd: root, portable: true }, ["applications"]);
    publisher.publishListing([publisher.publish(fs.readFileSync(archive), "1.3.0")]);
    const refused = await studio.update();
    expect(refused.errors?.[0]?.message).toContain("exactly one application folder");
    expect(studio.itemOf(await studio.view(false))).toMatchObject({ installedVersion: "1.1.0" });
    expect(await studio.applicationId("second-app")).toBeUndefined();
  }, 120_000);

  it("API-46-05 Remove takes the application, its vault entry and its folder away; the card is back to Install (AC-005)", async () => {
    publisher.publishListing([publisher.publish(v11, "1.1.0")]);
    const removed = await studio.removePackage("application-listing:" + LISTING_ID);
    expect(removed.errors).toBeUndefined();
    expect(await studio.applicationId()).toBeUndefined();
    expect(studio.vaultEntryIds()).toEqual([]);
    expect(studio.itemOf(await studio.view())).toMatchObject({ installedPackageId: null, installedVersion: null, version: "1.1.0" });
    const left = fs.existsSync(studio.packagesFolder) ? fs.readdirSync(studio.packagesFolder, { recursive: true }).map(String).filter((name) => name.includes(APP_ID)) : [];
    expect(left).toEqual([]);
  }, 120_000);

  it("API-46-06 uses nothing from a listing signed with another key, or an unreachable one, and installed applications stay (AC-006)", async () => {
    publisher.publishListing([publisher.publish(v10, "1.0.0")]);
    expect((await studio.install()).errors).toBeUndefined();
    const stranger = generateKeyPairSync("ed25519");
    publisher.publishListing([publisher.publish(v11, "1.1.0")], stranger.privateKey);
    const unverified = await studio.view();
    expect(unverified).toMatchObject({ status: "UNVERIFIED" });
    expect(studio.itemOf(unverified)).toMatchObject({ version: null, installedVersion: "1.0.0", updateAvailable: false });
    expect((await studio.update()).errors?.[0]?.extensions?.code).toBe("APPLICATION_LISTING_NOT_VERIFIED");

    publisher.publishListing([publisher.publish(v11, "1.1.0")]);
    publisher.unreachable = true;
    const offline = await studio.view();
    expect(offline.status).toBe("UNREACHABLE");
    expect(studio.itemOf(offline)).toMatchObject({ installedVersion: "1.0.0" });
    expect((await studio.install()).errors?.[0]?.extensions?.code).toBe("APPLICATION_LISTING_NOT_VERIFIED");
    publisher.unreachable = false;
    expect(await studio.applicationId()).toBeTruthy();
    expect((await studio.removePackage("application-listing:" + LISTING_ID)).errors).toBeUndefined();
  }, 120_000);

  it("API-46-07 shows an entry that needs an unknown contract as needing a newer AutoByteus, and refuses a direct request (AC-007)", async () => {
    publisher.publishListing([publisher.publish(v10, "1.0.0", { requires: { manifestVersion: "99" } })]);
    expect(studio.itemOf(await studio.view())).toMatchObject({ needsNewerAutoByteus: true, installedPackageId: null });
    const refused = await studio.install();
    expect(refused.errors?.[0]?.extensions?.code).toBe("APPLICATION_NEEDS_NEWER_AUTOBYTEUS");
    expect(await studio.applicationId()).toBeUndefined();
    publisher.publishListing([publisher.publish(v10, "1.0.0", { requires: { somethingNew: "1" } })]);
    expect(studio.itemOf(await studio.view())).toMatchObject({ needsNewerAutoByteus: true });
  }, 120_000);

  it("API-46-08 installs from a file, asks for replace, keeps the configuration on replace, and Remove clears the vault (AC-015, AC-005)", async () => {
    const file = studio.saveFile(v10, "configuration-probe-1.0.0.tar.gz");
    const asked = await studio.installPath(file);
    expect(asked.body.errors?.[0]?.extensions?.code).toBe("APPLICATION_FILE_NOT_CHECKED");
    expect(await studio.applicationId()).toBeUndefined();
    const installed = await studio.installPath(file, { acceptUncheckedFile: true });
    expect(installed.body.errors).toBeUndefined();
    expect(installed.body.data.importApplicationPackage).toContainEqual(expect.objectContaining({ packageId: `application-file:${APP_ID}`, sourceKind: "FILE" }));
    expect(fs.existsSync(file)).toBe(true);
    const applicationId = (await studio.applicationId())!;
    expect(applicationId).toBeTruthy();
    expect((await studio.packages()).find((entry) => entry.sourceKind === "FILE")).toMatchObject({ fileName: "configuration-probe-1.0.0.tar.gz" });
    expect((await studio.save(applicationId, [{ key: "greeting", action: "SET_VALUE", value: "ciao" }, { key: "apiKey", action: "SET_SECRET", secret: SECRET }])).status).toBe(200);

    const again = await studio.installFile(v11, "configuration-probe-1.1.0.tar.gz");
    expect(again.body.errors?.[0]?.extensions).toMatchObject({
      code: "APPLICATION_ALREADY_INSTALLED", application: { packageId: `application-file:${APP_ID}`, name: expect.any(String) },
    });
    expect((await studio.configuration(applicationId)).body.fields).toHaveLength(2);

    const replaced = await studio.installFile(v11, "configuration-probe-1.1.0.tar.gz", { replace: true });
    expect(replaced.body.errors).toBeUndefined();
    expect(await studio.applicationId()).toBe(applicationId);
    const states = Object.fromEntries((await studio.configuration(applicationId)).body.fields.map((entry: Json) => [entry.field.key, entry.state]));
    expect(Object.keys(states)).toEqual(["greeting", "apiKey", "closing"]);
    expect(states.greeting).toMatchObject({ value: "ciao" });
    expect(states.apiKey).toEqual({ kind: "SECRET", secretState: "SET" });
    expect((await studio.packages()).find((entry) => entry.sourceKind === "FILE")).toMatchObject({ fileName: "configuration-probe-1.1.0.tar.gz" });

    expect((await studio.removePackage(`application-file:${APP_ID}`)).errors).toBeUndefined();
    expect(await studio.applicationId()).toBeUndefined();
    expect(studio.vaultEntryIds()).toEqual([]);
  }, 120_000);

  it("API-46-09 refuses a file that holds a link, or is not an archive, installing nothing (AC-003, AC-015 alternate)", async () => {
    const root = tempFolder("link");
    const source = path.join(root, "source");
    fs.mkdirSync(path.join(source, "applications", APP_ID), { recursive: true });
    fs.writeFileSync(path.join(source, "applications", APP_ID, "application.json"), "{}");
    fs.symlinkSync("/etc/passwd", path.join(source, "applications", APP_ID, "passwd"));
    const archive = path.join(root, "link.tar.gz");
    await create({ gzip: true, file: archive, cwd: source, portable: true }, ["applications"]);
    const withLink = await studio.installPath(archive, { acceptUncheckedFile: true });
    expect(withLink.body.errors?.[0]?.extensions?.code).toBe("APPLICATION_PACKAGE_REFUSED");
    expect(withLink.body.errors?.[0]?.message).toMatch(/may not have|link/i);

    const notArchive = await studio.installFile(Buffer.from("not an archive"), "x.tar.gz");
    expect(notArchive.body.errors?.[0]?.extensions?.code).toBe("APPLICATION_PACKAGE_REFUSED");
    expect(await studio.applicationId()).toBeUndefined();
    expect((await studio.packages()).filter((entry) => entry.sourceKind === "FILE")).toEqual([]);
    const staging = path.join(studio.packagesFolder, ".staging");
    expect(fs.existsSync(staging) ? fs.readdirSync(staging) : []).toEqual([]);
  }, 120_000);
});
