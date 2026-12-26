import { applicationErrorText } from "autobyteus-ts/secrets/key-problem.js";
import { REMEMBERED_TURNS } from "../../agent-execution/events/processors/lifecycle-status/agent-turn-failures.js";
import type { ObservedRunLifecycleEvent } from "../../runtime-management/domain/observed-run-lifecycle-event.js";
import { ObservedRunLifecycle } from "../../runtime-management/domain/observed-run-lifecycle.js";
import type { RootTeamRun } from "../domain/root-team-run.js";
import type { TeamAgentEvent } from "../domain/team-agent-event.js";
import { TeamRunEventSourceType } from "../domain/team-run-event.js";
import type { TeamRunLifecycleListener, TeamRunLifecycleUnsubscribe } from "../domain/team-run-lifecycle.js";

type MemberFailures = {
  /** The failed turn its open turn declared (`TURN_FAILED`), not yet told. */
  declared: { turnId: string; errorMessage: string } | null;
  /**
   * The member's turns already told as failed, the last `REMEMBERED_TURNS`: as many as `TURN_FAILED` can repeat. One
   * failure reaches here more than once (Codex's several terminal errors of a turn, a late usage-limit classification).
   */
  readonly toldTurns: Set<string>;
};

/**
 * Which of a member's events is a failure. An error its runtime mends (not `terminal`) is none. Returns the text of a
 * failure to tell now, once per turn; a terminal error that names no turn is told every time.
 */
const failureToTell = (member: MemberFailures, event: TeamAgentEvent): { errorMessage: string } | null => {
  const told = (turnId: string | null, errorMessage: string): { errorMessage: string } => {
    if (turnId) {
      member.toldTurns.add(turnId);
      if (member.toldTurns.size > REMEMBERED_TURNS) member.toldTurns.delete(member.toldTurns.values().next().value as string);
    }
    member.declared = null;
    return { errorMessage };
  };
  switch (event.eventType) {
    case "TURN_STARTED":
    case "TURN_INTERRUPTED":
      member.declared = null;
      return null;
    case "TURN_FAILED": {
      const { turnId, message, keyProblem } = event.details;
      if (!member.toldTurns.has(turnId)) member.declared = { turnId, errorMessage: applicationErrorText(message, keyProblem) };
      return null;
    }
    case "ERROR": {
      const { errorEffect, turnId, message, keyProblem } = event.details;
      if (errorEffect !== "terminal" || (turnId && member.toldTurns.has(turnId))) return null;
      return told(turnId ?? member.declared?.turnId ?? null, applicationErrorText(message, keyProblem));
    }
    // The native runtime's failed turn has only a passing `ERROR`: its failure is the error status after it.
    case "AGENT_STATUS":
      return event.details.status === "error" && member.declared
        ? told(member.declared.turnId, member.declared.errorMessage)
        : null;
    default:
      return null;
  }
};

/**
 * Reports a live team run's lifecycle from its members' events (the team's counterpart of `observeRunLifecycle`). The run
 * works while any leaf member works; a member's failure is told and the report goes on. It ends with the root's run.
 */
export const observeRootTeamRunLifecycle = (
  root: Pick<RootTeamRun, "teamRunId" | "getLeafAgentStatusSnapshots" | "subscribeToEvents">,
  subscribeToRootLifecycle: (listener: TeamRunLifecycleListener) => TeamRunLifecycleUnsubscribe,
  listener: (event: ObservedRunLifecycleEvent) => void,
): (() => void) => {
  const lifecycle = new ObservedRunLifecycle("TEAM_RUN", root.teamRunId, listener);
  const members = new Map<string, MemberFailures>();
  const memberOf = (agentRunId: string): MemberFailures => {
    let member = members.get(agentRunId);
    if (!member) {
      member = { declared: null, toldTurns: new Set() };
      members.set(agentRunId, member);
    }
    return member;
  };

  lifecycle.attached();
  for (const snapshot of root.getLeafAgentStatusSnapshots()) {
    lifecycle.agentStatus(snapshot.execution.agentRunId, snapshot.details.status);
  }
  const offLifecycle = subscribeToRootLifecycle((snapshot) => {
    if (!snapshot.isActive) lifecycle.terminated();
  });
  const offEvents = root.subscribeToEvents((event) => {
    if (event.eventSourceType !== TeamRunEventSourceType.AGENT) return;
    const { agentRunId } = event.execution;
    if (event.payload.eventType === "AGENT_STATUS") lifecycle.agentStatus(agentRunId, event.payload.details.status);
    const failure = failureToTell(memberOf(agentRunId), event.payload);
    if (failure) lifecycle.agentFailed(agentRunId, failure.errorMessage);
  });
  return () => { offEvents(); offLifecycle(); };
};
