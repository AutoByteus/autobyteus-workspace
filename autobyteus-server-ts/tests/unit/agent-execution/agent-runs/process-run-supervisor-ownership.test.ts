import { keepAccount } from "../../../helpers/runtime-account-fixtures.js";
import { TeamChangeNoticeSource } from "../../../../src/agent-team-execution/membership/team-change-notice-source.js";
import { testViewStreams } from "../../../helpers/view-streams.js";
import { teamMembershipTestCollaborators } from "../../../helpers/team-membership-test-collaborators.js";
import { NOT_DELEGATED } from "../../../helpers/run-collaboration.js";
import { openTaskRecords } from "../../../helpers/no-delegations.js";
import { noDelegations, noEpisodicCatalog } from "../../../helpers/no-delegations.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { AgentRunMetadataStore } from "../../../../src/run-history/store/agent-run-metadata-store.js";
import type { AgentRunHistoryCatalogService } from "../../../../src/run-history/services/agent-run-history-catalog-service.js";
import type { AgentProviderFactoryBuilder } from "../../../../src/agent-execution/providers/agent-provider-factory-builder.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { ProcessRunSupervisor } from "../../../../src/agent-execution/runtime/process-run-supervisor.js";
import { AgentTeamRunManager } from "../../../../src/agent-team-execution/services/agent-team-run-manager.js";
import { AgentOrgRunManager } from "../../../../src/agent-org-execution/services/agent-org-run-manager.js";
import type { AgentToolMcpSessionAuthorityFactory } from "../../../../src/agent-tools/mcp/agent-tool-mcp-session-authority.js";
import { RuntimeSwitchRecorder } from "../../../../src/agent-memory/services/runtime-switch-recorder.js";
import { NO_APPLICATION_RUN_VISIBILITY, NO_APPLICATION_RUNS } from "../../../helpers/run-routing-fakes.js";
import { AgentDefinitionService } from "../../../../src/agent-definition/services/agent-definition-service.js";
import { AgentTeamDefinitionService } from "../../../../src/agent-team-definition/services/agent-team-definition-service.js";
import { AgentOrgDefinitionService } from "../../../../src/agent-org-definition/services/agent-org-definition-service.js";
import {
  AgentRunService,
  bindProcessAgentRunService,
  getAgentRunService,
  releaseProcessAgentRunService,
} from "../../../../src/agent-execution/services/agent-run-service.js";
import { WorkspaceManager } from "../../../../src/workspaces/workspace-manager.js";
import { FlatTeamExecutionFactory } from "../../../../src/agent-team-execution/local/flat-team-execution-factory.js";
import { MemberExecutionContextBuilder } from "../../../../src/agent-team-execution/services/member-team-context-builder.js";
import {
  RunFileChangeService,
  bindProcessRunFileChangeService,
  getRunFileChangeService,
  releaseProcessRunFileChangeService,
} from "../../../../src/services/run-file-changes/run-file-change-service.js";
import { NO_FILES_RECEIVED, NO_PEER_CHANNEL, OFFERED_MODEL_EXECUTION_FACTORY, OFFERED_STORED_MODEL_OFFER, OFF_DISCOVERY } from "../../../helpers/explicit-host-collaborators.js";
import { noInputPreface, noLifecycleObserver } from "../../../fixtures/agent-run-execution-profile-fixtures.js";
import { AgentRunMemoryRecorder } from "../../../../src/agent-memory/services/agent-run-memory-recorder.js";
import { TurnFailureClaims } from "../../../../src/agent-execution/turn-failures/turn-failure-claims.js";

/** The RunFileChangeService instance the supervisor wired into run activation (it records FILE_CHANGE events). */
const wiredRunFileChangeService = (supervisor: ProcessRunSupervisor): unknown => (
  supervisor as unknown as {
    agentRunManager: { activationRegistry: { resourceManager: { dependencies: { runFileChangeService: unknown } } } };
  }
).agentRunManager.activationRegistry.resourceManager.dependencies.runFileChangeService;

/** The host's MCP session authorities: the supervisor begins and completes the General one (autobyteus-80 SR-005). */
const createAuthorities = () => {
  const runSessions = Object.freeze({ activateForRun: vi.fn(), deactivateForRun: vi.fn(() => 0), replaceForRun: vi.fn(), describeForRun: vi.fn(), nextToolListRead: vi.fn() });
  const authority = { scopeIdentity: "general-process", runSessions, assertReady: vi.fn(), blockNewSessions: vi.fn(), close: vi.fn() };
  const assembly = { scopeIdentity: "general-process", runSessions, complete: vi.fn(() => authority), abort: vi.fn() };
  const factory: AgentToolMcpSessionAuthorityFactory & { authority: typeof authority; assembly: typeof assembly } = {
    begin: vi.fn(() => assembly) as never, authority, assembly,
  };
  return factory;
};

