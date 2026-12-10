import type { AgentRunSourceEventBatchListener } from "../../src/agent-execution/backends/agent-run-backend.js";
import type { AgentRunBackendFactory } from "../../src/agent-execution/backends/agent-run-backend-factory.js";
import { AgentRunConfig } from "../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, type AgentRunEvent } from "../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../src/agent-execution/domain/agent-runtime-lifecycle-snapshot.js";
import { AgentRunActivationRegistry } from "../../src/agent-execution/runtime/agent-run-activation-registry.js";
import { AgentRunManager } from "../../src/agent-execution/services/agent-run-manager.js";
import { AgentRunResourceManager } from "../../src/agent-execution/services/agent-run-resource-manager.js";
import { RuntimeKind } from "../../src/runtime-management/runtime-kind-enum.js";
import { AgentStreamSequences } from "../../src/services/agent-streaming/agent-stream-sequence.js";
import { testExecutionProfile } from "./agent-run-execution-profile-fixtures.js";
import { testBackendFactory } from "./agent-run-preparation-fixtures.js";
import { NO_TURN_FAILURES } from "../helpers/turn-failure-fakes.js";

/**
 * autobyteus-80: Lead Radar's working run on the node's one run machinery (General profile, Application profile attached),
 * with real run resources and stream sequences; only the backend is scripted (its model holds its reply: phase "running").
 */
export const LEAD_RADAR = { applicationId: "lead-radar", name: "Lead Radar" };

export const leadRadarRunConfig = (runId: string, workspaceId: string | null = null) => new AgentRunConfig({
  runtimeKind: RuntimeKind.CODEX_APP_SERVER, agentDefinitionId: "lead-researcher", llmModelIdentifier: "gpt-5.3-codex",
  autoExecuteTools: true, workspaceId, llmConfig: null,
  applicationExecutionContext: { applicationId: LEAD_RADAR.applicationId, bindingId: "binding-1",
    producer: { agentRunId: runId, displayName: "Lead Radar" } },
});

export const runEvent = (runId: string, eventType: AgentRunEventType, payload: Record<string, unknown>): AgentRunEvent =>
  ({ runId, eventType, payload, statusHint: null });

/** A backend whose model holds its reply: the run is working until the test ends it. */
export class WorkingBackend {
  readonly context: AgentRunContext<null>;
  readonly runtimeKind = RuntimeKind.CODEX_APP_SERVER;
  readonly inputCapabilities = { activeTurnAppend: "unsupported" } as const;
  readonly compactionRecovery = { kind: "unsupported" } as const;
  readonly backgroundTaskInspection = { kind: "unsupported" } as const;
  private active = true;
  private snapshot: AgentRuntimeLifecycleSnapshot = { availability: "active", phase: "running",
    currentTurn: { kind: "IDENTIFIED", turnId: "turn-1" } };
  private readonly listeners = new Set<AgentRunSourceEventBatchListener>();

  constructor(readonly runId: string, config: AgentRunConfig) {
    this.context = new AgentRunContext({ runId, config, runtimeContext: null });
  }

  getContext() { return this.context; }
  isActive() { return this.active; }
  getPlatformAgentRunId() { return `thread-${this.runId}`; }
  getLifecycleSnapshot() { return this.snapshot; }
  subscribeToSourceEventBatches(listener: AgentRunSourceEventBatchListener) {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }
  async dispatchUserInput(): Promise<never> { throw new Error("The scripted application run takes no input."); }
  async approveToolInvocation() { return { accepted: true as const }; }
  async interrupt() { return { accepted: true as const }; }
  async terminate() {
    this.active = false;
    this.snapshot = { availability: "offline", phase: "idle", currentTurn: { kind: "NONE" } };
    return { accepted: true as const };
  }
  async emit(events: readonly AgentRunEvent[]) { for (const listener of this.listeners) await listener(events); }
  /** The model releases its reply: the turn completes and the run is idle. */
  async completeTurn() {
    this.snapshot = { availability: "active", phase: "idle", currentTurn: { kind: "NONE" } };
    await this.emit([runEvent(this.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-1" })]);
  }
}

/** A node's one run machinery, as the studio composes it (General profile; the Application profile attaches later). */
export const runMachinery = () => {
  const sequences = new AgentStreamSequences();
  const manager = new AgentRunManager({
    general: testExecutionProfile({ kind: "general" }),
    activationRegistry: new AgentRunActivationRegistry(new AgentRunResourceManager({
  turnFailureRecorder: NO_TURN_FAILURES,
      runFileChangeService: { attachToRun: () => () => undefined },
      memoryRecorder: { attachToRun: () => () => undefined, whenPersisted: async () => undefined } as never,
      streamSequences: sequences,
      workJournalUpdater: { attachToRun: () => () => undefined },
      mcpServerInstances: { cleanupMcpServerInstancesForAgent: async () => undefined },
      runPasses: null,
    })),
    providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch },
    runPasses: null,
  });
  return { manager, sequences };
};

/** Lead Radar starts its search: the binding's run starts on the given machinery with the Application profile. */
export const startLeadRadarRun = async (
  machinery: ReturnType<typeof runMachinery>,
  runId: string,
  workspaceId: string | null = null,
) => {
  const config = leadRadarRunConfig(runId, workspaceId);
  const backend = new WorkingBackend(runId, config);
  machinery.manager.attachApplicationProfile(testExecutionProfile({ kind: "application",
    factories: { [RuntimeKind.CODEX_APP_SERVER]: testBackendFactory({ createBackend: async () => backend,
      restoreBackend: async () => backend }) as AgentRunBackendFactory } }));
  const run = (await machinery.manager.beginActivation({ kind: "new", runId, config }).prepare()).commitPublication();
  return { run, backend };
};
