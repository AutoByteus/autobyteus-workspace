/**
 * Extensions still install, update and remove through the signed catalog after the shared distribution code moved out of
 * them (autobyteus-46, REQ-012, AC-010; coverage case EXT-01).
 *
 * Purpose: the signed-list fetch and check, the checked download and the package unpack are now shared with the
 * application listing (`src/distribution/`). The extension unit tests prove the manager with an in-memory web; this file
 * proves the same behavior on a built node (`dist/app.js`, a child process with its own runtime root and database) that
 * reads a dev catalog over loopback HTTPS (`AUTOBYTEUS_EXTENSIONS_CATALOG_URL` / `_PUBLIC_KEY`, the developer override):
 * - EXT-01a an unreachable and an unverifiable (another key) catalog offer nothing and refuse Install;
 * - EXT-01b a verified catalog lists the extension of this platform, and marks another platform and a newer contract
 *   as not available here;
 * - EXT-01c Install downloads, checks and installs the package, the extension runs (action, page, log);
 * - EXT-01d Update to a newer catalog version swaps the package and keeps the extension running;
 * - EXT-01e the installed extension is still there, enabled and ready after a node restart;
 * - EXT-01f a download that does not match the catalog's SHA-256, and a package with a `..` entry, install nothing and
 *   say why (the messages the page shows);
 * - EXT-01g Remove deletes the extension;
 * - EXT-01h (autobyteus-94, Linux) on a node started in a KDE session, an extension that needs GNOME is listed with what
 *   it needs and refused, one that fits installs, and one that needs something unknown asks for a newer AutoByteus;
 * - EXT-01i (autobyteus-94, Linux) signed in to another desktop and started again, an installed extension stays, can be
 *   turned off, on and removed, and its newer version that does not fit is neither offered nor installed; a node that
 *   sees no desktop says so.
 *
 * Boundary: the built server on test-owned roots, loopback only, no model, no account, no real key; values are dummy.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/extensions/extension-signed-catalog.e2e.test.ts --no-watch
 */
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  buildTestPackage,
  describeTestExtension,
  steerableServerPart,
  type TestDescription,
} from "../../fixtures/extension-packages.js";
import { SUPPORTED_CONTRACT_VERSIONS } from "../../../src/extensions/domain/extension-description.js";
import { disposeHarness, Publisher, rawArchive, Studio, type Json } from "../applications/helpers/listing-harness.js";

/** A contract this node does not know yet: one past the newest it supports (autobyteus-736 made 2 a supported one). */
const NEWER_CONTRACT_VERSION = Math.max(...SUPPORTED_CONTRACT_VERSIONS) + 1;

afterAll(disposeHarness, 60_000);

const LIST_QUERY = `query($refresh: Boolean!) { extensions(refreshCatalog: $refresh) { catalog platform
  userDesktop { name version session } extensions {
  id name state catalogVersion installedVersion update enabled ready failureMessage notAvailableReason
  requiredDesktops { name session minVersion } } } }`;

