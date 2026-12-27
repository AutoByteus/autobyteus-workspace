/**
 * A bound run as an application's observer sees it: the real status transformer, presentation adapter and lifecycle
 * reporters of a standalone agent run and of a team run, and with `createBoundRun` the real binding observer and tool
 * gate over an in-memory binding. Only the run objects and the stores are stand-ins.
 */
import { vi } from "vitest";
import type { AgentTeamAddress } from "../../src/agent-collaboration/domain/agent-team-address.js";
import {
  createCollaborationMemberExecutionIdentity,
  createTeamRootExecutionIdentity,
} from "../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { AgentRunPresentationAdapter } from "../../src/agent-collaboration/execution/events/collaboration-agent-presentation-adapter.js";
import type { AgentRun } from "../../src/agent-execution/domain/agent-run.js";
import { AgentRunConfig } from "../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunEventType, stampForDelivery, type AgentRunEvent } from "../../src/agent-execution/domain/agent-run-event.js";
import { AgentTurnLifecycleState } from "../../src/agent-execution/events/processors/lifecycle-status/agent-turn-lifecycle-state.js";
import { LifecycleStatusEventTransformer } from "../../src/agent-execution/events/processors/lifecycle-status/lifecycle-status-event-transformer.js";
import { AgentRunService } from "../../src/agent-execution/services/agent-run-service.js";
import { projectCodexAgentLifecycleSnapshot } from "../../src/agent-execution/backends/codex/events/codex-status-projector.js";
import { TeamRunEventSourceType, type TeamRunEvent } from "../../src/agent-team-execution/domain/team-run-event.js";
import type { TeamRunLifecycleListener } from "../../src/agent-team-execution/domain/team-run-lifecycle.js";
import { toTeamAgentEvent } from "../../src/agent-team-execution/services/team-agent-event-adapter.js";
import { TeamRunService } from "../../src/agent-team-execution/services/team-run-service.js";
import type { ApplicationAgentBindingRecord } from "../../src/application-orchestration/domain/models.js";
import { ApplicationBoundRunLifecycleGateway } from "../../src/application-orchestration/services/application-bound-run-lifecycle-gateway.js";
import { ApplicationRunObserverService } from "../../src/application-orchestration/services/application-run-observer-service.js";
import { ApplicationRunOwnershipService } from "../../src/application-orchestration/services/application-run-ownership-service.js";
import { RuntimeKind } from "../../src/runtime-management/runtime-kind-enum.js";
import { createCodexThreadEventHarness } from "../fixtures/codex-thread-event-harness.js";
import { NO_ELIGIBLE_STANDALONE_RUNS } from "./explicit-host-collaborators.js";
import { NO_ROUTED_RUNS, NO_TURN_FAILURE_STOPS } from "./run-routing-fakes.js";

export type ObservedSubject = "agent" | "team";

/** The run's agent (a single agent's run ID, or the team member at `/worker`) and a second member of the team. */
export const AGENT = { agentRunId: "agent", memberAddress: "/worker" } as const;
export const OTHER = { agentRunId: "other", memberAddress: "/other" } as const;

const executionOf = (member: { agentRunId: string; memberAddress: string }) => createCollaborationMemberExecutionIdentity({
  root: createTeamRootExecutionIdentity("team"), memberAddress: member.memberAddress, agentRunId: member.agentRunId,
});

