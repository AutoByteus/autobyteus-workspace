/**
 * The Agent Kits over a real Extension Manager and real test packages: what the installed extensions that are on give
 * agents, who is told when that changes, and whose tool or skill wins a name.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { composeExtensions } from "../../../src/compositions/extensions-composition.js";
import {
  EXTENSION_AGENT_KITS_NOT_SET,
  ExtensionAgentKits,
  type ExtensionAgentKitChange,
} from "../../../src/extensions/agent-kits/extension-agent-kits.js";
import type { ExtensionManager } from "../../../src/extensions/services/extension-manager.js";
import {
  agentToolServerPart,
  CATALOG_URL,
  describeTestExtension,
  TEST_PLATFORM,
  TestCatalogPublisher,
  testAgentTool,
  testSkillFiles,
  TestWeb,
} from "../../fixtures/extension-packages.js";

type Steer = { calls: string[] };
const calls = (id: string): string[] => (globalThis as { __extensionTest?: Record<string, Steer> }).__extensionTest?.[id]?.calls ?? [];

const until = async (check: () => boolean | Promise<boolean>, what: string): Promise<void> => {
  const deadline = Date.now() + 5_000;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

describe("ExtensionAgentKits", () => {
  let root: string;
  let web: TestWeb;
  let publisher: TestCatalogPublisher;
  let manager: ExtensionManager;
  let kits: ExtensionAgentKits;
  let changes: ExtensionAgentKitChange[];

  const publish = async (input: Readonly<{ id: string; version?: string; tools: string[]; skills?: string[]; provides?: string }>) => {
    const version = input.version ?? "1.0.0";
    const role = input.provides ? { provides: input.provides, contractVersion: 10 } : { contractVersion: 8 };
    return publisher.publishPackage(
      describeTestExtension({ id: input.id, name: input.id, version, ...role, agentTools: input.tools.map((name) => testAgentTool(name)) }),
      {
        serverSource: agentToolServerPart(version, input.tools),
        files: Object.assign({}, ...(input.skills ?? []).map((skill) => testSkillFiles(skill, `Skill ${skill}.`, `v ${version}`))),
      },
    );
  };
  const newManager = () => composeExtensions({
    dataDir: root, platform: TEST_PLATFORM, isDesktopNode: true, runsInContainer: false,
    catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem }, fetch: web.fetch,
    readUserDesktop: async () => null,
  });
  const stateOf = async (id: string) => (await manager.list({ refreshCatalog: false })).extensions.find((item) => item.id === id);
  const install = async (id: string) => {
    await manager.install(id);
    await until(async () => (await stateOf(id))?.state === "installed", `${id} installed`);
  };
  const load = async () => {
    kits = new ExtensionAgentKits();
    changes = [];
    kits.subscribe((change) => changes.push(change));
    await kits.load(manager);
  };
  const names = (ids: string[], taken: string[] = []) => kits.toolsFor(ids, new Set(taken), "general").map((entry) => entry.tool.declaration.name);
  const folders = (ids: string[]) => kits.skillFoldersFor(ids, "general").map((folder) => `${folder.extensionId}/${folder.name}`);
  const skillPath = (id: string, skill: string) => path.join(root, "extensions", id, "package", "skills", skill);

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-agent-kits-"));
    web = new TestWeb();
    publisher = new TestCatalogPublisher(web);
    publisher.publishCatalog([
      await publish({ id: "first", tools: ["shared_tool", "first_tool"], skills: ["first-skill"] }),
      await publish({ id: "second", tools: ["second_tool", "shared_tool"], skills: ["second-skill"] }),
    ]);
    (globalThis as { __extensionTest?: unknown }).__extensionTest = {};
    manager = newManager();
    await manager.list({ refreshCatalog: true });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    kits?.release();
    await manager.stopAll();
    await fs.rm(root, { recursive: true, force: true });
  });

  it("answers no question before it is loaded, and is loaded once", async () => {
    kits = new ExtensionAgentKits();
    expect(() => kits.toolsFor(["first"], new Set(), "general")).toThrow(EXTENSION_AGENT_KITS_NOT_SET);
    expect(() => kits.skillFoldersFor(["first"], "general")).toThrow(EXTENSION_AGENT_KITS_NOT_SET);
    expect(() => kits.tool("first", "first_tool")).toThrow(EXTENSION_AGENT_KITS_NOT_SET);
    expect(() => kits.subscribe(() => undefined)).not.toThrow();
    await kits.load(manager);
    expect(() => kits.load(manager)).toThrow(/loaded once/);
  });

  it("has nothing for an extension that is not installed, and gives its tools and skills after Install", async () => {
    await load();
    expect([names(["first"]), folders(["first"])]).toEqual([[], []]);

    await install("first");

    expect(names(["first"])).toEqual(["shared_tool", "first_tool"]);
    expect(folders(["first"])).toEqual(["first/first-skill"]);
    expect(kits.tool("first", "first_tool")?.declaration.description).toBe("Says first_tool.");
    expect(kits.tool("first", "second_tool")).toBeNull();
    expect(changes.at(-1)).toEqual({ extensionId: "first", skillFolderPaths: [skillPath("first", "first-skill")] });
  });

  it("gives an application's run the kit of the computer engine only, and a person's run every ticked one", async () => {
    publisher.publishCatalog([
      await publish({ id: "first", tools: ["first_tool"], skills: ["first-skill"] }),
      await publish({ id: "computer-engine", tools: ["engine_tool"], skills: ["engine-skill"], provides: "computer-engine" }),
    ]);
    await manager.list({ refreshCatalog: true });
    await install("first");
    await install("computer-engine");
    await load();
    const ids = ["first", "computer-engine"];

    expect(kits.toolsFor(ids, new Set(), "application").map((entry) => entry.tool.declaration.name)).toEqual(["engine_tool"]);
    expect(kits.skillFoldersFor(ids, "application").map((folder) => `${folder.extensionId}/${folder.name}`)).toEqual(["computer-engine/engine-skill"]);
    expect(names(ids)).toEqual(["first_tool", "engine_tool"]);
    expect(folders(ids)).toEqual(["first/first-skill", "computer-engine/engine-skill"]);
    expect(["first", "computer-engine", "absent"].map((id) => kits.servesApplications(id))).toEqual([false, true, false]);

    // Off: it serves nobody.
    await manager.setEnabled("computer-engine", false);
    expect([kits.servesApplications("computer-engine"), kits.toolsFor(ids, new Set(), "application")]).toEqual([false, []]);
  });

  it("drops them when the extension is turned off, before its server part stops, and gives them again when it is on", async () => {
    await install("first");
    await load();
    const stoppedWhenTold: boolean[] = [];
    kits.subscribe(() => stoppedWhenTold.push(calls("first").includes("stop 1.0.0")));

    await manager.setEnabled("first", false);

    expect([names(["first"]), folders(["first"])]).toEqual([[], []]);
    expect(changes.at(-1)?.skillFolderPaths).toEqual([skillPath("first", "first-skill")]);
    expect(stoppedWhenTold).toEqual([false]);
    expect(calls("first")).toContain("stop 1.0.0");

    await manager.setEnabled("first", true);
    expect(names(["first"])).toEqual(["shared_tool", "first_tool"]);
  });

  it("tells after an update also when the kit is equal, so a skill whose text changed is read again", async () => {
    await install("first");
    await load();
    const before = kits.skillFoldersFor(["first"], "general");
    publisher.publishCatalog([await publish({ id: "first", version: "1.1.0", tools: ["shared_tool", "first_tool"], skills: ["first-skill"] })]);
    await manager.list({ refreshCatalog: true });
    changes.length = 0;

    await manager.update("first");
    await until(async () => (await stateOf("first"))?.installedVersion === "1.1.0" && (await stateOf("first"))?.state === "installed", "updated");

    expect(kits.skillFoldersFor(["first"], "general")).toEqual(before);
    expect(changes).toEqual([{ extensionId: "first", skillFolderPaths: [skillPath("first", "first-skill")] }]);
  });

  it("drops them and tells when the extension is removed", async () => {
    await install("first");
    await load();
    await manager.remove("first");
    expect([names(["first"]), folders(["first"])]).toEqual([[], []]);
    expect(changes.at(-1)?.extensionId).toBe("first");
  });

  it("has them at the node's next start, with nothing told: nothing was removed", async () => {
    await install("first");
    await manager.stopAll();
    manager = newManager();

    await load();

    expect(names(["first"])).toEqual(["shared_tool", "first_tool"]);
    expect(folders(["first"])).toEqual(["first/first-skill"]);
    expect(changes).toEqual([]);
  });

  it("gives a name to the agent's own tool first, then to the extension ticked earlier, and logs the one left out", async () => {
    await install("first");
    await install("second");
    await load();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    expect(names(["second", "first"])).toEqual(["second_tool", "shared_tool", "first_tool"]);
    expect(kits.toolsFor(["second", "first"], new Set(), "general").find((entry) => entry.tool.declaration.name === "shared_tool")?.extensionId).toBe("second");
    expect(warn.mock.calls.map(([line]) => line)).toContain(
      "EXTENSION_TOOL_NAME_TAKEN: tool shared_tool of extension first is left out: extension second has that name");

    warn.mockClear();
    expect(names(["first", "first"], ["first_tool"])).toEqual(["shared_tool"]);
    expect(warn.mock.calls.map(([line]) => line)).toEqual([
      "EXTENSION_TOOL_NAME_TAKEN: tool first_tool of extension first is left out: a tool of the agent's own has that name",
    ]);
    expect(folders(["second", "first", "second"])).toEqual(["second/second-skill", "first/first-skill"]);
  });

  it("keeps the earlier kit when a read after a change fails, so nothing is taken from a run", async () => {
    let follow!: (id: string) => Promise<void>;
    const kit = { extensionId: "first", tools: [], skillFolders: [{ name: "first-skill", path: "/skills/first-skill" }], servesApplications: false };
    const read = vi.fn(async () => kit);
    kits = new ExtensionAgentKits();
    await kits.load({
      installedIds: async () => ["first"],
      agentKitOf: read,
      onAgentKitMayHaveChanged: (listener) => { follow = async (id) => { await listener(id); }; return () => undefined; },
    });
    const listener = vi.fn();
    kits.subscribe(listener);
    read.mockRejectedValueOnce(new Error("unreadable"));

    await expect(follow("first")).rejects.toThrow("unreadable");

    expect(folders(["first"])).toEqual(["first/first-skill"]);
    expect(listener).not.toHaveBeenCalled();
    await follow("first");
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
