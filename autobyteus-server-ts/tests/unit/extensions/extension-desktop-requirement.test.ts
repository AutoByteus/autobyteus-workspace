/**
 * autobyteus-94: what a node does with an extension that needs a desktop — the list, Install, the Update offer and
 * Update through the real Extension Manager and a signed catalog, and one read of the desktop for requests at once.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { composeExtensions } from "../../../src/compositions/extensions-composition.js";
import type { UserDesktop } from "../../../src/extensions/domain/extension-requirements.js";
import type { ExtensionManager } from "../../../src/extensions/services/extension-manager.js";
import { userDesktopReader } from "../../../src/extensions/services/user-desktop.js";
import { CATALOG_URL, describeTestExtension, TestCatalogPublisher, TestWeb } from "../../fixtures/extension-packages.js";

const GNOME_48 = { desktop: [{ name: "GNOME", session: "wayland", minVersion: "48" }] };
const KDE: UserDesktop = { name: "KDE", version: null, session: "wayland" };
const GNOME_50: UserDesktop = { name: "GNOME", version: "50.1", session: "wayland" };
const REFUSAL = "Desk works on GNOME 48 or newer with Wayland.";

const until = async (check: () => Promise<boolean>, what: string): Promise<void> => {
  const deadline = Date.now() + 10_000;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error(`Timed out: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

describe("an extension that needs a desktop", () => {
  let root: string;
  let web: TestWeb;
  let publisher: TestCatalogPublisher;
  let manager: ExtensionManager;

  const newManager = (readUserDesktop: () => Promise<UserDesktop | null>, platform = "linux-x64") => composeExtensions({
    dataDir: root, platform, isDesktopNode: true, runsInContainer: false,
    catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem }, fetch: web.fetch, readUserDesktop,
  });
  const seeing = (userDesktop: UserDesktop | null, platform?: string) => {
    manager = newManager(async () => userDesktop, platform);
    return manager;
  };
  /** The catalog: an extension without requirements, and `desk` in the given version with what it needs. */
  const publish = async (requires: unknown, version = "1.0.0") => {
    const platforms = ["linux-x64", "darwin-arm64"];
    publisher.publishCatalog([
      await publisher.publishPackage(describeTestExtension({ platforms })),
      await publisher.publishPackage(describeTestExtension({ id: "desk", name: "Desk", platforms, version, contractVersion: 8, requires })),
    ]);
  };
  const list = (refreshCatalog = true) => manager.list({ refreshCatalog });
  const item = async (id = "desk", refreshCatalog = true) => (await list(refreshCatalog)).extensions.find((entry) => entry.id === id)!;
  const install = async () => {
    await manager.install("desk");
    await until(async () => (await item("desk", false)).state === "installed", "desk installed");
  };

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-extensions-desktop-"));
    web = new TestWeb();
    publisher = new TestCatalogPublisher(web);
    (globalThis as { __extensionTest?: unknown }).__extensionTest = {};
    await publish(GNOME_48);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await manager.stopAll();
    await fs.rm(root, { recursive: true, force: true });
  });

  it("is listed and installs where the desktop fits", async () => {
    seeing(GNOME_50);
    expect(await list()).toMatchObject({ platform: "linux-x64", userDesktop: GNOME_50 });
    expect(await item()).toMatchObject({ state: "notInstalled", notAvailableReason: null, requiredDesktops: GNOME_48.desktop });
    await install();
    expect(await item()).toMatchObject({ state: "installed", enabled: true, requiredDesktops: GNOME_48.desktop });
  });

  it.each([
    ["another desktop", KDE, "This computer runs KDE with Wayland."],
    ["an older GNOME", { ...GNOME_50, version: "46.0" }, "This computer runs GNOME 46.0 with Wayland."],
    ["no desktop", null, "AutoByteus does not see a desktop here."],
  ])("is listed without Install and refused on %s; other extensions are as before", async (_name, userDesktop, seen) => {
    seeing(userDesktop);
    expect(await list()).toMatchObject({ userDesktop });
    expect(await item()).toMatchObject({ state: "notAvailableHere", notAvailableReason: "desktop", requiredDesktops: GNOME_48.desktop });
    expect(await item("hello")).toMatchObject({ state: "notInstalled", notAvailableReason: null, requiredDesktops: [] });
    await expect(manager.install("desk")).rejects.toMatchObject({ code: "EXTENSION_NOT_AVAILABLE", message: `${REFUSAL} ${seen}` });
    expect(await item("desk", false)).toMatchObject({ state: "notAvailableHere" });
  });

  it("is as before on macOS", async () => {
    seeing(null, "darwin-arm64");
    expect(await item()).toMatchObject({ state: "notInstalled", notAvailableReason: null });
    await install();
  });

  it("asks for a newer AutoByteus when it needs something this one does not know, and offers Install when a known desktop fits", async () => {
    seeing(GNOME_50);
    await publish({ ...GNOME_48, memoryGb: 8 });
    expect(await item()).toMatchObject({ state: "notAvailableHere", notAvailableReason: "newerAutoByteus" });
    await expect(manager.install("desk")).rejects.toMatchObject({ message: "Desk 1.0.0 needs a newer AutoByteus." });
    await publish({ desktop: [...GNOME_48.desktop, { name: "KDE", plasma: 6 }] });
    expect(await item()).toMatchObject({ state: "notInstalled", requiredDesktops: GNOME_48.desktop });
  });

  it("stays installed without an Update offer when the newer version needs another desktop", async () => {
    await publish(undefined);
    seeing(KDE);
    await install();
    await publish(GNOME_48, "1.0.1");
    expect(await item()).toMatchObject({
      state: "installed", installedVersion: "1.0.0", catalogVersion: "1.0.1", update: "none", notAvailableReason: null,
      requiredDesktops: [],
    });
    await expect(manager.update("desk")).rejects.toMatchObject({
      code: "EXTENSION_NOT_AVAILABLE", message: `${REFUSAL} This computer runs KDE with Wayland.`,
    });
    await publish({ memoryGb: 8 }, "1.0.2");
    expect(await item()).toMatchObject({ state: "installed", installedVersion: "1.0.0", update: "needsNewerAutoByteus" });
  });

  it("reads GNOME's version once for every entry and request at the same time", async () => {
    let reads = 0;
    const slowGnomeShell = async () => {
      reads += 1;
      await new Promise((resolve) => setTimeout(resolve, 30));
      return "50.1";
    };
    manager = newManager(userDesktopReader("linux-x64", { XDG_CURRENT_DESKTOP: "GNOME", XDG_SESSION_TYPE: "wayland" }, slowGnomeShell));
    await Promise.all([list(), list(), list()]);
    await install();
    expect(reads).toBe(1);
  });
});
