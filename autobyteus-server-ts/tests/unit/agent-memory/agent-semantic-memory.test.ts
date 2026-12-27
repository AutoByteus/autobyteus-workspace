import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentSemanticMemory } from "../../../src/agent-memory/services/agent-semantic-memory.js";
import { memoryHomesOf } from "../../../src/agent-memory/store/memory-homes.js";

/**
 * The semantic memory owner and its folder (REQ-003, REQ-004, REQ-007, QR-001, QR-003; prompt contract §3):
 * one folder per agent definition under `semantic/` of a memory home, named by the URI-encoded definition ID, created
 * for a run of every agent (autobyteus-554) and never removed or rewritten. A run gets the folders of the home its
 * memory folder is in (autobyteus-978).
 */
let memoryDir: string;

beforeEach(async () => {
  memoryDir = path.join(await fs.mkdtemp(path.join(os.tmpdir(), "semantic-memory-")), "memory");
});
afterEach(async () => {
  await fs.rm(path.dirname(memoryDir), { recursive: true, force: true });
});

const platformHome = () => memoryHomesOf(memoryDir).platform;
/** A run of the definition, whose memory folder is in the platform's home. */
const prepare = (semanticMemory: AgentSemanticMemory, agentDefinitionId: string) =>
  semanticMemory.prepareForRun({ agentDefinitionId, memoryDir: path.join(memoryDir, "agents", "run-1") });

