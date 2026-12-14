import "reflect-metadata";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { afterAll, beforeAll, beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import type { graphql as graphqlFn, GraphQLSchema } from "graphql";
import { buildGraphqlSchema } from "../../../../src/api/graphql/schema.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { AgentTeamRunManager } from "../../../../src/agent-team-execution/services/agent-team-run-manager.js";
import { AppConfig } from "../../../../src/config/app-config.js";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { buildFilesystemWorkspaceId } from "../../../../src/workspaces/workspace-registry-store.js";
import { getWorkspaceManager } from "../../../../src/workspaces/workspace-manager.js";
import { canonicalizeWorkspaceRootPath } from "../../../../src/workspaces/workspace-path-utils.js";
const workspaceManager = getWorkspaceManager();

const resetWorkspaceRegistryStoreForTest = () => {
  const registryStore = (workspaceManager as unknown as {
    workspaceRegistryStore?: {
      loaded: boolean;
      loadPromise: Promise<void> | null;
      mutationQueue: Promise<unknown>;
      entries: Map<string, string>;
    };
  }).workspaceRegistryStore;
  if (!registryStore) {
    return;
  }
  registryStore.loaded = false;
  registryStore.loadPromise = null;
  registryStore.mutationQueue = Promise.resolve();
  registryStore.entries = new Map<string, string>();
};

const useIsolatedWorkspaceConfig = (
  appDataDir: string,
  configuredTempRoot: string,
) => {
  fs.mkdirSync(appDataDir, { recursive: true });
  fs.mkdirSync(configuredTempRoot, { recursive: true });
  vi.spyOn(appConfigProvider, "config", "get").mockReturnValue({
    getAppDataDir: () => appDataDir,
    getTempWorkspaceDir: () => configuredTempRoot,
    // No server setting is configured (workspace listing reads the show-internal-agents setting).
    get: () => undefined,
  } as any);
  resetWorkspaceRegistryStoreForTest();
};

const registryRecordForRoots = (roots: string[]): Record<string, string> =>
  Object.fromEntries(
    roots.map((rootPath) => {
      const workspaceRootPath = canonicalizeWorkspaceRootPath(rootPath);
      return [buildFilesystemWorkspaceId(workspaceRootPath), workspaceRootPath];
    }),
  );

const writeRegistryRecord = (
  appDataDir: string,
  record: Record<string, string>,
) => {
  fs.mkdirSync(appDataDir, { recursive: true });
  fs.writeFileSync(
    path.join(appDataDir, "workspaces.json"),
    `${JSON.stringify(record, null, 2)}\n`,
    "utf-8",
  );
};

const readRegistryRecord = (appDataDir: string): Record<string, string> => {
  const registryFilePath = path.join(appDataDir, "workspaces.json");
  if (!fs.existsSync(registryFilePath)) {
    return {};
  }
  return JSON.parse(fs.readFileSync(registryFilePath, "utf-8")) as Record<string, string>;
};

const expectNoWorkspaceRegistryWriteArtifacts = (appDataDir: string) => {
  if (!fs.existsSync(appDataDir)) {
    return;
  }
  const registryDirFiles = fs.readdirSync(appDataDir);
  expect(registryDirFiles.some((fileName) => fileName.includes(".bak"))).toBe(false);
  expect(
    registryDirFiles.filter((fileName) => fileName.startsWith("workspaces.json.tmp-")),
  ).toHaveLength(0);
};

const getWorkspaceFileExplorerState = async (workspaceId: string) => {
  const workspace = workspaceManager.getWorkspaceById(workspaceId);
  if (!workspace) {
    throw new Error(`Workspace not found in test: ${workspaceId}`);
  }
  const fileExplorer = (workspace as unknown as {
    fileExplorer?: { fileWatcher?: unknown; watcherLeaseCount?: number } | null;
  }).fileExplorer ?? null;
  return {
    hasFileExplorer: workspace.hasFileExplorerForDiagnostics(),
    watcher: fileExplorer?.fileWatcher ?? null,
    leaseCount: fileExplorer?.watcherLeaseCount ?? 0,
  };
};

describe("Workspaces GraphQL e2e", () => {
  let schema: GraphQLSchema;
  let graphql: typeof graphqlFn;
  let tempRoot: string;
  let initialIds: Set<string>;
  let dataRoot: string;

  beforeAll(async () => {
    dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), "workspaces-graphql-appdata-"));
    appConfigProvider.config.setCustomAppDataDir(dataRoot);
    schema = await buildGraphqlSchema();
    const require = createRequire(import.meta.url);
    const typeGraphqlRoot = path.dirname(require.resolve("type-graphql"));
    const graphqlPath = require.resolve("graphql", { paths: [typeGraphqlRoot] });
    const graphqlModule = await import(graphqlPath);
    graphql = graphqlModule.graphql as typeof graphqlFn;
  });

  afterAll(() => {
    if (dataRoot) fs.rmSync(dataRoot, { recursive: true, force: true });
  });

  beforeEach(() => {
    initialIds = new Set(workspaceManager.getAllWorkspaces().map((ws) => ws.workspaceId));
    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "autobyteus-workspace-"));
    fs.mkdirSync(path.join(tempRoot, "test_ws_root"), { recursive: true });
  });

  const closeWithTimeout = async (workspace: { close: () => Promise<void> }) => {
    await Promise.race([
      workspace.close(),
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ]);
  };

  afterEach(async () => {
    try {
      const registeredWorkspaces = await workspaceManager.listRegisteredFilesystemWorkspaces();
      for (const workspace of registeredWorkspaces) {
        const basePath = workspace.getBasePath();
        const relativeToTemp = path.relative(tempRoot, basePath);
        const isUnderTestRoot = relativeToTemp === "" || (
          relativeToTemp.length > 0
          && !relativeToTemp.startsWith("..")
          && !path.isAbsolute(relativeToTemp)
        );
        if (isUnderTestRoot) {
          await workspaceManager.removeRegisteredWorkspace(workspace.workspaceId);
        }
      }
    } catch {
      // Some tests temporarily replace the app config with a narrow mock. Those
      // scenarios do not create registered filesystem workspaces, so cleanup can
      // safely continue with active workspace teardown below.
    }

    const workspaces = workspaceManager.getAllWorkspaces();
    for (const workspace of workspaces) {
      if (!initialIds.has(workspace.workspaceId)) {
        await closeWithTimeout(workspace);
        (workspaceManager as any).activeWorkspaces?.delete?.(workspace.workspaceId);
      }
    }
    delete process.env.AUTOBYTEUS_TEMP_WORKSPACE_DIR;
    vi.restoreAllMocks();
    resetWorkspaceRegistryStoreForTest();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }, 20000);

  const execGraphql = async <T>(
    query: string,
    variables?: Record<string, unknown>,
  ): Promise<T> => {
    const result = await graphql({
      schema,
      source: query,
      variableValues: variables,
    });
    if (result.errors?.length) {
      throw result.errors[0];
    }
    return result.data as T;
  };

  it("refuses a new workspace path that is not an existing absolute folder, says which, and registers nothing (autobyteus-426 AC-008)", async () => {
    const filePath = path.join(tempRoot, "hosts");
    fs.writeFileSync(filePath, "127.0.0.1 localhost\n");
    const createMutation = `
      mutation CreateWorkspace($input: CreateWorkspaceInput!) {
        createWorkspace(input: $input) { workspaceId absolutePath }
      }
    `;
    const refusals: Array<[string, string]> = [
      [path.join(tempRoot, "definitely", "not", "a", "folder"), "missing"],
      [filePath, "not_a_folder"],
      ["relative/dir", "not_absolute"],
    ];
    for (const [rootPath, reason] of refusals) {
      const result = await graphql({ schema, source: createMutation, variableValues: { input: { rootPath } } });
      expect(result.data).toBeNull();
      expect(result.errors?.[0]?.extensions).toMatchObject({ code: "WORKSPACE_PATH_REFUSED", reason });
    }
    expect(Object.values(readRegistryRecord(dataRoot)).filter((rootPath) => rootPath.startsWith(tempRoot))).toEqual([]);

    const folder = path.join(tempRoot, "test_ws_root");
    const created = await execGraphql<{ createWorkspace: { workspaceId: string; absolutePath: string } }>(
      createMutation,
      { input: { rootPath: folder } },
    );
    expect(created.createWorkspace).toEqual({ workspaceId: buildFilesystemWorkspaceId(folder), absolutePath: folder });
  });

  it("keeps accepting a registered workspace whose folder was deleted (autobyteus-426 AC-008, DEC-004)", async () => {
    const folder = path.join(tempRoot, "test_ws_root");
    const createMutation = `
      mutation CreateWorkspace($input: CreateWorkspaceInput!) {
        createWorkspace(input: $input) { workspaceId absolutePath }
      }
    `;
    const first = await execGraphql<{ createWorkspace: { workspaceId: string } }>(createMutation, { input: { rootPath: folder } });
    const workspace = workspaceManager.getWorkspaceById(first.createWorkspace.workspaceId)!;
    await closeWithTimeout(workspace);
    (workspaceManager as any).activeWorkspaces.delete(first.createWorkspace.workspaceId);
    fs.rmSync(folder, { recursive: true, force: true });

    const again = await execGraphql<{ createWorkspace: { workspaceId: string; absolutePath: string } }>(
      createMutation,
      { input: { rootPath: folder } },
    );
    expect(again.createWorkspace).toEqual({ workspaceId: first.createWorkspace.workspaceId, absolutePath: folder });
  });

  it("creates and lists workspaces", async () => {
    const rootPath = path.join(tempRoot, "test_ws_root");

    const createMutation = `
      mutation CreateWorkspace($input: CreateWorkspaceInput!) {
        createWorkspace(input: $input) {
          workspaceId
          name
          absolutePath
        }
      }
    `;

    const listQuery = `
      query GetWorkspaces {
        workspaces {
          workspaceId
          name
          absolutePath
        }
      }
    `;

    const created = await execGraphql<{
      createWorkspace: { workspaceId: string; name: string; absolutePath: string | null };
    }>(createMutation, { input: { rootPath } });

    expect(created.createWorkspace.workspaceId).toBeTruthy();
    expect(created.createWorkspace.absolutePath).toBe(rootPath);

    const newId = created.createWorkspace.workspaceId;
    const listResult = await execGraphql<{
      workspaces: Array<{ workspaceId: string; absolutePath: string | null }>;
    }>(listQuery);

    const found = listResult.workspaces.find((ws) => ws.workspaceId === newId);
    expect(found).toBeTruthy();
    expect(found?.absolutePath).toBe(rootPath);
  });

  it("removes a registered workspace from visibility, preserves files, and re-adds the same root", async () => {
    const rootPath = path.join(tempRoot, "test_ws_root");
    const filePath = path.join(rootPath, "keep.txt");
    fs.writeFileSync(filePath, "preserved", "utf-8");

    const createMutation = `
      mutation CreateWorkspace($input: CreateWorkspaceInput!) {
        createWorkspace(input: $input) {
          workspaceId
          workspaceRootPath
          absolutePath
        }
      }
    `;
    const removeMutation = `
      mutation RemoveWorkspace($input: RemoveWorkspaceInput!) {
        removeWorkspace(input: $input) {
          success
          message
          workspaceId
          workspaceRootPath
        }
      }
    `;
    const listQuery = `
      query GetWorkspaces {
        workspaces {
          workspaceId
          workspaceRootPath
          absolutePath
        }
      }
    `;

    const created = await execGraphql<{
      createWorkspace: {
        workspaceId: string;
        workspaceRootPath: string;
        absolutePath: string | null;
      };
    }>(createMutation, { input: { rootPath } });
    const workspaceId = created.createWorkspace.workspaceId;

    // The process run managers are initialized by server startup; here they have no active runs.
    const agentManagerSpy = vi.spyOn(AgentRunManager, "getInstance").mockReturnValue({
      listActiveRuns: () => [],
      getActiveRun: () => null,
    } as any);
    const teamManagerSpy = vi.spyOn(AgentTeamRunManager, "getInstance").mockReturnValue({
      listManagedTeamRunIds: () => [],
      getManagedTeamRun: () => null,
    } as any);
    const removed = await execGraphql<{
      removeWorkspace: {
        success: boolean;
        message: string;
        workspaceId: string;
        workspaceRootPath: string | null;
      };
    }>(removeMutation, { input: { workspaceId } }).finally(() => {
      agentManagerSpy.mockRestore();
      teamManagerSpy.mockRestore();
    });

    expect(removed.removeWorkspace).toMatchObject({
      success: true,
      workspaceId,
      workspaceRootPath: rootPath,
    });
    expect(removed.removeWorkspace.message).toContain("Files, memories, and run history were not deleted");
    expect(fs.readFileSync(filePath, "utf-8")).toBe("preserved");

    const afterRemoval = await execGraphql<{
      workspaces: Array<{ workspaceId: string; workspaceRootPath: string | null }>;
    }>(listQuery);
    expect(afterRemoval.workspaces.some((workspace) => workspace.workspaceId === workspaceId)).toBe(false);
    await expect(workspaceManager.getRegisteredWorkspaceRootPath(workspaceId)).resolves.toBeNull();
    expect(workspaceManager.getWorkspaceById(workspaceId)).toBeUndefined();

    const recreated = await execGraphql<{
      createWorkspace: { workspaceId: string; workspaceRootPath: string; absolutePath: string | null };
    }>(createMutation, { input: { rootPath } });
    expect(recreated.createWorkspace).toMatchObject({
      workspaceId,
      workspaceRootPath: rootPath,
      absolutePath: rootPath,
    });

    const afterReadd = await execGraphql<{
      workspaces: Array<{ workspaceId: string; workspaceRootPath: string | null }>;
    }>(listQuery);
    expect(afterReadd.workspaces).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ workspaceId, workspaceRootPath: rootPath }),
      ]),
    );
  });

  it("keeps a workspace registered when removeWorkspace is blocked by an active standalone run", async () => {
    const rootPath = path.join(tempRoot, "test_ws_root");
    const createMutation = `
      mutation CreateWorkspace($input: CreateWorkspaceInput!) {
        createWorkspace(input: $input) {
          workspaceId
          workspaceRootPath
        }
      }
    `;
    const removeMutation = `
      mutation RemoveWorkspace($input: RemoveWorkspaceInput!) {
        removeWorkspace(input: $input) {
          success
          message
          workspaceId
          workspaceRootPath
        }
      }
    `;
    const listQuery = `
      query GetWorkspaces {
        workspaces {
          workspaceId
          workspaceRootPath
        }
      }
    `;

    const created = await execGraphql<{
      createWorkspace: { workspaceId: string; workspaceRootPath: string };
    }>(createMutation, { input: { rootPath } });
    const workspaceId = created.createWorkspace.workspaceId;
    const agentManagerSpy = vi.spyOn(AgentRunManager, "getInstance").mockReturnValue({
      listActiveRuns: () => ["run-active"],
      getActiveRun: () => ({ config: { workspaceId } }),
    } as any);
    const teamManagerSpy = vi.spyOn(AgentTeamRunManager, "getInstance").mockReturnValue({
      listManagedTeamRunIds: () => [],
      getManagedTeamRun: () => null,
    } as any);

    try {
      const removed = await execGraphql<{
        removeWorkspace: {
          success: boolean;
          message: string;
          workspaceId: string;
          workspaceRootPath: string | null;
        };
      }>(removeMutation, { input: { workspaceId } });

      expect(removed.removeWorkspace).toMatchObject({
        success: false,
        workspaceId,
        workspaceRootPath: rootPath,
      });
      expect(removed.removeWorkspace.message).toBe("Stop active runs before removing this workspace.");

      const afterBlockedRemoval = await execGraphql<{
        workspaces: Array<{ workspaceId: string; workspaceRootPath: string | null }>;
      }>(listQuery);
      expect(afterBlockedRemoval.workspaces).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ workspaceId, workspaceRootPath: rootPath }),
        ]),
      );
      await expect(workspaceManager.getRegisteredWorkspaceRootPath(workspaceId)).resolves.toBe(rootPath);
    } finally {
      agentManagerSpy.mockRestore();
      teamManagerSpy.mockRestore();
    }
  });

  it("returns workspace metadata from createWorkspace without acquiring file explorer", async () => {
    const rootPath = path.join(tempRoot, "test_ws_root");
    fs.mkdirSync(path.join(rootPath, "project", "nested"), { recursive: true });
    fs.writeFileSync(path.join(rootPath, "project", "nested", "index.ts"), "export {};\n", "utf-8");

    const createMutation = `
      mutation CreateWorkspace($input: CreateWorkspaceInput!) {
        createWorkspace(input: $input) {
          workspaceId
          name
          displayName
          workspaceRootPath
          absolutePath
          kind
          isTemp
        }
      }
    `;

    const created = await execGraphql<{
      createWorkspace: {
        workspaceId: string;
        name: string;
        displayName: string;
        workspaceRootPath: string;
        absolutePath: string | null;
        kind: string;
        isTemp: boolean;
      };
    }>(createMutation, { input: { rootPath } });

    expect(created.createWorkspace).toMatchObject({
      workspaceId: buildFilesystemWorkspaceId(rootPath),
      name: "test_ws_root",
      displayName: "test_ws_root",
      workspaceRootPath: rootPath,
      absolutePath: rootPath,
      kind: "filesystem",
      isTemp: false,
    });

    await expect(getWorkspaceFileExplorerState(created.createWorkspace.workspaceId)).resolves.toMatchObject({
      hasFileExplorer: false,
      watcher: null,
      leaseCount: 0,
    });
  });

  it("resolves deterministic workspace metadata without initializing the workspace", async () => {
    const rootPath = path.join(tempRoot, "test_ws_root");
    const rootPathWithTrailingSeparator = `${rootPath}${path.sep}`;
    const expectedRootPath = canonicalizeWorkspaceRootPath(rootPathWithTrailingSeparator);
    const expectedWorkspaceId = buildFilesystemWorkspaceId(expectedRootPath);

    const metadataQuery = `
      query ResolveWorkspaceMetadata($rootPath: String!) {
        workspaceMetadata(rootPath: $rootPath) {
          workspaceId
          workspaceRootPath
          displayName
          kind
        }
      }
    `;

    const first = await execGraphql<{
      workspaceMetadata: {
        workspaceId: string;
        workspaceRootPath: string;
        displayName: string;
        kind: string;
      };
    }>(metadataQuery, { rootPath: rootPathWithTrailingSeparator });

    expect(first.workspaceMetadata).toEqual({
      workspaceId: expectedWorkspaceId,
      workspaceRootPath: expectedRootPath,
      displayName: "test_ws_root",
      kind: "filesystem",
    });
    expect(workspaceManager.getWorkspaceById(expectedWorkspaceId)).toBeUndefined();
    expect(new Set(workspaceManager.getAllWorkspaces().map((ws) => ws.workspaceId))).toEqual(initialIds);

    const repeated = await execGraphql<{
      workspaceMetadata: { workspaceId: string; workspaceRootPath: string };
    }>(metadataQuery, { rootPath });

    expect(repeated.workspaceMetadata.workspaceId).toBe(expectedWorkspaceId);
    expect(repeated.workspaceMetadata.workspaceRootPath).toBe(expectedRootPath);
    expect(workspaceManager.getWorkspaceById(expectedWorkspaceId)).toBeUndefined();

    const createMutation = `
      mutation CreateWorkspace($input: CreateWorkspaceInput!) {
        createWorkspace(input: $input) {
          workspaceId
          absolutePath
        }
      }
    `;

    const created = await execGraphql<{
      createWorkspace: { workspaceId: string; absolutePath: string | null };
    }>(createMutation, { input: { rootPath } });

    expect(created.createWorkspace.workspaceId).toBe(expectedWorkspaceId);
    expect(created.createWorkspace.absolutePath).toBe(expectedRootPath);
    await expect(getWorkspaceFileExplorerState(expectedWorkspaceId)).resolves.toMatchObject({
      hasFileExplorer: false,
      watcher: null,
      leaseCount: 0,
    });
  });

  it("creates and lists the temp workspace with the backend-selected app-data-relative path", async () => {
    const appDataDir = path.join(tempRoot, "server-data");
    const expectedTempRoot = path.join(appDataDir, "temp_workspace");
    useIsolatedWorkspaceConfig(appDataDir, expectedTempRoot);

    const listQuery = `
      query GetWorkspaces {
        workspaces {
          workspaceId
          absolutePath
          isTemp
        }
      }
    `;

    const listResult = await execGraphql<{
      workspaces: Array<{
        workspaceId: string;
        absolutePath: string | null;
        isTemp: boolean;
      }>;
    }>(listQuery);

    const found = listResult.workspaces.find((ws) => ws.workspaceId === "temp_ws_default");
    expect(found).toBeTruthy();
    expect(found?.absolutePath).toBe(expectedTempRoot);
    expect(found?.isTemp).toBe(true);
  });

  it("lists only temp_ws_default for the configured temp root and cleans duplicate persisted filesystem entries", async () => {
    const appDataDir = path.join(tempRoot, "server-data");
    const configuredTempRoot = path.join(appDataDir, "temp_workspace");
    const regularRoot = path.join(tempRoot, "regular_ws");
    fs.mkdirSync(regularRoot, { recursive: true });
    useIsolatedWorkspaceConfig(appDataDir, configuredTempRoot);

    const configuredTempFilesystemId = buildFilesystemWorkspaceId(configuredTempRoot);
    const regularWorkspaceId = buildFilesystemWorkspaceId(regularRoot);
    writeRegistryRecord(
      appDataDir,
      registryRecordForRoots([configuredTempRoot, regularRoot]),
    );
    resetWorkspaceRegistryStoreForTest();

    const listQuery = `
      query GetWorkspaces {
        workspaces {
          workspaceId
          workspaceRootPath
          absolutePath
          kind
          isTemp
        }
      }
    `;

    const listResult = await execGraphql<{
      workspaces: Array<{
        workspaceId: string;
        workspaceRootPath: string | null;
        absolutePath: string | null;
        kind: string;
        isTemp: boolean;
      }>;
    }>(listQuery);

    const rowsForConfiguredTempRoot = listResult.workspaces.filter(
      (workspace) => workspace.absolutePath === configuredTempRoot,
    );
    expect(rowsForConfiguredTempRoot).toEqual([
      expect.objectContaining({
        workspaceId: "temp_ws_default",
        workspaceRootPath: configuredTempRoot,
        kind: "temp",
        isTemp: true,
      }),
    ]);
    expect(
      listResult.workspaces.some((workspace) => workspace.workspaceId === configuredTempFilesystemId),
    ).toBe(false);
    expect(listResult.workspaces).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          workspaceId: regularWorkspaceId,
          workspaceRootPath: regularRoot,
          kind: "filesystem",
          isTemp: false,
        }),
      ]),
    );
    expect(readRegistryRecord(appDataDir)).toEqual(registryRecordForRoots([regularRoot]));
    await expect(
      workspaceManager.getRegisteredWorkspaceRootPath(configuredTempFilesystemId),
    ).resolves.toBeNull();
    expectNoWorkspaceRegistryWriteArtifacts(appDataDir);
  });

  it("resolves createWorkspace for the configured temp root to temp_ws_default without persisting a filesystem entry", async () => {
    const appDataDir = path.join(tempRoot, "server-data");
    const configuredTempRoot = path.join(appDataDir, "temp_workspace");
    useIsolatedWorkspaceConfig(appDataDir, configuredTempRoot);
    const configuredTempFilesystemId = buildFilesystemWorkspaceId(configuredTempRoot);

    const createMutation = `
      mutation CreateWorkspace($input: CreateWorkspaceInput!) {
        createWorkspace(input: $input) {
          workspaceId
          workspaceRootPath
          absolutePath
          kind
          isTemp
        }
      }
    `;
    const listQuery = `
      query GetWorkspaces {
        workspaces {
          workspaceId
          absolutePath
          kind
          isTemp
        }
      }
    `;

    const created = await execGraphql<{
      createWorkspace: {
        workspaceId: string;
        workspaceRootPath: string;
        absolutePath: string | null;
        kind: string;
        isTemp: boolean;
      };
    }>(createMutation, { input: { rootPath: `${configuredTempRoot}/.` } });

    expect(created.createWorkspace).toMatchObject({
      workspaceId: "temp_ws_default",
      workspaceRootPath: configuredTempRoot,
      absolutePath: configuredTempRoot,
      kind: "temp",
      isTemp: true,
    });
    expect(readRegistryRecord(appDataDir)[configuredTempFilesystemId]).toBeUndefined();
    await expect(
      workspaceManager.getRegisteredWorkspaceRootPath(configuredTempFilesystemId),
    ).resolves.toBeNull();

    const listResult = await execGraphql<{
      workspaces: Array<{
        workspaceId: string;
        absolutePath: string | null;
        kind: string;
        isTemp: boolean;
      }>;
    }>(listQuery);
    expect(
      listResult.workspaces.filter((workspace) => workspace.absolutePath === configuredTempRoot),
    ).toEqual([
      expect.objectContaining({
        workspaceId: "temp_ws_default",
        kind: "temp",
        isTemp: true,
      }),
    ]);
    expectNoWorkspaceRegistryWriteArtifacts(appDataDir);
  });

  it("preserves a seeded registry when GraphQL workspace listing and creation overlap", async () => {
    const appDataDir = path.join(tempRoot, "server-data");
    const configuredTempRoot = path.join(appDataDir, "temp_workspace");
    useIsolatedWorkspaceConfig(appDataDir, configuredTempRoot);
    const existingRoots = ["existing-a", "existing-b", "existing-c"].map((name) => {
      const rootPath = path.join(tempRoot, name);
      fs.mkdirSync(rootPath, { recursive: true });
      return rootPath;
    });
    const newRoot = path.join(tempRoot, "created-during-list");
    fs.mkdirSync(newRoot, { recursive: true });
    writeRegistryRecord(appDataDir, registryRecordForRoots(existingRoots));
    resetWorkspaceRegistryStoreForTest();

    const listQuery = `
      query GetWorkspaces {
        workspaces {
          workspaceId
          workspaceRootPath
        }
      }
    `;
    const createMutation = `
      mutation CreateWorkspace($input: CreateWorkspaceInput!) {
        createWorkspace(input: $input) {
          workspaceId
          workspaceRootPath
          kind
          isTemp
        }
      }
    `;

    const [listResult, created] = await Promise.all([
      execGraphql<{
        workspaces: Array<{ workspaceId: string; workspaceRootPath: string | null }>;
      }>(listQuery),
      execGraphql<{
        createWorkspace: {
          workspaceId: string;
          workspaceRootPath: string;
          kind: string;
          isTemp: boolean;
        };
      }>(createMutation, { input: { rootPath: newRoot } }),
    ]);

    expect(listResult.workspaces).toEqual(
      expect.arrayContaining(
        existingRoots.map((rootPath) =>
          expect.objectContaining({
            workspaceId: buildFilesystemWorkspaceId(rootPath),
            workspaceRootPath: rootPath,
          }),
        ),
      ),
    );
    expect(created.createWorkspace).toMatchObject({
      workspaceId: buildFilesystemWorkspaceId(newRoot),
      workspaceRootPath: newRoot,
      kind: "filesystem",
      isTemp: false,
    });
    expect(Object.values(readRegistryRecord(appDataDir)).sort()).toEqual(
      [...existingRoots, newRoot].sort(),
    );
    expectNoWorkspaceRegistryWriteArtifacts(appDataDir);
  });

  it("rejects removing the default temp workspace", async () => {
    const removeMutation = `
      mutation RemoveWorkspace($input: RemoveWorkspaceInput!) {
        removeWorkspace(input: $input) {
          success
          message
          workspaceId
          workspaceRootPath
        }
      }
    `;

    const removed = await execGraphql<{
      removeWorkspace: {
        success: boolean;
        message: string;
        workspaceId: string;
        workspaceRootPath: string | null;
      };
    }>(removeMutation, { input: { workspaceId: "temp_ws_default" } });

    expect(removed.removeWorkspace).toMatchObject({
      success: false,
      workspaceId: "temp_ws_default",
      workspaceRootPath: null,
    });
    expect(removed.removeWorkspace.message).toContain("Only registered filesystem workspaces");
  });

  it("creates and lists the temp workspace using the configured relative override under app data dir", async () => {
    const appDataDir = path.join(tempRoot, "server-data");
    const expectedTempRoot = path.join(appDataDir, "isolated-temp-workspace");
    fs.mkdirSync(appDataDir, { recursive: true });
    process.env.AUTOBYTEUS_TEMP_WORKSPACE_DIR = "isolated-temp-workspace";

    const config = new AppConfig();
    config.setCustomAppDataDir(appDataDir);

    vi.spyOn(appConfigProvider, "config", "get").mockReturnValue(config);

    const listQuery = `
      query GetWorkspaces {
        workspaces {
          workspaceId
          absolutePath
          isTemp
        }
      }
    `;

    const listResult = await execGraphql<{
      workspaces: Array<{
        workspaceId: string;
        absolutePath: string | null;
        isTemp: boolean;
      }>;
    }>(listQuery);

    const found = listResult.workspaces.find((ws) => ws.workspaceId === "temp_ws_default");
    expect(found).toBeTruthy();
    expect(found?.absolutePath).toBe(expectedTempRoot);
    expect(found?.isTemp).toBe(true);
  });
});
