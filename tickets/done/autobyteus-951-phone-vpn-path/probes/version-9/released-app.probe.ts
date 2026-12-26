// autobyteus-951, CR-951-03: what the extension manager of one AutoByteus tree does with the packed AutoByteus VPN
// package. run.sh copies that tree's server next to this file and runs it; EXPECT says what that tree has to answer.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { composeExtensions } from "../../src/compositions/extensions-composition.js";
import { SUPPORTED_CONTRACT_VERSIONS } from "../../src/extensions/domain/extension-description.js";
import type { ExtensionManager } from "../../src/extensions/services/extension-manager.js";
import { CATALOG_URL, describeTestExtension, TestCatalogPublisher, TestWeb } from "../fixtures/extension-packages.js";

const PLATFORM = "darwin-arm64";
const tarball = process.env.PACKAGE_TARBALL!;
const expected = process.env.EXPECT as "refused" | "offered";
// The description as the package itself holds it, not a copy written for this probe.
const description = JSON.parse(execFileSync("tar", ["-xzOf", tarball, "extension.json"], { encoding: "utf8" }));
const ID: string = description.id;
const REFUSAL = `${description.name} ${description.version} needs a newer AutoByteus.`;

describe(`an AutoByteus that reads contract versions ${SUPPORTED_CONTRACT_VERSIONS.join(", ")} is offered ${description.name} ${description.version} (contract ${description.contractVersion})`, () => {
  let root: string;
  let web: TestWeb;
  let publisher: TestCatalogPublisher;
  let manager: ExtensionManager;

  beforeEach(async () => {
    expect(["refused", "offered"]).toContain(expected);
    root = await fs.mkdtemp(path.join(os.tmpdir(), "version9-"));
    web = new TestWeb();
    publisher = new TestCatalogPublisher(web);
    manager = composeExtensions({
      dataDir: root, platform: PLATFORM, isDesktopNode: true, runsInContainer: false,
      catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem }, fetch: web.fetch,
    });
  });
  afterEach(async () => {
    await manager.stopAll();
    await fs.rm(root, { recursive: true, force: true });
  });

  const packedEntry = async () => {
    const bytes = await fs.readFile(tarball);
    const packageUrl = `https://extensions.test/${ID}-${description.version}.tar.gz`;
    web.files.set(packageUrl, bytes);
    return { ...description, packageUrl, sha256: createHash("sha256").update(bytes).digest("hex") };
  };
  const item = async () => (await manager.list({ refreshCatalog: true })).extensions.find((candidate) => candidate.id === ID);
  const shown = (label: string, value: Awaited<ReturnType<typeof item>>) => process.stdout.write(`${label}: ${JSON.stringify({
    state: value?.state, notAvailableReason: value?.notAvailableReason, installedVersion: value?.installedVersion, update: value?.update,
  })}\n`);

  it("on a node without it", async () => {
    publisher.publishCatalog([await packedEntry()]);
    const listed = await item();
    shown("without it", listed);
    if (expected === "offered") {
      expect(listed).toMatchObject({ state: "notInstalled", notAvailableReason: null });
      return;
    }
    expect(listed).toMatchObject({ state: "notAvailableHere", notAvailableReason: "newerAutoByteus" });
    await expect(manager.install(ID)).rejects.toThrow(REFUSAL);
    process.stdout.write(`install: refused, "${REFUSAL}"\n`);
  });

  it("on a node that has 1.0.0", async () => {
    // A stand-in 1.0.0 with the fixtures' server part: the released one would download its program at install.
    publisher.publishCatalog([await publisher.publishPackage(describeTestExtension({
      id: ID, name: description.name, version: "1.0.0", contractVersion: 6, provides: "private-network", ownerRun: true,
      platforms: [PLATFORM],
    }))]);
    await manager.list({ refreshCatalog: true });
    await manager.install(ID);
    for (let tries = 0; tries < 500 && (await item())?.state !== "installed"; tries += 1) await new Promise((resolve) => setTimeout(resolve, 10));

    publisher.publishCatalog([await packedEntry()]);
    const listed = await item();
    shown("with 1.0.0", listed);
    if (expected === "offered") {
      expect(listed).toMatchObject({ state: "installed", installedVersion: "1.0.0", update: "available" });
      return;
    }
    expect(listed).toMatchObject({ state: "installed", installedVersion: "1.0.0", update: "needsNewerAutoByteus" });
    await expect(manager.update(ID)).rejects.toThrow(REFUSAL);
    expect((await item())?.installedVersion).toBe("1.0.0");
    process.stdout.write(`update: refused, "${REFUSAL}"; still 1.0.0\n`);
  });
});
