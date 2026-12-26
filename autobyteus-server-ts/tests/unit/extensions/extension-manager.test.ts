import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { composeExtensions } from "../../../src/compositions/extensions-composition.js";
import { SUPPORTED_CONTRACT_VERSIONS } from "../../../src/extensions/domain/extension-description.js";
import type { ExtensionItem } from "../../../src/extensions/domain/extension-item.js";
import type { ExtensionManager } from "../../../src/extensions/services/extension-manager.js";
import { ExtensionStateStore } from "../../../src/extensions/storage/extension-state-store.js";
import {
  CATALOG_URL,
  describeTestExtension,
  TEST_PLATFORM,
  TestCatalogPublisher,
  TestWeb,
} from "../../fixtures/extension-packages.js";

type Steer = { calls: string[]; stoppedShortDir?: string; stopOptions?: unknown[]; startGate?: Promise<void>; installGate?: Promise<void>; startError?: string; statusError?: string; installError?: string; stopError?: string };
const steer = (id: string): Steer => {
  const all = ((globalThis as { __extensionTest?: Record<string, Steer> }).__extensionTest ??= {});
  return (all[id] ??= { calls: [] });
};

const NEWER_CONTRACT_VERSION = Math.max(...SUPPORTED_CONTRACT_VERSIONS) + 1;

