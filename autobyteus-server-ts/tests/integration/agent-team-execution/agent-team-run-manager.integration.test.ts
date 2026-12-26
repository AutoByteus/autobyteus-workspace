import { SETTINGS_LAUNCH_SOURCE } from "../../../src/agent-collaboration/domain/launch-configuration-source.js";
const settingsSave = { mayStop: "none", launchSource: SETTINGS_LAUNCH_SOURCE } as const;
import { testViewStreams } from "../../helpers/view-streams.js";
import { teamMembershipTestCollaborators } from "../../helpers/team-membership-test-collaborators.js";
import { noDelegations, openTaskRecords } from "../../helpers/no-delegations.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentMemoryLayout } from "../../../src/agent-memory/store/agent-memory-layout.js";
import { AgentMemoryLocationService } from "../../../src/agent-memory/services/agent-memory-location-service.js";
import { AgentRunIdentityAllocator } from "../../../src/agent-execution/services/agent-run-identity-allocator.js";
import type { FlatTeamExecutionCallbacks } from "../../../src/agent-team-execution/local/flat-team-execution-callbacks.js";
import type { FlatTeamExecutionFactory } from "../../../src/agent-team-execution/local/flat-team-execution-factory.js";
import { FlatAgentExecutionContext, FlatTeamExecutionContext } from "../../../src/agent-team-execution/local/flat-team-execution-context.js";
import { TeamBackendKind } from "../../../src/agent-team-execution/domain/team-backend-kind.js";
import { TeamRunContext } from "../../../src/agent-team-execution/domain/team-run-context.js";
import { TeamRun } from "../../../src/agent-team-execution/domain/team-run.js";
import { AgentTeamRunManager } from "../../../src/agent-team-execution/services/agent-team-run-manager.js";
import { ActiveCollaborationRootDirectory } from "../../../src/agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { TeamRunService } from "../../../src/agent-team-execution/services/team-run-service.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { TeamRunHistoryCatalogService } from "../../../src/run-history/services/team-run-history-catalog-service.js";
import { TeamRunExecutionTreeStore } from "../../../src/run-history/store/team-run-execution-tree-store.js";
import { TeamRunExecutionTreeLocationService } from "../../../src/run-history/services/team-run-execution-tree-location-service.js";
import type { RunModelSelectionValidator } from "../../../src/llm-management/services/run-model-selection-service.js";
import { testAgentNode, testTeamRunConfig } from "../../fixtures/current-team-run-fixtures.js";
import { NO_FILES_RECEIVED, NO_PEER_CHANNEL } from "../../helpers/explicit-host-collaborators.js";
import { NO_ROUTED_RUNS, NO_TURN_FAILURE_STOPS } from "../../helpers/run-routing-fakes.js";

const tempDirs: string[] = [];
const createMemoryDir = async (): Promise<string> => {
  const value = await fs.mkdtemp(path.join(os.tmpdir(), "agent-team-run-manager-current-"));
  tempDirs.push(value);
  return value;
};

const validSelection = ({ selection }: Parameters<RunModelSelectionValidator["validate"]>[0]) => ({
  kind: "valid" as const,
  selection: { ...selection, llmConfig: selection.llmConfig as Record<string, unknown> | null },
  continuation: "same_session" as const,
});
const modelSelectionValidator = Object.freeze({
  validateMany: async (inputs: Parameters<RunModelSelectionValidator["validateMany"]>[0]) => inputs.map(validSelection),
  validate: vi.fn(async input => validSelection(input)),
});

const memberExecutionContextBuilder = Object.freeze({ build: vi.fn() });
const isolatedRootDirectory = (): ActiveCollaborationRootDirectory => new ActiveCollaborationRootDirectory();

const initializeTaskIdentityAllocator = (): AgentRunIdentityAllocator =>
  new AgentRunIdentityAllocator({
    agentDefinitionService: {
      getAgentDefinitionById: async (id: string) => ({ id, name: id }) as never,
    },
  });