describe("MemoryHome semantic memory path (contract §3, QR-001)", () => {
  it.each([
    ["computer-use-operator", "computer-use-operator"],
    ["team-local-agent:marketing-team:marketing-reply-scout", "team-local-agent%3Amarketing-team%3Amarketing-reply-scout"],
    ["agent-org-owned-agent:my-org:helper", "agent-org-owned-agent%3Amy-org%3Ahelper"],
    ["app-agent__6a2f9c__brief-writer", "app-agent__6a2f9c__brief-writer"],
    ["team/with/slash", "team%2Fwith%2Fslash"],
  ])("%s → semantic/%s", (definitionId, folderName) => {
    const folder = platformHome().agentSemanticDir(definitionId);
    expect(folder).toBe(path.join(path.resolve(memoryDir), "semantic", folderName));
    expect(path.isAbsolute(folder)).toBe(true);
    expect(path.basename(folder)).not.toMatch(/[<>:"/\\|?]/);
  });

  it("is a sibling of the run folders, not inside one", () => {
    const home = platformHome();
    const folder = home.agentSemanticDir("computer-use-operator");
    for (const runRoot of [home.runRootDir("agent"), home.runRootDir("agent_team"), home.runRootDir("agent_org")]) {
      expect(folder.startsWith(`${runRoot}${path.sep}`)).toBe(false);
    }
  });

  it("refuses a blank ID or one that names no folder", () => {
    expect(() => platformHome().agentSemanticDir("  ")).toThrow("agentDefinitionId is required.");
    expect(() => platformHome().agentSemanticDir("..")).toThrow("agentDefinitionId is invalid.");
  });
});

describe("AgentSemanticMemory (every agent has one, autobyteus-554 REQ-001, REQ-010)", () => {
  const agentFolder = () => path.join(path.resolve(memoryDir), "semantic", "computer-use-operator");
  const globalFolder = () => path.join(path.resolve(memoryDir), "semantic-global");

  it("returns both folders without creating them on a read, and creates both for a run (REQ-001, REQ-010)", async () => {
    const semanticMemory = new AgentSemanticMemory({ memoryDir });
    expect(semanticMemory.folderOf("computer-use-operator")).toBe(agentFolder());
    expect(semanticMemory.globalFolder()).toBe(globalFolder());
    await expect(fs.stat(agentFolder())).rejects.toMatchObject({ code: "ENOENT" });
    await expect(fs.stat(globalFolder())).rejects.toMatchObject({ code: "ENOENT" });

    expect(await prepare(semanticMemory, "computer-use-operator")).toEqual({ agentFolder: agentFolder(), globalFolder: globalFolder(), sharedIn: "node" });
    expect((await fs.stat(agentFolder())).isDirectory()).toBe(true);
    expect((await fs.stat(globalFolder())).isDirectory()).toBe(true);
  });

  it("gives every run of the definition the same folders and keeps what is in them (REQ-004, REQ-007, DEC-014)", async () => {
    const semanticMemory = new AgentSemanticMemory({ memoryDir });
    const folders = await prepare(semanticMemory, "computer-use-operator");
    await fs.writeFile(path.join(folders.agentFolder!, "linkedin.md"), "# LinkedIn\n");
    await fs.writeFile(path.join(folders.globalFolder!, "product.md"), "# Product\n");

    expect(await prepare(semanticMemory, "computer-use-operator")).toEqual(folders);
    expect((await prepare(new AgentSemanticMemory({ memoryDir }), "another-agent")).globalFolder).toBe(folders.globalFolder);
    expect(await fs.readFile(path.join(folders.agentFolder!, "linkedin.md"), "utf8")).toBe("# LinkedIn\n");
    expect(await fs.readFile(path.join(folders.globalFolder!, "product.md"), "utf8")).toBe("# Product\n");
  });

  it("gives a team-local agent and a shared agent with the same local name different folders (AC-006)", async () => {
    const semanticMemory = new AgentSemanticMemory({ memoryDir });
    const shared = await prepare(semanticMemory, "marketing-reply-scout");
    const teamLocal = await prepare(semanticMemory, "team-local-agent:marketing-team:marketing-reply-scout");
    expect(shared.agentFolder).not.toBe(teamLocal.agentFolder);
    expect((await fs.readdir(path.join(memoryDir, "semantic"))).sort()).toEqual([
      "marketing-reply-scout",
      "team-local-agent%3Amarketing-team%3Amarketing-reply-scout",
    ]);
  });

  it("lists the agents' folders that exist, sorted, without links or files, and creates nothing (autobyteus-512)", async () => {
    const semanticMemory = new AgentSemanticMemory({ memoryDir });
    expect(await semanticMemory.agentFolders()).toEqual([]);
    await expect(fs.stat(memoryDir)).rejects.toMatchObject({ code: "ENOENT" });

    const writer = (await prepare(semanticMemory, "writer")).agentFolder!;
    const designer = (await prepare(semanticMemory, "team-local-agent:se:designer")).agentFolder!;
    const outside = path.join(path.dirname(memoryDir), "outside");
    await fs.mkdir(outside);
    await fs.symlink(outside, path.join(memoryDir, "semantic", "linked"));
    await fs.writeFile(path.join(memoryDir, "semantic", "stray.md"), "x\n");

    expect(await semanticMemory.agentFolders()).toEqual([designer, writer]);
  });

  it("refuses a blank ID or one that would leave semantic/, touching no file for it (AC-006, DEC-015)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const semanticMemory = new AgentSemanticMemory({ memoryDir });
      expect(() => semanticMemory.folderOf("  ")).toThrow("agentDefinitionId is required.");
      await expect(semanticMemory.folderState("..")).rejects.toThrow("agentDefinitionId is invalid.");
      await expect(fs.stat(memoryDir)).rejects.toMatchObject({ code: "ENOENT" });
      // A run is never failed by its memory folders: the agent's folder is refused and logged, the global one prepared.
      expect(await prepare(semanticMemory, "..")).toEqual({ agentFolder: null, globalFolder: globalFolder(), sharedIn: "node" });
      expect(warn).toHaveBeenCalledWith("SEMANTIC_MEMORY_PREPARE_FAILED", { definitionId: "..", folder: "agent", reason: "agentDefinitionId is invalid." });
      expect(await fs.readdir(memoryDir)).toEqual(["semantic-global"]);
    } finally {
      warn.mockRestore();
    }
  });

  // AC-014 (DEC-015): a folder that cannot be created is logged with the agent and the reason; the other is prepared.
  it.skipIf(process.getuid?.() === 0)("prepares the global folder and logs the agent's when semantic/ is unwritable (AC-014)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const semanticRoot = path.join(memoryDir, "semantic");
    await fs.mkdir(semanticRoot, { recursive: true });
    await fs.chmod(semanticRoot, 0o555);
    try {
      const folders = await prepare(new AgentSemanticMemory({ memoryDir }), "computer-use-operator");
      expect(folders).toEqual({ agentFolder: null, globalFolder: globalFolder(), sharedIn: "node" });
      expect((await fs.stat(globalFolder())).isDirectory()).toBe(true);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith("SEMANTIC_MEMORY_PREPARE_FAILED", {
        definitionId: "computer-use-operator", folder: "agent", reason: expect.stringContaining("EACCES"),
      });
    } finally {
      await fs.chmod(semanticRoot, 0o755);
      warn.mockRestore();
    }
  });

  it("prepares the agent's folder and logs the global one when it cannot be created (AC-014)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await fs.mkdir(memoryDir, { recursive: true });
    await fs.writeFile(globalFolder(), "a file where the global folder belongs\n");
    try {
      const folders = await prepare(new AgentSemanticMemory({ memoryDir }), "computer-use-operator");
      expect(folders).toEqual({ agentFolder: agentFolder(), globalFolder: null, sharedIn: "node" });
      expect((await fs.stat(agentFolder())).isDirectory()).toBe(true);
      expect(warn).toHaveBeenCalledWith("SEMANTIC_MEMORY_PREPARE_FAILED", {
        definitionId: "computer-use-operator", folder: "global", reason: expect.stringContaining("EEXIST"),
      });
    } finally {
      warn.mockRestore();
    }
  });

  it("reports a folder's state for the Memory page without creating it: missing, empty, holding files (AC-005, AC-010)", async () => {
    const semanticMemory = new AgentSemanticMemory({ memoryDir });
    expect(await semanticMemory.folderState("computer-use-operator")).toEqual({ folderPath: agentFolder(), exists: false, isEmpty: true });
    expect(await semanticMemory.globalFolderState()).toEqual({ folderPath: globalFolder(), exists: false, isEmpty: true });
    await expect(fs.stat(memoryDir)).rejects.toMatchObject({ code: "ENOENT" });

    await prepare(semanticMemory, "computer-use-operator");
    expect(await semanticMemory.folderState("computer-use-operator")).toEqual({ folderPath: agentFolder(), exists: true, isEmpty: true });
    await fs.mkdir(path.join(globalFolder(), "notes"));
    expect(await semanticMemory.globalFolderState()).toEqual({ folderPath: globalFolder(), exists: true, isEmpty: false });
  });
});