/** `agentRun`: a real run as the single agent, in place of the stand-in. */
export const createObservedRunSources = (options: { otherMemberStatus?: string; agentRun?: AgentRun } = {}) => {
  let onAgent: (event: AgentRunEvent) => void = () => undefined;
  let onTeam: (event: TeamRunEvent) => void = () => undefined;
  let onRoot: TeamRunLifecycleListener = () => undefined;
  const agentRun = options.agentRun ?? {
    runId: AGENT.agentRunId, isActive: () => true, getStatusSnapshot: () => ({ status: "idle" }),
    subscribeToEvents(listener: typeof onAgent) { onAgent = listener; return vi.fn(); },
  };
  const rootRun = {
    teamRunId: "team",
    // The reporter tells these members before its start (autobyteus-87): the two a team's bound run stores.
    getExecutionTreeSnapshot: () => ({ rootTeam: {
      members: [{ ...AGENT, agentRunId: options.agentRun?.runId ?? AGENT.agentRunId }, OTHER]
        .map((member) => ({ address: member.memberAddress, agentRunId: member.agentRunId })),
    } }),
    getLeafAgentStatusSnapshots: () => options.otherMemberStatus
      ? [{ execution: executionOf(OTHER), details: { status: options.otherMemberStatus, backgroundTasksRunning: 0 } }] : [],
    subscribeToEvents(listener: typeof onTeam) { onTeam = listener; return vi.fn(); },
  };
  const agents = new AgentRunService("/tmp/observed-application-run", {
    ...NO_ROUTED_RUNS, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
    agentRunManager: {
      getActiveRun: () => agentRun,
      followRun: (_id: string, follow: (run: typeof agentRun) => void) => { follow(agentRun); return vi.fn(); },
    } as never,
    metadataService: {} as never, historyCatalogService: {} as never, workspaceManager: {} as never,
    provisioningService: {} as never, lifecycleService: {} as never,
  });
  const teams = new TeamRunService({
    ...NO_ROUTED_RUNS,
    turnFailureStops: NO_TURN_FAILURE_STOPS,
    agentTeamRunManager: {
      getActiveTeamRun: () => rootRun,
      subscribeToLifecycle: (_id: string, listener: TeamRunLifecycleListener) => { onRoot = listener; return vi.fn(); },
    } as never,
    teamDefinitionService: {} as never, teamRunHistoryCatalogService: {} as never,
    workspaceManager: {} as never, definitionAdmissionService: {} as never,
  });

  /**
   * One agent of the run, with its own lifecycle state: what its runtime emits goes through the real status transformer
   * and reaches the reporter of `subject` as in production. `emit` takes a runtime event, `deliver` a backend's event
   * batch with its lifecycle snapshot, `codex` a notification of Codex's app server (through its real thread and
   * converter). `backgroundTasks` sets how many background tasks the runtime has running, as its next event tells it.
   */
  const agentOf = (subject: ObservedSubject, runtimeKind: RuntimeKind, member: { agentRunId: string; memberAddress: string } = AGENT) => {
    const transformer = new LifecycleStatusEventTransformer(() => null);
    const lifecycleState = new AgentTurnLifecycleState();
    const config = new AgentRunConfig({
      agentDefinitionId: "def", runtimeKind, llmModelIdentifier: "model", autoExecuteTools: true,
      workspaceId: null, memoryDir: null,
    });
    /** An event past the run's status processing: a real run's own, or one published outside it. */
    const publish = (event: AgentRunEvent): void => {
      if (subject === "agent") { onAgent(event); return; }
      const execution = executionOf(member);
      const adapted = new AgentRunPresentationAdapter(() => execution).adapt(event);
      if (adapted.kind === "publish") {
        onTeam({ eventSourceType: TeamRunEventSourceType.AGENT, execution, payload: toTeamAgentEvent(adapted.event, execution) });
      }
    };
    const deliver = async (events: AgentRunEvent[], snapshot?: object): Promise<AgentRunEvent[]> => {
      const delivered = transformer.transform({
        runContext: { runId: member.agentRunId, config, runtimeContext: null }, lifecycleState, events,
        ...(snapshot ? { runtimeLifecycleSnapshot: snapshot as never } : {}),
      }).map(stampForDelivery);
      delivered.forEach(publish);
      await new Promise((resolve) => setTimeout(resolve, 0));
      return delivered;
    };
    const emit = (eventType: AgentRunEventType, payload: Record<string, unknown>) =>
      deliver([{ eventType, payload, runId: member.agentRunId, statusHint: null }]);
    let thread: ReturnType<typeof createCodexThreadEventHarness> | undefined;
    const codex = (method: string, params: object) => {
      thread ??= createCodexThreadEventHarness(member.agentRunId);
      const events = thread.emitWithDerived({ method, params: params as never });
      return deliver(events, projectCodexAgentLifecycleSnapshot({ ...thread.thread.getStatusSnapshotSource(), isActive: true }));
    };
    const backgroundTasks = (running: number) => lifecycleState.observeBackgroundTasksRunning(running);
    return { emit, deliver, publish, codex, backgroundTasks };
  };

  return { agents, teams, agentOf, endRootRun: () => onRoot({ isActive: false } as never) };
};

/**
 * The phases the reporter of `subject` tells, a failure with its text. A team's `MEMBERS` is no state of the run and is
 * left out (autobyteus-87; `team-run-follows-definition` and `application-run-observer-members` cover it).
 */