const until = async (check: () => Promise<boolean>, what: string): Promise<void> => {
  const deadline = Date.now() + 5_000;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

describe("ExtensionManager (extension-contract.md §6, §7; design DS-001…DS-006)", () => {
  let root: string;
  let web: TestWeb;
  let publisher: TestCatalogPublisher;
  let manager: ExtensionManager;

  const newManager = (options: { isDesktopNode?: boolean; platform?: string; runsInContainer?: boolean } = {}) => composeExtensions({
    dataDir: root,
    platform: options.platform ?? TEST_PLATFORM,
    isDesktopNode: options.isDesktopNode ?? true,
    runsInContainer: options.runsInContainer ?? false,
    catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem },
    fetch: web.fetch,
    readUserDesktop: async () => null,
  });
  const extensionsDir = () => path.join(root, "extensions");
  const itemOf = async (id: string, refreshCatalog = false): Promise<ExtensionItem | undefined> =>
    (await manager.list({ refreshCatalog })).extensions.find((item) => item.id === id);
  const installed = async (id = "hello") => {
    await manager.install(id);
    await until(async () => (await itemOf(id))?.state === "installed", `${id} installed`);
  };

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-extensions-manager-"));
    web = new TestWeb();
    publisher = new TestCatalogPublisher(web);
    publisher.publishCatalog([await publisher.publishPackage(describeTestExtension())]);
    (globalThis as { __extensionTest?: unknown }).__extensionTest = {};
    manager = newManager();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await manager.stopAll();
    await fs.rm(root, { recursive: true, force: true });
  });

  it("lists what the verified catalog offers here, and fetches only when asked", async () => {
    expect(await manager.list({ refreshCatalog: false })).toEqual({ catalog: "unreachable", platform: TEST_PLATFORM, userDesktop: null, extensions: [] });
    expect(web.requested).toEqual([]);

    const list = await manager.list({ refreshCatalog: true });
    expect(list.catalog).toBe("verified");
    expect(list.extensions).toEqual([expect.objectContaining({
      id: "hello", name: "Hello", state: "notInstalled", catalogVersion: "1.0.0", installedVersion: null, enabled: null,
      update: null, starting: false, platforms: [TEST_PLATFORM],
    })]);
    const fetched = web.requested.length;
    await manager.list({ refreshCatalog: false });
    expect(web.requested).toHaveLength(fetched);
  });

  it("offers desktop-node extensions only on the desktop's own node (REQ-011, AC-004)", async () => {
    publisher.publishCatalog([
      await publisher.publishPackage(describeTestExtension({ id: "voice", name: "Voice", offeredOn: "desktop-node" })),
      await publisher.publishPackage(describeTestExtension()),
    ]);
    manager = newManager({ isDesktopNode: false });
    expect((await manager.list({ refreshCatalog: true })).extensions.map((item) => item.id)).toEqual(["hello"]);
    manager = newManager({ isDesktopNode: true });
    expect((await manager.list({ refreshCatalog: true })).extensions.map((item) => item.id)).toEqual(["voice", "hello"]);
  });

  it("shows notAvailableHere for another platform or a newer contract, and refuses their install", async () => {
    publisher.publishCatalog([
      await publisher.publishPackage(describeTestExtension({ id: "elsewhere", platforms: ["other-os-x64"] })),
      await publisher.publishPackage(describeTestExtension({ id: "future", version: "2.0.0", contractVersion: NEWER_CONTRACT_VERSION })),
    ]);
    const list = await manager.list({ refreshCatalog: true });
    expect(list.extensions.map((item) => [item.id, item.state, item.notAvailableReason])).toEqual([
      ["elsewhere", "notAvailableHere", "platform"],
      ["future", "notAvailableHere", "newerAutoByteus"],
    ]);
    await expect(manager.install("elsewhere")).rejects.toMatchObject({ code: "EXTENSION_NOT_AVAILABLE" });
    await expect(manager.install("future")).rejects.toMatchObject({ code: "EXTENSION_NOT_AVAILABLE" });
  });

  it("installs: package.new → install(ctx) with progress → package/ → enabled true → start (AC-002, DEC-015)", async () => {
    let release!: () => void;
    steer("hello").startGate = new Promise((resolve) => { release = resolve; });
    const started = await manager.install("hello");
    expect(started).toMatchObject({ state: "installing", progress: { message: "Downloading Hello 1.0.0", percent: null } });
    await expect(manager.install("hello")).rejects.toMatchObject({ code: "EXTENSION_BUSY" });

    await until(async () => (await itemOf("hello"))?.state === "installed", "installed");
    const item = await itemOf("hello");
    expect(item).toMatchObject({ state: "installed", installedVersion: "1.0.0", enabled: true, ready: true, starting: true, update: "none", message: "Ready (1.0.0)." });
    expect(JSON.parse(await fs.readFile(path.join(extensionsDir(), "state.json"), "utf8"))).toEqual({ hello: { enabled: true } });
    expect(await fs.readFile(path.join(extensionsDir(), "hello", "data", "installed-1.0.0.txt"), "utf8")).toBe("1.0.0");
    await expect(fs.access(path.join(extensionsDir(), "hello", "package.new"))).rejects.toThrow();
    release();
    await until(async () => (await itemOf("hello"))?.starting === false, "started");
    expect(steer("hello").calls).toEqual(["install 1.0.0", "start 1.0.0"]);
    expect((await manager.readLog("hello")).join("\n")).toMatch(/install: prepared 1\.0\.0[\s\S]*installed and turned on/);
  });

  it("reports the download, then the extension's own progress from ctx.progress", async () => {
    let answer!: () => void;
    const held = new Promise<void>((resolve) => { answer = resolve; });
    const fetchAll = web.fetch;
    manager = composeExtensions({
      dataDir: root, platform: TEST_PLATFORM, isDesktopNode: true,
      catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem },
      fetch: async (input, init) => {
        if (String(input).endsWith(".tar.gz")) await held;
        return fetchAll(input, init);
      },
      readUserDesktop: async () => null,
    });
    let finishInstall!: () => void;
    steer("hello").installGate = new Promise((resolve) => { finishInstall = resolve; });
    await manager.install("hello");
    expect(await itemOf("hello")).toMatchObject({ state: "installing", progress: { message: "Downloading Hello 1.0.0", percent: null } });
    answer();
    await until(async () => (await itemOf("hello"))?.progress?.message === "Preparing hello 1.0.0", "install progress");
    expect((await itemOf("hello"))?.progress).toEqual({ message: "Preparing hello 1.0.0", percent: 40 });
    finishInstall();
    await until(async () => (await itemOf("hello"))?.state === "installed", "installed");
  });

  it("fails the install on a checksum mismatch: Failed with the reason and Install again; nothing installed (V13-02)", async () => {
    const entry = await publisher.publishPackage(describeTestExtension());
    publisher.publishCatalog([{ ...entry, sha256: "0".repeat(64) }]);
    await manager.install("hello");
    await until(async () => (await itemOf("hello"))?.state === "failed", "failed");
    expect(await itemOf("hello")).toMatchObject({ state: "failed", failureMessage: expect.stringContaining("does not match the signed list of extensions"), installedVersion: null });
    await expect(fs.access(path.join(extensionsDir(), "hello", "package"))).rejects.toThrow();
    expect(await fs.readFile(path.join(extensionsDir(), "state.json"), "utf8").catch(() => null)).toBeNull();
    expect((await manager.readLog("hello")).join("\n")).toContain("install failed");

    // After a restart the failure is gone: Not installed.
    manager = newManager();
    expect((await manager.list({ refreshCatalog: true })).extensions[0]).toMatchObject({ state: "notInstalled" });

    // Install again with the right package works.
    publisher.publishCatalog([entry]);
    await installed();
  });

  it("refuses a package that differs from its catalog entry, or whose install(ctx) fails", async () => {
    const entry = await publisher.publishPackage(describeTestExtension({ description: "packaged text" }));
    publisher.publishCatalog([{ ...entry, description: "catalog text" }]);
    await manager.install("hello");
    await until(async () => (await itemOf("hello"))?.state === "failed", "failed");
    expect((await itemOf("hello"))?.failureMessage).toContain("does not describe the same extension");

    publisher.publishCatalog([entry]);
    steer("hello").installError = "the runtime download stopped";
    await manager.install("hello");
    await until(async () => (await itemOf("hello"))?.state === "failed", "failed");
    expect((await itemOf("hello"))?.failureMessage).toBe("the runtime download stopped");
    await expect(fs.access(path.join(extensionsDir(), "hello", "package.new"))).rejects.toThrow();
  });

  it("refuses Install and Update when the catalog fetch does not verify, and keeps installed ones listed (V13)", async () => {
    await installed();
    publisher.publishCatalog([await publisher.publishPackage(describeTestExtension({ version: "1.1.0" }))], new TestCatalogPublisher(web).keys.privateKey);
    const list = await manager.list({ refreshCatalog: true });
    expect(list.catalog).toBe("unverified");
    expect(list.extensions).toEqual([expect.objectContaining({ id: "hello", state: "installed", catalogVersion: "1.0.0", update: "none" })]);
    await expect(manager.update("hello")).rejects.toMatchObject({ code: "EXTENSION_CATALOG_NOT_VERIFIED" });

    web.unreachable = true;
    expect(await manager.list({ refreshCatalog: true })).toMatchObject({ catalog: "unreachable", extensions: [expect.objectContaining({ state: "installed" })] });
    manager = newManager();
    expect(await manager.list({ refreshCatalog: true })).toMatchObject({ catalog: "unreachable", extensions: [expect.objectContaining({ id: "hello", state: "installed", catalogVersion: null })] });
  });

  it("updates to a newer catalog version, keeping data and enabled (AC-003)", async () => {
    await installed();
    const newer = await publisher.publishPackage(describeTestExtension({ version: "1.1.0" }));
    publisher.publishCatalog([newer]);
    expect(await itemOf("hello", true)).toMatchObject({ update: "available", catalogVersion: "1.1.0", installedVersion: "1.0.0" });
    expect(await manager.update("hello")).toMatchObject({ state: "updating", installedVersion: "1.0.0" });
    await until(async () => (await itemOf("hello"))?.installedVersion === "1.1.0" && (await itemOf("hello"))?.state === "installed", "updated");
    await until(async () => (await itemOf("hello"))?.starting === false, "started");
    expect(await itemOf("hello")).toMatchObject({ enabled: true, update: "none", message: "Ready (1.1.0)." });
    expect(await fs.readFile(path.join(extensionsDir(), "hello", "data", "installed-1.0.0.txt"), "utf8")).toBe("1.0.0");
    expect(steer("hello").calls).toEqual(["install 1.0.0", "start 1.0.0", "stop 1.0.0", "install 1.1.0", "start 1.1.0"]);
    expect(await manager.callAction("hello", "echo", { json: null, bytes: null })).toMatchObject({ version: "1.1.0" });
  });

  it("keeps the old version working when an update fails: message and Update still offered (AC-003)", async () => {
    await installed();
    publisher.publishCatalog([await publisher.publishPackage(describeTestExtension({ version: "1.1.0" }), {
      serverSource: "export default { install() { throw new Error('model download failed'); }, status() {}, stop() {}, actions: {} };",
    })]);
    await manager.update("hello");
    await until(async () => (await itemOf("hello"))?.state === "installed", "back to installed");
    await until(async () => (await itemOf("hello"))?.starting === false, "started again");
    expect(await itemOf("hello", true)).toMatchObject({
      state: "installed", installedVersion: "1.0.0", enabled: true, update: "available",
      message: "Update to 1.1.0 failed: model download failed",
    });
    expect(await manager.callAction("hello", "echo", { json: 1, bytes: null })).toMatchObject({ version: "1.0.0", json: 1 });
  });

  it("autobyteus-808 C-J: a failed Update is on the item (its version and the error's text) until the next Update starts or a Remove", async () => {
    await installed();
    const failing = (version: string) => publisher.publishPackage(describeTestExtension({ version }), {
      serverSource: "export default { install() { throw new Error('model download failed'); }, status() {}, stop() {}, actions: {} };",
    });
    const updated = async (version: string) => {
      await itemOf("hello", true);
      await manager.update("hello");
      await until(async () => {
        const item = await itemOf("hello");
        return item?.state === "installed" && item.starting === false && (item.installedVersion === version || item.updateFailure !== null);
      }, `update to ${version} ended`);
      return itemOf("hello");
    };
    publisher.publishCatalog([await failing("1.1.0")]);
    expect(await updated("1.1.0")).toMatchObject({
      installedVersion: "1.0.0", message: "Update to 1.1.0 failed: model download failed",
      updateFailure: { version: "1.1.0", message: "model download failed" },
    });
    // The next Update clears it when it starts.
    publisher.publishCatalog([await publisher.publishPackage(describeTestExtension({ version: "1.2.0" }))]);
    expect(await updated("1.2.0")).toMatchObject({ installedVersion: "1.2.0", message: "Ready (1.2.0).", updateFailure: null });
    // A Remove clears it too: installed again, nothing of the failed Update is left.
    publisher.publishCatalog([await failing("1.3.0")]);
    expect((await updated("1.3.0"))?.updateFailure).toEqual({ version: "1.3.0", message: "model download failed" });
    await manager.remove("hello");
    publisher.publishCatalog([await publisher.publishPackage(describeTestExtension({ version: "1.2.0" }))]);
    await itemOf("hello", true);
    await installed();
    expect(await itemOf("hello")).toMatchObject({ installedVersion: "1.2.0", message: "Ready (1.2.0).", updateFailure: null });
  });

  describe("autobyteus-808 SR-025 (AR27-006): the publish of an Update, and an Install after a lost package", () => {
    const failing = (version: string) => publisher.publishPackage(describeTestExtension({ version }), {
      serverSource: "export default { install() { throw new Error('model download failed'); }, status() {}, stop() {}, actions: {} };",
    });
    const updated = async (version: string) => {
      await itemOf("hello", true);
      await manager.update("hello");
      await until(async () => {
        const item = await itemOf("hello");
        return item?.state === "installed" && item.starting === false && (item.installedVersion === version || item.updateFailure !== null);
      }, `update to ${version} ended`);
      return itemOf("hello");
    };
    const packageDir = () => path.join(extensionsDir(), "hello", "package");
    /** fs.rename (or fs.rm) refused for the calls `refuse` picks; every other call is the real one. */
    const refusing = <K extends "rename" | "rm">(name: K, refuse: (target: string) => string | null) => {
      const real = fs[name].bind(fs) as (...args: unknown[]) => Promise<void>;
      vi.spyOn(fs, name).mockImplementation((async (...args: unknown[]) => {
        const reason = refuse(String(args[0]));
        if (reason) throw Object.assign(new Error(reason), { code: reason.split(":")[0] });
        return real(...args);
      }) as never);
    };

    it("a refused publish fails the Update: its failure on the item, the earlier version installed and started again", async () => {
      await installed();
      publisher.publishCatalog([await publisher.publishPackage(describeTestExtension({ version: "1.1.0" }))]);
      refusing("rename", (from) => (from === `${packageDir()}.new` ? "EPERM: operation not permitted, rename package.new" : null));
      expect(await updated("1.1.0")).toMatchObject({
        state: "installed", installedVersion: "1.0.0", message: "Update to 1.1.0 failed: EPERM: operation not permitted, rename package.new",
        updateFailure: { version: "1.1.0", message: "EPERM: operation not permitted, rename package.new" },
      });
      expect(steer("hello").calls.slice(-1)).toEqual(["start 1.0.0"]);
    });

    it("only the earlier package's folder cannot be deleted: the Update succeeded, the log says so as a warning", async () => {
      await installed();
      publisher.publishCatalog([await publisher.publishPackage(describeTestExtension({ version: "1.1.0" }))]);
      let removals = 0;
      refusing("rm", (target) => (target === `${packageDir()}.old` && ++removals === 2 ? "EBUSY: resource busy, rmdir package.old" : null));
      expect(await updated("1.1.0")).toMatchObject({ state: "installed", installedVersion: "1.1.0", message: "Ready (1.1.0).", updateFailure: null });
      expect((await manager.readLog("hello")).join("\n")).toContain(
        "update: hello 1.1.0 installed; the earlier package's folder could not be deleted: EBUSY: resource busy, rmdir package.old");
    });

    it("the publish and its restore both refused: no package, Install offered with no failure line; the Install clears the failure", async () => {
      await installed();
      publisher.publishCatalog([await publisher.publishPackage(describeTestExtension({ version: "1.1.0" }))]);
      refusing("rename", (from) => (from === `${packageDir()}.new` ? "EPERM: publish refused" : from === `${packageDir()}.old` ? "EACCES: restore refused" : null));
      await itemOf("hello", true);
      await manager.update("hello");
      await until(async () => (await itemOf("hello"))?.state === "notInstalled", "the Update ended without a package");
      vi.restoreAllMocks();
      expect(await itemOf("hello")).toMatchObject({ state: "notInstalled", installedVersion: null, updateFailure: null });
      const log = (await manager.readLog("hello")).join("\n");
      expect(log).toContain("update to 1.1.0 failed: EPERM: publish refused; the earlier package could not be put back either: EACCES: restore refused");
      expect(log).not.toContain("the installed version stays"); // CR-9: no package is left, so the line claims none
      publisher.publishCatalog([await publisher.publishPackage(describeTestExtension({ version: "1.2.0" }))]);
      await itemOf("hello", true);
      await installed();
      await until(async () => (await itemOf("hello"))?.starting === false, "started");
      expect(await itemOf("hello")).toMatchObject({ installedVersion: "1.2.0", message: "Ready (1.2.0).", updateFailure: null });
      expect(await fs.readdir(path.join(extensionsDir(), "hello"))).not.toContain("package.old");
    });
  });

  it("autobyteus-736 C-1 NAS-67: a version-2 routed provider is offered and installs; the item says its kind; in a container one that needs the computer's network is not available", async () => {
    const OWN_VPN = describeTestExtension({ id: "own-vpn", name: "Your VPN", contractVersion: 2, provides: "private-network", networkKind: "routed", needsHostNetwork: true });
    publisher.publishCatalog([await publisher.publishPackage(OWN_VPN), await publisher.publishPackage(describeTestExtension())]);
    // In a container it is never installed; other extensions are offered as before.
    await manager.stopAll();
    manager = newManager({ runsInContainer: true });
    await expect(itemOf("hello", true)).resolves.toMatchObject({ state: "notInstalled" });
    await expect(itemOf("own-vpn")).resolves.toMatchObject({ state: "notAvailableHere", notAvailableReason: "container" });
    await expect(manager.install("own-vpn")).rejects.toMatchObject({ code: "EXTENSION_NOT_AVAILABLE" });

    await manager.stopAll();
    manager = newManager();
    await expect(itemOf("own-vpn", true)).resolves.toMatchObject({ state: "notInstalled", notAvailableReason: null, networkKind: "routed", provides: "private-network" });
    await expect(itemOf("hello")).resolves.toMatchObject({ networkKind: null });
    await installed("own-vpn");
    await expect(manager.installedDescription("own-vpn")).resolves.toMatchObject({ contractVersion: 2, networkKind: "routed", needsHostNetwork: true });
    await expect(manager.installedDescription("nothing")).resolves.toBeNull();
  });

  it("autobyteus-736 REQ-008: removal tells its listeners the description it had and whether it was on", async () => {
    const removed: unknown[] = [];
    const off = manager.onRemoved((entry) => removed.push(entry));
    await installed();
    await manager.setEnabled("hello", true);
    await manager.remove("hello");
    await installed();
    await manager.setEnabled("hello", false);
    await manager.remove("hello");
    off();
    await installed();
    await manager.remove("hello");
    expect(removed).toEqual([
      { id: "hello", description: expect.objectContaining({ id: "hello" }), wasOn: true },
      { id: "hello", description: expect.objectContaining({ id: "hello" }), wasOn: false },
    ]);
  });

  it("shows 'needs a newer AutoByteus' for a newer version with a newer contract (V13-05)", async () => {
    await installed();
    publisher.publishCatalog([await publisher.publishPackage(describeTestExtension({ version: "2.0.0", contractVersion: NEWER_CONTRACT_VERSION }))]);
    expect(await itemOf("hello", true)).toMatchObject({ state: "installed", update: "needsNewerAutoByteus", catalogVersion: "2.0.0" });
    await expect(manager.update("hello")).rejects.toMatchObject({ code: "EXTENSION_NOT_AVAILABLE" });
  });

  it("turns off (stop) and on (start); a late start() after Off is ignored (Guidance)", async () => {
    await installed();
    await until(async () => (await itemOf("hello"))?.starting === false, "started");
    let release!: () => void;
    steer("hello").startGate = new Promise((resolve) => { release = resolve; });
    steer("hello").startError = "worker exited 1";
    expect(await manager.setEnabled("hello", false)).toMatchObject({ enabled: false, starting: false });
    expect(await manager.setEnabled("hello", true)).toMatchObject({ enabled: true, starting: true });
    await manager.setEnabled("hello", false);
    release();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(await itemOf("hello")).toMatchObject({ enabled: false, starting: false, message: "Ready (1.0.0)." });
    await expect(manager.callAction("hello", "echo", { json: null, bytes: null })).rejects.toMatchObject({ code: "EXTENSION_OFF" });
    expect(JSON.parse(await fs.readFile(path.join(extensionsDir(), "state.json"), "utf8"))).toEqual({ hello: { enabled: false } });

    await manager.setEnabled("hello", true);
    await until(async () => (await itemOf("hello"))?.starting === false, "start failed");
    expect(await itemOf("hello")).toMatchObject({ message: "Could not start: worker exited 1" });
  });

  it("gates actions: not installed, off, unknown or inherited name, failing action; bytes and JSON reach it", async () => {
    await expect(manager.callAction("hello", "echo", { json: null, bytes: null })).rejects.toMatchObject({ code: "EXTENSION_NOT_INSTALLED" });
    await expect(manager.callAction("../etc", "echo", { json: null, bytes: null })).rejects.toMatchObject({ code: "EXTENSION_NOT_INSTALLED" });
    await installed();
    expect(await manager.callAction("hello", "echo", { json: { a: 1 }, bytes: null })).toEqual({ version: "1.0.0", json: { a: 1 }, bytes: null });
    expect(await manager.callAction("hello", "echo", { json: null, bytes: new Uint8Array(7) })).toMatchObject({ bytes: 7 });
    await expect(manager.callAction("hello", "constructor", { json: null, bytes: null })).rejects.toMatchObject({ code: "UNKNOWN_ACTION" });
    await expect(manager.callAction("hello", "toString", { json: null, bytes: null })).rejects.toMatchObject({ code: "UNKNOWN_ACTION" });
    await expect(manager.callAction("hello", "nothing", { json: null, bytes: null })).rejects.toMatchObject({ code: "UNKNOWN_ACTION" });
    await expect(manager.callAction("hello", "fail", { json: null, bytes: null })).rejects.toMatchObject({ code: "ACTION_FAILED", message: "echo failed on purpose" });
  });

  it("removes: stop, delete the folder, then the entry; Install works again", async () => {
    await installed();
    expect(await manager.remove("hello")).toMatchObject({ state: "notInstalled" });
    await expect(fs.access(path.join(extensionsDir(), "hello"))).rejects.toThrow();
    expect(JSON.parse(await fs.readFile(path.join(extensionsDir(), "state.json"), "utf8"))).toEqual({});
    expect(steer("hello").calls.at(-1)).toBe("stop 1.0.0");
    await expect(manager.remove("hello")).rejects.toMatchObject({ code: "EXTENSION_NOT_INSTALLED" });
    await installed();
  });

  it("contains a broken extension: Failed with a message, others work, nothing deleted (V12, AC-011)", async () => {
    publisher.publishCatalog([
      await publisher.publishPackage(describeTestExtension()),
      await publisher.publishPackage(describeTestExtension({ id: "other", name: "Other" })),
    ]);
    await manager.list({ refreshCatalog: true });
    await installed("hello");
    await installed("other");
    const description = path.join(extensionsDir(), "hello", "package", "extension.json");
    await fs.writeFile(description, "{ not json");
    manager = newManager();
    const list = await manager.list({ refreshCatalog: false });
    expect(list.extensions.find((item) => item.id === "hello")).toMatchObject({ state: "failed", failureMessage: expect.stringContaining("cannot be read") });
    expect(list.extensions.find((item) => item.id === "other")).toMatchObject({ state: "installed", enabled: true });
    expect(await fs.readFile(description, "utf8")).toBe("{ not json");

    steer("other").statusError = "status exploded";
    expect(await itemOf("other")).toMatchObject({ state: "failed", failureMessage: "status exploded", installedVersion: "1.0.0", enabled: true });
  });

  it("reads an unreadable state.json as everything Off and does not rewrite it until a change (V12-02)", async () => {
    await installed();
    const file = path.join(extensionsDir(), "state.json");
    await fs.writeFile(file, "garbage");
    manager = newManager();
    expect(await itemOf("hello")).toMatchObject({ state: "installed", enabled: false });
    expect(await fs.readFile(file, "utf8")).toBe("garbage");
    await manager.setEnabled("hello", true);
    expect(JSON.parse(await fs.readFile(file, "utf8"))).toEqual({ hello: { enabled: true } });
  });

  it("starts the extensions that are on after the node listens, and stops them all at shutdown (DS-006)", async () => {
    publisher.publishCatalog([
      await publisher.publishPackage(describeTestExtension()),
      await publisher.publishPackage(describeTestExtension({ id: "other", name: "Other" })),
    ]);
    await manager.list({ refreshCatalog: true });
    await installed("hello");
    await installed("other");
    await manager.setEnabled("other", false);
    await manager.stopAll();
    steer("hello").calls.length = 0;
    steer("other").calls.length = 0;

    manager = newManager();
    await manager.startEnabled();
    await until(async () => steer("hello").calls.includes("start 1.0.0"), "hello started");
    expect(steer("other").calls).toEqual([]);
    await manager.stopAll();
    expect(steer("hello").calls).toEqual(["start 1.0.0", "stop 1.0.0"]);
  });

  it("autobyteus-770 DS-004: tells its stopping listeners before the part stops at Off, Update and Remove, and awaits them; not at the node's stop", async () => {
    const engine = (version: string) => describeTestExtension({ id: "engine", name: "Engine", version, contractVersion: 4, provides: "computer-engine" });
    publisher.publishCatalog([await publisher.publishPackage(engine("1.0.0"))]);
    await manager.list({ refreshCatalog: true });
    const calls = () => steer("engine").calls;
    const told: unknown[] = [];
    const off = manager.onStopping((entry) => { told.push(entry); calls().push("stopping"); });
    manager.onStopping(() => { throw new Error("a listener that throws changes nothing"); });
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    const hold = manager.onStopping(async () => { await held; calls().push("held"); });
    await installed("engine");
    await until(async () => calls().includes("start 1.0.0"), "started");
    calls().length = 0;

    const turningOff = manager.setEnabled("engine", false);
    await until(async () => calls().includes("stopping"), "told");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(calls()).toEqual(["stopping"]);
    release();
    await turningOff;
    expect(calls()).toEqual(["stopping", "held", "stop 1.0.0"]);
    hold();

    await manager.setEnabled("engine", true);
    await until(async () => calls().includes("start 1.0.0"), "started again");
    publisher.publishCatalog([await publisher.publishPackage(engine("1.1.0"))]);
    await manager.list({ refreshCatalog: true });
    calls().length = 0;
    await manager.update("engine");
    await until(async () => (await itemOf("engine"))?.installedVersion === "1.1.0" && (await itemOf("engine"))?.state === "installed", "updated");
    expect(calls().slice(0, 3)).toEqual(["stopping", "stop 1.0.0", "install 1.1.0"]);
    calls().length = 0;
    await manager.remove("engine");
    expect(calls()).toEqual(["stopping", "stop 1.1.0"]);
    expect(told).toEqual([
      { id: "engine", provides: "computer-engine" },
      { id: "engine", provides: "computer-engine" },
      { id: "engine", provides: "computer-engine" },
    ]);
    await installed("engine");
    await manager.stopAll();
    off();
    expect(told).toHaveLength(3);
  });

  /** Two providers of one role: the second is left off at its install and never started. */
  const installTwoProviders = async () => {
    const provider = (id: string) => describeTestExtension({ id, name: id, provides: "private-network" });
    publisher.publishCatalog([await publisher.publishPackage(provider("first")), await publisher.publishPackage(provider("second"))]);
    await manager.list({ refreshCatalog: true });
    await installed("first");
    await until(async () => steer("first").calls.includes("start 1.0.0"), "first started");
    await installed("second");
  };

  it("autobyteus-60: Remove loads an extension that is off to stop it with removing: true; Off says removing: false", async () => {
    await installTwoProviders();
    await manager.stopAll();
    manager = newManager(); // as after a restart: nothing is loaded
    steer("second").calls = ["install 1.0.0"];
    delete steer("second").stopOptions;
    delete steer("first").stopOptions;

    await manager.remove("second");
    expect(steer("second").calls).toEqual(["install 1.0.0", "stop 1.0.0"]);
    expect(steer("second").stopOptions).toEqual([{ removing: true }]);

    await manager.setEnabled("first", false);
    expect(steer("first").stopOptions).toEqual([{ removing: false }]);
    await manager.remove("first");
    expect(steer("first").stopOptions).toEqual([{ removing: false }, { removing: true }]);
  });

  it("autobyteus-60: an extension whose server part cannot be loaded is still removed", async () => {
    await installTwoProviders();
    await manager.stopAll();
    await fs.writeFile(path.join(extensionsDir(), "second", "package", "server", "index.mjs"), "throw new Error('broken');\n");
    manager = newManager(); // as after a restart: nothing is loaded
    delete steer("second").stopOptions;

    await manager.remove("second");
    await expect(fs.access(path.join(extensionsDir(), "second"))).rejects.toThrow();
    expect(steer("second").stopOptions).toBeUndefined(); // no stop of an earlier import: the part did not load
  });

  it("autobyteus-770 DS-004 step 5: a part that does not stop: Remove deletes nothing (EXTENSION_STOP_FAILED), Update keeps the installed version and does not start it again", async () => {
    const shortDir = path.join(root, "vm", createHash("sha256").update("engine").digest("hex").slice(0, 6));
    const engine = (version: string) => describeTestExtension({ id: "engine", name: "Engine", version, contractVersion: 4, provides: "computer-engine" });
    publisher.publishCatalog([await publisher.publishPackage(engine("1.0.0"))]);
    await manager.list({ refreshCatalog: true });
    const removed: unknown[] = [];
    manager.onRemoved((entry) => removed.push(entry.id));
    await installed("engine");
    await until(async () => steer("engine").calls.includes("start 1.0.0"), "started");
    steer("engine").stopError = "the virtual machine did not stop";
    steer("engine").calls.length = 0;

    await expect(manager.remove("engine")).rejects.toMatchObject({
      code: "EXTENSION_STOP_FAILED", message: "Engine could not be stopped, so nothing was removed: try again.",
    });
    expect(removed).toEqual([]);
    await expect(fs.readFile(path.join(shortDir, "machine"), "utf8")).resolves.toBe("1.0.0");
    await expect(fs.access(path.join(extensionsDir(), "engine", "package"))).resolves.toBeUndefined();
    expect(await itemOf("engine")).toMatchObject({ state: "installed", installedVersion: "1.0.0", enabled: true });

    publisher.publishCatalog([await publisher.publishPackage(engine("1.1.0"))]);
    await manager.list({ refreshCatalog: true });
    await manager.update("engine");
    await until(async () => (await itemOf("engine"))?.state === "installed", "update ended");
    expect(await itemOf("engine")).toMatchObject({ installedVersion: "1.0.0", message: "Update to 1.1.0 failed: Engine could not be stopped" });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(steer("engine").calls).toEqual(["stop 1.0.0", "stop 1.0.0"]);

    // A later attempt stops it again and goes on.
    delete steer("engine").stopError;
    await manager.remove("engine");
    expect(steer("engine").calls).toEqual(["stop 1.0.0", "stop 1.0.0", "stop 1.0.0"]);
    expect(removed).toEqual(["engine"]);
    await expect(fs.access(shortDir)).rejects.toThrow();
    await expect(fs.access(path.join(extensionsDir(), "engine"))).rejects.toThrow();
  });

  it("autobyteus-770 SR-007: a computer-engine part gets its short folder; Update keeps it; Remove deletes it; other roles get none", async () => {
    const shortDir = path.join(root, "vm", createHash("sha256").update("engine").digest("hex").slice(0, 6));
    const engine = (version: string) => describeTestExtension({ id: "engine", name: "Engine", version, contractVersion: 4, provides: "computer-engine" });
    publisher.publishCatalog([await publisher.publishPackage(engine("1.0.0")), await publisher.publishPackage(describeTestExtension())]);
    await manager.list({ refreshCatalog: true });
    await installed("engine");
    await installed("hello");
    const shortDirOf = (id: string) => manager.callAction(id, "shortDir", { json: null, bytes: null });
    await expect(shortDirOf("engine")).resolves.toBe(shortDir);
    await expect(shortDirOf("hello")).resolves.toBeNull();
    await expect(fs.readFile(path.join(shortDir, "machine"), "utf8")).resolves.toBe("1.0.0");
    publisher.publishCatalog([await publisher.publishPackage(engine("1.1.0")), await publisher.publishPackage(describeTestExtension())]);
    await manager.list({ refreshCatalog: true });
    await manager.update("engine");
    await until(async () => (await itemOf("engine"))?.installedVersion === "1.1.0" && (await itemOf("engine"))?.state === "installed", "updated");
    expect(steer("engine").stoppedShortDir).toBe(shortDir);
    await expect(fs.readFile(path.join(shortDir, "machine"), "utf8")).resolves.toBe("1.1.0");
    await manager.remove("engine");
    await expect(fs.access(shortDir)).rejects.toThrow();
    await expect(fs.access(path.join(extensionsDir(), "engine"))).rejects.toThrow();
    await manager.remove("hello");
    await expect(fs.readdir(path.join(root, "vm"))).resolves.toEqual([]);
  });

  it("autobyteus-808 SR-027: `provides: computer-engine` is read from contract version 4; an older contract provides nothing", async () => {
    publisher.publishCatalog([
      await publisher.publishPackage(describeTestExtension({ id: "engine", name: "Engine", contractVersion: 4, provides: "computer-engine" })),
      await publisher.publishPackage(describeTestExtension({ id: "shipped", name: "Shipped", contractVersion: 3, provides: "computer-engine" })),
      await publisher.publishPackage(describeTestExtension({ id: "early", name: "Early", contractVersion: 2, provides: "computer-engine" })),
    ]);
    const offered = (await manager.list({ refreshCatalog: true })).extensions;
    expect(offered.map(({ id, provides }) => ({ id, provides }))).toEqual([
      { id: "engine", provides: "computer-engine" }, { id: "shipped", provides: null }, { id: "early", provides: null },
    ]);
    await installed("engine");
    await expect(manager.enabledProvider("computer-engine")).resolves.toBe("engine");
    expect(manager.roleUnavailableHere("computer-engine")).toBeNull();
    await manager.stopAll();
    manager = newManager({ runsInContainer: true });
    expect(manager.roleUnavailableHere("computer-engine")).toBe("container");
    expect(manager.roleUnavailableHere("private-network")).toBeNull();
  });

  it("autobyteus-770 MP-1: the node's stop also stops a part that is installing", async () => {
    let release!: () => void;
    steer("hello").installGate = new Promise((resolve) => { release = resolve; });
    await manager.install("hello");
    await until(async () => steer("hello").calls.includes("install 1.0.0"), "installing");
    await manager.stopAll();
    expect(steer("hello").calls).toEqual(["install 1.0.0", "stop 1.0.0"]);
    release();
    await until(async () => (await itemOf("hello"))?.state !== "installing", "install ended");
  });

  describe("autobyteus-770 DS-001: the start sweep of unfinished installs", () => {
    /** What a quit or crash during an Install left: the extensions folder copied while `install(ctx)` is held. */
    const cutInstall = async (into: string) => {
      let release!: () => void;
      steer("hello").installGate = new Promise((resolve) => { release = resolve; });
      await manager.install("hello");
      await until(async () => steer("hello").calls.includes("install 1.0.0"), "installing");
      await fs.cp(extensionsDir(), path.join(into, "extensions"), { recursive: true });
      release();
      await until(async () => (await itemOf("hello"))?.state === "installed", "the original install ended");
      await manager.stopAll();
      steer("hello").calls.length = 0;
    };
    const managerAt = (dataDir: string) => composeExtensions({
      dataDir, platform: TEST_PLATFORM, isDesktopNode: true, runsInContainer: false,
      catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem }, fetch: web.fetch,
      readUserDesktop: async () => null,
    });

    it("deletes an unfinished install's folder after its staged part's stop", async () => {
      const crashed = path.join(root, "crashed");
      await cutInstall(crashed);
      await expect(fs.access(path.join(crashed, "extensions", "hello", "package.new"))).resolves.toBeUndefined();
      manager = managerAt(crashed);
      await manager.startEnabled();
      expect(steer("hello").calls).toEqual(["stop 1.0.0"]);
      await expect(fs.access(path.join(crashed, "extensions", "hello"))).rejects.toThrow();
      expect((await manager.list({ refreshCatalog: true })).extensions).toEqual([expect.objectContaining({ id: "hello", state: "notInstalled" })]);
    });

    it("autobyteus-770 SR-007: an unfinished computer-engine install: its staged part stops with its short folder, then both folders go", async () => {
      publisher.publishCatalog([await publisher.publishPackage(describeTestExtension({ id: "engine", name: "Engine", contractVersion: 4, provides: "computer-engine" }))]);
      await manager.list({ refreshCatalog: true });
      const hex = createHash("sha256").update("engine").digest("hex").slice(0, 6);
      const crashed = path.join(root, "crashed");
      let release!: () => void;
      steer("engine").installGate = new Promise((resolve) => { release = resolve; });
      await manager.install("engine");
      await until(async () => steer("engine").calls.includes("install 1.0.0"), "installing");
      await fs.cp(extensionsDir(), path.join(crashed, "extensions"), { recursive: true });
      await fs.cp(path.join(root, "vm"), path.join(crashed, "vm"), { recursive: true });
      release();
      await until(async () => (await itemOf("engine"))?.state === "installed", "the original install ended");
      await manager.stopAll();
      steer("engine").calls.length = 0;
      delete steer("engine").stoppedShortDir;
      manager = managerAt(crashed);
      await manager.startEnabled();
      expect(steer("engine").calls).toEqual(["stop 1.0.0"]);
      expect(steer("engine").stoppedShortDir).toBe(path.join(crashed, "vm", hex));
      await expect(fs.access(path.join(crashed, "vm", hex))).rejects.toThrow();
      await expect(fs.access(path.join(crashed, "extensions", "engine"))).rejects.toThrow();
    });

    it("removes a stale package.new beside an installed package and starts the installed one", async () => {
      await installed();
      await manager.stopAll();
      await fs.cp(path.join(extensionsDir(), "hello", "package"), path.join(extensionsDir(), "hello", "package.new"), { recursive: true });
      steer("hello").calls.length = 0;
      manager = newManager();
      await manager.startEnabled();
      await until(async () => steer("hello").calls.includes("start 1.0.0"), "started");
      expect(steer("hello").calls).toEqual(["stop 1.0.0", "start 1.0.0"]);
      await expect(fs.access(path.join(extensionsDir(), "hello", "package.new"))).rejects.toThrow();
      expect(await itemOf("hello")).toMatchObject({ state: "installed", enabled: true });
      expect((await manager.readLog("hello")).join("\n")).toContain("start: removed an unfinished update's package.new");
    });

    it("keeps an installed extension with no stale package; does nothing when state.json cannot be read", async () => {
      const crashed = path.join(root, "crashed");
      await cutInstall(crashed);
      await fs.writeFile(path.join(crashed, "extensions", "state.json"), "garbage");
      manager = managerAt(crashed);
      await manager.startEnabled();
      expect(steer("hello").calls).toEqual([]);
      await expect(fs.access(path.join(crashed, "extensions", "hello", "package.new"))).resolves.toBeUndefined();

      manager = newManager();
      await manager.startEnabled();
      await until(async () => steer("hello").calls.includes("start 1.0.0"), "started");
      expect(steer("hello").calls).toEqual(["start 1.0.0"]);
      expect(await itemOf("hello")).toMatchObject({ state: "installed" });
    });

    it("skips an extension that is busy: an Install running is never deleted", async () => {
      let release!: () => void;
      steer("hello").installGate = new Promise((resolve) => { release = resolve; });
      await manager.install("hello");
      await until(async () => steer("hello").calls.includes("install 1.0.0"), "installing");
      await manager.startEnabled();
      expect(steer("hello").calls).toEqual(["install 1.0.0"]);
      release();
      await until(async () => (await itemOf("hello"))?.state === "installed", "installed");
    });
  });

  describe("autobyteus-945: until the node has tried to start it, an extension that is on counts as starting", () => {
    /** A node with `hello` on and `other` off, restarted: nothing has been started by the new one yet. */
    const restartedNode = async () => {
      publisher.publishCatalog([
        await publisher.publishPackage(describeTestExtension()),
        await publisher.publishPackage(describeTestExtension({ id: "other", name: "Other" })),
      ]);
      await manager.list({ refreshCatalog: true });
      await installed("hello");
      await installed("other");
      await manager.setEnabled("other", false);
      await manager.stopAll();
      steer("hello").calls.length = 0;
      steer("other").calls.length = 0;
      manager = newManager();
    };
    const starting = async (id: string) => (await itemOf(id))?.starting;

    it("before startEnabled(), the one that is on; not the one that is off; no longer once it has started", async () => {
      await restartedNode();
      expect([await starting("hello"), await starting("other")]).toEqual([true, false]);
      expect(steer("hello").calls).toEqual([]);
      await manager.startEnabled();
      await until(async () => (await starting("hello")) === false, "hello started");
      expect(steer("hello").calls).toEqual(["start 1.0.0"]);
    });

    it("one turned on before startEnabled() is started once", async () => {
      await restartedNode();
      await manager.setEnabled("other", true);
      await until(async () => steer("other").calls.includes("start 1.0.0") && (await starting("other")) === false, "other started");
      await manager.startEnabled();
      await until(async () => (await starting("hello")) === false && (await starting("other")) === false, "both started");
      expect(steer("other").calls).toEqual(["start 1.0.0"]);
    });

    it("a startEnabled() that fails leaves nothing starting", async () => {
      await restartedNode();
      vi.spyOn(ExtensionStateStore.prototype, "packagedIds").mockRejectedValueOnce(new Error("the disk does not answer"));
      await expect(manager.startEnabled()).rejects.toThrow("the disk does not answer");
      expect(await starting("hello")).toBe(false);
    });
  });

  it("serves the page's files from package/ui only", async () => {
    await installed();
    expect(await manager.pageFile("hello", "index.html")).toBe(path.join(extensionsDir(), "hello", "package", "ui", "index.html"));
    expect(await manager.pageFile("hello", "../server/index.mjs")).toBeNull();
    expect(await manager.pageFile("hello", "missing.js")).toBeNull();
    expect(await manager.pageFile("nothing", "index.html")).toBeNull();
  });

  it("autobyteus-945: the list says which network the owner makes, whether it is set up, and what Remove stops", async () => {
    const serverSource = "export default { install() {}, stop() {}, actions: {}, async status() { return { ready: false, message: 'Not set up.',"
      + " needsSetup: true, removeWarning: { text: 'The VPN ends.', translations: { 'zh-CN': '结束。' } } }; } };";
    publisher.publishCatalog([await publisher.publishPackage(
      describeTestExtension({ id: "network-own", provides: "private-network", contractVersion: 6, ownerRun: true }), { serverSource })]);
    expect(await itemOf("network-own", true)).toMatchObject({ ownerRun: true, needsSetup: false, removeWarning: null });
    await installed("network-own");
    expect(await itemOf("network-own")).toMatchObject({ ownerRun: true, needsSetup: true,
      removeWarning: { text: "The VPN ends.", translations: { "zh-CN": "结束。" } } });
  });

  it("autobyteus-661: one extension that is on per role; only it gets ctx.privateNetwork, and it is the role's provider", async () => {
    publisher.publishCatalog([
      await publisher.publishPackage(describeTestExtension()),
      await publisher.publishPackage(describeTestExtension({ id: "network-a", name: "Network A", provides: "private-network" })),
      await publisher.publishPackage(describeTestExtension({ id: "network-b", name: "Network B", provides: "private-network" })),
    ]);
    manager = composeExtensions({
      dataDir: root, platform: TEST_PLATFORM, isDesktopNode: true,
      catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem }, fetch: web.fetch,
      privateNetwork: () => ({ callerSocketPath: "/data/private-network/caller.sock", nodePort: 29695, host: async () => null as never, deviceRemoved: async () => undefined,
        phoneAdded: async () => undefined, connectedPhones: async () => [] }),
      readUserDesktop: async () => null,
    });
    await expect(manager.enabledProvider("private-network")).resolves.toBeNull();
    await installed("network-a");
    await installed("hello");
    await expect(manager.enabledProvider("private-network")).resolves.toBe("network-a");
    await expect(manager.callAction("network-a", "privateNetwork", { json: null, bytes: null }))
      .resolves.toMatchObject({ callerSocketPath: "/data/private-network/caller.sock", nodePort: 29695 });
    await expect(manager.callAction("hello", "privateNetwork", { json: null, bytes: null })).resolves.toBeNull();
    // A second provider installs but stays off, and cannot be turned on while the first is on.
    await installed("network-b");
    expect(await itemOf("network-b")).toMatchObject({ state: "installed", enabled: false });
    await expect(manager.setEnabled("network-b", true)).rejects.toMatchObject({ code: "EXTENSION_ROLE_TAKEN" });
    await manager.setEnabled("network-a", false);
    await expect(manager.enabledProvider("private-network")).resolves.toBeNull();
    await expect(manager.setEnabled("network-b", true)).resolves.toMatchObject({ enabled: true });
    await expect(manager.enabledProvider("private-network")).resolves.toBe("network-b");
    // autobyteus-834: off is still installed, unlike absent.
    await manager.setEnabled("network-b", false);
    await expect(manager.installedProvider("private-network")).resolves.not.toBeNull();
    await expect(manager.installedProvider("shared-file-system")).resolves.toBeNull();
  });

  it("autobyteus-737: each item names the role it provides, from the catalog entry before install and the package after", async () => {
    publisher.publishCatalog([
      await publisher.publishPackage(describeTestExtension()),
      await publisher.publishPackage(describeTestExtension({ id: "network-a", name: "Network A", provides: "private-network" })),
    ]);
    manager = newManager();
    const offered = (await manager.list({ refreshCatalog: true })).extensions;
    expect(offered.map(({ id, state, provides }) => ({ id, state, provides }))).toEqual([
      { id: "hello", state: "notInstalled", provides: null },
      { id: "network-a", state: "notInstalled", provides: "private-network" },
    ]);
    await installed("network-a");
    expect(await itemOf("network-a")).toMatchObject({ state: "installed", provides: "private-network", name: "Network A" });
    expect(await itemOf("hello")).toMatchObject({ provides: null });
  });
});
