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
import { turnFailureStateOf } from "../agent-execution/turn-failures/turn-failure-records.js";
import { readModelRoutingMode, readRoutingState, usageLimitAction } from "../model-routing/model-routing-settings.js";
import { FallbackChooser } from "../model-routing/services/fallback-chooser.js";
import { findModelRouting } from "../model-routing/services/model-routing-binding.js";
import { askMsLeft, usageLimitWindow, SwitchProposals } from "../model-routing/services/switch-proposals.js";
import { configureSwitchProposals } from "../model-routing/services/switch-proposals-binding.js";
import type { AgentLaunchHistory } from "../run-history/services/agent-launch-history.js";
import { UsageLimitDetector } from "../run-events/detectors/usage-limit-detector.js";
import { UsageLimitListener } from "../run-events/listeners/usage-limit-listener.js";
import { RunEventHub } from "../run-events/run-event-hub.js";
import { configureFallbackLaunch } from "../launch-preferences/launch-fallback-ports.js";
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

/** Live only. No replay or remembered exhaustion: each decision reads current limits. */
export const composeRunEvents = () => {
  const hub = new RunEventHub();
  // R-16: the backends without a usage-limit signal classify by their runtime's limits read after a terminal error.
  const blockedReadingBinding = configureModelBlockedReading({ isModelBlocked: async (runtimeKind, llmModelIdentifier, account) => {
    const entry = await findAvailableAgentRuntimesService()?.readRuntime(runtimeKind, account ?? undefined);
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

  let liveRoots: LiveAgentRoots;
  let unsubscribeContinued: (() => void) | null = null;
  const startSwitching = (wiring: Readonly<{
    memoryDir: string; rootResolver: CollaborationRootResolver; launchChanged: LaunchChanged;
    /** The one claim per failed turn, shared with the user's Continue (autobyteus-83 DEC-016); its open failure (AR-001). */
    turnFailures: Pick<TurnFailureClaims, "claimOpen" | "markContinued" | "release" | "openFailureOf" | "onContinued">;
    agentDefinitions: Pick<AgentDefinitionService, "getAgentDefinitionById">;
    launchHistory: AgentLaunchHistory;
  }>): void => {
    const chooser = new FallbackChooser({
      readNodeRuntimes, history: wiring.launchHistory,
      // Explicit when Model Routing is not composed: recorded as the router's failure, never silent.
      router: { requestRuntimeChoices: (request, facts) => findModelRouting()?.router.requestRuntimeChoices(request, facts)
        ?? Promise.resolve({ kind: "failed" as const, code: "REQUEST_ERROR" as const, detail: null, reason: "Model Routing is not available on this server" }) },
    });
    const liveFailureRun = (agentRunId: string) => {
      const run = AgentRunManager.getInstance().getActiveRun(agentRunId);
      return run ? { run, applicationOwned: Boolean(run.config.applicationExecutionContext) } : null;
    };
    const facts = createRunFailureFacts(wiring.memoryDir, id => liveFailureRun(id)?.applicationOwned ?? null);
    const proposals = new SwitchProposals({
      chooser, failures: wiring.turnFailures, facts,
      failureOf: (dir, turnId) => {
        const state = turnFailureStateOf(dir, turnId);
        return state.kind === "open" ? state.failure : null;
      },
      publish: async (runId, state) => {
        await liveFailureRun(runId)?.run.publishEvent({
          runId, eventType: AgentRunEventType.SWITCH_PROPOSAL_UPDATED, statusHint: null,
          payload: { turn_id: state.turnId, status: state.status, ask_ms_left: askMsLeft(state), proposal: state.proposal,
            proposed_by: state.proposedBy, reason: state.reason, router_failure: state.routerFailure, revision: state.revision },
        });
      },
    });
    unsubscribeContinued = wiring.turnFailures.onContinued((runId, turnId) => proposals.dropFor(runId, turnId));
    proposalsBinding = configureSwitchProposals({ proposals });
    const switcher = liveRoots = new LiveAgentRoots({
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
      showNotice: (agentRunId, notice) => publishRunNotice(agentRunId, { senderId: USAGE_LIMIT_NOTICE_SENDER_ID, content: notice.text,
        messageId: notice.messageId ?? randomUUID(), turnId: notice.turnId ?? null }),
    });
    unsubscribeSwitching = hub.subscribe("usage_limit_reached", (event) => listener.handle(event));
    // R-2, R-17: delegation's layers after an unusable launch (this agent's history, then the node fallback). The resolver
    // asks only after an unusable launch, which happens only while Model Routing is on for that delegation (autobyteus-675).
    historyBinding = configureFallbackLaunch({ fallbackLaunch: async (agentDefinitionId, withNodeFallback, exclude) => {
      const chosen = await chooser.fallbackLaunch(agentDefinitionId, withNodeFallback, exclude);
      return chosen && chosen.chosenBy !== "model_router"
        ? { runtimeKind: chosen.launch.runtimeKind, llmModelIdentifier: chosen.launch.llmModelIdentifier, chosenBy: chosen.chosenBy } : null;
    } });
  };

  return Object.freeze({
    hub, detector, startSwitching,
    /** Stops an agent on an outdated account through the live root that holds it; `null` when none does. After `startSwitching`. */
    stopAgent: (agentRunId: string) => liveRoots.stopAgent(agentRunId),
    close: () => { unsubscribeSwitching?.(); unsubscribeContinued?.(); historyBinding?.close(); proposalsBinding?.close(); blockedReadingBinding.close(); },
  });
};