afterEach(async () => {
  vi.clearAllMocks();
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

const createConfig = (runtimeKinds: readonly RuntimeKind[]) => {
  const children = runtimeKinds.map((runtimeKind, index) => testAgentNode(
    index === 0 ? "/Coordinator" : `/Member${index}`,
    {
      agentRunId: index === 0 ? "run-coordinator" : `run-member-${index}`,
      runtimeKind,
    },
  ));
  return testTeamRunConfig({
    rootTeamRunId: "team-runtime-root",
    rootTeamDefinitionId: "team-def-mixed-only",
    coordinatorAddress: "/Coordinator",
    children,
  });
};

const createFactory = (input: {
  active?: boolean;
  terminateResult?: { accepted: boolean; code?: string; message?: string };
  beforeBackendReturn?: (callbacks: FlatTeamExecutionCallbacks) => Promise<void>;
} = {}) => {
  const state = { active: input.active ?? true };
  const callbacks: FlatTeamExecutionCallbacks[] = [];
  const backends: Array<Record<string, unknown>> = [];
  const materialize = vi.fn(async (
    request: Parameters<FlatTeamExecutionFactory["beginMaterialization"]>[0],
  ) => {
    callbacks.push(request.callbacks);
    const runtimeContext = new FlatTeamExecutionContext({ configuredMemberActivationMode: request.activationMode });
    const context = new TeamRunContext({
      physicalScope: request.physicalScope,
      teamRunId: request.membership.teamNode.teamRunId,
      teamBackendKind: TeamBackendKind.MIXED,
      membership: request.membership,
      applicationBinding: request.applicationBinding,
      runtimeContext,
    });
    const backend = {
      teamRunId: request.membership.teamNode.teamRunId,
      teamBackendKind: TeamBackendKind.MIXED,
      getTeamRunContext: () => context,
      getRuntimeContext: () => runtimeContext,
      isActive: () => state.active,
      isTerminated: () => !state.active,
      getLeafAgentStatusSnapshots: () => [],
      hasOpenExecutionWork: () => false,
      terminate: vi.fn(async () => {
        const result = input.terminateResult ?? { accepted: true };
        if (result.accepted) state.active = false;
        return result;
      }),
      freezeForRootTermination: () => ({
        fenceAgentRunsForRootShutdown: vi.fn(async () => ({ accepted: true })),
        interruptActiveTurns: vi.fn(async () => ({ accepted: true })),
        prepareMemberRuns: vi.fn(async () => undefined),
        finish: vi.fn(async () => backend.terminate()),
      }),
    };
    backends.push(backend);
    await input.beforeBackendReturn?.(request.callbacks);
    return Object.freeze({
      teamRun: new TeamRun(context, backend as never),
      commitAfterDurability: vi.fn(),
      abort: vi.fn(async () => undefined),
    });
  });
  // The current synchronous materialization contract; `materialize` records each request for assertions.
  const beginMaterialization = (request: Parameters<FlatTeamExecutionFactory["beginMaterialization"]>[0]) => {
    let attempt: ReturnType<typeof materialize> | null = null;
    return { prepare: () => attempt ??= materialize(request), cancel: vi.fn(), release: vi.fn(async () => ({ accepted: true })) };
  };
  return {
    factory: { beginMaterialization } as unknown as FlatTeamExecutionFactory,
    materialize,
    callbacks,
    backends,
    state,
  };
};

const exactTeamRunService = (
  manager: AgentTeamRunManager,
  memoryDir: string,
  catalog: Pick<TeamRunHistoryCatalogService, "recordTeamRunTerminated" | "recordTeamRunRestored"> = {
    recordTeamRunRestored: vi.fn(async () => undefined), recordTeamRunTerminated: vi.fn(async () => undefined),
  },
): TeamRunService => {
  return new TeamRunService({ ...NO_ROUTED_RUNS, turnFailureStops: NO_TURN_FAILURE_STOPS,
    agentTeamRunManager: manager,
    memoryDir,
    memoryLocationService: new AgentMemoryLocationService({
      memoryDir,
      locationService: new TeamRunExecutionTreeLocationService({ memoryDir, manager }),
    }),
    agentRunIdentityAllocator: {
      allocateForAgentDefinition: vi.fn(async () => "run-unused-by-stopped-config"),
    },
    teamRunHistoryCatalogService: catalog as TeamRunHistoryCatalogService,
    tokenUsageReadiness: {
      assertCurrentSchemaReady: vi.fn(),
      assertExistingRunRestoreReady: vi.fn(),
    },
    definitionAdmissionService: {
      requireAvailable: vi.fn(),
    },
  });
};

describe("AgentTeamRunManager strict current V2 package integration", () => {
  it.each([
    [[RuntimeKind.AUTOBYTEUS]],
    [[RuntimeKind.CODEX_APP_SERVER]],
    [[RuntimeKind.CLAUDE_AGENT_SDK]],
    [[RuntimeKind.AUTOBYTEUS, RuntimeKind.CODEX_APP_SERVER, RuntimeKind.CLAUDE_AGENT_SDK]],
  ] as const)("creates exactly one admitted root and the two-file current package (tree V3 + messages) for %j", async (runtimeKinds) => {
    const memoryDir = await createMemoryDir();
    const config = createConfig(runtimeKinds);
    const factory = createFactory();
    const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(), memoryDir, flatTeamExecutionFactory: factory.factory, memberExecutionContextBuilder: memberExecutionContextBuilder as never, activeRootDirectory: isolatedRootDirectory(), modelSelectionValidator });

    const run = await manager.createTeamRun({ config, teamDefinitionName: "Runtime Team" });

    expect(run.teamRunId).toBe("team-runtime-root");
    const checkpoint = run.getExecutionCheckpoint();
    expect(checkpoint).toEqual({
      rootTeamRunId: "team-runtime-root",
      changeSequence: 0,
      hasOpenExecutionWork: false,
    });
    expect(Object.isFrozen(checkpoint)).toBe(true);
    expect(manager.getActiveTeamRun(run.teamRunId)).toBe(run);
    expect(manager.listActiveTeamRunIds()).toEqual([run.teamRunId]);
    expect(factory.materialize).toHaveBeenCalledWith(expect.objectContaining({
      membership: expect.objectContaining({ teamNode: config.rootTeam }),
      activationMode: "fresh",
      callbacks: expect.objectContaining({
        buildMemberExecutionContext: expect.any(Function),
        publishAgentEvent: expect.any(Function),
        commitPlatformBindingChange: expect.any(Function),
        applicationExecutionContext: expect.any(Function),
      }),
    }));
    const rootDir = new AgentMemoryLayout(memoryDir).getTeamDirPath({
      rootTeamRunId: run.teamRunId,
      ancestorTeamRunIds: [],
    });
    const entries = (await fs.readdir(rootDir)).filter((name) => name.endsWith(".json") || name.endsWith(".jsonl"));
    expect(entries.sort()).toEqual([
      "team_communication_messages_active.jsonl",
      "team_run_execution_tree.json",
    ]);
    const tree = JSON.parse(await fs.readFile(path.join(rootDir, "team_run_execution_tree.json"), "utf8"));
    expect(tree).toMatchObject({
      rootTeam: {
        address: "/",
        teamRunId: run.teamRunId,
        coordinatorAddress: "/Coordinator",
        defaultLaunchConfiguration: config.rootTeam.defaultLaunchConfiguration,
      },
    });
    for (const member of tree.rootTeam.members) {
      if ("agentRunId" in member && member.launchConfiguration.runtimeKind === RuntimeKind.AUTOBYTEUS) {
        expect(member.platformAgentRunId).toBeNull();
      }
    }
    await expect(manager.createTeamRun({ config, teamDefinitionName: "Duplicate" })).rejects.toThrow(
      "already managed",
    );
  });

  it("org-teams-follow-definition: a Team unit of an Org keeps its containedIn on its stored tree (team space, contract §3)", async () => {
    const memoryDir = await createMemoryDir();
    const config = createConfig([RuntimeKind.CODEX_APP_SERVER]);
    const factory = createFactory();
    const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(), memoryDir, flatTeamExecutionFactory: factory.factory, memberExecutionContextBuilder: memberExecutionContextBuilder as never, activeRootDirectory: isolatedRootDirectory(), modelSelectionValidator: modelSelectionValidator as never, remoteChannel: NO_PEER_CHANNEL });
    const containedIn = { orgRunId: "org_1", address: "/software_engineering_team" } as const;
    const run = await manager.createTeamRun({ config, teamDefinitionName: "Software Engineering Team", containedIn: containedIn as never });
    expect(run.getExecutionTreeSnapshot().containedIn).toEqual(containedIn);
    const rootDir = new AgentMemoryLayout(memoryDir).getTeamDirPath({ rootTeamRunId: run.teamRunId, ancestorTeamRunIds: [] });
    const stored = JSON.parse(await fs.readFile(path.join(rootDir, "team_run_execution_tree.json"), "utf8"));
    expect(stored.containedIn).toEqual(containedIn);
    expect(stored.rootTeam.members.map((member: { address: string }) => member.address)).toEqual(["/Coordinator"]);
    expect(stored).not.toHaveProperty("delegatedFrom");
  });

  it("supplies only root-neutral local Team callbacks during materialization", async () => {
    const memoryDir = await createMemoryDir();
    const config = createConfig([RuntimeKind.AUTOBYTEUS]);
    const beforeBackendReturn = vi.fn(async (callbacks: FlatTeamExecutionCallbacks) => {
      expect(Object.keys(callbacks).sort()).toEqual([
        "applicationExecutionContext",
        "assertExecutionInputAllowed",
        "buildMemberExecutionContext",
        "commitPlatformBindingChange",
        "projectRunRoot",
        "publishAgentEvent",
      ]);
      // The Project root its members are told (autobyteus-347) is this Team root itself, named by kind and run only.
      expect(callbacks.projectRunRoot?.()).toEqual({ kind: "agent_team", runId: config.rootTeam.teamRunId });
    });
    const factory = createFactory({ beforeBackendReturn });
    const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(), memoryDir, flatTeamExecutionFactory: factory.factory, memberExecutionContextBuilder: memberExecutionContextBuilder as never, activeRootDirectory: isolatedRootDirectory(), modelSelectionValidator });

    const root = await manager.createTeamRun({ config, teamDefinitionName: "Resolver Team" });
    await expect(manager.terminateTeamRun(root.teamRunId)).resolves.toBe(true);
    expect(beforeBackendReturn).toHaveBeenCalledOnce();
  });

  it("restores the strict current package (tree V3 + messages) and rebuilds runtime context from current tree identity", async () => {
    const memoryDir = await createMemoryDir();
    const config = createConfig([RuntimeKind.CODEX_APP_SERVER, RuntimeKind.CLAUDE_AGENT_SDK]);
    const initialFactory = createFactory();
    const initial = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(), memoryDir, flatTeamExecutionFactory: initialFactory.factory, memberExecutionContextBuilder: memberExecutionContextBuilder as never, activeRootDirectory: isolatedRootDirectory(), modelSelectionValidator });
    await initial.createTeamRun({ config, teamDefinitionName: "Restorable Team" });
    initialFactory.state.active = false;
    expect(initial.getActiveTeamRun(config.rootTeam.teamRunId)).toBeNull();
    expect(initial.getManagedTeamRun(config.rootTeam.teamRunId)).not.toBeNull();

    const restoredFactory = createFactory();
    const restoredManager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(), memoryDir, flatTeamExecutionFactory: restoredFactory.factory, memberExecutionContextBuilder: memberExecutionContextBuilder as never, activeRootDirectory: isolatedRootDirectory(), modelSelectionValidator });
    const restored = await restoredManager.restoreTeamRun(config.rootTeam.teamRunId);

    expect(restored.getExecutionTreeSnapshot()).toMatchObject({
      rootTeam: {
        address: "/",
        teamRunId: config.rootTeam.teamRunId,
        defaultLaunchConfiguration: config.rootTeam.defaultLaunchConfiguration,
      },
    });
    expect(restored.getCommunicationSnapshot()).toEqual({
      schemaVersion: 1,
      rootTeamRunId: config.rootTeam.teamRunId,
      messages: [],
    });
    expect(restoredFactory.materialize).toHaveBeenCalledWith(expect.objectContaining({
      membership: expect.objectContaining({ teamNode: expect.objectContaining({ teamRunId: config.rootTeam.teamRunId }) }),
      activationMode: "restore",
    }));
    const restoredRuntime = (restoredFactory.backends[0]?.getRuntimeContext as (() => FlatTeamExecutionContext))();
    expect(restoredRuntime.configuredMemberActivationMode).toBe("restore");
  });

  it("emits root lifecycle transitions and unregisters only after accepted termination", async () => {
    const memoryDir = await createMemoryDir();
    const config = createConfig([RuntimeKind.AUTOBYTEUS]);
    const factory = createFactory();
    const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(), memoryDir, flatTeamExecutionFactory: factory.factory, memberExecutionContextBuilder: memberExecutionContextBuilder as never, activeRootDirectory: isolatedRootDirectory(), modelSelectionValidator });
    const snapshots: Array<{ teamRunId: string; isActive: boolean; ending: string | null }> = [];
    manager.subscribeToLifecycle(config.rootTeam.teamRunId, (snapshot) => snapshots.push(snapshot));

    await manager.createTeamRun({ config, teamDefinitionName: "Lifecycle Team" });
    await expect(manager.terminateTeamRun(config.rootTeam.teamRunId)).resolves.toBe(true);

    expect(snapshots).toEqual([
      { teamRunId: config.rootTeam.teamRunId, isActive: true, ending: null },
      // autobyteus-278 F-004: the real root reports a terminate as a stop (not an idle shutdown).
      { teamRunId: config.rootTeam.teamRunId, isActive: false, ending: "stopped" },
    ]);
    expect(manager.getManagedTeamRun(config.rootTeam.teamRunId)).toBeNull();
    await expect(manager.terminateTeamRun(config.rootTeam.teamRunId)).resolves.toBe(false);
  });

  it("holds one exact-ID transition lane across unmanaged deletion and restore registration", async () => {
    const memoryDir = await createMemoryDir();
    const config = createConfig([RuntimeKind.AUTOBYTEUS]);
    const factory = createFactory();
    const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(), memoryDir, flatTeamExecutionFactory: factory.factory, memberExecutionContextBuilder: memberExecutionContextBuilder as never, activeRootDirectory: isolatedRootDirectory(), modelSelectionValidator });
    await manager.createTeamRun({ config, teamDefinitionName: "Lane Team" });
    await expect(manager.terminateTeamRun(config.rootTeam.teamRunId)).resolves.toBe(true);
    // The fake factory shares lifecycle state across backends; a restored backend is a fresh active owner.
    factory.state.active = true;

    let releaseDeletion!: () => void;
    const deletionBarrier = new Promise<void>((resolve) => { releaseDeletion = resolve; });
    let reportMutationEntered!: () => void;
    const mutationEntered = new Promise<void>((resolve) => { reportMutationEntered = resolve; });
    const deletion = manager.withInactiveHistoryMutation(config.rootTeam.teamRunId, async () => {
      reportMutationEntered();
      await deletionBarrier;
      return "deleted";
    });
    await mutationEntered;
    let restoreSettled = false;
    const restore = manager.restoreTeamRun(config.rootTeam.teamRunId).then((root) => {
      restoreSettled = true;
      return root;
    });
    await Promise.resolve();
    expect(restoreSettled).toBe(false);

    releaseDeletion();
    await expect(deletion).resolves.toEqual({ kind: "completed", value: "deleted" });
    await expect(restore).resolves.toMatchObject({ teamRunId: config.rootTeam.teamRunId });
    await expect(manager.withInactiveHistoryMutation(config.rootTeam.teamRunId, async () => "unexpected"))
      .resolves.toEqual({ kind: "managed" });
  });


  it("refuses Team archive and unarchive after Restore owns the exact-root lane", async () => {
    const memoryDir = await createMemoryDir();
    const config = createConfig([RuntimeKind.AUTOBYTEUS]);
    let materializations = 0;
    let reportRestoreEntered!: () => void;
    let releaseRestore!: () => void;
    const restoreEntered = new Promise<void>((resolve) => { reportRestoreEntered = resolve; });
    const restoreBarrier = new Promise<void>((resolve) => { releaseRestore = resolve; });
    const factory = createFactory({ beforeBackendReturn: async () => {
      if (++materializations === 2) { reportRestoreEntered(); await restoreBarrier; }
    } });
    const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(), memoryDir, flatTeamExecutionFactory: factory.factory,
      memberExecutionContextBuilder: memberExecutionContextBuilder as never,
      activeRootDirectory: isolatedRootDirectory(), modelSelectionValidator });
    const root = await manager.createTeamRun({ config, teamDefinitionName: "Lane Team" });
    const catalog = new TeamRunHistoryCatalogService(memoryDir, { teamRunManager: manager });
    await catalog.recordTeamRunCreated({ tree: root.getExecutionTreeSnapshot() });
    await manager.terminateTeamRun(root.teamRunId);
    factory.state.active = true;
    const restore = manager.restoreTeamRun(root.teamRunId);
    await restoreEntered;
    const archive = catalog.archiveTeamRun(root.teamRunId);
    const unarchive = catalog.unarchiveTeamRun(root.teamRunId);
    releaseRestore();
    await restore;
    await expect(archive).resolves.toMatchObject({ success: false, message: expect.stringContaining("active") });
    await expect(unarchive).resolves.toMatchObject({ success: false, message: expect.stringContaining("active") });
    const teamDir = new AgentMemoryLayout(memoryDir).getTeamDirPath({ rootTeamRunId: root.teamRunId, ancestorTeamRunIds: [] });
    expect((await new TeamRunExecutionTreeStore().read(teamDir, root.teamRunId))?.archivedAt).toBeNull();
    expect((await catalog.getCatalogRow(root.teamRunId))?.archivedAt).toBeNull();
  });

  it.each(["archive", "unarchive"] as const)("holds Team %s's manager lane through tree/index commit before Restore", async (operation) => {
    const memoryDir = await createMemoryDir();
    const config = createConfig([RuntimeKind.AUTOBYTEUS]);
    const factory = createFactory();
    const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(), memoryDir, flatTeamExecutionFactory: factory.factory,
      memberExecutionContextBuilder: memberExecutionContextBuilder as never,
      activeRootDirectory: isolatedRootDirectory(), modelSelectionValidator });
    const root = await manager.createTeamRun({ config, teamDefinitionName: "Lane Team" });
    await manager.terminateTeamRun(root.teamRunId);
    factory.state.active = true;
    let reportTreeWrite!: () => void;
    let releaseTreeWrite!: () => void;
    const treeWriteStarted = new Promise<void>((resolve) => { reportTreeWrite = resolve; });
    const treeWriteBarrier = new Promise<void>((resolve) => { releaseTreeWrite = resolve; });
    const treeStore = new TeamRunExecutionTreeStore();
    const catalog = new TeamRunHistoryCatalogService(memoryDir, { teamRunManager: manager, executionTreeStore: treeStore });
    await catalog.recordTeamRunCreated({ tree: root.getExecutionTreeSnapshot() });
    if (operation === "unarchive") await catalog.archiveTeamRun(root.teamRunId);
    const realWrite = treeStore.write.bind(treeStore);
    vi.spyOn(treeStore, "write").mockImplementationOnce(async (dir, tree) => {
      reportTreeWrite();
      await treeWriteBarrier;
      return realWrite(dir, tree);
    });
    const mutation = operation === "archive"
      ? catalog.archiveTeamRun(root.teamRunId)
      : catalog.unarchiveTeamRun(root.teamRunId);
    await treeWriteStarted;
    const restore = manager.restoreTeamRun(root.teamRunId);
    await Promise.resolve();
    expect(factory.materialize).toHaveBeenCalledTimes(1);
    releaseTreeWrite();
    await expect(mutation).resolves.toMatchObject({ success: true });
    await Promise.allSettled([restore]);
    expect(factory.materialize).toHaveBeenCalledTimes(2);
    expect((await catalog.getCatalogRow(root.teamRunId))?.archivedAt === null).toBe(operation === "unarchive");
  });

  it("rejects active updates, then persists a stopped narrow patch for the next restore", async () => {
    const memoryDir = await createMemoryDir();
    const config = createConfig([RuntimeKind.CODEX_APP_SERVER]);
    const factory = createFactory();
    const validate: RunModelSelectionValidator["validate"] = vi.fn(async ({ selection }) => ({
      kind: "valid" as const,
      selection,
      continuation: "same_session" as const,
    }));
    const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(),
      memoryDir,
      flatTeamExecutionFactory: factory.factory,
      memberExecutionContextBuilder: memberExecutionContextBuilder as never,
      activeRootDirectory: isolatedRootDirectory(),
      modelSelectionValidator: { validate, validateMany: (inputs) => Promise.all(inputs.map((input) => validate(input))) },
    });
    const root = await manager.createTeamRun({ config, teamDefinitionName: "Editable Team" });
    const initialTree = root.getExecutionTreeSnapshot();
    const patch = [{
      scopeKind: "CONFIGURED_TEAM" as const,
      scopeAddress: "/",
      runtimeKind: config.rootTeam.defaultLaunchConfiguration.runtimeKind,
      llmModelIdentifier: config.rootTeam.defaultLaunchConfiguration.llmModelIdentifier,
      llmConfig: { reasoning_effort: "high", service_tier: "priority" },
    }];

    await expect(manager.updateSelections({ ...settingsSave,
      teamRunId: root.teamRunId,
      selectionPatches: patch,
    })).resolves.toMatchObject({ outcome: "RUN_ACTIVE", success: false });
    expect(validate).not.toHaveBeenCalled();

    await expect(manager.terminateTeamRun(root.teamRunId)).resolves.toBe(true);
    const updated = await manager.updateSelections({ ...settingsSave,
      teamRunId: root.teamRunId,
      selectionPatches: patch,
    });
    expect(updated).toMatchObject({
      outcome: "UPDATED",
      success: true,
      isActive: false,
      canonical: {
        rootTeam: {
          teamRunId: root.teamRunId,
          defaultLaunchConfiguration: {
            llmConfig: { reasoning_effort: "high", service_tier: "priority" },
          },
        },
      },
    });
    expect(updated.canonical?.rootTeam.members[0]).toMatchObject({
      launchConfiguration: initialTree.rootTeam.members[0] && "launchConfiguration" in initialTree.rootTeam.members[0]
        ? { llmConfig: initialTree.rootTeam.members[0].launchConfiguration.llmConfig }
        : undefined,
    });
    expect(validate).toHaveBeenCalledWith({
      context: expect.objectContaining({
        runtimeKind: initialTree.rootTeam.defaultLaunchConfiguration.runtimeKind,
        currentModelIdentifier: initialTree.rootTeam.defaultLaunchConfiguration.llmModelIdentifier,
      }),
      selection: expect.objectContaining({
        llmModelIdentifier: patch[0].llmModelIdentifier,
        llmConfig: patch[0].llmConfig,
      }),
    });

    factory.state.active = true;
    const restored = await manager.restoreTeamRun(root.teamRunId);
    expect(restored.teamRunId).toBe(root.teamRunId);
    expect(factory.materialize).toHaveBeenLastCalledWith(
      expect.objectContaining({
        activationMode: "restore",
        membership: expect.objectContaining({ teamNode: expect.objectContaining({
          defaultLaunchConfiguration: expect.objectContaining({ llmConfig: patch[0].llmConfig }),
        }) }),
      }),
    );
  });

  it("changes a delegating Team and its copy concurrently; a waiting restore publishes after the stop record", async () => {
    const memoryDir = await createMemoryDir();
    const parent = createFactory(), copy = createFactory();
    const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL,
      receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(),
      memoryDir, memberExecutionContextBuilder: memberExecutionContextBuilder as never,
      activeRootDirectory: isolatedRootDirectory(), modelSelectionValidator,
      flatTeamExecutionFactory: {
        beginMaterialization: (request: Parameters<FlatTeamExecutionFactory["beginMaterialization"]>[0]) =>
          (request.membership.teamNode.teamRunId === "copy" ? copy : parent).factory.beginMaterialization(request),
      } as FlatTeamExecutionFactory,
    });
    const main = await manager.createTeamRun({ config: createConfig([RuntimeKind.CODEX_APP_SERVER]), teamDefinitionName: "Parent" });
    const child = await manager.createTeamRun({
      config: testTeamRunConfig({ rootTeamRunId: "copy", coordinatorAddress: "/writer",
        children: [testAgentNode("/writer", { agentRunId: "copy-writer", runtimeKind: RuntimeKind.CODEX_APP_SERVER })] }),
      teamDefinitionName: "Copy",
      delegatedFrom: { delegatingRun: { kind: "agent_team", runId: main.teamRunId }, delegatorAgentRunId: "run-coordinator" },
    });
    const events: string[] = [];
    let release!: () => void;
    const record = new Promise<void>(resolve => { release = resolve; });
    const service = exactTeamRunService(manager, memoryDir, {
      recordTeamRunTerminated: async ({ teamRunId }) => {
        events.push("stopping:" + teamRunId);
        await record;
        events.push("terminated:" + teamRunId);
      },
      recordTeamRunRestored: async ({ tree }) => { events.push("restored:" + tree.rootTeam.teamRunId); },
    });
    const changes = [main, child].map(root => service.updateSelections({
      teamRunId: root.teamRunId, mayStop: "all", launchSource: { origin: "delegator", chooser: "lead", fallbacks: [] },
      selectionPatches: [{ scopeKind: "CONFIGURED_TEAM", scopeAddress: "/", runtimeKind: RuntimeKind.CODEX_APP_SERVER,
        llmModelIdentifier: "replacement-model", llmConfig: null }],
    }));
    try {
      // Both independent transitions must be in the catalog before either is allowed to leave.
      await vi.waitFor(() => expect(events).toHaveLength(2));
      copy.state.active = true;
      const waiting = service.restoreTeamRun(child.teamRunId);
      await Promise.resolve();
      expect(copy.materialize).toHaveBeenCalledOnce();
      release();
      expect((await Promise.all(changes)).map(result => result.outcome)).toEqual(["UPDATED", "UPDATED"]);
      const restored = await waiting;
      expect(restored.getExecutionTreeSnapshot().rootTeam.defaultLaunchConfiguration.llmModelIdentifier).toBe("replacement-model");
      expect(events.filter(event => event.endsWith(":copy"))).toEqual(["stopping:copy", "terminated:copy", "restored:copy"]);
    } finally { release(); }
  });

  it("orders an exact-ID Team restore after an in-flight Save and restores committed config", async () => {
    const memoryDir = await createMemoryDir();
    const config = createConfig([RuntimeKind.CODEX_APP_SERVER]);
    const factory = createFactory();
    let releaseValidation!: () => void;
    const validationBarrier = new Promise<void>((resolve) => { releaseValidation = resolve; });
    const validate: RunModelSelectionValidator["validate"] = vi.fn(async ({ selection }) => {
      await validationBarrier;
      return { kind: "valid" as const, selection, continuation: "same_session" as const };
    });
    const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(),
      memoryDir,
      flatTeamExecutionFactory: factory.factory,
      memberExecutionContextBuilder: memberExecutionContextBuilder as never,
      activeRootDirectory: isolatedRootDirectory(),
      modelSelectionValidator: { validate, validateMany: (inputs) => Promise.all(inputs.map((input) => validate(input))) },
    });
    const root = await manager.createTeamRun({ config, teamDefinitionName: "Save-First Team" });
    await expect(manager.terminateTeamRun(root.teamRunId)).resolves.toBe(true);
    factory.state.active = true;
    const teamRunService = exactTeamRunService(manager, memoryDir);
    const patch = [{
      scopeKind: "CONFIGURED_TEAM" as const,
      scopeAddress: "/",
      runtimeKind: root.getExecutionTreeSnapshot().rootTeam.defaultLaunchConfiguration.runtimeKind,
      llmModelIdentifier: "replacement-model",
      llmConfig: { reasoning_effort: "high", service_tier: "priority" },
    }];

    const save = teamRunService.updateSelections({ ...settingsSave,
      teamRunId: root.teamRunId,
      selectionPatches: patch,
    });
    await vi.waitFor(() => expect(validate).toHaveBeenCalledOnce());
    const restore = teamRunService.restoreTeamRun(root.teamRunId);
    await Promise.resolve();
    expect(factory.materialize).toHaveBeenCalledTimes(1);

    releaseValidation();
    await expect(save).resolves.toMatchObject({
      success: true,
      outcome: "UPDATED",
      canonical: {
        rootTeam: {
          defaultLaunchConfiguration: { llmModelIdentifier: "replacement-model", llmConfig: patch[0].llmConfig },
        },
      },
    });
    await expect(restore).resolves.toMatchObject({ teamRunId: root.teamRunId });
    expect(factory.materialize).toHaveBeenLastCalledWith(
      expect.objectContaining({
        activationMode: "restore",
        membership: expect.objectContaining({ teamNode: expect.objectContaining({
          defaultLaunchConfiguration: expect.objectContaining({
            llmModelIdentifier: "replacement-model",
            llmConfig: patch[0].llmConfig,
          }),
        }) }),
      }),
    );
  });

  it("returns RUN_ACTIVE when an exact-ID Team restore completes before Save", async () => {
    const memoryDir = await createMemoryDir();
    const config = createConfig([RuntimeKind.CODEX_APP_SERVER]);
    const factory = createFactory();
    const validate: RunModelSelectionValidator["validate"] = vi.fn(async ({ selection }) => ({
      kind: "valid" as const,
      selection,
      continuation: "same_session" as const,
    }));
    const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(),
      memoryDir,
      flatTeamExecutionFactory: factory.factory,
      memberExecutionContextBuilder: memberExecutionContextBuilder as never,
      activeRootDirectory: isolatedRootDirectory(),
      modelSelectionValidator: { validate, validateMany: (inputs) => Promise.all(inputs.map((input) => validate(input))) },
    });
    const root = await manager.createTeamRun({ config, teamDefinitionName: "Restore-First Team" });
    await expect(manager.terminateTeamRun(root.teamRunId)).resolves.toBe(true);
    factory.state.active = true;
    const teamRunService = exactTeamRunService(manager, memoryDir);

    await expect(teamRunService.restoreTeamRun(root.teamRunId))
      .resolves.toMatchObject({ teamRunId: root.teamRunId });
    await expect(teamRunService.updateSelections({ ...settingsSave,
      teamRunId: root.teamRunId,
      selectionPatches: [{
        scopeKind: "CONFIGURED_TEAM",
        scopeAddress: "/",
        runtimeKind: root.getExecutionTreeSnapshot().rootTeam.defaultLaunchConfiguration.runtimeKind,
        llmModelIdentifier: "replacement-model",
        llmConfig: { reasoning_effort: "high", service_tier: "priority" },
      }],
    })).resolves.toMatchObject({
      success: false,
      outcome: "RUN_ACTIVE",
      isActive: true,
    });
    expect(validate).not.toHaveBeenCalled();
  });
});
