import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApplicationRequiredExtensionService,
  type ApplicationExtensionsHost,
} from "../../../src/application-platform/required-extensions/application-required-extension-service.js";
import { composeExtensions } from "../../../src/compositions/extensions-composition.js";
import { SUPPORTED_CONTRACT_VERSIONS } from "../../../src/extensions/domain/extension-description.js";
import type { ExtensionManager } from "../../../src/extensions/services/extension-manager.js";
import {
  CATALOG_URL,
  describeTestExtension,
  TEST_PLATFORM,
  TestCatalogPublisher,
  TestWeb,
} from "../../fixtures/extension-packages.js";

type Steer = { calls: string[]; installGate?: Promise<void>; installError?: string; statusError?: string };
const steer = (id: string): Steer => {
  const all = ((globalThis as { __extensionTest?: Record<string, Steer> }).__extensionTest ??= {});
  return (all[id] ??= { calls: [] });
};
const gate = () => {
  let open!: () => void;
  const closed = new Promise<void>((resolve) => { open = resolve; });
  return { closed, open };
};

describe("ApplicationRequiredExtensionService on the real Extension Manager (autobyteus-72)", () => {
  let root: string;
  let web: TestWeb;
  let publisher: TestCatalogPublisher;
  const managers: ExtensionManager[] = [];

  const newManager = (options: { runsInContainer?: boolean; platform?: string } = {}): ExtensionManager => {
    const manager = composeExtensions({
      dataDir: root,
      platform: options.platform ?? TEST_PLATFORM,
      isDesktopNode: true,
      runsInContainer: options.runsInContainer ?? false,
      catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem },
      fetch: web.fetch,
      readUserDesktop: async () => null,
    });
    managers.push(manager);
    return manager;
  };
  const serviceFor = (requiredExtensions: string[] | null, host: ApplicationExtensionsHost) =>
    new ApplicationRequiredExtensionService({
      applications: {
        getApplicationById: async (id: string) =>
          (requiredExtensions && id === "app" ? { id, requiredExtensions } : null) as never,
      },
      host,
    });
  const studio = (manager: ExtensionManager, requiredExtensions: string[]) =>
    serviceFor(requiredExtensions, { kind: "studio", extensions: manager });
  const stateOf = async (manager: ExtensionManager, id = "hello") => (await studio(manager, [id]).list("app"))[0]!.state;
  const catalogFetches = () => web.requested.filter((url) => url === CATALOG_URL).length;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-required-extensions-"));
    web = new TestWeb();
    publisher = new TestCatalogPublisher(web);
    publisher.publishCatalog([
      await publisher.publishPackage(describeTestExtension({ translations: { "zh-CN": { name: "你好", description: "问好。" } } })),
      await publisher.publishPackage(describeTestExtension({ id: "newer", name: "Newer", contractVersion: Math.max(...SUPPORTED_CONTRACT_VERSIONS) + 1 })),
      await publisher.publishPackage(describeTestExtension({ id: "elsewhere", name: "Elsewhere", platforms: ["other-os-x64"] })),
      await publisher.publishPackage(describeTestExtension({ id: "desk", name: "Desk", platforms: ["linux-x64"], contractVersion: 8, requires: { desktop: [{ name: "KDE" }] } })),
    ]);
    (globalThis as { __extensionTest?: unknown }).__extensionTest = {};
  });

  afterEach(async () => {
    for (const manager of managers.splice(0)) await manager.stopAll();
    await fs.rm(root, { recursive: true, force: true });
  });

  it("asks the node nothing for an application that declares no extension", async () => {
    const list = vi.fn();
    await expect(serviceFor([], { kind: "studio", extensions: { list } }).list("app")).resolves.toEqual([]);
    await expect(serviceFor([], { kind: "standalone" }).list("app")).resolves.toEqual([]);
    expect(list).not.toHaveBeenCalled();
  });

  it("refuses an application the node does not have, as not found", async () => {
    await expect(serviceFor(null, { kind: "standalone" }).list("app")).rejects.toThrow("Application 'app' was not found.");
  });

  it("says every declared extension is not available in a standalone host, under its id", async () => {
    await expect(serviceFor(["computer-engine", "voice-input"], { kind: "standalone" }).list("app")).resolves.toEqual([
      { id: "computer-engine", name: "computer-engine", nameTranslations: null, state: "notAvailable" },
      { id: "voice-input", name: "voice-input", nameTranslations: null, state: "notAvailable" },
    ]);
  });

  it("answers in declared order with each extension's name and translations", async () => {
    const service = studio(newManager(), ["newer", "no-such-extension", "hello"]);
    await expect(service.list("app")).resolves.toEqual([
      { id: "newer", name: "Newer", nameTranslations: null, state: "needsNewerAutoByteus" },
      { id: "no-such-extension", name: "no-such-extension", nameTranslations: null, state: "notAvailable" },
      { id: "hello", name: "Hello", nameTranslations: { "zh-CN": "你好" }, state: "notInstalled" },
    ]);
  });

  it("follows the extension from not installed through installing to ready, off and ready again", async () => {
    const manager = newManager();
    expect(await stateOf(manager)).toBe("notInstalled");

    const install = gate();
    steer("hello").installGate = install.closed;
    await manager.install("hello");
    expect(await stateOf(manager)).toBe("notReady");
    install.open();
    await vi.waitFor(async () => expect(await stateOf(manager)).toBe("ready"));

    await manager.setEnabled("hello", false);
    expect(await stateOf(manager)).toBe("off");

    await manager.setEnabled("hello", true);
    await vi.waitFor(async () => expect(await stateOf(manager)).toBe("ready"));
  });

  it("says not ready for an install that failed and for a server part that cannot report ready", async () => {
    const manager = newManager();
    steer("hello").installError = "the download broke";
    await manager.install("hello");
    await vi.waitFor(async () => expect((await manager.list({ refreshCatalog: false })).extensions[0]?.state).toBe("failed"));
    expect(await stateOf(manager)).toBe("notReady");

    delete steer("hello").installError;
    await manager.install("hello");
    await vi.waitFor(async () => expect(await stateOf(manager)).toBe("ready"));
    steer("hello").statusError = "not now";
    expect(await stateOf(manager)).toBe("notReady");
  });

  it("says not available for no build here, another desktop or a node in a container, apart from needing a newer AutoByteus", async () => {
    expect(await stateOf(newManager(), "elsewhere")).toBe("notAvailable");
    // Only Linux is asked about its desktop, and this node sees none.
    expect(await stateOf(newManager({ platform: "linux-x64" }), "desk")).toBe("notAvailable");
    expect(await stateOf(newManager(), "newer")).toBe("needsNewerAutoByteus");
  });

  it("says not installed, not unavailable, while no verified catalog can be read", async () => {
    web.unreachable = true;
    const service = studio(newManager(), ["hello"]);
    await expect(service.list("app")).resolves.toEqual([
      { id: "hello", name: "hello", nameTranslations: null, state: "notInstalled" },
    ]);
  });

  it("reads the catalog from the network only when a declared extension is not in the list in memory", async () => {
    const manager = newManager();
    const service = studio(manager, ["hello"]);
    await service.list("app");
    expect(catalogFetches()).toBe(1);
    await service.list("app");
    await service.list("app");
    expect(catalogFetches()).toBe(1);

    await studio(manager, ["no-such-extension", "also-unknown"]).list("app");
    expect(catalogFetches()).toBe(2);
  });
});
