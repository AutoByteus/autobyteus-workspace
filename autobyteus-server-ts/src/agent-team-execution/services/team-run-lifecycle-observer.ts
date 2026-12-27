import { applicationErrorText } from "autobyteus-ts/secrets/key-problem.js";
import { REMEMBERED_TURNS } from "../../agent-execution/domain/turn-failure-payload.js";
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
  /** The last paused compaction told, by its operation and failure count: its event is published again. */
  toldPause: string | null;
};

/**
 * Which of a member's events is a failure. An error its runtime mends (`diagnostic`) is none. Returns the text of a
 * failure to tell now: once per failed turn, once per paused compaction, and every time for an error that names no turn.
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
      if (errorEffect === "diagnostic") return null;
      // Without an effect it is a failure too (a program that ended, a message not sent), of no turn in particular.
      if (errorEffect === null) return { errorMessage: applicationErrorText(message, keyProblem) };
      if (turnId && member.toldTurns.has(turnId)) return null;
      return told(turnId ?? member.declared?.turnId ?? null, applicationErrorText(message, keyProblem));
    }
    // A compaction that waits for the person: the turn is held, not ended, so no turn counts as told.
    case "COMPACTION_BLOCKED": {
      const { block, recovery } = event.details;
      const pause = `${block.operationId}:${block.failureEpoch}`;
      if (!recovery || member.toldPause === pause) return null;
      member.toldPause = pause;
      return { errorMessage: recovery.message };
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
 * works while any leaf member works; a member's failure is told and the report goes on. It ends with the root's run. Its
 * members are told before the start and after every membership change (autobyteus-87); a removed member that still works
 * counts as working until its own status says otherwise.
 */
export const observeRootTeamRunLifecycle = (
  root: Pick<RootTeamRun, "teamRunId" | "getExecutionTreeSnapshot" | "getLeafAgentStatusSnapshots" | "subscribeToEvents">,
  subscribeToRootLifecycle: (listener: TeamRunLifecycleListener) => TeamRunLifecycleUnsubscribe,
  listener: (event: ObservedRunLifecycleEvent) => void,
): (() => void) => {
  const lifecycle = new ObservedRunLifecycle("TEAM_RUN", root.teamRunId, listener);
  const members = new Map<string, MemberFailures>();
  const memberOf = (agentRunId: string): MemberFailures => {
    let member = members.get(agentRunId);
    if (!member) {
      member = { declared: null, toldTurns: new Set(), toldPause: null };
      members.set(agentRunId, member);
    }
    return member;
  };

  const tellMembers = (): void => {
    const { members, formerMembers = [] } = root.getExecutionTreeSnapshot().rootTeam;
    const observed = (member: { address: string; agentRunId: string }) =>
      ({ memberAddress: member.address, agentRunId: member.agentRunId });
    lifecycle.members(members.map(observed), formerMembers.map(observed));
  };
  // The members first: a binding is told ATTACHED with them already stored.
  tellMembers();
  lifecycle.attached();
  for (const { execution, details } of root.getLeafAgentStatusSnapshots()) {
    lifecycle.agentStatus(execution.agentRunId, details.status);
    lifecycle.agentActivity(execution.agentRunId, details.status, details.backgroundTasksRunning);
  }
  const offLifecycle = subscribeToRootLifecycle((snapshot) => {
    if (!snapshot.isActive) lifecycle.terminated();
  });
  const offEvents = root.subscribeToEvents((event) => {
    if (event.eventSourceType === TeamRunEventSourceType.MEMBERSHIP) tellMembers();
    if (event.eventSourceType !== TeamRunEventSourceType.AGENT) return;
    const { agentRunId } = event.execution;
    const status = event.payload.eventType === "AGENT_STATUS" ? event.payload.details : null;
    if (status) lifecycle.agentStatus(agentRunId, status.status);
    const failure = failureToTell(memberOf(agentRunId), event.payload);
    if (failure) lifecycle.agentFailed(agentRunId, failure.errorMessage);
    if (status) lifecycle.agentActivity(agentRunId, status.status, status.backgroundTasksRunning);
  });
  return () => { offEvents(); offLifecycle(); };
};
