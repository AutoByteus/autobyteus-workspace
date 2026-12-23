import { AgentRunManager } from "../../../src/agent-execution/services/agent-run-manager.js";
import { AgentTeamRunManager } from "../../../src/agent-team-execution/services/agent-team-run-manager.js";
import { SkillService } from "../../../src/skills/services/skill-service.js";
import { Skill } from "../../../src/skills/domain/models.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { FileSystemWorkspace } from "../../../src/workspaces/filesystem-workspace.js";
import { TempWorkspace } from "../../../src/workspaces/temp-workspace.js";
import { RunFolderUnavailableError } from "../../../src/workspaces/run-folder-check.js";
import { WorkspaceManager } from "../../../src/workspaces/workspace-manager.js";
import { buildFilesystemWorkspaceId } from "../../../src/workspaces/workspace-registry-store.js";

vi.mock("../../../src/file-explorer/file-name-indexer.js", () => ({
  FileNameIndexer: class {
    async start() {}
    async stop() {}
  },
}));

const createTempRoot = () => fs.mkdtempSync(path.join(os.tmpdir(), "autobyteus-ws-"));

const resetWorkspaceManager = () => {
  (WorkspaceManager as unknown as { instance: WorkspaceManager | null }).instance = null;
};

describe("WorkspaceManager", () => {
  let manager: WorkspaceManager;
  let appDataDir: string;

  beforeEach(() => {
    appDataDir = createTempRoot();
    vi.spyOn(appConfigProvider.config, "getAppDataDir").mockReturnValue(appDataDir);
    resetWorkspaceManager();
    manager = WorkspaceManager.getInstance();
  });

  afterEach(async () => {
    const workspaces = manager.getAllWorkspaces();
    for (const workspace of workspaces) {
      await workspace.close();
    }
    (manager as unknown as { activeWorkspaces: Map<string, FileSystemWorkspace> }).activeWorkspaces.clear();
    vi.restoreAllMocks();
    fs.rmSync(appDataDir, { recursive: true, force: true });
  });

  it("refuses a run in a folder that cannot be used now, before anything touches it (autobyteus-834)", async () => {
    const folder = path.join(appDataDir, "shared");
    const id = buildFilesystemWorkspaceId(folder);
    fs.writeFileSync(path.join(appDataDir, "workspaces.json"), JSON.stringify({ [id]: folder }));
    const sentence = "“projects” on desktop can’t be reached. Check that it is on and connected, then try again.";
    const unavailable = vi.fn(async (): Promise<string | null> => sentence);
    manager.useRunFolderCheck({ unavailable });
    await expect(manager.getOrCreateRunWorkspace(id)).rejects.toThrow(new RunFolderUnavailableError(sentence));
    expect(unavailable).toHaveBeenCalledWith(folder);
    expect(fs.existsSync(folder)).toBe(false);
    expect(manager.getAllWorkspaces()).toEqual([]);
    unavailable.mockResolvedValue(null);
    fs.mkdirSync(folder);
    expect((await manager.getOrCreateRunWorkspace(id)).getBasePath()).toBe(folder);
  });

  it("refuses the first start in a share that cannot be used, before it looks at the folder (autobyteus-834)", async () => {
    const folder = path.join(appDataDir, "shared");
    const sentence = "“projects” on desktop can’t be reached. Check that it is on and connected, then try again.";
    const unavailable = vi.fn(async (): Promise<string | null> => sentence);
    manager.useRunFolderCheck({ unavailable });
    // The folder is no workspace yet and, the share being away, is not there.
    const refused = await manager.ensureWorkspaceByRootPath(folder).catch((error: unknown) => error);
    expect(refused).toBeInstanceOf(RunFolderUnavailableError);
    expect(String(refused)).toBe(sentence);
    expect(unavailable).toHaveBeenCalledWith(folder);
    expect(manager.getAllWorkspaces()).toEqual([]);
    expect(fs.existsSync(folder)).toBe(false);
    unavailable.mockResolvedValue(null);
    fs.mkdirSync(folder);
    expect((await manager.ensureWorkspaceByRootPath(folder)).getBasePath()).toBe(folder);
  });

  it("reads registered roots without activation, temp cleanup, existence checks or registry writes", async () => {
    const missing = path.join(appDataDir, "missing");
    const temp = path.join(appDataDir, "configured-temp");
    vi.spyOn(appConfigProvider.config, "getTempWorkspaceDir").mockReturnValue(temp);
    const registryFile = path.join(appDataDir, "workspaces.json");
    const bytes = JSON.stringify({[buildFilesystemWorkspaceId(missing)]: missing,
      [buildFilesystemWorkspaceId(temp)]: temp, skill_ws_ignored: path.join(appDataDir, "skill")});
    fs.writeFileSync(registryFile, bytes);
    expect((await manager.listRegisteredWorkspaceRootPaths()).sort()).toEqual([missing, temp].sort());
    expect(manager.getAllWorkspaces()).toEqual([]);
    expect(fs.readFileSync(registryFile, "utf8")).toBe(bytes);
    expect(fs.existsSync(missing)).toBe(false);
    expect(fs.existsSync(temp)).toBe(false);
  });

  it("creates and registers a workspace", async () => {
    const rootPath = createTempRoot();
    const config = { rootPath };

    const workspace = await manager.createWorkspace(config);

    expect(workspace).toBeInstanceOf(FileSystemWorkspace);
    expect(manager.getWorkspaceById(workspace.workspaceId)).toBe(workspace);
    expect(manager.getAllWorkspaces()).toHaveLength(1);
  });

  it("reuses an existing workspace with the same config", async () => {
    const rootPath = createTempRoot();
    const config = { rootPath };

    const first = await manager.createWorkspace(config);
    const second = await manager.createWorkspace(config);

    expect(second).toBe(first);
    expect(manager.getAllWorkspaces()).toHaveLength(1);
  });

  it("reuses an existing workspace when equivalent root paths normalize to the same workspace ID", async () => {
    const rootPath = createTempRoot();
    const first = await manager.createWorkspace({ rootPath });
    const second = await manager.createWorkspace(
      { rootPath: `${rootPath}/.` },
    );

    expect(second).toBe(first);
    expect(manager.getAllWorkspaces()).toHaveLength(1);
  });

  it("routes the configured temp root to TempWorkspace instead of registering a filesystem workspace", async () => {
    const tempRoot = createTempRoot();
    vi.spyOn(appConfigProvider.config, "getTempWorkspaceDir").mockReturnValue(tempRoot);

    const workspace = await manager.createWorkspace({ rootPath: `${tempRoot}/.` });

    expect(workspace).toBeInstanceOf(TempWorkspace);
    expect(workspace.workspaceId).toBe(TempWorkspace.TEMP_WORKSPACE_ID);
    expect(workspace.getBasePath()).toBe(tempRoot);
    expect(await manager.listRegisteredFilesystemWorkspaces()).toEqual([]);
    expect(
      fs.existsSync(path.join(appDataDir, "workspaces.json"))
        ? fs.readFileSync(path.join(appDataDir, "workspaces.json"), "utf-8")
        : "",
    ).not.toContain(buildFilesystemWorkspaceId(tempRoot));
  });

  it("decommissions persisted filesystem entries for the configured temp root", async () => {
    const tempRoot = createTempRoot();
    const regularRoot = createTempRoot();
    vi.spyOn(appConfigProvider.config, "getTempWorkspaceDir").mockReturnValue(tempRoot);
    const tempFilesystemWorkspaceId = buildFilesystemWorkspaceId(tempRoot);
    const regularWorkspaceId = buildFilesystemWorkspaceId(regularRoot);
    fs.writeFileSync(
      path.join(appDataDir, "workspaces.json"),
      `${JSON.stringify({
        [tempFilesystemWorkspaceId]: tempRoot,
        [regularWorkspaceId]: regularRoot,
      }, null, 2)}\n`,
      "utf-8",
    );
    (manager as unknown as { activeWorkspaces: Map<string, FileSystemWorkspace> })
      .activeWorkspaces
      .set(tempFilesystemWorkspaceId, new FileSystemWorkspace({ rootPath: tempRoot }));

    await manager.getOrCreateTempWorkspace();
    const visibleWorkspaces = await manager.listVisibleWorkspaces();

    expect(visibleWorkspaces.map((workspace) => workspace.workspaceId).sort()).toEqual(
      [regularWorkspaceId, TempWorkspace.TEMP_WORKSPACE_ID].sort(),
    );
    expect(manager.getWorkspaceById(tempFilesystemWorkspaceId)).toBeUndefined();
    expect(await manager.getRegisteredWorkspaceRootPath(tempFilesystemWorkspaceId)).toBeNull();
    expect(await manager.getRegisteredWorkspaceRootPath(regularWorkspaceId)).toBe(regularRoot);
  });

  it("autobyteus-32 REQ-008: leaves internal workspaces out of the list while internal agents are hidden; opening one by ID still works", async () => {
    const regularRoot = createTempRoot();
    const internalRoot = path.join(appDataDir, "internal-workspaces", "autobyteus-model-router");
    fs.mkdirSync(internalRoot, { recursive: true });
    const regular = await manager.ensureWorkspaceByRootPath(regularRoot);
    const internal = await manager.ensureWorkspaceByRootPath(internalRoot);
    vi.stubEnv("AUTOBYTEUS_SHOW_INTERNAL_AGENTS", "false");
    try {
      expect((await manager.listVisibleWorkspaces()).map((workspace) => workspace.workspaceId)).toEqual([regular.workspaceId]);
      expect(await manager.getOrCreateWorkspace(internal.workspaceId)).toBe(internal);
      vi.stubEnv("AUTOBYTEUS_SHOW_INTERNAL_AGENTS", "true");
      expect((await manager.listVisibleWorkspaces()).map((workspace) => workspace.workspaceId).sort())
        .toEqual([regular.workspaceId, internal.workspaceId].sort());
    } finally {
      vi.unstubAllEnvs();
      fs.rmSync(regularRoot, { recursive: true, force: true });
    }
  });

  it("autobyteus-732: leaves an installed application's folders out of the list while the visibility rule hides them; opening one by ID still works", async () => {
    const regularRoot = createTempRoot();
    const appRoot = path.join(appDataDir, "applications", "lead-radar", "workspace");
    fs.mkdirSync(appRoot, { recursive: true });
    const regular = await manager.ensureWorkspaceByRootPath(regularRoot);
    const app = await manager.ensureWorkspaceByRootPath(appRoot);
    let showApplicationRuns = false;
    manager.useApplicationRunVisibility({
      isFolderListed: async (rootPath: string) => showApplicationRuns || !rootPath.startsWith(path.join(appDataDir, "applications")),
    });
    try {
      expect((await manager.listVisibleWorkspaces()).map((workspace) => workspace.workspaceId)).toEqual([regular.workspaceId]);
      expect(await manager.getOrCreateWorkspace(app.workspaceId)).toBe(app);
      showApplicationRuns = true;
      expect((await manager.listVisibleWorkspaces()).map((workspace) => workspace.workspaceId).sort())
        .toEqual([regular.workspaceId, app.workspaceId].sort());
    } finally {
      fs.rmSync(regularRoot, { recursive: true, force: true });
    }
  });

  it("returns undefined for unknown workspace IDs", () => {
    expect(manager.getWorkspaceById("missing")).toBeUndefined();
  });

  it("returns all active workspaces", async () => {
    const rootA = createTempRoot();
    const rootB = createTempRoot();

    const first = await manager.createWorkspace({ rootPath: rootA });
    const second = await manager.createWorkspace({ rootPath: rootB });

    const all = manager.getAllWorkspaces();
    expect(all).toHaveLength(2);
    expect(all).toContain(first);
    expect(all).toContain(second);
  });

  it("creates the temp workspace on first call", async () => {
    const tempRoot = createTempRoot();
    vi.spyOn(appConfigProvider.config, "getTempWorkspaceDir").mockReturnValue(tempRoot);

    const tempWorkspace = await manager.getOrCreateTempWorkspace();

    expect(tempWorkspace).toBeInstanceOf(TempWorkspace);
    expect(tempWorkspace.workspaceId).toBe(TempWorkspace.TEMP_WORKSPACE_ID);
    expect(tempWorkspace.getName()).toBe("Temp Workspace");
    expect(manager.getWorkspaceById(TempWorkspace.TEMP_WORKSPACE_ID)).toBe(tempWorkspace);
  });

  it("returns cached temp workspace on subsequent calls", async () => {
    const tempRoot = createTempRoot();
    vi.spyOn(appConfigProvider.config, "getTempWorkspaceDir").mockReturnValue(tempRoot);

    const first = await manager.getOrCreateTempWorkspace();
    const second = await manager.getOrCreateTempWorkspace();

    expect(second).toBe(first);
    const allTemp = manager
      .getAllWorkspaces()
      .filter((workspace) => workspace.workspaceId === TempWorkspace.TEMP_WORKSPACE_ID);
    expect(allTemp).toHaveLength(1);
  });

  it("recreates an ordinary filesystem workspace from its deterministic ID after restart", async () => {
    const rootPath = createTempRoot();
    const initial = await manager.createWorkspace({ rootPath });
    const workspaceId = initial.workspaceId;

    await initial.close();
    (manager as unknown as { activeWorkspaces: Map<string, FileSystemWorkspace> }).activeWorkspaces.clear();

    resetWorkspaceManager();
    manager = WorkspaceManager.getInstance();

    const recreated = await manager.getOrCreateWorkspace(workspaceId);

    expect(recreated.workspaceId).toBe(buildFilesystemWorkspaceId(rootPath));
    expect(recreated.getBasePath()).toBe(rootPath);
    expect(manager.getWorkspaceById(workspaceId)).toBe(recreated);
  });

  it("removes a registered workspace entry without deleting workspace files", async () => {
    // This unit has no process supervisor; provide its empty run catalogs explicitly.
    vi.spyOn(AgentRunManager, "getInstance").mockReturnValue({ listActiveRuns: () => [] } as unknown as AgentRunManager);
    vi.spyOn(AgentTeamRunManager, "getInstance").mockReturnValue({ listManagedTeamRunIds: () => [] } as unknown as AgentTeamRunManager);
    const rootPath = createTempRoot();
    const filePath = path.join(rootPath, "keep.txt");
    fs.writeFileSync(filePath, "preserved", "utf-8");
    const workspace = await manager.createWorkspace({ rootPath });

    const result = await manager.removeRegisteredWorkspace(workspace.workspaceId);

    expect(result).toMatchObject({
      success: true,
      workspaceId: workspace.workspaceId,
      workspaceRootPath: rootPath,
    });
    expect(manager.getWorkspaceById(workspace.workspaceId)).toBeUndefined();
    expect(await manager.getRegisteredWorkspaceRootPath(workspace.workspaceId)).toBeNull();
    expect(await manager.listRegisteredFilesystemWorkspaces()).toEqual([]);
    expect(fs.readFileSync(filePath, "utf-8")).toBe("preserved");
    await expect(manager.getOrCreateWorkspace(workspace.workspaceId)).rejects.toThrow(
      `Workspace '${workspace.workspaceId}' not found`,
    );
  });

  it("recreates the temp workspace from its stable workspace ID", async () => {
    const tempRoot = createTempRoot();
    vi.spyOn(appConfigProvider.config, "getTempWorkspaceDir").mockReturnValue(tempRoot);

    const tempWorkspace = await manager.getOrCreateWorkspace(TempWorkspace.TEMP_WORKSPACE_ID);

    expect(tempWorkspace).toBeInstanceOf(TempWorkspace);
    expect(tempWorkspace.workspaceId).toBe(TempWorkspace.TEMP_WORKSPACE_ID);
  });
  it("rebinds a cached skill workspace after generation publication and rejects a removed skill", async () => {
    const g1 = path.join(appDataDir, "g1"), g2 = path.join(appDataDir, "g2");
    fs.mkdirSync(g1); fs.mkdirSync(g2);
    let selected: Skill | null = new Skill({ name: "writer", description: "writer", content: "old", rootPath: g1 });
    vi.spyOn(SkillService.prototype, "getSkill").mockImplementation(() => selected);
    const first = await manager.getOrCreateWorkspace("skill_ws_writer");
    const close = vi.spyOn(first, "close");
    selected = new Skill({ name: "writer", description: "writer", content: "new", rootPath: g2 });
    const second = await manager.getOrCreateWorkspace("skill_ws_writer");
    expect(close).toHaveBeenCalledOnce();
    expect(second).not.toBe(first);
    expect(second.getBasePath()).toBe(g2);
    selected = null;
    await expect(manager.getOrCreateWorkspace("skill_ws_writer")).rejects.toThrow("Failed to create");
    expect(manager.getWorkspaceById("skill_ws_writer")).toBeUndefined();
  });

  it("refuses a path that is not yet registered unless it is an existing absolute folder, and registers nothing", async () => {
    const root = createTempRoot();
    const filePath = path.join(root, "notes.txt");
    fs.writeFileSync(filePath, "x");
    const cases: Array<[string, string]> = [
      ["relative/dir", "not_absolute"],
      [path.join(root, "missing"), "missing"],
      [path.join(filePath, "below-a-file"), "missing"],
      [filePath, "not_a_folder"],
    ];
    for (const [rootPath, reason] of cases) {
      await expect(manager.createWorkspace({ rootPath })).rejects.toMatchObject({
        name: "WorkspacePathRefusedError",
        reason,
      });
    }
    expect(manager.getAllWorkspaces()).toEqual([]);
    expect(await manager.listRegisteredWorkspaceRootPaths()).toEqual([]);
  });

  it("refuses an unregistered missing folder on the server-internal registration path too", async () => {
    await expect(manager.ensureWorkspaceByRootPath(path.join(appDataDir, "gone"))).rejects.toMatchObject({
      name: "WorkspacePathRefusedError",
      reason: "missing",
    });
  });

  it("accepts an already registered path whose folder no longer exists", async () => {
    const missing = path.join(appDataDir, "deleted-folder");
    fs.writeFileSync(
      path.join(appDataDir, "workspaces.json"),
      JSON.stringify({ [buildFilesystemWorkspaceId(missing)]: missing }),
    );

    const workspace = await manager.createWorkspace({ rootPath: missing });

    expect(workspace.getBasePath()).toBe(missing);
    expect(await manager.listRegisteredWorkspaceRootPaths()).toEqual([missing]);
  });
});
