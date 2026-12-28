import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { create } from "tar";
import { compareReleaseVersions } from "../../../src/distribution/release-version.js";
import { SignedList } from "../../../src/distribution/signed-list.js";
import { readExtensionCatalogSource, EXTENSIONS_CATALOG_PUBLIC_KEY_PEM, EXTENSIONS_CATALOG_URL } from "../../../src/extensions/catalog/extension-catalog-source.js";
import {
  describesSameExtension,
  readExtensionCatalogEntry,
  readExtensionDescription,
} from "../../../src/extensions/domain/extension-description.js";
import { ExtensionPackageInstaller, withLeftover } from "../../../src/extensions/packages/extension-package-installer.js";
import { ServerPartHost } from "../../../src/extensions/server-parts/server-part-host.js";
import { EXTENSION_LOG_MAX_BYTES, ExtensionLog } from "../../../src/extensions/storage/extension-log.js";
import { ExtensionStateStore } from "../../../src/extensions/storage/extension-state-store.js";
import {
  CATALOG_URL,
  describeTestExtension,
  TestCatalogPublisher,
  TestWeb,
} from "../../fixtures/extension-packages.js";

/** The Extensions' signed list as the node composes it (`composeExtensions`). */
const extensionCatalog = (source: { url: string; publicKeyPem: string }, fetchUrl: typeof fetch) =>
  new SignedList({ ...source, listField: "extensions", readEntry: readExtensionCatalogEntry, logName: "EXTENSIONS_CATALOG" }, fetchUrl);