const createProviderBuilder = (): AgentProviderFactoryBuilder => ({
  createForExecution: vi.fn(() => ({ autoByteus: {} as never, codex: {} as never, claude: {} as never, antigravity: {} as never, grok: {} as never, deepSeekHarness: {} as never })),
});

const createSupervisorInput = () => {
  const agentDefinitionService = new AgentDefinitionService();
  const agentTeamDefinitionService = new AgentTeamDefinitionService({ agentDefinitionService });
  const agentOrgDefinitionService = new AgentOrgDefinitionService(undefined, agentDefinitionService, agentTeamDefinitionService);
  return {
    remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED,
    peerDiscovery: OFF_DISCOVERY,
    accountMover: keepAccount, memoryDir: "/tmp/process-run-supervisor",
    memoryRecorder: new AgentRunMemoryRecorder(), turnFailureClaims: new TurnFailureClaims(new AgentRunMemoryRecorder()),
    contextFilePathEnvironment: {
      appDataDir: "/tmp/process-run-supervisor/app-data",
      baseUrl: "http://localhost:8000",
    },
    agentDefinitionService,
    agentTeamDefinitionService,
    agentOrgDefinitionService,
    definitionAdmissionService: {
      scan: vi.fn(async () => []),
      requireAvailable: vi.fn(),
    } as never,
    workspaceManager: WorkspaceManager.getInstance(),
    agentProviderFactoryBuilder: createProviderBuilder(),
    agentToolMcpSessionAuthorities: createAuthorities(),
    integrationRunAccess: null,
    providerRelayAccess: null,
    runPasses: null,
    modelSelectionValidator: { validate: vi.fn(), validateMany: vi.fn(), listOptions: vi.fn(), listOptionsMany: vi.fn(), storedModelOffer: OFFERED_STORED_MODEL_OFFER },
    taskRecords: openTaskRecords(),
    delegationIndex: noDelegations(), viewStreams: testViewStreams(), episodicCatalog: noEpisodicCatalog(),
    definitionChanges: { subscribe: () => () => undefined }, teamChangeNotices: new TeamChangeNoticeSource(),
    platformInputNotices: { ...noInputPreface, ...noLifecycleObserver },
    runtimeSwitching: { memory: new RuntimeSwitchRecorder() },
    // autobyteus-80 AR-013: the host's one late application host.
    applicationHost: { applicationRunOf: NO_APPLICATION_RUNS, runVisibility: NO_APPLICATION_RUN_VISIBILITY },
  };
};

