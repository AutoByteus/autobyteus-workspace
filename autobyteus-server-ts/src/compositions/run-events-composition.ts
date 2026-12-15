import { randomUUID } from "node:crypto";
import { getActiveCollaborationRootDirectory } from "../agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { LiveAgentRoots } from "../agent-collaboration/execution/services/live-agent-roots.js";
import type { AgentDefinitionService } from "../agent-definition/services/agent-definition-service.js";
import { configureModelBlockedReading } from "../agent-execution/backends/shared/late-usage-limit-classification.js";
import { AgentRunEventType } from "../agent-execution/domain/agent-run-event.js";
import { USAGE_LIMIT_NOTICE_SENDER_ID } from "../agent-execution/domain/system-task-notification-senders.js";
import { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import { publishRunNotice } from "../agent-execution/services/run-notice-publication.js";
import { findAvailableAgentRuntimesService } from "../available-agent-runtimes/available-agent-runtimes-service.js";
import type { NodeRuntimesReading } from "../available-agent-runtimes/available-agent-runtimes-report.js";
import { turnFailureOf } from "../agent-execution/turn-failures/turn-failure-records.js";
import { readModelRoutingMode, readRoutingState, usageLimitAction } from "../model-routing/model-routing-settings.js";
import { FallbackChooser } from "../model-routing/services/fallback-chooser.js";
import { findModelRouting } from "../model-routing/services/model-routing-binding.js";
import { PersonSwitchRecorder } from "../model-routing/services/person-switch-recorder.js";
import { usageLimitWindow, SwitchProposals } from "../model-routing/services/switch-proposals.js";
import { configureSwitchProposals } from "../model-routing/services/switch-proposals-binding.js";
import { ProposalLog } from "../model-routing/stores/proposal-log.js";
import { switchRecordLogDir, type SwitchRecordLog } from "../model-routing/stores/switch-record-log.js";
import type { AgentLaunchHistory } from "../run-history/services/agent-launch-history.js";
import { UsageLimitDetector } from "../run-events/detectors/usage-limit-detector.js";
import { RuntimeExhaustionView } from "../run-events/listeners/runtime-exhaustion-view.js";
import { UsageLimitListener } from "../run-events/listeners/usage-limit-listener.js";
import { RunEventHub } from "../run-events/run-event-hub.js";
import { RunEventLog } from "../run-events/run-event-log.js";
import { configureFallbackLaunch, configureRuntimeExhaustion } from "../launch-preferences/launch-fallback-ports.js";
import type { RuntimeKind } from "../runtime-management/runtime-kind-enum.js";
import type { CollaborationRootResolver } from "./collaboration-root-resolver.js";
import { createRunFailureFacts } from "./run-failure-facts.js";
import { getWorkspaceManager } from "../workspaces/workspace-manager.js";
import { liveAgentRootOf, type LaunchChanged } from "./live-agent-root-of.js";
import type { TurnFailureClaims } from "../agent-execution/turn-failures/turn-failure-claims.js";

/** How long a switch waits for a run still in its turn to become idle before it is recorded as failed. */
const NEXT_IDLE_WAIT_MS = 2 * 60 * 1000;

const readNodeRuntimes = (): Promise<NodeRuntimesReading> => {
  const service = findAvailableAgentRuntimesService();
  return service ? service.readWithSignIn() : Promise.reject(new Error("the runtime report is not composed on this server"));
};

/** Resolves true at the run's next idle status, false when it does not come within the wait or the run is gone. */
const nextIdle = (agentRunId: string): Promise<boolean> => new Promise((resolve) => {
  const run = AgentRunManager.getInstance().getActiveRun(agentRunId);
  if (!run) { resolve(false); return; }
  let settled = false;
  const settle = (idle: boolean) => { if (settled) return; settled = true; clearTimeout(timer); unsubscribe(); resolve(idle); };
  const timer = setTimeout(() => settle(false), NEXT_IDLE_WAIT_MS);
  timer.unref?.();
  const unsubscribe = run.subscribeToEvents((event) => {
    if (event.eventType === AgentRunEventType.AGENT_STATUS && (event.payload.status === "idle" || event.payload.new_status === "idle")) settle(true);
  });
});

/**
 * The run event hub (autobyteus-646 C-1) for the studio server, in two steps. `composeRunEvents`, before the run
 * supervisor: the hub and its log, the exhaustion view (loaded from the log, then kept current, listening first), and the
 * usage-limit detector for the platform notice fan-out (it publishes only while Model Routing is on). `startSwitching`,
 * once the roots and Model Routing are composed: the switch listener with its chooser, switcher and switch records.
 * Nothing is replayed: an event before a listener subscribes is in the log only.
 */
export const composeRunEvents = async (input: Readonly<{ appDataDir: string }>) => {
  const eventLog = new RunEventLog({ appDataDir: input.appDataDir });
  // R-14: sealed files past the retention go at startup (and after each seal).
  await eventLog.removeExpired().catch((error: unknown) => console.warn(`Run events: old log files could not be removed: ${String(error)}`));
  const hub = new RunEventHub({ log: eventLog });
  const exhaustion = new RuntimeExhaustionView({ log: eventLog });
  await exhaustion.load().catch((error: unknown) => console.warn(`Run events: the usage limits in force could not be read: ${String(error)}`));
  const unsubscribeExhaustion = hub.subscribe("usage_limit_reached", (event) => exhaustion.record(event));
  // R-2: delegation's launch check reads exhaustion while Model Routing is on for the delegation (autobyteus-675 W5).
  const exhaustionBinding = configureRuntimeExhaustion(exhaustion);
  // R-16: the backends without a usage-limit signal classify by their runtime's limits read after a terminal error.
  const blockedReadingBinding = configureModelBlockedReading({ isModelBlocked: async (runtimeKind, llmModelIdentifier) => {
    const entry = await findAvailableAgentRuntimesService()?.readRuntime(runtimeKind);
    return Boolean(entry && Array.isArray(entry.models) && entry.models.find((model) => model.id === llmModelIdentifier)?.blocked);
  } });
  let historyBinding: Readonly<{ close(): void }> | null = null;
  let proposalsBinding: Readonly<{ close(): void }> | null = null;
  const detector = new UsageLimitDetector({
    publish: (event) => hub.publish(event),
    enabled: () => readRoutingState().enabled,
    roots: getActiveCollaborationRootDirectory(),
    runtimes: { readRuntime: (kind) => findAvailableAgentRuntimesService()?.readRuntime(kind) ?? Promise.resolve(null) },
  });
  let unsubscribeSwitching: (() => void) | null = null;

  const startSwitching = async (wiring: Readonly<{
    appDataDir: string; memoryDir: string; rootResolver: CollaborationRootResolver; launchChanged: LaunchChanged;
    /** The one claim per failed turn, shared with the user's Continue (autobyteus-83 DEC-016); its open failure (AR-001). */
    turnFailures: Pick<TurnFailureClaims, "claimOpen" | "markContinued" | "release" | "openFailureOf">;
    agentDefinitions: Pick<AgentDefinitionService, "getAgentDefinitionById">;
    /** Model Routing's switch records and the agents' launch history (one instance each, composed with Model Routing). */
    switchRecords: SwitchRecordLog;
    launchHistory: AgentLaunchHistory;
  }>): Promise<Readonly<{ personSwitches: PersonSwitchRecorder }>> => {
    const switchRecords = wiring.switchRecords;
    void switchRecords.removeExpired().catch((error: unknown) => console.warn(`Switch records: old log files could not be removed: ${String(error)}`));
    const proposalLog = new ProposalLog({ dir: switchRecordLogDir(wiring.appDataDir) });
    await proposalLog.removeExpired().catch((error: unknown) => console.warn(`Switch proposals: old log files could not be removed: ${String(error)}`));
    const chooser = new FallbackChooser({
      readNodeRuntimes, exhaustion, history: wiring.launchHistory,
      // Explicit when Model Routing is not composed: recorded as the router's failure, never silent.
      router: { requestRuntimeChoices: (request) => findModelRouting()?.router.requestRuntimeChoices(request)
        ?? Promise.resolve({ kind: "failed" as const, reason: "Model Routing is not available on this server" }) },
    });
    const liveFailureRun = (agentRunId: string) => {
      const run = AgentRunManager.getInstance().getActiveRun(agentRunId);
      return run ? { run, applicationOwned: Boolean(run.config.applicationExecutionContext) } : null;
    };
    const facts = createRunFailureFacts(wiring.memoryDir, id => liveFailureRun(id)?.applicationOwned ?? null);
    const proposals = new SwitchProposals({ chooser, log: proposalLog, failures: wiring.turnFailures, failureOf: turnFailureOf, facts });
    await proposals.repairAfterRestart().catch((error: unknown) =>
      console.warn(`Switch proposals: interrupted requests could not be closed: ${String(error)}`));
    const personSwitches = new PersonSwitchRecorder({ log: proposalLog, switchRecords, failureOf: turnFailureOf, facts });
    proposalsBinding = configureSwitchProposals({ proposals, personSwitches });
    const switcher = new LiveAgentRoots({
      roots: getActiveCollaborationRootDirectory(),
      liveRoot: (root) => {
        const resolved = wiring.rootResolver.resolveActive(root);
        return resolved ? liveAgentRootOf(resolved, wiring.launchChanged) : null;
      },
    });
    const listener = new UsageLimitListener({
      actionFor: runKind => usageLimitAction(readRoutingState(), runKind === "application_owned"),
      describeRun: async (agentRunId) => {
        const live = liveFailureRun(agentRunId);
        if (!live) return null;
        const { run, applicationOwned } = live;
        const definition = await wiring.agentDefinitions.getAgentDefinitionById(run.config.agentDefinitionId).catch(() => null);
        return { agentDefinitionId: run.config.agentDefinitionId, agentName: definition?.name ?? run.config.agentDefinitionId,
          agentDescription: definition?.description?.trim() || null,
          // AR-004, AR-014: an application's run only gets a proposal; the detector publishes no other kind than these two.
          runKind: applicationOwned ? "application_owned" as const : "root_held" as const,
          // Where the router's settings are checked (AR-008); a run without a registered workspace reads catalogs here.
          workspaceRootPath: (run.config.workspaceId ? await getWorkspaceManager().getRegisteredWorkspaceRootPath(run.config.workspaceId).catch(() => null) : null)
            ?? process.cwd() };
      },
      chooser: { choose: (request, failedAt) => chooser.choose(request, usageLimitWindow(Date.parse(failedAt), readModelRoutingMode().timeLimitMs).deadlineAt) },
      proposals,
      switcher: { switchAgentRuntime: (agentRunId, action) => switcher.switchAgentRuntime(agentRunId,
        { ...action, launch: { ...action.launch, runtimeKind: action.launch.runtimeKind as RuntimeKind } }) },
      claims: wiring.turnFailures,
      nextIdle,
      exhaustion,
      showNotice: (agentRunId, notice) => publishRunNotice(agentRunId, { senderId: USAGE_LIMIT_NOTICE_SENDER_ID, content: notice.text,
        messageId: notice.messageId ?? randomUUID(), turnId: notice.turnId ?? null }),
      records: switchRecords,
    });
    unsubscribeSwitching = hub.subscribe("usage_limit_reached", (event) => listener.handle(event));
    // R-2, R-17: delegation's layers after an exhausted skip (this agent's history, then the node fallback). The resolver
    // asks only after an exhausted skip, which happens only while Model Routing is on for that delegation (autobyteus-675).
    historyBinding = configureFallbackLaunch({ fallbackLaunch: async (agentDefinitionId, withNodeFallback, exclude) => {
      const chosen = await chooser.fallbackLaunch(agentDefinitionId, withNodeFallback, exclude);
      return chosen && chosen.chosenBy !== "model_router"
        ? { runtimeKind: chosen.launch.runtimeKind, llmModelIdentifier: chosen.launch.llmModelIdentifier, chosenBy: chosen.chosenBy } : null;
    } });
    return Object.freeze({ personSwitches });
  };

  return Object.freeze({
    hub, exhaustion, detector, startSwitching,
    close: () => { unsubscribeSwitching?.(); unsubscribeExhaustion(); historyBinding?.close(); proposalsBinding?.close(); exhaustionBinding.close(); blockedReadingBinding.close(); },
  });
};
