import { keepAccount } from "../../helpers/runtime-account-fixtures.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { createProcessRunSupervisor, type ProcessRunSupervisor } from "../../../src/agent-execution/runtime/process-run-supervisor.js";
import { RuntimeSwitchRecorder } from "../../../src/agent-memory/services/runtime-switch-recorder.js";
import { TeamChangeNoticeSource } from "../../../src/agent-team-execution/membership/team-change-notice-source.js";
import { ApplicationExecutionScope } from "../../../src/application-platform/execution/application-execution-scope.js";
import { AgentRunMetadataService } from "../../../src/run-history/services/agent-run-metadata-service.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { testViewStreams } from "../../helpers/view-streams.js";
import { noDelegations, openTaskRecords } from "../../helpers/no-delegations.js";
import { EXISTING_AGENT_DEFINITIONS, NO_FILES_RECEIVED, OFFERED_STORED_MODEL_OFFER, OFF_DISCOVERY } from "../../helpers/explicit-host-collaborators.js";
import {
  FRESH_SESSION, HANDOVER_NOTICE_START, LOST_SESSION, lostSessionClaudeFactory, providerFactoriesWith, seedEarlierWork,
} from "../../helpers/session-renewal-wiring.js";
import { stubAgentToolMcpSessionAuthorities } from "../../helpers/agent-tool-mcp-run-sessions-stub.js";
import { NO_APPLICATION_HOST } from "../../helpers/run-routing-fakes.js";
import { noInputPreface, noLifecycleObserver } from "../../fixtures/agent-run-execution-profile-fixtures.js";
import { AgentRunMemoryRecorder } from "../../../src/agent-memory/services/agent-run-memory-recorder.js";
import { TurnFailureClaims } from "../../../src/agent-execution/turn-failures/turn-failure-claims.js";

vi.mock("../../../src/run-history/services/root-run-package-readiness-index.js", () => ({
  RootRunPackageReadinessIndex: class { assertAdmitted = async () => undefined; },
}));

/**
 * AC-008 for an application's run (autobyteus-599, DEC-007; autobyteus-80 UC-010): the REAL process run supervisor (the one
 * run manager, its lifecycle with the switch memory) and the REAL application execution scope, which attaches the
 * Application profile to that manager. Only the Claude provider is a test double behind the factory contract; the General
 * profile's runtimes are never asked. The renewal of an application's run takes the Application profile's hand-over notice.
 */
const RUN_ID = "app-run-1";

/** A General runtime that must not be asked for an application's run. */
const UNUSED_GENERAL_CLAUDE = { beginPreparation: () => { throw new Error("The General profile was asked for an application's run."); } };

