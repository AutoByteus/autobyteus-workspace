/**
 * An application can require an extension (autobyteus-72), on a built node.
 *
 * Purpose: the unit tests prove the manifest rule, the six states and the three routes with the manager and the host in
 * the same process. This file proves them on `dist/app.js` (a child process with its own runtime root and database)
 * with applications imported from package files and a signed catalog read over loopback HTTPS:
 * - a package with a wrong `requiredExtensions` list is refused by the field's name and nothing is imported;
 * - a node that never reached the catalog says "not installed" and names each extension by its id, and reads the
 *   catalog again once it answers;
 * - each declared extension gets its state, in declared order, with the catalog's name and translations;
 * - a real install is "not ready" while it downloads, then "ready"; "off" when turned off; "not installed" after
 *   removal; a failed install and an extension whose setup is missing stay "not ready";
 * - the application's page reads the same list under its page token; a wrong token and an unknown application are 404;
 * - nothing else depends on it: the page, the backend and the configuration answer the same with the extension missing;
 * - a paired phone reads both routes and still cannot list or install extensions;
 * - after an offline restart an installed extension is still ready, and a failed install left nothing behind.
 *
 * Boundary: the built server on test-owned roots, loopback only, no model, no account, no real key; values are dummy.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/application-required-extensions.e2e.test.ts --no-watch
 */
import { generateKeyPairSync, sign } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  buildTestPackage,
  describeTestExtension,
  steerableServerPart,
  type TestDescription,
} from "../../../fixtures/extension-packages.js";
import { SUPPORTED_CONTRACT_VERSIONS } from "../../../../src/extensions/domain/extension-description.js";
import {
  BASE_FIELDS, buildFixtureRoot, disposeHarness, packFolder, Publisher, Studio, type Json,
} from "../helpers/listing-harness.js";

/** A contract this node does not know yet. */
const NEWER_CONTRACT_VERSION = Math.max(...SUPPORTED_CONTRACT_VERSIONS) + 1;

/** In declared order, which is not alphabetical. */
const REQUIRED = ["hello", "needs-setup", "breaks", "newer", "no-such-extension", "farther"];
const REQUIRING_APP = "configuration-probe";
const PLAIN_APP = "configuration-plain";

const SETUP_MISSING_PART = `
export default {
  async install() {},
  async start() {},
  async status() { return { ready: false, message: "Setup needed." }; },
  async stop() {},
  actions: {},
};
`;
const FAILING_INSTALL_PART = `
export default {
  async install() { throw new Error("install failed on purpose"); },
  async start() {},
  async status() { return { ready: true, message: "Ready." }; },
  async stop() {},
  actions: {},
};
`;

afterAll(disposeHarness, 60_000);