let root: string;
beforeEach(async () => { root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-extension-parts-")); });
afterEach(async () => { vi.restoreAllMocks(); await fs.rm(root, { recursive: true, force: true }); });

describe("extension description (contract §1, §3)", () => {
  it("reads the fields it uses, ignores the rest, keeps valid translations", () => {
    const description = readExtensionDescription({
      ...describeTestExtension(), icon: "ignored.png", translations: { "zh-CN": { name: "你好", description: "说你好" }, bad: { name: 1 } },
    });
    expect(description).toEqual({ ...describeTestExtension(), translations: { "zh-CN": { name: "你好", description: "说你好" } }, provides: null,
      networkKind: null, needsHostNetwork: false, ownerRun: false, needsThisComputer: false, agentTools: [], requires: null });
    // autobyteus-661: the optional role; an unknown one reads as none.
    expect(readExtensionDescription({ ...describeTestExtension(), provides: "private-network" }).provides).toBe("private-network");
    expect(readExtensionDescription({ ...describeTestExtension(), provides: "vpn" }).provides).toBeNull();
    expect(() => readExtensionDescription({ ...describeTestExtension(), id: "Hello World" })).toThrow(/id/);
    expect(() => readExtensionDescription({ ...describeTestExtension(), version: "1.0" })).toThrow(/version/);
    expect(() => readExtensionDescription({ ...describeTestExtension(), offeredOn: "phone" })).toThrow(/offeredOn/);
    expect(() => readExtensionCatalogEntry({ ...describeTestExtension(), packageUrl: "file:///x", sha256: "0".repeat(64) })).toThrow(/packageUrl/);
  });

  it("compares package and entry without packageUrl and sha256, translations included", () => {
    const entry = readExtensionCatalogEntry({ ...describeTestExtension(), packageUrl: "https://x/p.tar.gz", sha256: "a".repeat(64) });
    expect(describesSameExtension(readExtensionDescription(describeTestExtension()), entry)).toBe(true);
    expect(describesSameExtension(readExtensionDescription({ ...describeTestExtension(), translations: { "zh-CN": { name: "x", description: "y" } } }), entry)).toBe(false);
    expect(describesSameExtension(readExtensionDescription({ ...describeTestExtension(), provides: "private-network" }), entry)).toBe(false);
    expect(compareReleaseVersions("1.10.0", "1.9.9")).toBeGreaterThan(0);
    expect(compareReleaseVersions("1.0.0", "1.0.0")).toBe(0);
  });

  it("uses the built-in catalog URL unless a developer's catalog is set", () => {
    expect(readExtensionCatalogSource({}).url).toBe(EXTENSIONS_CATALOG_URL);
    expect(EXTENSIONS_CATALOG_URL).toBe("https://github.com/AutoByteus/autobyteus-extensions/releases/download/catalog/extensions-catalog.json");
    expect(readExtensionCatalogSource({ AUTOBYTEUS_EXTENSIONS_CATALOG_URL: "https://dev/c.json", AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: "PEM" }))
      .toEqual({ url: "https://dev/c.json", publicKeyPem: "PEM" });
  });
});

describe("The extensions' signed catalog (contract §3; AR-002 fetch policy)", () => {
  it("verifies the real published catalog with the built-in key (autobyteus-657), offline", async () => {
    // The `catalog` release's two assets as published on 2026-11-26: the built-in key is the signing key's public half.
    const published = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../fixtures/published-extensions-catalog");
    const files = new Map([
      [EXTENSIONS_CATALOG_URL, await fs.readFile(path.join(published, "extensions-catalog.json"))],
      [`${EXTENSIONS_CATALOG_URL}.sig`, await fs.readFile(path.join(published, "extensions-catalog.json.sig"))],
    ]);
    const offline: typeof fetch = async (input) => {
      const body = files.get(String(input));
      return body ? new Response(new Uint8Array(body)) : new Response("not found", { status: 404 });
    };
    const catalog = extensionCatalog(readExtensionCatalogSource({}), offline);
    const fetched = await catalog.fetch();
    expect(readExtensionCatalogSource({}).publicKeyPem).toBe(EXTENSIONS_CATALOG_PUBLIC_KEY_PEM);
    expect(fetched.status).toBe("verified");
    expect(fetched.entries).toEqual([expect.objectContaining({
      id: "voice-input", version: "1.0.0", offeredOn: "desktop-node",
      packageUrl: "https://github.com/AutoByteus/autobyteus-extensions/releases/download/voice-input-v1.0.0/voice-input-1.0.0.tar.gz",
      sha256: "57e0a541be18f3af12b0b18c177dfe98f29b63952dfed5dcef8903670a8caf8d",
    })]);

    // One byte more and it no longer verifies.
    files.set(EXTENSIONS_CATALOG_URL, Buffer.concat([files.get(EXTENSIONS_CATALOG_URL)!, Buffer.from(" ")]));
    expect((await catalog.fetch()).status).toBe("unverified");
  });

  it("verifies the exact bytes, skips unreadable entries, and keeps the last verified copy", async () => {
    const web = new TestWeb();
    const publisher = new TestCatalogPublisher(web);
    publisher.publishCatalog([
      await publisher.publishPackage(describeTestExtension()),
      { id: "broken" },
    ]);
    const catalog = extensionCatalog({ url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem }, web.fetch);
    expect(catalog.current()).toEqual({ status: "unreachable", entries: [] });
    expect((await catalog.fetch()).entries.map((entry) => entry.id)).toEqual(["hello"]);

    web.files.set(CATALOG_URL, Buffer.concat([web.files.get(CATALOG_URL)!, Buffer.from(" ")]));
    expect(await catalog.fetch()).toMatchObject({ status: "unverified", entries: [expect.objectContaining({ id: "hello" })] });
    web.unreachable = true;
    expect(await catalog.fetch()).toMatchObject({ status: "unreachable", entries: [expect.objectContaining({ id: "hello" })] });
  });

  it("shares one request between fetches at the same time, and never verifies without a public key", async () => {
    const web = new TestWeb();
    const publisher = new TestCatalogPublisher(web);
    publisher.publishCatalog([]);
    const catalog = extensionCatalog({ url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem }, web.fetch);
    await Promise.all([catalog.fetch(), catalog.fetch(), catalog.fetch()]);
    expect(web.requested).toEqual([CATALOG_URL, `${CATALOG_URL}.sig`]);
    const keyless = extensionCatalog({ url: CATALOG_URL, publicKeyPem: "" }, web.fetch);
    expect((await keyless.fetch()).status).toBe("unverified");
  });

  it("answers unreachable when the fetch takes longer than 10 s", async () => {
    const hanging: typeof fetch = (_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
    });
    const original = AbortSignal.timeout;
    AbortSignal.timeout = () => original.call(AbortSignal, 20);
    try {
      const catalog = extensionCatalog({ url: CATALOG_URL, publicKeyPem: "" }, hanging);
      expect((await catalog.fetch()).status).toBe("unreachable");
    } finally {
      AbortSignal.timeout = original;
    }
  });
});

describe("ExtensionPackageInstaller (contract §2, §3)", () => {
  const archiveOf = async (files: Record<string, string>, extra: (dir: string) => Promise<string[]> = async () => []) => {
    const dir = await fs.mkdtemp(path.join(root, "src-"));
    for (const [name, text] of Object.entries(files)) {
      await fs.mkdir(path.dirname(path.join(dir, name)), { recursive: true });
      await fs.writeFile(path.join(dir, name), text);
    }
    const names = [...Object.keys(files), ...await extra(dir)];
    const file = path.join(root, `${path.basename(dir)}.tar.gz`);
    await create({ gzip: true, file, cwd: dir, portable: true }, names);
    return fs.readFile(file);
  };

  it("refuses a link entry, and a package without its server part", async () => {
    const web = new TestWeb();
    const publisher = new TestCatalogPublisher(web);
    const installer = new ExtensionPackageInstaller(web.fetch);
    const description = describeTestExtension();
    const files = { "extension.json": JSON.stringify(description), "server/index.mjs": "export default {}", "ui/index.html": "<p>" };

    const withLink = await archiveOf(files, async (dir) => { await fs.symlink("/etc/passwd", path.join(dir, "ui", "secret")); return ["ui/secret"]; });
    const entry = { ...(await publisher.publishPackage(description)), translations: null, provides: null, networkKind: null, needsHostNetwork: false, ownerRun: false, needsThisComputer: false, agentTools: [], requires: null };
    web.files.set(entry.packageUrl, withLink);
    const sha256 = (await import("node:crypto")).createHash("sha256").update(withLink).digest("hex");
    await expect(installer.stage({ ...entry, sha256 }, path.join(root, "staged"))).rejects.toThrow(/entry it may not have: ui\/secret/);

    const noServer = await archiveOf({ "extension.json": JSON.stringify(description), "ui/index.html": "<p>" });
    web.files.set(entry.packageUrl, noServer);
    const sha = (await import("node:crypto")).createHash("sha256").update(noServer).digest("hex");
    await expect(installer.stage({ ...entry, sha256: sha }, path.join(root, "staged"))).rejects.toThrow(/has no server\/index\.mjs/);
  });

  it("swaps a staged package in place of the installed one", async () => {
    const installer = new ExtensionPackageInstaller(new TestWeb().fetch);
    const staged = path.join(root, "x", "package.new");
    const installed = path.join(root, "x", "package");
    await fs.mkdir(staged, { recursive: true });
    await fs.mkdir(installed, { recursive: true });
    await fs.writeFile(path.join(staged, "v"), "new");
    await fs.writeFile(path.join(installed, "v"), "old");
    expect(await installer.swapIn(staged, installed)).toEqual({ leftover: null });
    expect(await fs.readFile(path.join(installed, "v"), "utf8")).toBe("new");
    expect(await fs.readdir(path.join(root, "x"))).toEqual(["package"]);
  });

  describe("autobyteus-808 SR-025 (AR27-006): a publish that goes wrong", () => {
    const installer = new ExtensionPackageInstaller(new TestWeb().fetch);
    const folder = () => path.join(root, "x");
    const staged = () => path.join(folder(), "package.new");
    const installed = () => path.join(folder(), "package");
    const prepared = async () => {
      for (const [dir, text] of [[staged(), "new"], [installed(), "old"]] as const) {
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(path.join(dir, "v"), text);
      }
    };
    /** fs.rename (or fs.rm), refused for the calls `refuse` picks; every other call is the real one. */
    const refusing = <K extends "rename" | "rm">(name: K, refuse: (...args: string[]) => string | null) => {
      const real = fs[name].bind(fs) as (...args: unknown[]) => Promise<void>;
      return vi.spyOn(fs, name).mockImplementation((async (...args: unknown[]) => {
        const reason = refuse(...args.map(String));
        if (reason) throw Object.assign(new Error(reason), { code: reason.split(":")[0] });
        return real(...args);
      }) as never);
    };

    it("the publish is refused: the earlier package is put back, and the publish's error thrown", async () => {
      await prepared();
      refusing("rename", (from) => (from === staged() ? "EPERM: operation not permitted, rename package.new" : null));
      await expect(installer.swapIn(staged(), installed())).rejects.toThrow("EPERM: operation not permitted, rename package.new");
      expect(await fs.readFile(path.join(installed(), "v"), "utf8")).toBe("old");
      expect((await fs.readdir(folder())).sort()).toEqual(["package", "package.new"]);
    });

    it("the publish and putting the earlier package back are both refused: one error names both", async () => {
      await prepared();
      refusing("rename", (from) => (from === staged() ? "EPERM: publish refused" : from.endsWith("package.old") ? "EACCES: restore refused" : null));
      await expect(installer.swapIn(staged(), installed())).rejects.toThrow(
        "EPERM: publish refused; the earlier package could not be put back either: EACCES: restore refused");
      expect((await fs.readdir(folder())).sort()).toEqual(["package.new", "package.old"]);
    });

    it("only the earlier package's folder cannot be deleted: the swap succeeded, its reason is the leftover", async () => {
      await prepared();
      let removals = 0;
      refusing("rm", (target) => (target.endsWith("package.old") && ++removals === 2 ? "EBUSY: resource busy, rmdir package.old" : null));
      const swap = await installer.swapIn(staged(), installed());
      expect(swap).toEqual({ leftover: "EBUSY: resource busy, rmdir package.old" });
      expect(await fs.readFile(path.join(installed(), "v"), "utf8")).toBe("new");
      expect(withLeftover("update: hello 1.1.0 installed", swap)).toBe(
        "update: hello 1.1.0 installed; the earlier package's folder could not be deleted: EBUSY: resource busy, rmdir package.old");
      expect(withLeftover("update: hello 1.1.0 installed", { leftover: null })).toBe("update: hello 1.1.0 installed");
      // The next swap deletes the leftover first.
      vi.restoreAllMocks();
      await fs.mkdir(staged(), { recursive: true });
      expect(await installer.swapIn(staged(), installed())).toEqual({ leftover: null });
      expect(await fs.readdir(folder())).toEqual(["package"]);
    });
  });
});

describe("ServerPartHost (contract §4)", () => {
  const writePart = async (dir: string, source: string) => {
    await fs.mkdir(path.join(dir, "server"), { recursive: true });
    await fs.writeFile(path.join(dir, "server", "index.mjs"), source);
  };

  it("refuses a module without the contract's shape, and wraps what an extension throws", async () => {
    const host = new ServerPartHost({ platform: "p", log: () => undefined });
    await writePart(path.join(root, "a"), "export default { install() {}, stop() {}, actions: {} };");
    await expect(host.load("a", path.join(root, "a"), path.join(root, "a-data"))).rejects.toThrow(/status/);
    await writePart(path.join(root, "b"), "export default { install() {}, status() { throw 'plain'; }, stop() {}, actions: {} };");
    const part = await host.load("b", path.join(root, "b"), path.join(root, "b-data"));
    await expect(part.status()).rejects.toThrow("plain");
    await writePart(path.join(root, "c"), "throw new Error('syntax-ish');");
    await expect(host.load("c", path.join(root, "c"), path.join(root, "c-data"))).rejects.toThrow(/could not be loaded: syntax-ish/);
  });

  it("does not load a part that lacks the handler of a declared tool, and names the tool", async () => {
    const host = new ServerPartHost({ platform: "p", log: () => undefined });
    const declared = ["say", "shout"].map((name) => ({ name, description: `Does ${name}.`, inputSchema: { type: "object", properties: {} } }));
    const description = readExtensionDescription({ ...describeTestExtension(), contractVersion: 8, agentTools: declared });
    const load = async (id: string, handlers: string) => {
      await writePart(path.join(root, id), `export default { install() {}, status() {}, stop() {}, actions: {}, agentTools: { ${handlers} } };`);
      return host.load(id, path.join(root, id), path.join(root, `${id}-data`), description);
    };
    await expect(load("one", "say() {}")).rejects.toThrow(/does not export what an extension needs: agentTools\.shout$/);
    await expect(load("both", "say() {}, shout() {}")).resolves.toBeDefined();
  });

  it("imports each load anew, so Remove + Install of the same version gets fresh module state", async () => {
    const host = new ServerPartHost({ platform: "p", log: () => undefined });
    await writePart(path.join(root, "d"), "let n = 0; export default { install() {}, async status() { return { ready: true, message: String(++n) }; }, stop() {}, actions: {} };");
    const first = await host.load("d", path.join(root, "d"), path.join(root, "d-data"));
    expect((await first.status()).message).toBe("1");
    expect((await first.status()).message).toBe("2");
    const second = await host.load("d", path.join(root, "d"), path.join(root, "d-data"));
    expect((await second.status()).message).toBe("1");
  });

  it("T-4 CR-001: a stop right after a start reaches the module after it; ctx.dir is ready when the part loads", async () => {
    const host = new ServerPartHost({ platform: "p", log: () => undefined });
    await writePart(path.join(root, "f"), [
      "const calls = [];",
      "export default { install() {}, async status() { return { ready: true, message: calls.join(',') }; },",
      "  async start(ctx) { calls.push('start'); }, async stop(ctx) { calls.push('stop'); }, actions: {} };",
    ].join("\n"));
    const part = await host.load("f", path.join(root, "f"), path.join(root, "f-data"));
    await expect(fs.access(path.join(root, "f-data"))).resolves.toBeUndefined();
    // Turned off (or removed) while it is starting: the module sees start, then stop, never the other order.
    const starting = part.start();
    const stopping = part.stop();
    await Promise.all([starting, stopping]);
    expect((await part.status()).message).toBe("start,stop");
  });

  it("autobyteus-945: ctx.privateNetwork gives this computer's facts, and takes devices under the extension's own id", async () => {
    const told: string[][] = [];
    const facts = { name: "Home Mac", runsInContainer: false, inWindowsApp: false, localNetwork: { id: "net-1", address: "192.168.1.20" } };
    const host = new ServerPartHost({ platform: "p", log: () => undefined, privateNetwork: () => ({ callerSocketPath: "/tmp/x.sock", nodePort: 8000,
      host: async () => facts,
      deviceRemoved: async (provider, device) => { told.push(["removed", provider, device]); },
      // autobyteus-951 (contract 9).
      phoneAdded: async (provider, device) => { told.push(["added", provider, device]); },
      connectedPhones: async (provider) => { told.push(["connected", provider]); return ["dev_2"]; } }) });
    await writePart(path.join(root, "h"), "export default { install() {}, status() { return { ready: true, message: '' }; }, stop() {}, actions: {"
      + " async look(ctx) { await ctx.privateNetwork.deviceRemoved('dev_1'); await ctx.privateNetwork.phoneAdded('dev_2');"
      + " return { connected: await ctx.privateNetwork.connectedPhones(), host: await ctx.privateNetwork.host() }; } } };");
    const part = await host.load("h", path.join(root, "h"), path.join(root, "h-data"), { provides: "private-network", networkKind: null, agentTools: [] });
    await expect(part.call("look", { json: null, bytes: null })).resolves.toEqual({ connected: ["dev_2"], host: facts });
    expect(told).toEqual([["removed", "h", "dev_1"], ["added", "h", "dev_2"], ["connected", "h"]]);
  });

  it("autobyteus-945: a status says whether the network still has to be set up and what Remove stops; anything else reads as neither", async () => {
    const host = new ServerPartHost({ platform: "p", log: () => undefined });
    await writePart(path.join(root, "s"), "let n = 0; const answers = [{ needsSetup: true, removeWarning: { text: 'The VPN ends for {node}.',"
      + " translations: { 'zh-CN': '结束。' } } }, { needsSetup: 'yes', removeWarning: 'soon' }, {}];"
      + " export default { install() {}, async status() { return { ready: false, message: 'm', ...answers[n++] }; }, stop() {}, actions: {} };");
    const part = await host.load("s", path.join(root, "s"), path.join(root, "s-data"));
    await expect(part.status()).resolves.toMatchObject({ needsSetup: true,
      removeWarning: { text: "The VPN ends for {node}.", translations: { "zh-CN": "结束。" } } });
    await expect(part.status()).resolves.toMatchObject({ needsSetup: false, removeWarning: null });
    await expect(part.status()).resolves.toMatchObject({ needsSetup: false, removeWarning: null });
  });

  it("autobyteus-736 C-1: ctx.hostNetwork only for a routed private-network provider; ctx.privateNetwork for any provider of the role", async () => {
    const vpns = [{ interface: "utun4", address: "10.77.0.2", range: "10.77.0.0/24", acceptedRanges: ["10.77.0.0/24"] }];
    let changed = 0;
    const host = new ServerPartHost({ platform: "p", log: () => undefined,
      privateNetwork: () => ({ callerSocketPath: "/tmp/x.sock", nodePort: 8000, host: async () => null as never, deviceRemoved: async () => undefined,
        phoneAdded: async () => undefined, connectedPhones: async () => [] }),
      hostNetwork: { vpns: async () => vpns, changed: () => { changed += 1; } } });
    await writePart(path.join(root, "g"), "export default { install() {}, status() { return { ready: true, message: '' }; }, stop() {}, actions: {"
      + " async look(ctx) { const vpns = ctx.hostNetwork ? await ctx.hostNetwork.vpns() : null; ctx.hostNetwork?.changed();"
      + " return { vpns, privateNetwork: ctx.privateNetwork ? ctx.privateNetwork.nodePort : null }; } } };");
    const look = async (description: Parameters<ServerPartHost["load"]>[3]) =>
      (await host.load("g", path.join(root, "g"), path.join(root, "g-data"), description)).call("look", { json: null, bytes: null });
    await expect(look({ provides: "private-network", networkKind: "routed", agentTools: [] })).resolves.toEqual({ vpns, privateNetwork: 8000 });
    expect(changed).toBe(1);
    await expect(look({ provides: "private-network", networkKind: null, agentTools: [] })).resolves.toEqual({ vpns: null, privateNetwork: 8000 });
    await expect(look({ provides: null, networkKind: null, agentTools: [] })).resolves.toEqual({ vpns: null, privateNetwork: null });
    await expect(look(null)).resolves.toEqual({ vpns: null, privateNetwork: null });
    expect(changed).toBe(1);
  });

  it("autobyteus-770 SR-007: ctx.shortDir only for the computer-engine role, and core does not create it", async () => {
    const host = new ServerPartHost({ platform: "p", log: () => undefined });
    await writePart(path.join(root, "h"), "export default { install() {}, status() { return { ready: true, message: '' }; }, stop() {}, actions: {"
      + " async look(ctx) { return ctx.shortDir ?? null; } } };");
    const short = path.join(root, "vm", "abc123");
    const look = async (description: Parameters<ServerPartHost["load"]>[3], shortDir: string | null = short) =>
      (await host.load("h", path.join(root, "h"), path.join(root, "h-data"), description, shortDir)).call("look", { json: null, bytes: null });
    await expect(look({ provides: "computer-engine", networkKind: null, agentTools: [] })).resolves.toBe(short);
    await expect(look({ provides: "private-network", networkKind: "routed", agentTools: [] })).resolves.toBeNull();
    await expect(look(null)).resolves.toBeNull();
    await expect(look({ provides: "computer-engine", networkKind: null, agentTools: [] }, null)).resolves.toBeNull();
    await expect(fs.access(short)).rejects.toThrow();
  });

  it("autobyteus-961 (contract 10): ctx.computers only for the computer-engine role, read at each call, answers handed on", async () => {
    const asked: unknown[][] = [];
    let reads = 0;
    const answer = (call: string) => async (...args: unknown[]) => { asked.push([call, ...args]); return { answered: call }; };
    // The computers are composed after the extensions, so the host asks for them when a part calls, not when it loads.
    const host = new ServerPartHost({ platform: "p", log: () => undefined, computers: () => {
      reads += 1;
      return { create: answer("create"), runIn: answer("runIn"), stop: answer("stop"), destroy: answer("destroy"), list: answer("list") };
    } });
    await writePart(path.join(root, "k"), "export default { install() {}, status() { return { ready: true, message: '' }; }, stop() {}, actions: {"
      + " async look(ctx) { const c = ctx.computers; if (!c) return null; return { calls: Object.keys(c).sort(), answers: ["
      + " await c.create('r', { name: null, sharedFolders: [], autobyteus: null }), await c.runIn('r', { computerId: 'cmp_1' }, ['ls'], 5),"
      + " await c.stop('r', { computerName: 'Books' }), await c.destroy('r', 'cmp_1'), await c.list('r')] }; } } };");
    const load = (description: Parameters<ServerPartHost["load"]>[3]) =>
      host.load("k", path.join(root, "k"), path.join(root, "k-data"), description);
    const look = async (description: Parameters<ServerPartHost["load"]>[3]) => (await load(description)).call("look", { json: null, bytes: null });

    await load({ provides: "computer-engine", networkKind: null, agentTools: [] });
    expect(reads).toBe(0);
    await expect(look({ provides: "computer-engine", networkKind: null, agentTools: [] })).resolves.toEqual({
      calls: ["create", "destroy", "list", "runIn", "stop"],
      answers: ["create", "runIn", "stop", "destroy", "list"].map((call) => ({ answered: call })),
    });
    expect(reads).toBe(5);
    expect(asked).toEqual([
      ["create", "r", { name: null, sharedFolders: [], autobyteus: null }],
      ["runIn", "r", { computerId: "cmp_1" }, ["ls"], 5],
      ["stop", "r", { computerName: "Books" }],
      ["destroy", "r", "cmp_1"],
      ["list", "r"],
    ]);
    await expect(look({ provides: "private-network", networkKind: null, agentTools: [] })).resolves.toBeNull();
    await expect(look({ provides: null, networkKind: null, agentTools: [] })).resolves.toBeNull();
    await expect(look(null)).resolves.toBeNull();
  });

  it("autobyteus-60: stop tells the part whether the extension is being removed", async () => {
    const host = new ServerPartHost({ platform: "p", log: () => undefined });
    await writePart(path.join(root, "g"), [
      "const seen = [];",
      "export default { install() {}, async status() { return { ready: true, message: JSON.stringify(seen) }; },",
      "  async stop(ctx, options) { seen.push(options); }, actions: {} };",
    ].join("\n"));
    const part = await host.load("g", path.join(root, "g"), path.join(root, "g-data"));
    await part.stop();
    await part.stop(5_000, true);
    expect(JSON.parse((await part.status()).message)).toEqual([{ removing: false }, { removing: true }]);
  });

  it("gives ctx.dir, ctx.platform and ctx.log, and refuses a status that never answers", async () => {
    const lines: string[] = [];
    const host = new ServerPartHost({ platform: "test-os-x64", log: (id, line) => lines.push(`${id}: ${line}`) });
    await writePart(path.join(root, "e"), "export default { install() {}, status() { return new Promise(() => {}); }, stop() {}, actions: { async where(ctx) { ctx.log('hi'); return { dir: ctx.dir, platform: ctx.platform }; } } };");
    const part = await host.load("e", path.join(root, "e"), path.join(root, "e-data"));
    expect(await part.call("where", { json: null, bytes: null })).toEqual({ dir: path.join(root, "e-data"), platform: "test-os-x64" });
    expect(lines).toEqual(["e: hi"]);
    await expect(fs.access(path.join(root, "e-data"))).resolves.toBeUndefined();
    const timers = await import("vitest").then(({ vi }) => vi);
    timers.useFakeTimers();
    try {
      const status = part.status();
      const outcome = expect(status).rejects.toThrow(/did not answer within 5 seconds/);
      await timers.advanceTimersByTimeAsync(5_000);
      await outcome;
    } finally {
      timers.useRealTimers();
    }
  });
});

describe("ExtensionLog and ExtensionStateStore (contract §7)", () => {
  it("cuts the log to its newer half beyond 1 MB, and drops lines once the folder is gone", async () => {
    const store = new ExtensionStateStore(root, root);
    const log = new ExtensionLog((id) => store.logFile(id));
    await fs.mkdir(store.folder("x"), { recursive: true });
    const long = "y".repeat(1000);
    for (let index = 0; index < 1100; index += 1) log.append("x", `${index} ${long}`);
    await log.idle("x");
    const { size } = await fs.stat(store.logFile("x"));
    expect(size).toBeLessThanOrEqual(EXTENSION_LOG_MAX_BYTES);
    const lines = await log.tail("x");
    expect(lines).toHaveLength(200);
    expect(lines.at(-1)).toMatch(/^\d{4}-\d{2}-\d{2}T.* 1099 y+$/);
    await fs.rm(store.folder("x"), { recursive: true });
    log.append("x", "after remove");
    await log.idle("x");
    await expect(fs.access(store.folder("x"))).rejects.toThrow();
  });

  it("autobyteus-770 SR-007: shortDir is <app data>/vm/<first 6 hex of SHA-256(id)>, one per extension", () => {
    const store = new ExtensionStateStore(path.join(root, "app", "extensions"), path.join(root, "app"));
    const hex = createHash("sha256").update("computer-engine").digest("hex").slice(0, 6);
    expect(store.shortDir("computer-engine")).toBe(path.join(root, "app", "vm", hex));
    expect(path.basename(store.shortDir("computer-engine"))).toMatch(/^[0-9a-f]{6}$/);
    expect(store.shortDir("other-engine")).not.toBe(store.shortDir("computer-engine"));
  });

  it("writes state.json atomically, one change after another", async () => {
    const store = new ExtensionStateStore(root, root);
    await Promise.all([
      store.update((states) => { states.a = { enabled: true }; }),
      store.update((states) => { states.b = { enabled: false }; }),
    ]);
    expect(JSON.parse(await fs.readFile(path.join(root, "state.json"), "utf8"))).toEqual({ a: { enabled: true }, b: { enabled: false } });
    await fs.writeFile(path.join(root, "state.json"), JSON.stringify({ a: { enabled: "yes" }, b: { enabled: true, extra: 1 } }));
    expect(await store.read()).toEqual({ b: { enabled: true } });
  });
});