describe("ProcessRunSupervisor ownership", () => {
  afterEach(() => vi.restoreAllMocks());

  it("owns one Agent, standalone Team, and AgentOrg process manager family", async () => {
    expect(() => AgentTeamRunManager.getInstance()).toThrow();
    expect(() => AgentOrgRunManager.getInstance()).toThrow();
    const initializeAgent = vi.spyOn(AgentRunManager, "initializeProcessInstance");
    const initializeTeam = vi.spyOn(AgentTeamRunManager, "initializeProcessInstance");
    const initializeOrg = vi.spyOn(AgentOrgRunManager, "initializeProcessInstance");
    const input = createSupervisorInput();
    const supervisor = new ProcessRunSupervisor(input);
    expect(initializeAgent).toHaveBeenCalledOnce();
    expect(initializeTeam).toHaveBeenCalledOnce();
    expect(initializeTeam).toHaveBeenCalledWith(expect.objectContaining({ taskRecords: input.taskRecords, delegationIndex: input.delegationIndex }));
    expect(initializeOrg).toHaveBeenCalledOnce();
    expect(getAgentRunService()).toBe(supervisor.agentRunService);
    expect(getRunFileChangeService()).toBeInstanceOf(RunFileChangeService);
    expect(getRunFileChangeService()).toBe(wiredRunFileChangeService(supervisor));

    const owned = supervisor as unknown as {
      agentRunManager: AgentRunManager;
      agentTeamRunManager: AgentTeamRunManager;
      agentOrgRunManager: AgentOrgRunManager;
    };
    expect(AgentTeamRunManager.getInstance()).toBe(owned.agentTeamRunManager);
    expect(AgentOrgRunManager.getInstance()).toBe(owned.agentOrgRunManager);

    const order: string[] = [];
    vi.spyOn(owned.agentOrgRunManager, "closeRootAdmission").mockImplementation(() => { order.push("close-org-admission"); });
    vi.spyOn(owned.agentTeamRunManager, "closeRootAdmission").mockImplementation(() => { order.push("close-team-admission"); });
    vi.spyOn(owned.agentRunManager, "closeActivationAdmission").mockImplementation(() => { order.push("close-agent-admission"); });
    vi.spyOn(owned.agentOrgRunManager, "stopAllAgentOrgRuns").mockImplementation(async () => { order.push("orgs"); });
    vi.spyOn(owned.agentTeamRunManager, "stopAllTeamRuns").mockImplementation(async () => { order.push("teams"); });
    vi.spyOn(owned.agentRunManager, "stopAllAgentRuns").mockImplementation(async () => { order.push("agents"); });
    vi.mocked(input.agentToolMcpSessionAuthorities.authority.close).mockImplementation(() => { order.push("authority"); });
    await supervisor.close();
    await supervisor.close();
    expect(order).toEqual([
      "close-org-admission", "close-team-admission", "close-agent-admission",
      "orgs", "teams", "agents", "authority",
    ]);
    expect(() => AgentOrgRunManager.getInstance()).toThrow();
    expect(() => getRunFileChangeService()).toThrow("not initialized");
  });

  // autobyteus-83 SR-015 (CR-010): the agent history catalog is built before the Org history, so it reaches it through a function;
  // without it an Org's unit run (which has no row of its own) would be absent from the catalog the switch asks.
  it("gives the agent history catalog the Org history it is built before: a unit run's standing is its Org's", async () => {
    const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "supervisor-standing-"));
    const supervisor = new ProcessRunSupervisor({ ...createSupervisorInput(), memoryDir });
    try {
      const unit = { runId: "unit-1", agentDefinitionId: "operator", workspaceRootPath: "/work", memoryDir: path.join(memoryDir, "agents", "unit-1"),
        llmModelIdentifier: "m", llmConfig: null, autoExecuteTools: false, runtimeKind: RuntimeKind.CODEX_APP_SERVER, platformAgentRunId: null,
        startedAt: "2026-12-11T00:00:00.000Z", address: "/operator", containedIn: { orgRunId: "org-1", address: "/operator" } };
      await new AgentRunMetadataStore(memoryDir).writeMetadata("unit-1", unit as never);
      const catalog = (supervisor.agentRunService as unknown as { historyCatalogService: AgentRunHistoryCatalogService }).historyCatalogService;
      const orgRow = vi.spyOn(supervisor.agentOrgRunHistoryCatalogService, "getCatalogRow");
      orgRow.mockResolvedValueOnce({ archivedAt: null } as never);
      await expect(catalog.standingOf("unit-1")).resolves.toBe("present");
      expect(orgRow).toHaveBeenCalledWith("org-1");
    } finally {
      await supervisor.close();
      await fs.rm(memoryDir, { recursive: true, force: true });
    }
  });

  it("continues the exact Org, Team, Agent shutdown order and aggregates failures", async () => {
    const supervisor = new ProcessRunSupervisor(createSupervisorInput());
    const owned = supervisor as unknown as {
      agentRunManager: AgentRunManager;
      agentTeamRunManager: AgentTeamRunManager;
      agentOrgRunManager: AgentOrgRunManager;
    };
    const order: string[] = [];
    vi.spyOn(owned.agentOrgRunManager, "stopAllAgentOrgRuns").mockImplementation(async () => { order.push("orgs"); throw new Error("org stop"); });
    vi.spyOn(owned.agentTeamRunManager, "stopAllTeamRuns").mockImplementation(async () => { order.push("teams"); throw new Error("team stop"); });
    vi.spyOn(owned.agentRunManager, "stopAllAgentRuns").mockImplementation(async () => { order.push("agents"); });
    await expect(supervisor.close()).rejects.toMatchObject({
      name: "AggregateError",
      errors: [expect.objectContaining({ message: "org stop" }), expect.objectContaining({ message: "team stop" })],
    });
    expect(order).toEqual(["orgs", "teams", "agents"]);
    expect(() => AgentTeamRunManager.getInstance()).toThrow();
    expect(() => AgentOrgRunManager.getInstance()).toThrow();
  });

  it("releases AgentRunManager when exclusive Team manager initialization fails", async () => {
    const input = createSupervisorInput();
    const conflictingTeamManager = AgentTeamRunManager.initializeProcessInstance({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(),
      memoryDir: "/tmp/process-run-supervisor-conflict",
      flatTeamExecutionFactory: new FlatTeamExecutionFactory({ executionFactory: OFFERED_MODEL_EXECUTION_FACTORY }),
      memberExecutionContextBuilder: new MemberExecutionContextBuilder(input.agentTeamDefinitionService, NOT_DELEGATED),
      modelSelectionValidator: { validate: vi.fn(), validateMany: vi.fn() },
    });
    try {
      expect(() => new ProcessRunSupervisor(input)).toThrow("already initialized");
    } finally {
      AgentTeamRunManager.releaseProcessInstance(conflictingTeamManager);
    }
    const recovered = new ProcessRunSupervisor(createSupervisorInput());
    await recovered.close();
  });

  it("unwinds both root managers when process AgentRunService binding fails", async () => {
    const conflictingService = {} as AgentRunService;
    bindProcessAgentRunService(conflictingService);
    try {
      expect(() => new ProcessRunSupervisor(createSupervisorInput())).toThrow("already initialized");
      expect(() => AgentTeamRunManager.getInstance()).toThrow();
      expect(() => AgentOrgRunManager.getInstance()).toThrow();
      expect(() => getRunFileChangeService()).toThrow("not initialized");
    } finally {
      releaseProcessAgentRunService(conflictingService);
    }
  });

  it("refuses a second process RunFileChangeService and unwinds its earlier bindings", async () => {
    const conflictingService = new RunFileChangeService();
    bindProcessRunFileChangeService(conflictingService);
    try {
      expect(() => new ProcessRunSupervisor(createSupervisorInput())).toThrow(
        "The process RunFileChangeService is already initialized.",
      );
      expect(getRunFileChangeService()).toBe(conflictingService);
      expect(() => AgentRunManager.getInstance()).toThrow();
    } finally {
      releaseProcessRunFileChangeService(conflictingService);
    }
    const recovered = new ProcessRunSupervisor(createSupervisorInput());
    expect(getRunFileChangeService()).toBe(wiredRunFileChangeService(recovered));
    await recovered.close();
    expect(() => getRunFileChangeService()).toThrow("not initialized");
  });

  it("rejects validator-only capabilities before manager mutation", () => {
    const input = createSupervisorInput();
    delete (input.modelSelectionValidator as Partial<typeof input.modelSelectionValidator>).listOptions;
    expect(() => new ProcessRunSupervisor(input)).toThrow("Complete ProcessRunSupervisor input is required.");
    expect(() => AgentOrgRunManager.getInstance()).toThrow();
  });

  it("rejects each required construction input before manager mutation", () => {
    for (const property of [
      "memoryDir", "memoryRecorder", "turnFailureClaims", "contextFilePathEnvironment", "agentDefinitionService", "agentTeamDefinitionService",
      "agentOrgDefinitionService", "definitionAdmissionService", "workspaceManager", "agentProviderFactoryBuilder",
      "agentToolMcpSessionAuthorities", "integrationRunAccess", "providerRelayAccess", "runPasses", "modelSelectionValidator",
      "episodicCatalog", "definitionChanges", "teamChangeNotices", "platformInputNotices", "runtimeSwitching", "applicationHost",
    ] as const) {
      const invalid = { ...createSupervisorInput() } as Record<string, unknown>;
      delete invalid[property];
      expect(() => new ProcessRunSupervisor(invalid as never)).toThrow("Complete ProcessRunSupervisor input is required.");
    }
  });

  it("rejects an access without the pass revocation of the same host before manager mutation (AR-008)", () => {
    const withRelayOnly = { ...createSupervisorInput(), providerRelayAccess: { prepareForRun: vi.fn(), relayBaseUrl: vi.fn(), observe: vi.fn() } };
    expect(() => new ProcessRunSupervisor(withRelayOnly as never)).toThrow("Complete ProcessRunSupervisor input is required.");
    const withIntegrationsOnly = { ...createSupervisorInput(), integrationRunAccess: { environmentForRun: vi.fn() } };
    expect(() => new ProcessRunSupervisor(withIntegrationsOnly as never)).toThrow("Complete ProcessRunSupervisor input is required.");
    expect(() => AgentOrgRunManager.getInstance()).toThrow();
  });
});