describe("an application's run whose saved Claude session is lost", () => {
  let memoryDir: string;
  let runDir: string;
  let supervisor: ProcessRunSupervisor | null = null;
  let scope: ApplicationExecutionScope | null = null;
  beforeEach(() => {
    memoryDir = fs.mkdtempSync(path.join(os.tmpdir(), "application-scope-renewal-"));
    runDir = path.join(memoryDir, "agents", RUN_ID);
  });
  afterEach(async () => {
    scope?.abortConstruction();
    await supervisor?.close();
    scope = null;
    supervisor = null;
    vi.restoreAllMocks();
    fs.rmSync(memoryDir, { recursive: true, force: true });
  });

  /** The process's run machinery, with the Application profile of a scope whose Claude runtime is `claude`. */
  const buildRuns = (claude: unknown) => {
    const authorities = stubAgentToolMcpSessionAuthorities();
    const current = supervisor = createProcessRunSupervisor({ accountMover: keepAccount,
      memoryDir,
      memoryRecorder: new AgentRunMemoryRecorder(), turnFailureClaims: new TurnFailureClaims(new AgentRunMemoryRecorder()),
      contextFilePathEnvironment: { appDataDir: path.join(memoryDir, "app-data"), baseUrl: "http://localhost:8000" },
      agentDefinitionService: { getAgentDefinitionById: EXISTING_AGENT_DEFINITIONS.getAgentDefinitionById, getDefinitionById: vi.fn(async () => null) } as never,
      agentTeamDefinitionService: { getDefinitionById: vi.fn(async () => null) } as never,
      agentOrgDefinitionService: { getDefinitionById: vi.fn(async () => null) } as never,
      definitionAdmissionService: { scan: vi.fn(async () => []) } as never,
      workspaceManager: { ensureWorkspaceByRootPath: vi.fn(async () => ({ workspaceId: "workspace-1" })), getWorkspaceById: vi.fn(() => null) } as never,
      agentProviderFactoryBuilder: { createForExecution: vi.fn(() => providerFactoriesWith(UNUSED_GENERAL_CLAUDE)) },
      agentToolMcpSessionAuthorities: authorities,
      integrationRunAccess: null, providerRelayAccess: null, runPasses: null,
      remoteChannel: () => null, receivedFiles: NO_FILES_RECEIVED as never, peerDiscovery: OFF_DISCOVERY,
      modelSelectionValidator: { validate: vi.fn(), validateMany: vi.fn(), listOptions: vi.fn(), listOptionsMany: vi.fn(), storedModelOffer: OFFERED_STORED_MODEL_OFFER } as never,
      taskRecords: openTaskRecords(), delegationIndex: noDelegations(), viewStreams: testViewStreams(),
      episodicCatalog: { runDeleted: vi.fn() }, definitionChanges: { subscribe: vi.fn(() => () => undefined) },
      teamChangeNotices: new TeamChangeNoticeSource(),
      // The General profile's notices: none, so a notice on the app run's input can only be the Application profile's.
      platformInputNotices: { ...noInputPreface, ...noLifecycleObserver },
      runtimeSwitching: { memory: new RuntimeSwitchRecorder() },
      applicationHost: NO_APPLICATION_HOST,
    });
    scope = ApplicationExecutionScope.create({
      scopeIdentity: "application:test",
      runAccess: current.applicationRunAccess,
      agentDefinitionService: { getAgentDefinitionById: EXISTING_AGENT_DEFINITIONS.getAgentDefinitionById } as never,
      agentToolMcpSessionAuthorities: authorities,
      agentProviderFactoryBuilder: { createForExecution: vi.fn(() => providerFactoriesWith(claude)) },
      bindingReader: { getBinding: vi.fn(async () => null) },
      artifactDeliverySink: { accept: vi.fn(async () => undefined) },
      applicationAgentTools: { resolveSelectedRoutes: vi.fn(() => new Map()), invoke: vi.fn(), close: vi.fn() } as never,
      providerRelayAccess: null,
      peerDiscovery: OFF_DISCOVERY, platformNoticeSources: [],
    });
    return (current.agentRunService as unknown as { lifecycleService: { activateRunAgent(runId: string, input: unknown): Promise<any> } })
      .lifecycleService;
  };

  const writeAppRunMetadata = () => new AgentRunMetadataService(memoryDir).writeMetadata(RUN_ID, {
    runId: RUN_ID, agentDefinitionId: "agent-1", workspaceRootPath: memoryDir, memoryDir: runDir, llmModelIdentifier: "opus", llmConfig: null,
    autoExecuteTools: false, runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, platformAgentRunId: LOST_SESSION, startedAt: "2026-10-14T09:00:00.000Z",
    applicationExecutionContext: { applicationId: "app-1", bindingId: "binding-1", producer: { agentRunId: RUN_ID, displayName: "Agent" } },
  });

  it("continues in a fresh session whose first input begins with the hand-over notice (AC-008)", async () => {
    seedEarlierWork(runDir);
    await writeAppRunMetadata();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const claude = lostSessionClaudeFactory();
    const lifecycle = buildRuns(claude.factory);

    const { run, metadata } = await lifecycle.activateRunAgent(RUN_ID, { memberExecutionContext: null });
    expect(run.executionProfileKind).toBe("application");
    await run.postUserMessage(new AgentInputUserMessage("Continue the report.", SenderType.USER, null, {}));
    await vi.waitFor(() => expect(claude.inputs).toHaveLength(1));

    expect(claude.restores).toEqual([LOST_SESSION]);
    expect(metadata.platformAgentRunId).toBe(FRESH_SESSION);
    expect(claude.inputs[0]!.startsWith(HANDOVER_NOTICE_START)).toBe(true);
    expect(claude.inputs[0]!.endsWith("Continue the report.")).toBe(true);
  });

  it("a run that already took an input still gets the notice after its later renewal (the profile's lifecycle observers)", async () => {
    seedEarlierWork(runDir);
    await writeAppRunMetadata();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const claude = lostSessionClaudeFactory({ restoresBeforeLoss: 1 });
    const lifecycle = buildRuns(claude.factory);

    // The saved session is still there: an ordinary restore and an input without a notice (the profile now knows "none").
    const first = await lifecycle.activateRunAgent(RUN_ID, { memberExecutionContext: null });
    await first.run.postUserMessage(new AgentInputUserMessage("First question.", SenderType.USER, null, {}));
    await vi.waitFor(() => expect(claude.inputs).toHaveLength(1));
    expect(claude.inputs[0]!.startsWith(HANDOVER_NOTICE_START)).toBe(false);
    claude.endLatest(); // its process ends; the next activation releases it (the observers hear it) and restores

    // Later the runtime has lost it: the renewal's first input carries the notice.
    const renewed = await lifecycle.activateRunAgent(RUN_ID, { memberExecutionContext: null });
    await renewed.run.postUserMessage(new AgentInputUserMessage("Continue the report.", SenderType.USER, null, {}));
    await vi.waitFor(() => expect(claude.inputs).toHaveLength(2));

    expect(claude.restores).toEqual([LOST_SESSION, LOST_SESSION]);
    expect(renewed.metadata.platformAgentRunId).toBe(FRESH_SESSION);
    expect(claude.inputs[1]!.startsWith(HANDOVER_NOTICE_START)).toBe(true);
  });
});