describe("applications: required extensions on a built node", () => {
  const publisher = new Publisher();
  const catalogKeys = generateKeyPairSync("ed25519");
  let studio: Studio;
  let requiringId = "";
  let plainId = "";
  let configurationWhileMissing: unknown;

  const publishCatalog = async (platform: string): Promise<void> => {
    const entry = async (description: TestDescription, serverSource = steerableServerPart(description.version)): Promise<Json> => {
      const built = await buildTestPackage({ description, serverSource });
      const fileName = `${description.id}-${description.version}.tar.gz`;
      publisher.files.set(`/${fileName}`, built.bytes);
      return { ...description, packageUrl: `${publisher.url}/${fileName}`, sha256: built.sha256 };
    };
    const entries = [
      await entry(describeTestExtension({ platforms: [platform], translations: { "zh-CN": { name: "你好", description: "打招呼。" } } })),
      await entry(describeTestExtension({ id: "needs-setup", name: "Needs Setup", platforms: [platform] }), SETUP_MISSING_PART),
      await entry(describeTestExtension({ id: "breaks", name: "Breaks", platforms: [platform] }), FAILING_INSTALL_PART),
      await entry(describeTestExtension({ id: "newer", name: "Newer", platforms: [platform], contractVersion: NEWER_CONTRACT_VERSION })),
      await entry(describeTestExtension({ id: "farther", name: "Farther", platforms: ["plan9-mips"] })),
    ];
    const bytes = Buffer.from(JSON.stringify({ extensions: entries }));
    publisher.files.set("/extensions-catalog.json", bytes);
    publisher.files.set("/extensions-catalog.json.sig", Buffer.from(sign(null, bytes, catalogKeys.privateKey).toString("base64")));
  };

  /** A package file of the fixture application whose manifest says `requiredExtensions` (absent when `undefined`). */
  const applicationPackage = async (applicationId: string, requiredExtensions: unknown): Promise<Buffer> => {
    const root = buildFixtureRoot(BASE_FIELDS, applicationId, false);
    const manifestFile = path.join(root, "applications", applicationId, "application.json");
    const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8")) as Json;
    if (requiredExtensions !== undefined) manifest.requiredExtensions = requiredExtensions;
    fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
    return packFolder(root);
  };

  const importApplication = async (applicationId: string, requiredExtensions: unknown): Promise<string> => {
    const installed = await studio.installFile(await applicationPackage(applicationId, requiredExtensions), `${applicationId}.tar.gz`);
    expect(installed.body.errors).toBeUndefined();
    const id = await studio.applicationId(applicationId);
    expect(id).toBeTruthy();
    return id!;
  };

  const screenRoute = (applicationId: string) => `/applications/${encodeURIComponent(applicationId)}/required-extensions`;
  const read = async (applicationId = requiringId): Promise<Json[]> => {
    const answer = await studio.rest("GET", screenRoute(applicationId));
    expect(answer.status).toBe(200);
    expect(Object.keys(answer.body)).toEqual(["requiredExtensions"]);
    return answer.body.requiredExtensions as Json[];
  };
  const states = async (): Promise<string[]> => (await read()).map((entry) => `${entry.id}:${entry.state}`);

  const extensionList = async (): Promise<{ platform: string; catalog: string; extensions: Json[] }> => {
    const result = await studio.graphql("{ extensions(refreshCatalog: false) { platform catalog extensions { id state enabled ready } } }");
    expect(result.errors).toBeUndefined();
    return result.data!.extensions;
  };

  /** Waits until the node has finished with the extension (the Extensions page polls the same list); a failure ends it too. */
  const settled = async (id: string): Promise<Json | undefined> => {
    const deadline = Date.now() + 60_000;
    for (;;) {
      const item = (await extensionList()).extensions.find((entry) => entry.id === id);
      if (!item || (item.state !== "installing" && item.state !== "updating" && !(item.state === "installed" && item.ready === null))) return item;
      if (Date.now() > deadline) throw new Error(`${id} did not settle: ${JSON.stringify(item)}`);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  };

  const mutate = async (mutation: string): Promise<void> => {
    const result = await studio.graphql(`mutation { ${mutation} { id state } }`);
    expect(result.errors).toBeUndefined();
  };

  beforeAll(async () => {
    await publisher.start();
    // No catalog is published yet: this node has never reached it.
    studio = await Studio.start({
      label: "required-extensions",
      publisher,
      extraEnvironment: {
        AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${publisher.url}/extensions-catalog.json`,
        AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalogKeys.publicKey.export({ type: "spki", format: "pem" }).toString(),
      },
    });
  }, 300_000);

  afterAll(async () => { await publisher.stop(); }, 60_000);

  it("a package with a wrong requiredExtensions list is refused by the field's name and nothing is imported", async () => {
    for (const wrong of ["hello", [""], ["hello", "hello"], [7]]) {
      const refused = await studio.installFile(await applicationPackage(REQUIRING_APP, wrong), `${REQUIRING_APP}.tar.gz`);
      const message = (refused.body.errors as Json[] | undefined)?.[0]?.message as string | undefined;
      expect({ wrong, message }).toEqual({ wrong, message: expect.stringContaining("requiredExtensions") });
      expect(await studio.applicationId(REQUIRING_APP)).toBeUndefined();
    }
  }, 180_000);

  it("a node that never reached the catalog says not installed, naming each extension by its id", async () => {
    requiringId = await importApplication(REQUIRING_APP, REQUIRED);
    plainId = await importApplication(PLAIN_APP, undefined);

    expect(await read()).toEqual(REQUIRED.map((id) => ({ id, name: id, nameTranslations: null, state: "notInstalled" })));
    expect(await read(plainId)).toEqual([]);
  }, 180_000);

  it("reads the catalog once it answers, and gives each declared extension its state in declared order", async () => {
    const { platform } = await extensionList();
    await publishCatalog(platform);

    expect(await read()).toEqual([
      { id: "hello", name: "Hello", nameTranslations: { "zh-CN": "你好" }, state: "notInstalled" },
      { id: "needs-setup", name: "Needs Setup", nameTranslations: null, state: "notInstalled" },
      { id: "breaks", name: "Breaks", nameTranslations: null, state: "notInstalled" },
      { id: "newer", name: "Newer", nameTranslations: null, state: "needsNewerAutoByteus" },
      { id: "no-such-extension", name: "no-such-extension", nameTranslations: null, state: "notAvailable" },
      { id: "farther", name: "Farther", nameTranslations: null, state: "notAvailable" },
    ]);
  }, 120_000);

  it("the page reads the same list under its token, and nothing else depends on the missing extension", async () => {
    const pagePath = await studio.pagePath(requiringId);
    const fromPage = await studio.rest("GET", `${pagePath}/required-extensions`);
    expect(fromPage.status).toBe(200);
    expect(fromPage.body.requiredExtensions).toEqual(await read());

    const wrongToken = `${pagePath.slice(0, pagePath.lastIndexOf("/"))}/not-the-token`;
    expect((await studio.rest("GET", `${wrongToken}/required-extensions`)).status).toBe(404);
    const unknown = await studio.rest("GET", screenRoute("application-that-is-not-here"));
    expect(unknown.status).toBe(404);
    expect(unknown.body.detail).toBeTruthy();

    // The application itself is as usable as one that requires nothing.
    expect((await studio.query(requiringId, "readConfiguration")).status).toBe(200);
    const configuration = await studio.configuration(requiringId);
    expect(configuration.status).toBe(200);
    configurationWhileMissing = configuration.body;
  }, 120_000);

  it("an install is not ready while it downloads, then ready; off when turned off", async () => {
    const download = publisher.holdDownloads();
    await mutate(`installExtension(id: "hello")`);
    await Promise.race([
      download.arrived,
      new Promise((_resolve, reject) => setTimeout(() => reject(new Error("the node never asked for the package")), 60_000)),
    ]);
    expect((await states())[0]).toBe("hello:notReady");

    download.release();
    expect(await settled("hello")).toMatchObject({ state: "installed", enabled: true, ready: true });
    expect((await states())[0]).toBe("hello:ready");
    expect((await studio.configuration(requiringId)).body).toEqual(configurationWhileMissing);

    await mutate(`setExtensionEnabled(id: "hello", enabled: false)`);
    expect((await states())[0]).toBe("hello:off");

    await mutate(`setExtensionEnabled(id: "hello", enabled: true)`);
    await settled("hello");
    expect((await states())[0]).toBe("hello:ready");
  }, 180_000);

  it("a failed install and a missing setup stay not ready; a removed extension is not installed again", async () => {
    await mutate(`installExtension(id: "breaks")`);
    expect(await settled("breaks")).toMatchObject({ state: "failed" });
    await mutate(`installExtension(id: "needs-setup")`);
    expect(await settled("needs-setup")).toMatchObject({ state: "installed", ready: false });
    expect((await states()).slice(0, 3)).toEqual(["hello:ready", "needs-setup:notReady", "breaks:notReady"]);

    await mutate(`removeExtension(id: "needs-setup")`);
    await settled("needs-setup");
    expect((await states())[1]).toBe("needs-setup:notInstalled");
  }, 180_000);

  it("a paired phone reads both routes and still cannot list or install extensions", async () => {
    const phone = { authorization: `Bearer ${await studio.pairPhone()}` };
    const owners = await read();

    const screen = await studio.rest("GET", screenRoute(requiringId), undefined, phone);
    expect(screen.status).toBe(200);
    expect(screen.body.requiredExtensions).toEqual(owners);
    const page = await studio.rest("GET", `${await studio.pagePath(requiringId)}/required-extensions`, undefined, phone);
    expect(page.status).toBe(200);
    expect(page.body.requiredExtensions).toEqual(owners);

    for (const operation of [
      "{ extensions(refreshCatalog: false) { catalog } }",
      `mutation { installExtension(id: "needs-setup") { id } }`,
      `mutation { setExtensionEnabled(id: "hello", enabled: false) { id } }`,
    ]) {
      const answer = await studio.graphql(operation, {}, phone);
      expect({ operation, codes: answer.errors?.map((error) => error.extensions?.code) })
        .toEqual({ operation, codes: ["NODE_ROUTE_NOT_PERMITTED"] });
    }
    expect((await states())[0]).toBe("hello:ready");
  }, 120_000);

  it("after a restart without the catalog an installed extension is still ready", async () => {
    publisher.unreachable = true;
    await studio.restart();
    await settled("hello");

    expect(await states()).toEqual([
      "hello:ready",
      "needs-setup:notInstalled",
      // The start removes what a failed install left (autobyteus-770): nothing of it is installed.
      "breaks:notInstalled",
      "newer:notInstalled",
      "no-such-extension:notInstalled",
      "farther:notInstalled",
    ]);
  }, 300_000);
});
