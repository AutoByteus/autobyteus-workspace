import { createTeamRootExecutionIdentity } from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { describe, expect, it, vi } from "vitest";
import { assertAgentTeamAddress } from "../../../../src/agent-collaboration/domain/agent-team-address.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { TeamRunService } from "../../../../src/agent-team-execution/services/team-run-service.js";
import { BuilderPage, configureBuilderPageRuns } from "../../../../src/run-history/domain/builder-page-runs.js";
import { TeamBackendKind } from "../../../../src/agent-team-execution/domain/team-backend-kind.js";
import { TeamRunEventSourceType, type TeamRunEvent } from "../../../../src/agent-team-execution/domain/team-run-event.js";
import { createTeamAgentExecutionBinding } from "../../../../src/agent-team-execution/domain/team-agent-execution-binding.js";
import { configureTokenUsageCapability } from "../../../../src/token-usage/providers/token-usage-capability.js";
import { NO_ROUTED_RUNS, NO_TURN_FAILURE_STOPS } from "../../../helpers/run-routing-fakes.js";

const rootDefinition = {
  id: "team-def-1",
  name: "Support Team",
  description: "A flat support Team.",
  instructions: "Coordinate support work.",
  coordinatorMemberName: "Coordinator",
  nodes: [
    { memberName: "Coordinator", refScope: "shared", ref: "agent-def-1" },
    { memberName: "Reviewer", refScope: "shared", ref: "agent-def-2" },
  ],
  handoffs: [],
};

const launchConfig = (
  memberAddress: string,
  runtimeKind: RuntimeKind = RuntimeKind.AUTOBYTEUS,
  workspaceRootPath: string | null = null,
) => ({
  memberAddress,
  llmModelIdentifier: "gpt-test",
  autoExecuteTools: false,
  runtimeKind,
  workspaceRootPath,
  llmConfig: null,
});

const teamLaunchConfig = (
  runtimeKind: RuntimeKind = RuntimeKind.AUTOBYTEUS,
  workspaceRootPath: string | null = null,
) => ({
  teamAddress: "/",
  llmModelIdentifier: "gpt-test",
  autoExecuteTools: false,
  runtimeKind,
  workspaceRootPath,
  llmConfig: null,
});

const createSubject = (
  activeRun: unknown = null,
  definitions: Map<string, unknown> = new Map([["team-def-1", rootDefinition]]),
  tokenUsageReadiness?: {
    assertCurrentSchemaReady(): void;
    assertExistingRunRestoreReady(): void;
  },
  managedRun: unknown = activeRun,
) => {
  const executionTree = { schemaVersion: 2, rootTeam: { teamRunId: "team-mixed-1" } };
  const agentTeamRunManager = {
    getActiveTeamRun: vi.fn().mockReturnValue(activeRun),
    getManagedTeamRun: vi.fn().mockReturnValue(managedRun),
    hasManagedTeamRun: vi.fn().mockReturnValue(Boolean(managedRun)),
    createTeamRun: vi.fn(async ({ config }) => ({
      teamRunId: config.rootTeam.teamRunId,
      config,
      getExecutionTreeSnapshot: vi.fn(() => executionTree),
    })),
    restoreTeamRun: vi.fn(),
    terminateTeamRun: vi.fn().mockResolvedValue(true),
    subscribeToLifecycle: vi.fn().mockReturnValue(vi.fn()),
  } as any;
  const teamRunHistoryCatalogService = {
    recordTeamRunCreated: vi.fn().mockResolvedValue(undefined),
    recordTeamRunSummary: vi.fn().mockResolvedValue(undefined),
    recordTeamRunRestored: vi.fn().mockResolvedValue(undefined),
    recordTeamRunTerminated: vi.fn().mockResolvedValue(undefined),
  } as any;
  const workspaceManager = {
    ensureWorkspaceByRootPath: vi.fn(async (rootPath: string) => ({ getBasePath: () => rootPath })),
  } as any;
  const teamDefinitionService = {
    getDefinitionById: vi.fn(async (id: string) => definitions.get(id) ?? null),
  } as any;
  let allocationCounter = 0;
  const agentRunIdentityAllocator = {
    allocateForAgentDefinition: vi.fn(async (agentDefinitionId: string) => {
      allocationCounter += 1;
      return `${agentDefinitionId}-run-${allocationCounter}`;
    }),
  };
  const teamRunIdentityAllocator = {
    allocateForTeamDefinitionName: vi.fn(() => "team-mixed-1"),
  };
  const service = new TeamRunService({ ...NO_ROUTED_RUNS, turnFailureStops: NO_TURN_FAILURE_STOPS,
    agentTeamRunManager,
    teamDefinitionService,
    teamRunHistoryCatalogService,
    workspaceManager,
    memoryDir: "/tmp/team-run-service-current-test",
    memoryLocationService: {} as never,
    agentRunIdentityAllocator,
    teamRunIdentityAllocator,
    tokenUsageReadiness,
    definitionAdmissionService: {
      requireAvailable: vi.fn(async (_kind: string, id: string) => {
        const definition = definitions.get(id);
        if (!definition) throw new Error(`Definition '${id}' is unavailable.`);
        return { status: "available", subjectKind: "agent_team", definition };
      }),
    } as never,
  });
  return {
    service,
    mocks: { agentTeamRunManager, teamRunHistoryCatalogService, workspaceManager, agentRunIdentityAllocator, teamRunIdentityAllocator },
  };
};