export const observePhases = async (sources: ReturnType<typeof createObservedRunSources>, subject: ObservedSubject) => {
  const phases: string[] = [];
  const see = (event: { phase: string; errorMessage?: string | null }) => {
    if (event.phase === "MEMBERS") return;
    phases.push(event.phase === "FAILED" ? `FAILED(${event.errorMessage})` : event.phase);
  };
  if (subject === "agent") await sources.agents.observeAgentRunLifecycle(AGENT.agentRunId, see);
  else await sources.teams.observeTeamRunLifecycle("team", see);
  return phases;
};

type BoundRunOptions = { otherMemberStatus?: string; agentRun?: AgentRun };

/**
 * A bound run of an application: the real reporters, binding observer and tool gate over an in-memory binding. The bound
 * agent is `AGENT`, or `options.agentRun` when a real run is given; its events then reach the reporter by themselves.
 */
export const createBoundRun = (
  subject: ObservedSubject,
  stored: Partial<ApplicationAgentBindingRecord> = {},
  options: BoundRunOptions = {},
) => {
  const sources = createObservedRunSources(options);
  const agent = { agentRunId: options.agentRun?.runId ?? AGENT.agentRunId, memberAddress: AGENT.memberAddress };
  let binding = {
    applicationId: "app", bindingId: "binding", launchRequestId: "request", status: "ATTACHED",
    executionResourceRef: { source: "bundle", kind: subject === "team" ? "AGENT_TEAM" : "AGENT", localId: "local" },
    runtime: subject === "team"
      ? { subject: "TEAM_RUN", teamRunId: "team", definitionId: "def",
        members: [agent, OTHER].map((member) => ({ ...member, displayName: member.memberAddress })) }
      : { subject: "AGENT_RUN", agentRunId: agent.agentRunId, definitionId: "def", members: [] },
    createdAt: "", updatedAt: "", terminatedAt: null, lastErrorMessage: null,
    ...stored,
  } as ApplicationAgentBindingRecord;
  /** The binding's status at each change. */
  const statuses: string[] = [binding.status];
  const bindingStore = {
    getBinding: async () => binding,
    persistBinding: async (next: ApplicationAgentBindingRecord) => {
      binding = next;
      if (statuses.at(-1) !== next.status) statuses.push(next.status);
    },
  };
  const journal: string[] = [];
  /** The binding's status each time the observer told that an agent came to rest. */
  const atRest: string[] = [];
  const observer = new ApplicationRunObserverService({
    lifecycleGateway: new ApplicationBoundRunLifecycleGateway({ agentExecution: sources.agents as never, teamExecution: sources.teams as never }),
    bindingStore: bindingStore as never, lookupStore: { replaceBindingLookups: vi.fn() } as never,
    ingressService: { appendBindingLifecycleEvent: async (event: { family: string }) => { journal.push(event.family); } } as never,
    terminalTransitionService: {} as never,
  });
  observer.onAgentAtRest(() => atRest.push(binding.status));
  const gate = new ApplicationRunOwnershipService({
    startupGate: { awaitReady: async () => undefined } as never, lookupStore: {} as never,
    bindingStore: bindingStore as never, teamExecution: { requireLiveTeamMember: async () => undefined } as never,
  });
  const callTool = (member: { agentRunId: string; memberAddress: string } = agent) => gate.requireLiveApplicationToolProducer({
    applicationId: "app", bindingId: "binding",
    producer: subject === "team"
      ? { kind: "team_member", rootTeamRunId: "team", agentRunId: member.agentRunId, memberAddress: member.memberAddress as AgentTeamAddress }
      : { kind: "agent", agentRunId: member.agentRunId },
  }).then(() => "allowed", (error: Error) => error.message);
  if (options.agentRun && subject === "team") {
    const member = sources.agentOf(subject, RuntimeKind.AUTOBYTEUS, agent);
    options.agentRun.subscribeToEvents((event) => member.publish(event as AgentRunEvent));
  }
  return {
    sources, journal, statuses, atRest, callTool,
    attach: () => observer.attachBinding(binding, { awaitInitialAttached: true }),
    stop: () => observer.detachBinding("binding"),
    state: () => ({ status: binding.status, lastErrorMessage: binding.lastErrorMessage }),
  };
};
