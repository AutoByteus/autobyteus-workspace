/**
 * A bound run as an application's observer sees it: the real status transformer, presentation adapter and lifecycle
 * reporters of a standalone agent run and of a team run. Only the run objects are stand-ins.
 */
import { vi } from "vitest";
import {
  createCollaborationMemberExecutionIdentity,
  createTeamRootExecutionIdentity,
} from "../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { AgentRunPresentationAdapter } from "../../src/agent-collaboration/execution/events/collaboration-agent-presentation-adapter.js";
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
import { RuntimeKind } from "../../src/runtime-management/runtime-kind-enum.js";
import { createCodexThreadEventHarness } from "../fixtures/codex-thread-event-harness.js";
import { NO_ELIGIBLE_STANDALONE_RUNS } from "./explicit-host-collaborators.js";
import { NO_ROUTED_RUNS } from "./run-routing-fakes.js";

export type ObservedSubject = "agent" | "team";

/** The run's agent (a single agent's run ID, or the team member at `/worker`) and a second member of the team. */
export const AGENT = { agentRunId: "agent", memberAddress: "/worker" } as const;
export const OTHER = { agentRunId: "other", memberAddress: "/other" } as const;

const executionOf = (member: { agentRunId: string; memberAddress: string }) => createCollaborationMemberExecutionIdentity({
  root: createTeamRootExecutionIdentity("team"), memberAddress: member.memberAddress, agentRunId: member.agentRunId,
});

export const createObservedRunSources = (options: { otherMemberStatus?: string } = {}) => {
  let onAgent: (event: AgentRunEvent) => void = () => undefined;
  let onTeam: (event: TeamRunEvent) => void = () => undefined;
  let onRoot: TeamRunLifecycleListener = () => undefined;
  const agentRun = {
    runId: AGENT.agentRunId, isActive: () => true, getStatusSnapshot: () => ({ status: "idle" }),
    subscribeToEvents(listener: typeof onAgent) { onAgent = listener; return vi.fn(); },
  };
  const rootRun = {
    teamRunId: "team",
    getLeafAgentStatusSnapshots: () => options.otherMemberStatus
      ? [{ execution: executionOf(OTHER), details: { status: options.otherMemberStatus } }] : [],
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
    agentTeamRunManager: {
      getActiveTeamRun: () => rootRun,
      subscribeToLifecycle: (_id: string, listener: TeamRunLifecycleListener) => { onRoot = listener; return vi.fn(); },
    } as never,
    teamDefinitionService: {} as never, teamRunHistoryCatalogService: {} as never,
    workspaceManager: {} as never, definitionAdmissionService: {} as never,
  });

  /**
   * One agent of the run, with its own lifecycle state: what its runtime emits goes through the real status transformer
   * and reaches the reporter of `subject` as in production. `emit` takes a runtime event, `codex` a notification of
   * Codex's app server (through its real thread and converter).
   */
  const agentOf = (subject: ObservedSubject, runtimeKind: RuntimeKind, member: { agentRunId: string; memberAddress: string } = AGENT) => {
    const transformer = new LifecycleStatusEventTransformer(() => null);
    const lifecycleState = new AgentTurnLifecycleState();
    const config = new AgentRunConfig({
      agentDefinitionId: "def", runtimeKind, llmModelIdentifier: "model", autoExecuteTools: true,
      workspaceId: null, memoryDir: null,
    });
    const deliver = async (events: AgentRunEvent[], snapshot?: object): Promise<AgentRunEvent[]> => {
      const delivered = transformer.transform({
        runContext: { runId: member.agentRunId, config, runtimeContext: null }, lifecycleState, events,
        ...(snapshot ? { runtimeLifecycleSnapshot: snapshot as never } : {}),
      }).map(stampForDelivery);
      for (const event of delivered) {
        if (subject === "agent") { onAgent(event); continue; }
        const execution = executionOf(member);
        const adapted = new AgentRunPresentationAdapter(() => execution).adapt(event);
        if (adapted.kind === "publish") {
          onTeam({ eventSourceType: TeamRunEventSourceType.AGENT, execution, payload: toTeamAgentEvent(adapted.event, execution) });
        }
      }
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
    return { emit, codex };
  };

  return { agents, teams, agentOf, endRootRun: () => onRoot({ isActive: false } as never) };
};

/** The phases the reporter of `subject` tells, a failure with its text. */
export const observePhases = async (sources: ReturnType<typeof createObservedRunSources>, subject: ObservedSubject) => {
  const phases: string[] = [];
  const see = (event: { phase: string; errorMessage?: string | null }) => {
    phases.push(event.phase === "FAILED" ? `FAILED(${event.errorMessage})` : event.phase);
  };
  if (subject === "agent") await sources.agents.observeAgentRunLifecycle(AGENT.agentRunId, see);
  else await sources.teams.observeTeamRunLifecycle("team", see);
  return phases;
};