describe("TeamRunService current root lifecycle", () => {
  it("rejects current-schema admission before constructing a new team run", async () => {
    const tokenUsageReadiness = {
      assertCurrentSchemaReady: vi.fn(() => {
        throw new Error("TOKEN_USAGE_CURRENT_SCHEMA_REQUIRED");
      }),
      assertExistingRunRestoreReady: vi.fn(),
    };
    const { service, mocks } = createSubject(null, undefined, tokenUsageReadiness);

    await expect(service.createTeamRun({
      teamDefinitionId: "team-def-1",
      teamConfigs: [],
      memberConfigs: [launchConfig("/Coordinator")],
    })).rejects.toThrow("TOKEN_USAGE_CURRENT_SCHEMA_REQUIRED");

    expect(tokenUsageReadiness.assertCurrentSchemaReady).toHaveBeenCalledOnce();
    expect(mocks.workspaceManager.ensureWorkspaceByRootPath).not.toHaveBeenCalled();
    expect(mocks.agentTeamRunManager.createTeamRun).not.toHaveBeenCalled();
  });

  it("lets the manager restore a managed-but-stopped run (self-heal) and records the restore", async () => {
    const managedRun = { teamRunId: "team-offline-1" };
    const tokenUsageReadiness = { assertCurrentSchemaReady: vi.fn(), assertExistingRunRestoreReady: vi.fn() };
    const { service, mocks } = createSubject(null, undefined, tokenUsageReadiness, managedRun);
    const tree = { schemaVersion: 2, rootTeam: { teamRunId: "team-offline-1" } };
    const restored = { teamRunId: "team-offline-1", getExecutionTreeSnapshot: vi.fn(() => tree) };
    mocks.agentTeamRunManager.restoreTeamRun.mockResolvedValue(restored);

    await expect(service.restoreTeamRun("team-offline-1")).resolves.toBe(restored);

    expect(tokenUsageReadiness.assertExistingRunRestoreReady).toHaveBeenCalledOnce();
    expect(mocks.agentTeamRunManager.restoreTeamRun).toHaveBeenCalledWith("team-offline-1");
    expect(mocks.teamRunHistoryCatalogService.recordTeamRunRestored).toHaveBeenCalledWith({ tree });
  });

  it("consults pre-existing-run readiness first and surfaces the manager's still-active rejection", async () => {
    const managedRun = { teamRunId: "team-active-1" };
    const tokenUsageReadiness = { assertCurrentSchemaReady: vi.fn(), assertExistingRunRestoreReady: vi.fn() };
    const { service, mocks } = createSubject(managedRun, undefined, tokenUsageReadiness, managedRun);
    mocks.agentTeamRunManager.restoreTeamRun.mockRejectedValue(new Error("RootTeamRun 'team-active-1' is already managed."));

    await expect(service.restoreTeamRun("team-active-1")).rejects.toThrow("RootTeamRun 'team-active-1' is already managed.");

    expect(tokenUsageReadiness.assertExistingRunRestoreReady).toHaveBeenCalledOnce();
    expect(mocks.teamRunHistoryCatalogService.recordTeamRunRestored).not.toHaveBeenCalled();
    expect(mocks.agentTeamRunManager.terminateTeamRun).not.toHaveBeenCalled();
  });

  it("blocks root, nested, delegated, and task-team restoration before the team backend constructs providers", async () => {
    configureTokenUsageCapability({ kind: "HISTORY_MIGRATION_PENDING" });
    try {
      const { service, mocks } = createSubject();
      await expect(service.restoreTeamRun("team-with-nested-and-task-runs")).rejects.toMatchObject({
        code: "TOKEN_USAGE_EXISTING_RUN_RESTORE_MIGRATION_REQUIRED",
      });
      expect(mocks.agentTeamRunManager.restoreTeamRun).not.toHaveBeenCalled();
    } finally {
      configureTokenUsageCapability({ kind: "READY" });
    }
  });

  it("returns an active RootTeamRun without attempting restore", async () => {
    const activeRun = { teamRunId: "team-1" };
    const { service, mocks } = createSubject(activeRun);
    const restoreSpy = vi.spyOn(service, "restoreTeamRun");

    await expect(service.resolveActiveTeamRun("team-1")).resolves.toBe(activeRun);
    expect(mocks.agentTeamRunManager.getActiveTeamRun).toHaveBeenCalledWith("team-1");
    expect(restoreSpy).not.toHaveBeenCalled();
  });

  it("returns null when exact current-package restore fails", async () => {
    const { service } = createSubject();
    vi.spyOn(service, "restoreTeamRun").mockRejectedValue(new Error("missing current TeamRun package"));

    await expect(service.resolveActiveTeamRun("team-1")).resolves.toBeNull();
  });

  it("projects one exact current Agent error into a failed lifecycle result", async () => {
    let eventListener: ((event: TeamRunEvent) => void) | null = null;
    const activeRun = {
      teamRunId: "team-1",
      subscribeToEvents: vi.fn((listener) => {
        eventListener = listener;
        return vi.fn();
      }),
      getLeafAgentStatusSnapshots: vi.fn(() => []),
      getExecutionTreeSnapshot: () => ({ rootTeam: { members: [] } }),
    };
    const { service } = createSubject(activeRun);
    const observed: Array<{ phase: string; errorMessage?: string | null }> = [];
    const unsubscribe = await service.observeTeamRunLifecycle("team-1", (event) => observed.push(event));

    eventListener!({
      eventSourceType: TeamRunEventSourceType.AGENT,
      execution: createTeamAgentExecutionBinding({
        root: createTeamRootExecutionIdentity("team-1"),
        memberAddress: "/Coordinator",
        agentRunId: "member-run-1",
      }),
      payload: {
        eventType: "ERROR",
        occurredAt: 1795452909697,
        details: { code: "TURN_FAILED", message: "terminal failure", errorScope: "runtime", errorEffect: "terminal", turnId: null },
        statusHint: "ERROR",
      },
    });

    expect(observed).toEqual([
      expect.objectContaining({ runtimeSubject: "TEAM_RUN", phase: "MEMBERS", runId: "team-1" }),
      expect.objectContaining({ runtimeSubject: "TEAM_RUN", phase: "ATTACHED", runId: "team-1" }),
      expect.objectContaining({ phase: "FAILED", runId: "team-1", errorMessage: "terminal failure" }),
    ]);
    unsubscribe?.();
  });

  it("tells WORKING while any leaf member works and WAITING when none does (autobyteus-732)", async () => {
    let eventListener: ((event: TeamRunEvent) => void) | null = null;
    const member = (agentRunId: string, memberAddress: string) => createTeamAgentExecutionBinding({
      root: createTeamRootExecutionIdentity("team-1"), memberAddress: assertAgentTeamAddress(memberAddress), agentRunId,
    });
    const activeRun = {
      teamRunId: "team-1",
      subscribeToEvents: vi.fn((listener) => {
        eventListener = listener;
        return vi.fn();
      }),
      getLeafAgentStatusSnapshots: vi.fn(() => [
        { execution: member("member-run-1", "/Coordinator"), details: { status: "running" } },
        { execution: member("member-run-2", "/Reviewer"), details: { status: "idle" } },
      ]),
      getExecutionTreeSnapshot: () => ({ rootTeam: { members: [] } }),
    };
    const { service } = createSubject(activeRun);
    const observed: string[] = [];
    const unsubscribe = await service.observeTeamRunLifecycle("team-1", (event) => observed.push(event.phase));
    expect(observed).toEqual(["MEMBERS", "ATTACHED", "WORKING"]);

    const status = (agentRunId: string, memberAddress: string, value: string) => eventListener!({
      eventSourceType: TeamRunEventSourceType.AGENT,
      execution: member(agentRunId, memberAddress),
      payload: { eventType: "AGENT_STATUS", occurredAt: 1795452909697, details: { status: value }, statusHint: null },
    } as never);
    status("member-run-2", "/Reviewer", "running");
    status("member-run-1", "/Coordinator", "idle");
    expect(observed).toEqual(["MEMBERS", "ATTACHED", "WORKING"]);
    status("member-run-2", "/Reviewer", "idle");
    status("member-run-1", "/Coordinator", "running");

    expect(observed).toEqual(["MEMBERS", "ATTACHED", "WORKING", "WAITING", "WORKING"]);
    unsubscribe?.();
  });

  it("tells the run's members and former members before ATTACHED, and again after each membership change (autobyteus-87)", async () => {
    let eventListener: ((event: TeamRunEvent) => void) | null = null;
    const node = (address: string, agentRunId: string) => ({ address, agentRunId });
    const rootTeam: { members: unknown[]; formerMembers?: unknown[] } = { members: [node("/Coordinator", "run-1"), node("/Reviewer", "run-2")] };
    const activeRun = {
      teamRunId: "team-1",
      subscribeToEvents: vi.fn((listener) => { eventListener = listener; return vi.fn(); }),
      getLeafAgentStatusSnapshots: vi.fn(() => []),
      getExecutionTreeSnapshot: () => ({ rootTeam }),
    };
    const { service } = createSubject(activeRun);
    const observed: unknown[] = [];
    const unsubscribe = await service.observeTeamRunLifecycle("team-1", (event) => observed.push(event));
    rootTeam.members = [node("/Coordinator", "run-1"), node("/Editor", "run-3")];
    rootTeam.formerMembers = [node("/Reviewer", "run-2")];
    eventListener!({ eventSourceType: TeamRunEventSourceType.MEMBERSHIP, payload: {} } as never);

    expect(observed).toEqual([
      expect.objectContaining({ phase: "MEMBERS", runId: "team-1", formerMembers: [],
        members: [{ memberAddress: "/Coordinator", agentRunId: "run-1" }, { memberAddress: "/Reviewer", agentRunId: "run-2" }] }),
      expect.objectContaining({ phase: "ATTACHED", runId: "team-1" }),
      expect.objectContaining({ phase: "MEMBERS", runId: "team-1", formerMembers: [{ memberAddress: "/Reviewer", agentRunId: "run-2" }],
        members: [{ memberAddress: "/Coordinator", agentRunId: "run-1" }, { memberAddress: "/Editor", agentRunId: "run-3" }] }),
    ]);
    unsubscribe?.();
  });

  it("passes the chosen Project to the manager, which records the start (DS-002)", async () => {
    const { service, mocks } = createSubject();
    const input = { teamDefinitionId: "team-def-1", teamConfigs: [teamLaunchConfig(RuntimeKind.CODEX_APP_SERVER)],
      memberConfigs: [launchConfig("/Coordinator", RuntimeKind.CODEX_APP_SERVER), launchConfig("/Reviewer", RuntimeKind.CLAUDE_AGENT_SDK)] };
    await service.createTeamRun({ ...input, projectId: " project_a1 " });
    expect(mocks.agentTeamRunManager.createTeamRun.mock.calls[0][0].projectId).toBe("project_a1");
    await service.createTeamRun(input);
    expect(mocks.agentTeamRunManager.createTeamRun.mock.calls[1][0]).not.toHaveProperty("projectId");
  });

  it("records a start in the Agent Builder with the run's ID before the run is created, and gives the run its title (autobyteus-927)", async () => {
    const { service, mocks } = createSubject();
    const input = { teamDefinitionId: "team-def-1", teamConfigs: [teamLaunchConfig(RuntimeKind.CODEX_APP_SERVER)],
      memberConfigs: [launchConfig("/Coordinator", RuntimeKind.CODEX_APP_SERVER), launchConfig("/Reviewer", RuntimeKind.CLAUDE_AGENT_SDK)] };
    const created = mocks.agentTeamRunManager.createTeamRun;
    const titled = mocks.teamRunHistoryCatalogService.recordTeamRunCreated;
    const recordStart = vi.fn(async () => { expect(created).not.toHaveBeenCalled(); });
    const binding = configureBuilderPageRuns({ recordStart, pageOf: () => null });
    try {
      await service.createTeamRun({ ...input, builderPage: BuilderPage.AGENT_BUILDER, initialSummary: "Documentation Writer" });
      expect(recordStart).toHaveBeenCalledWith(BuilderPage.AGENT_BUILDER, { kind: "agent_team", runId: "team-mixed-1" });
      expect(titled).toHaveBeenLastCalledWith(expect.objectContaining({ summary: "Documentation Writer" }));
      await service.createTeamRun(input);
      expect(recordStart).toHaveBeenCalledOnce();
      expect(titled).toHaveBeenLastCalledWith(expect.objectContaining({ summary: "" }));

      // A start that can't be recorded is refused: no run is created without its mark.
      recordStart.mockRejectedValueOnce(new Error("disk full"));
      created.mockClear();
      await expect(service.createTeamRun({ ...input, builderPage: BuilderPage.AGENT_BUILDER })).rejects.toThrow("disk full");
      expect(created).not.toHaveBeenCalled();
    } finally { binding.close(); }
  });

  it("builds one canonical mixed root config and records its execution tree", async () => {
    const { service, mocks } = createSubject();

    await service.createTeamRun({
      teamDefinitionId: "team-def-1",
      teamConfigs: [teamLaunchConfig(RuntimeKind.CODEX_APP_SERVER)],
      memberConfigs: [
        launchConfig("/Coordinator", RuntimeKind.CODEX_APP_SERVER),
        launchConfig("/Reviewer", RuntimeKind.CLAUDE_AGENT_SDK),
      ],
    });

    const [{ config, teamDefinitionName }] = mocks.agentTeamRunManager.createTeamRun.mock.calls[0];
    expect(teamDefinitionName).toBe("Support Team");
    expect(config).toMatchObject({
      teamBackendKind: TeamBackendKind.MIXED,
      rootTeam: {
        address: "/",
        teamRunId: "team-mixed-1",
        coordinatorAddress: "/Coordinator",
        children: [
          { kind: "agent", address: "/Coordinator", runtimeKind: RuntimeKind.CODEX_APP_SERVER },
          { kind: "agent", address: "/Reviewer", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK },
        ],
      },
    });
    expect(mocks.teamRunHistoryCatalogService.recordTeamRunCreated).toHaveBeenCalledOnce();
  });

  it("stores only declared settings for the Team scope and every member of a new run, per runtime (AC-008)", async () => {
    const { service, mocks } = createSubject();
    const submitted = { thinking_enabled: false, thinking_display: "x", reasoning_effort: "low" };

    await service.createTeamRun({
      teamDefinitionId: "team-def-1",
      teamConfigs: [{ ...teamLaunchConfig(RuntimeKind.CLAUDE_AGENT_SDK), llmConfig: submitted }],
      memberConfigs: [
        { ...launchConfig("/Coordinator", RuntimeKind.CLAUDE_AGENT_SDK), llmConfig: submitted },
        { ...launchConfig("/Reviewer", RuntimeKind.AUTOBYTEUS), llmModelIdentifier: "claude-fable-5", llmConfig: submitted },
      ],
    });

    const [{ config }] = mocks.agentTeamRunManager.createTeamRun.mock.calls[0];
    expect(config.rootTeam.defaultLaunchConfiguration.llmConfig).toEqual({ reasoning_effort: "low" });
    expect(config.rootTeam.children.map((child: { llmConfig: unknown }) => child.llmConfig)).toEqual([
      { reasoning_effort: "low" },
      { reasoning_effort: "low" },
    ]);
  });

  it.each([
    { subject: "Team", teamRuntime: undefined, memberRuntime: RuntimeKind.AUTOBYTEUS, expected: "teamConfigs[0].runtimeKind is required." },
    { subject: "Team", teamRuntime: "   ", memberRuntime: RuntimeKind.AUTOBYTEUS, expected: "teamConfigs[0].runtimeKind is required." },
    { subject: "Team", teamRuntime: "unsupported", memberRuntime: RuntimeKind.AUTOBYTEUS, expected: "[INVALID_RUNTIME_KIND]" },
    { subject: "Agent", teamRuntime: RuntimeKind.AUTOBYTEUS, memberRuntime: undefined, expected: "memberConfigs[0].runtimeKind is required." },
    { subject: "Agent", teamRuntime: RuntimeKind.AUTOBYTEUS, memberRuntime: "   ", expected: "memberConfigs[0].runtimeKind is required." },
    { subject: "Agent", teamRuntime: RuntimeKind.AUTOBYTEUS, memberRuntime: "unsupported", expected: "[INVALID_RUNTIME_KIND]" },
  ])("rejects a missing, blank, or invalid $subject runtime before workspace activation", async ({
    teamRuntime,
    memberRuntime,
    expected,
  }) => {
    const { service, mocks } = createSubject();
    const teamConfig = {
      ...teamLaunchConfig(RuntimeKind.AUTOBYTEUS, "/tmp/strict-runtime-workspace"),
      runtimeKind: teamRuntime,
    };
    const memberConfig = {
      ...launchConfig("/Coordinator", RuntimeKind.AUTOBYTEUS, "/tmp/strict-runtime-workspace"),
      runtimeKind: memberRuntime,
    };

    await expect(service.createTeamRun({
      teamDefinitionId: "team-def-1",
      teamConfigs: [teamConfig],
      memberConfigs: [memberConfig, launchConfig("/Reviewer")],
    } as any)).rejects.toThrow(expected);

    expect(mocks.workspaceManager.ensureWorkspaceByRootPath).not.toHaveBeenCalled();
    expect(mocks.agentTeamRunManager.createTeamRun).not.toHaveBeenCalled();
  });

  it("deduplicates workspace activation by canonical root and rejects unknown members before create", async () => {
    const { service, mocks } = createSubject();

    await service.createTeamRun({
      teamDefinitionId: "team-def-1",
      teamConfigs: [teamLaunchConfig(RuntimeKind.CODEX_APP_SERVER, "/tmp/MetadataTeam")],
      memberConfigs: [
        launchConfig("/Coordinator", RuntimeKind.CODEX_APP_SERVER, "/tmp/MetadataTeam/"),
        launchConfig("/Reviewer", RuntimeKind.CODEX_APP_SERVER, "/tmp/MetadataTeam"),
      ],
    });
    expect(mocks.workspaceManager.ensureWorkspaceByRootPath).toHaveBeenCalledOnce();
    expect(mocks.workspaceManager.ensureWorkspaceByRootPath).toHaveBeenCalledWith("/tmp/MetadataTeam");

    mocks.agentTeamRunManager.createTeamRun.mockClear();
    await expect(service.createTeamRun({
      teamDefinitionId: "team-def-1",
      teamConfigs: [teamLaunchConfig()],
      memberConfigs: [
        launchConfig("/Coordinator"),
        launchConfig("/Reviewer"),
        launchConfig("/RemovedLegacySelector"),
      ],
    })).rejects.toThrow("unknown direct Team member '/RemovedLegacySelector'");
    expect(mocks.teamRunIdentityAllocator.allocateForTeamDefinitionName).toHaveBeenCalledTimes(1);
    expect(mocks.agentRunIdentityAllocator.allocateForAgentDefinition).toHaveBeenCalledTimes(2);
    expect(mocks.agentTeamRunManager.createTeamRun).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: "full hierarchy",
      launch: (service: TeamRunService) => service.createTeamRun({
        teamDefinitionId: "team-def-1",
        teamConfigs: [teamLaunchConfig()],
        memberConfigs: [launchConfig("/Coordinator")],
      }),
    },
    {
      name: "root-only application-style expansion",
      launch: (service: TeamRunService) => service.createTeamRunFromRootConfig({
        teamDefinitionId: "team-def-1",
        rootConfig: {
          workspaceRootPath: "/tmp/root-only-invalid",
          llmModelIdentifier: "gpt-test",
          autoExecuteTools: false,
          runtimeKind: RuntimeKind.AUTOBYTEUS,
          llmConfig: null,
        },
        memberConfigs: [launchConfig("/Coordinator")],
        applicationBinding: { applicationId: "app-1", bindingId: "binding-1" },
      }),
    },
  ])("rejects invalid $name coverage before allocation, manager creation, or persistence", async ({ launch }) => {
    const { service, mocks } = createSubject();

    await expect(launch(service)).rejects.toThrow("Launch settings for Team member '/Reviewer' were not provided");

    expect(mocks.teamRunIdentityAllocator.allocateForTeamDefinitionName).not.toHaveBeenCalled();
    expect(mocks.agentRunIdentityAllocator.allocateForAgentDefinition).not.toHaveBeenCalled();
    expect(mocks.agentTeamRunManager.createTeamRun).not.toHaveBeenCalled();
    expect(mocks.teamRunHistoryCatalogService.recordTeamRunCreated).not.toHaveBeenCalled();
  });

  it.each([
    {
      subject: "Team scope",
      teamConfigs: [{ ...teamLaunchConfig(), llmModelIdentifier: " " }],
      memberConfigs: [launchConfig("/Coordinator"), launchConfig("/Reviewer")],
      expected: "defaultLaunchConfiguration at '/'.llmModelIdentifier is required",
    },
    {
      subject: "Agent member",
      teamConfigs: [teamLaunchConfig()],
      memberConfigs: [
        { ...launchConfig("/Coordinator"), llmModelIdentifier: " " },
        launchConfig("/Reviewer"),
      ],
      expected: "launchConfiguration at '/Coordinator'.llmModelIdentifier is required",
    },
  ])("rejects invalid required $subject values before allocation, manager creation, or persistence", async ({
    teamConfigs,
    memberConfigs,
    expected,
  }) => {
    const { service, mocks } = createSubject();

    await expect(service.createTeamRun({
      teamDefinitionId: "team-def-1",
      teamConfigs,
      memberConfigs,
    })).rejects.toThrow(expected);

    expect(mocks.teamRunIdentityAllocator.allocateForTeamDefinitionName).not.toHaveBeenCalled();
    expect(mocks.agentRunIdentityAllocator.allocateForAgentDefinition).not.toHaveBeenCalled();
    expect(mocks.agentTeamRunManager.createTeamRun).not.toHaveBeenCalled();
    expect(mocks.teamRunHistoryCatalogService.recordTeamRunCreated).not.toHaveBeenCalled();
  });

  it("records a Team run's title by its ID (autobyteus-269: a peer's work packet); recordRunActivity uses the same path", async () => {
    const { service, mocks } = createSubject();
    await service.recordRunTitle("studio_team_b", "Draft the episode.");
    await service.recordRunActivity({ teamRunId: "team-mixed-1" } as never, { summary: "First owner message" });
    expect(mocks.teamRunHistoryCatalogService.recordTeamRunSummary.mock.calls).toEqual([
      [{ teamRunId: "studio_team_b", summary: "Draft the episode." }],
      [{ teamRunId: "team-mixed-1", summary: "First owner message" }],
    ]);
  });
});