describe("AgentSemanticMemory in an application's home (autobyteus-978 REQ-002)", () => {
  const appMemory = () => path.join(path.dirname(path.resolve(memoryDir)), "applications", "brief-studio__1a2b3c4d", "memory");

  it("gives a run in an application's home that application's folders, whoever the agent is", async () => {
    const semanticMemory = new AgentSemanticMemory({ memoryDir });
    const runFolder = path.join(appMemory(), "agent_teams", "team-1", "member-1");

    const folders = await semanticMemory.prepareForRun({ agentDefinitionId: "computer-use-operator", memoryDir: runFolder });

    expect(folders).toEqual({
      agentFolder: path.join(appMemory(), "semantic", "computer-use-operator"),
      globalFolder: path.join(appMemory(), "semantic-global"),
      sharedIn: "application",
    });
    expect((await fs.stat(folders.agentFolder!)).isDirectory()).toBe(true);
    expect((await fs.stat(folders.globalFolder!)).isDirectory()).toBe(true);
    await expect(fs.stat(memoryDir)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it.each([["outside every memory home", "outside"], ["not said", null]])(
    "prepares nothing for a run whose memory folder is %s, and never the platform's (DEC-015)", async (_label, folder) => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      try {
        const runFolder = folder ? path.join(path.dirname(memoryDir), folder) : null;
        const folders = await new AgentSemanticMemory({ memoryDir }).prepareForRun({ agentDefinitionId: "computer-use-operator", memoryDir: runFolder });
        expect(folders).toEqual({ agentFolder: null, globalFolder: null, sharedIn: "node" });
        expect(warn.mock.calls.map(([code, detail]) => [code, (detail as { folder: string }).folder]))
          .toEqual([["SEMANTIC_MEMORY_PREPARE_FAILED", "agent"], ["SEMANTIC_MEMORY_PREPARE_FAILED", "global"]]);
        await expect(fs.stat(memoryDir)).rejects.toMatchObject({ code: "ENOENT" });
      } finally {
        warn.mockRestore();
      }
    });
});