describe("extensions: install, update and remove through the signed catalog on a real node (shared distribution code)", () => {
  const publisher = new Publisher();
  const catalogKeys = generateKeyPairSync("ed25519");
  const strangerKeys = generateKeyPairSync("ed25519");
  let studio: Studio;
  let platform = "";
  /** What the node's session tells it. EXT-01i changes it and restarts the node: its user signed in elsewhere. */
  const nodeEnvironment: Record<string, string> = {
    // What the node sees of its user's desktop (autobyteus-94); another desktop than GNOME, so no program is asked.
    XDG_CURRENT_DESKTOP: "KDE",
    XDG_SESSION_TYPE: "wayland",
  };

  const publishCatalog = (entries: unknown[], signWith = catalogKeys.privateKey): void => {
    const bytes = Buffer.from(JSON.stringify({ extensions: entries }));
    publisher.files.set("/extensions-catalog.json", bytes);
    publisher.files.set("/extensions-catalog.json.sig", Buffer.from(sign(null, bytes, signWith).toString("base64")));
  };

  /** Publishes the package file and returns the catalog entry that names it. */
  const publishPackage = async (description: TestDescription, options: { sha256?: string; bytes?: Buffer } = {}): Promise<Json> => {
    const built = options.bytes
      ? { bytes: options.bytes, sha256: createHash("sha256").update(options.bytes).digest("hex") }
      : await buildTestPackage({ description, serverSource: steerableServerPart(description.version) });
    const fileName = `${description.id}-${description.version}.tar.gz`;
    publisher.files.set(`/${fileName}`, built.bytes);
    return { ...description, packageUrl: `${publisher.url}/${fileName}`, sha256: options.sha256 ?? built.sha256 };
  };

  const list = async (refresh = true): Promise<{ catalog: string; platform: string; userDesktop: Json | null; extensions: Json[] }> => {
    const result = await studio.graphql(LIST_QUERY, { refresh });
    if (result.errors?.length) throw new Error(result.errors.map((entry) => entry.message).join(" | "));
    return result.data!.extensions;
  };
  const itemOf = async (id: string, refresh = false): Promise<Json | undefined> => (await list(refresh)).extensions.find((entry) => entry.id === id);

  /** The page polls the list while an install or update runs: the same here, until the item settles. */
  const settled = async (id: string): Promise<Json> => {
    const deadline = Date.now() + 90_000;
    for (;;) {
      const item = await itemOf(id);
      if (item && item.state !== "installing" && item.state !== "updating" && !(item.state === "installed" && item.ready === null)) return item;
      if (Date.now() > deadline) throw new Error(`${id} did not settle: ${JSON.stringify(item)}`);
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  };

  const mutation = (name: "installExtension" | "updateExtension" | "removeExtension", id: string) =>
    studio.graphql(`mutation($id: String!) { ${name}(id: $id) { id state } }`, { id });

  const callEcho = async (id: string): Promise<{ status: number; body: any }> => {
    const response = await fetch(`${studio.server.serverUrl}/rest/extensions/${id}/actions/echo`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ask: "version" }),
    });
    return { status: response.status, body: await response.json() };
  };

  beforeAll(async () => {
    await publisher.start();
    Object.assign(nodeEnvironment, {
      AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${publisher.url}/extensions-catalog.json`,
      AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalogKeys.publicKey.export({ type: "spki", format: "pem" }).toString(),
    });
    studio = await Studio.start({ label: "extensions", publisher, extraEnvironment: nodeEnvironment });
  }, 300_000);

  afterAll(async () => { await publisher.stop(); }, 60_000);

  it("EXT-01a an unreachable and an unverifiable catalog offer nothing and refuse Install", async () => {
    const unreachable = await list(true);
    platform = unreachable.platform;
    expect(platform).toMatch(/^[a-z0-9]+-[a-z0-9_]+$/);
    expect(unreachable.catalog).toBe("unreachable");
    expect(unreachable.extensions).toEqual([]);

    publishCatalog([await publishPackage(describeTestExtension({ platforms: [platform] }))], strangerKeys.privateKey);
    const unverified = await list(true);
    expect(unverified.catalog).toBe("unverified");
    expect(unverified.extensions).toEqual([]);

    const refused = await mutation("installExtension", "hello");
    expect(refused.errors?.[0]?.extensions?.code).toBe("EXTENSION_CATALOG_NOT_VERIFIED");
    expect(refused.errors?.[0]?.message).toContain("could not be verified or reached");
  }, 120_000);

  it("EXT-01b a verified catalog lists this platform's extension and marks the others as not available here", async () => {
    publishCatalog([
      await publishPackage(describeTestExtension({ platforms: [platform] })),
      await publishPackage(describeTestExtension({ id: "farther", name: "Farther", platforms: ["plan9-mips"] })),
      await publishPackage(describeTestExtension({ id: "newer", name: "Newer", platforms: [platform], contractVersion: NEWER_CONTRACT_VERSION })),
    ]);
    const view = await list(true);
    expect(view.catalog).toBe("verified");
    expect(view.extensions.map((entry) => `${entry.id}:${entry.state}:${entry.notAvailableReason ?? ""}`).sort()).toEqual([
      "farther:notAvailableHere:platform",
      "hello:notInstalled:",
      "newer:notAvailableHere:newerAutoByteus",
    ]);
    const hello = view.extensions.find((entry) => entry.id === "hello")!;
    expect(hello).toMatchObject({ name: "Hello", catalogVersion: "1.0.0", installedVersion: null });
  }, 120_000);

  it("EXT-01c Install downloads, checks and installs the package, and the extension runs", async () => {
    const started = await mutation("installExtension", "hello");
    expect(started.errors).toBeUndefined();
    expect(["installing", "installed"]).toContain(started.data!.installExtension.state);

    const item = await settled("hello");
    expect(item).toMatchObject({ state: "installed", installedVersion: "1.0.0", enabled: true, ready: true, failureMessage: null });

    const echoed = await callEcho("hello");
    expect(echoed.status).toBe(200);
    expect(echoed.body.output).toMatchObject({ version: "1.0.0", json: { ask: "version" } });

    const page = await fetch(`${studio.server.serverUrl}/rest/extensions/hello/ui/index.html`);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain("<p>page</p>");
    expect(page.headers.get("content-security-policy")).toBeTruthy();

    const log = (await studio.graphql(`query { extensionLog(id: "hello") }`)).data!.extensionLog as string[];
    expect(log.join("\n")).toContain("install: prepared 1.0.0");

    const again = await mutation("installExtension", "hello");
    expect(again.errors?.[0]?.extensions?.code).toBe("EXTENSION_ALREADY_INSTALLED");
  }, 180_000);

  it("EXT-01d Update to a newer catalog version swaps the package and the extension keeps running", async () => {
    const entries = [await publishPackage(describeTestExtension({ platforms: [platform], version: "1.0.1" }))];
    publishCatalog(entries);
    const before = await itemOf("hello", true);
    expect(before).toMatchObject({ state: "installed", installedVersion: "1.0.0", catalogVersion: "1.0.1", update: "available" });

    const started = await mutation("updateExtension", "hello");
    expect(started.errors).toBeUndefined();
    const item = await settled("hello");
    expect(item).toMatchObject({ state: "installed", installedVersion: "1.0.1", update: "none", enabled: true, ready: true });
    expect((await callEcho("hello")).body.output.version).toBe("1.0.1");

    const none = await mutation("updateExtension", "hello");
    expect(none.errors?.[0]?.extensions?.code).toBe("EXTENSION_NO_UPDATE");
  }, 180_000);

  it("EXT-01e the installed extension is still installed, enabled and ready after a node restart", async () => {
    await studio.restart();
    const item = await settled("hello");
    expect(item).toMatchObject({ state: "installed", installedVersion: "1.0.1", enabled: true, ready: true });
    expect((await callEcho("hello")).body.output.version).toBe("1.0.1");
  }, 300_000);

  it("EXT-01f a wrong checksum and a package with a .. entry install nothing and say why", async () => {
    const description = (id: string) => describeTestExtension({ id, name: id === "badsum" ? "Badsum" : "Escape", platforms: [platform] });
    const badSum = await publishPackage(description("badsum"), { sha256: "0".repeat(64) });
    const escapeDescription = description("escape");
    const escapeBytes = rawArchive([
      { name: "extension.json", content: JSON.stringify(escapeDescription) },
      { name: "server/index.mjs", content: steerableServerPart(escapeDescription.version) },
      { name: "ui/index.html", content: "<p>page</p>" },
      { name: "../escaped-extension.txt", content: "outside" },
    ]);
    const escape = await publishPackage(escapeDescription, { bytes: escapeBytes });
    publishCatalog([await publishPackage(describeTestExtension({ platforms: [platform], version: "1.0.1" })), badSum, escape]);
    expect((await list(true)).catalog).toBe("verified");

    expect((await mutation("installExtension", "badsum")).errors).toBeUndefined();
    const failedSum = await settled("badsum");
    expect(failedSum.state).toBe("failed");
    expect(failedSum.failureMessage).toBe("The download of Badsum 1.0.0 does not match the signed list of extensions (SHA-256). Nothing was installed.");

    expect((await mutation("installExtension", "escape")).errors).toBeUndefined();
    const failedEntry = await settled("escape");
    expect(failedEntry.state).toBe("failed");
    expect(failedEntry.failureMessage).toContain("The package holds an entry it may not have");

    const files = fs.readdirSync(studio.runtime.runtimeRoot, { recursive: true, withFileTypes: true });
    expect(files.filter((entry) => entry.name === "escaped-extension.txt")).toEqual([]);
    expect(fs.existsSync(path.join(studio.runtime.runtimeRoot, "..", "escaped-extension.txt"))).toBe(false);
    expect((await callEcho("badsum")).status).not.toBe(200);
    expect((await callEcho("escape")).status).not.toBe(200);
    expect((await itemOf("hello"))).toMatchObject({ state: "installed", installedVersion: "1.0.1" });
  }, 240_000);

  it("EXT-01g Remove deletes the extension", async () => {
    const removed = await mutation("removeExtension", "hello");
    expect(removed.errors).toBeUndefined();
    expect(await itemOf("hello", true)).toMatchObject({ state: "notInstalled", installedVersion: null });
    expect((await callEcho("hello")).status).not.toBe(200);
    const again = await mutation("removeExtension", "hello");
    expect(again.errors?.[0]?.extensions?.code).toBe("EXTENSION_NOT_INSTALLED");
  }, 120_000);

  it.skipIf(process.platform !== "linux")("EXT-01h an extension that needs another desktop is listed with what it needs and refused", async () => {
    const desk = (id: string, name: string, requires: unknown) =>
      publishPackage(describeTestExtension({ id, name, platforms: [platform], contractVersion: 8, requires }));
    const gnome = { name: "GNOME", session: "wayland", minVersion: "48" };
    publishCatalog([
      await desk("gnome-desk", "Gnome Desk", { desktop: [gnome] }),
      await desk("kde-desk", "Kde Desk", { desktop: [{ name: "KDE" }] }),
      await desk("later-desk", "Later Desk", { memoryGb: 8 }),
    ]);

    const view = await list(true);
    expect(view.userDesktop).toEqual({ name: "KDE", version: null, session: "wayland" });
    const desks = view.extensions.filter((entry) => String(entry.id).endsWith("-desk")); // EXT-01f's failed installs stay listed
    expect(desks.map((entry) => `${entry.id}:${entry.state}:${entry.notAvailableReason ?? ""}`).sort()).toEqual([
      "gnome-desk:notAvailableHere:desktop",
      "kde-desk:notInstalled:",
      "later-desk:notAvailableHere:newerAutoByteus",
    ]);
    expect(view.extensions.find((entry) => entry.id === "gnome-desk")!.requiredDesktops).toEqual([gnome]);

    const refused = await mutation("installExtension", "gnome-desk");
    expect(refused.errors?.[0]?.extensions?.code).toBe("EXTENSION_NOT_AVAILABLE");
    expect(refused.errors?.[0]?.message)
      .toBe("Gnome Desk works on GNOME 48 or newer with Wayland. This computer runs KDE with Wayland.");

    expect((await mutation("installExtension", "kde-desk")).errors).toBeUndefined();
    expect(await settled("kde-desk")).toMatchObject({
      state: "installed", ready: true, failureMessage: null, requiredDesktops: [{ name: "KDE", session: null, minVersion: null }],
    });
  }, 180_000);

  it.skipIf(process.platform !== "linux")("EXT-01i signed in to another desktop, an installed extension stays and what does not fit is not offered", async () => {
    const here = (await list(false)).platform;
    const kde = { desktop: [{ name: "KDE" }] };
    const desk = (id: string, name: string, version: string, requires?: unknown) =>
      publishPackage(describeTestExtension({ id, name, version, platforms: [here], contractVersion: 8, ...(requires ? { requires } : {}) }));
    // Installed in a KDE session: one says what it needs, one was released before extensions could say it.
    const desks = [{ id: "held-desk", name: "Held Desk" }, { id: "older-desk", name: "Older Desk" }];
    publishCatalog([await desk("held-desk", "Held Desk", "1.0.0", kde), await desk("older-desk", "Older Desk", "1.0.0")]);
    await list(true);
    for (const { id } of desks) {
      expect((await mutation("installExtension", id)).errors).toBeUndefined();
      expect(await settled(id)).toMatchObject({ state: "installed", ready: true });
    }
    // Their newer versions need KDE; where that fits, both are offered.
    publishCatalog([await desk("held-desk", "Held Desk", "1.1.0", kde), await desk("older-desk", "Older Desk", "1.1.0", kde)]);
    await list(true);
    for (const { id } of desks) expect(await itemOf(id)).toMatchObject({ update: "available" });

    Object.assign(nodeEnvironment, { XDG_CURRENT_DESKTOP: "XFCE", XDG_SESSION_TYPE: "x11" });
    await studio.restart();
    expect((await list(true)).userDesktop).toEqual({ name: "XFCE", version: null, session: "x11" });
    const elsewhere = " works on KDE. This computer runs XFCE with X11.";
    for (const { id, name } of desks) {
      expect(await settled(id)).toMatchObject({
        state: "installed", installedVersion: "1.0.0", enabled: true, ready: true, update: "none", notAvailableReason: null,
      });
      expect((await callEcho(id)).body.output.version).toBe("1.0.0");
      const update = await mutation("updateExtension", id);
      expect(update.errors?.[0]?.extensions?.code).toBe("EXTENSION_NOT_AVAILABLE");
      expect(update.errors?.[0]?.message).toBe(`${name}${elsewhere}`);
    }

    const turn = (id: string, enabled: boolean) =>
      studio.graphql(`mutation($id: String!, $enabled: Boolean!) { setExtensionEnabled(id: $id, enabled: $enabled) { id } }`, { id, enabled });
    expect((await turn("held-desk", false)).errors).toBeUndefined();
    expect(await itemOf("held-desk")).toMatchObject({ state: "installed", enabled: false });
    expect((await callEcho("held-desk")).status).not.toBe(200);
    expect((await turn("held-desk", true)).errors).toBeUndefined();
    expect(await settled("held-desk")).toMatchObject({ state: "installed", enabled: true, ready: true });

    expect((await mutation("removeExtension", "held-desk")).errors).toBeUndefined();
    expect(await itemOf("held-desk", true)).toMatchObject({ state: "notAvailableHere", notAvailableReason: "desktop", installedVersion: null });
    expect((await mutation("installExtension", "held-desk")).errors?.[0]?.message).toBe(`Held Desk${elsewhere}`);

    // Started where no desktop is named, such as a node on a server.
    delete nodeEnvironment.XDG_CURRENT_DESKTOP;
    delete nodeEnvironment.XDG_SESSION_TYPE;
    await studio.restart();
    expect((await list(true)).userDesktop).toBeNull();
    expect((await mutation("installExtension", "held-desk")).errors?.[0]?.message)
      .toBe("Held Desk works on KDE. AutoByteus does not see a desktop here.");
    expect(await settled("older-desk")).toMatchObject({ state: "installed", installedVersion: "1.0.0", ready: true, update: "none" });
    expect((await mutation("removeExtension", "older-desk")).errors).toBeUndefined();
    expect(await itemOf("older-desk", true)).toMatchObject({ state: "notAvailableHere", notAvailableReason: "desktop" });
  }, 600_000);
});
