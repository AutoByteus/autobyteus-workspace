import { foldTeamAggregateStatus as foldSharedTeamAggregateStatus, type TeamStatusAuthority } from '@autobyteus/collaboration-stream-contracts';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { AgentActivity } from '~/utils/agentActivityPresentation';

export type { TeamStatusAuthority };

/** The universal status of a Team row: busy (running or starting), error, idle or offline. */
export type TeamStatus = AgentStatus.Running | AgentStatus.Error | AgentStatus.Idle | AgentStatus.Offline;

/**
 * The shared status fold (`@autobyteus/collaboration-stream-contracts`), typed as the web's AgentStatus.
 * Used to normalize a single agent's status; a Team row's status comes from `resolveTeamStatus`.
 */
export const foldTeamAggregateStatus = (
  statuses: readonly (AgentStatus | string | null | undefined)[],
  authority: TeamStatusAuthority,
): AgentStatus => foldSharedTeamAggregateStatus(statuses, authority) as AgentStatus;

/**
 * The universal Team status: the highest state among the counted agents,
 * busy (running or starting) > error > idle > offline. A Team in a run that is not alive is offline.
 */
export const resolveTeamStatus = (
  agentStatuses: readonly (AgentStatus | string | null | undefined)[],
  runAlive: boolean,
): TeamStatus => {
  if (!runAlive) return AgentStatus.Offline;
  const highest = foldSharedTeamAggregateStatus(agentStatuses, 'live');
  return (highest === 'initializing' ? AgentStatus.Running : highest) as TeamStatus;
};

/**
 * What a Team row shows over its members' shown statuses (autobyteus-83 SR-008): the Team rule stays as it is
 * (busy > background > error > idle > offline), applied to the members' displayed statuses. A member that is Offline with its
 * failure open reads Error, which ranks above idle and offline and below running, so the Team reads Error exactly when
 * `anyMemberLastTurnFailed` and its own status is idle or offline. Liveness keeps reading the raw run state.
 */
export const displayedTeamStatus = (teamStatus: TeamStatus, anyMemberLastTurnFailed: boolean): TeamStatus => (
  anyMemberLastTurnFailed && (teamStatus === AgentStatus.Idle || teamStatus === AgentStatus.Offline) ? AgentStatus.Error : teamStatus
);

/**
 * A Team row's activity (autobyteus-448 DEC-004): busy > background > error > idle > offline. A Team that is not busy
 * and whose own agents have background tasks running (their sum) shows them, even when one of its agents failed.
 */
export const teamActivityOf = (status: TeamStatus, backgroundTasksRunning: number): AgentActivity => (
  status !== AgentStatus.Running && status !== AgentStatus.Offline && backgroundTasksRunning > 0
    ? { status: AgentStatus.Idle, backgroundTasksRunning }
    : { status, backgroundTasksRunning: 0 }
);
