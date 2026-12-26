/**
 * autobyteus-834, contract 5: the `shared-file-system` role in a real Extension Manager with a real package. What the
 * part gets (`ctx.ownNodes` bound to its id, `ctx.shortDir`), what it must export (`fromOwnNode`), the calls of its part
 * on an own node (with the same gate as an action), and the two status fields.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { composeExtensions } from "../../../src/compositions/extensions-composition.js";
import type { ExtensionItem } from "../../../src/extensions/domain/extension-item.js";
import type { OwnNodesContext } from "../../../src/extensions/server-parts/server-part-host.js";
import type { ExtensionManager } from "../../../src/extensions/services/extension-manager.js";
import { CATALOG_URL, describeTestExtension, TEST_PLATFORM, TestCatalogPublisher, TestWeb } from "../../fixtures/extension-packages.js";

const FROM = { nodeId: "node-b", name: "Studio B" };

const part = (fromOwnNode: string): string => `
export default {
  async install() {},
  async start() {},
  async status(ctx) {
    return { ready: true, message: "Sharing.",
      messageTranslations: { "zh-CN": "正在共享。", "xx": 7 },
      turnOffWarning: { text: "{node} stops sharing.", translations: { "zh-CN": "{node} 停止共享。" } } };
  },
  async stop() {},
  actions: {
    async nodes(ctx) { return ctx.ownNodes.list(); },
    async shortDir(ctx) { return ctx.shortDir ?? null; },
    async shares() { return { shares: ["mine"] }; },
    async tell(ctx) { await ctx.sharesChanged(); return "told"; },
  },
  ${fromOwnNode}
};
`;

const FROM_OWN_NODE = `fromOwnNode: {
    async ask(ctx, from, input) { return { input, from, asked: await ctx.ownNodes.ask(from.nodeId, "back") }; },
    async open(ctx, from, input) {
      if (input === "no") return { refused: { why: "not here" } };
      if (input === "bad") return { to: { socketPath: "" } };
      return { output: { ok: from.name }, to: { socketPath: "/tmp/share.sock", firstLine: "hello" } };
    },
  },`;

const until = async (check: () => Promise<boolean>): Promise<void> => {
  const deadline = Date.now() + 5_000;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error("timed out");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

describe("the shared-file-system role (contract 5)", () => {
  let root: string;
  let web: TestWeb;
  let publisher: TestCatalogPublisher;
  let manager: ExtensionManager;
  const calls: string[] = [];
  const told: unknown[] = [];
  let failToTake = false;

  const ownNodes = (id: string): OwnNodesContext => ({
    list: async () => { calls.push(`list by ${id}`); return [FROM]; },
    ask: async (nodeId, input) => { calls.push(`ask by ${id}`); return { ok: true, output: [nodeId, input] }; },
    open: async () => ({ ok: false, reason: "unreachable" }),
  });
  const description = describeTestExtension({ id: "share", name: "Shared", contractVersion: 5, provides: "shared-file-system" });
  const publish = async (fromOwnNode: string): Promise<void> => {
    publisher.publishCatalog([await publisher.publishPackage(description, { serverSource: part(fromOwnNode) })]);
    await manager.list({ refreshCatalog: true });
  };
  const item = async (): Promise<ExtensionItem | undefined> =>
    (await manager.list({ refreshCatalog: false })).extensions.find((entry) => entry.id === "share");
  const install = async (): Promise<void> => {
    await manager.install("share");
    await until(async () => ["installed", "failed"].includes((await item())?.state ?? ""));
    await until(async () => (await item())?.starting === false);
  };

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-extensions-own-nodes-"));
    web = new TestWeb();
    publisher = new TestCatalogPublisher(web);
    calls.length = 0;
    told.length = 0;
    failToTake = false;
    manager = composeExtensions({
      dataDir: root, platform: TEST_PLATFORM, isDesktopNode: true, runsInContainer: false,
      catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem }, fetch: web.fetch, ownNodes,
      sharesChanged: async (read) => {
        if (failToTake) throw new Error("not now");
        told.push(await read());
      },
      readUserDesktop: async () => null,
    });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await manager.stopAll();
    await fs.rm(root, { recursive: true, force: true });
  });

  it("gives the part its own nodes and a short folder, and passes the two status fields on", async () => {
    await publish(FROM_OWN_NODE);
    await install();

    expect(await manager.callAction("share", "nodes", { json: null, bytes: null })).toEqual([FROM]);
    expect(await manager.callAction("share", "shortDir", { json: null, bytes: null })).toEqual(expect.any(String));
    expect(calls).toContain("list by share");
    expect(await item()).toMatchObject({
      state: "installed", provides: "shared-file-system", message: "Sharing.", messageTranslations: { "zh-CN": "正在共享。" },
      turnOffWarning: { text: "{node} stops sharing.", translations: { "zh-CN": "{node} 停止共享。" } },
    });
  });

  it("answers a question and a stream of an own node, and not while it is off", async () => {
    await publish(FROM_OWN_NODE);
    await install();

    await expect(manager.calls.usable("share")).resolves.toBeUndefined();
    await expect(manager.calls.askFromOwnNode("share", FROM, "who")).resolves
      .toEqual({ input: "who", from: FROM, asked: { ok: true, output: ["node-b", "back"] } });
    await expect(manager.calls.openFromOwnNode("share", FROM, "yes")).resolves
      .toEqual({ output: { ok: "Studio B" }, to: { socketPath: "/tmp/share.sock", firstLine: "hello" } });
    await expect(manager.calls.openFromOwnNode("share", FROM, "no")).resolves.toEqual({ refused: { why: "not here" } });
    await expect(manager.calls.openFromOwnNode("share", FROM, "bad")).rejects.toMatchObject({ code: "ACTION_FAILED" });

    await manager.setEnabled("share", false);
    await expect(manager.calls.usable("share")).rejects.toMatchObject({ code: "EXTENSION_OFF" });
    await expect(manager.calls.askFromOwnNode("share", FROM, "who")).rejects.toMatchObject({ code: "EXTENSION_OFF" });
    await expect(manager.calls.askFromOwnNode("absent", FROM, "who")).rejects.toMatchObject({ code: "EXTENSION_NOT_INSTALLED" });
  });

  it("takes the part's `shares` answer when it says they changed, and never fails the part", async () => {
    await publish(FROM_OWN_NODE);
    await install();
    told.length = 0;

    expect(await manager.callAction("share", "tell", { json: null, bytes: null })).toBe("told");
    expect(told).toEqual([{ shares: ["mine"] }]);
    failToTake = true;
    expect(await manager.callAction("share", "tell", { json: null, bytes: null })).toBe("told");
    expect(told).toHaveLength(1);
  });

  it("does not load a part of the role without `fromOwnNode`", async () => {
    await publish("");
    await manager.install("share").catch(() => null);
    await until(async () => (await item())?.state === "failed");
    expect((await item())?.failureMessage).toContain("fromOwnNode");
  });

  it("takes no calls from other nodes for an extension of another role", async () => {
    publisher.publishCatalog([await publisher.publishPackage(describeTestExtension())]);
    await manager.list({ refreshCatalog: true });
    await manager.install("hello");
    await until(async () =>
      (await manager.list({ refreshCatalog: false })).extensions.some((entry) => entry.id === "hello" && entry.state === "installed" && !entry.starting));

    await expect(manager.calls.askFromOwnNode("hello", FROM, "who")).rejects.toMatchObject({ code: "EXTENSION_NOT_INSTALLED" });
  });
});
