import { AgentStatus } from '~/types/agent/AgentStatus';

/**
 * The status word and dot a run shows (autobyteus-83 SR-006/SR-007): Error when the agent's status is Error, or when it is
 * Offline and its latest turn failed with the failure still open (`lastTurnFailed`, a stopped run that failed reads
 * Error, not Stopped). Everything else shows its own status. This is for display only: liveness (is the run running,
 * can it be stopped, does it take input) keeps reading the raw `status`, where Offline always means "not live".
 */
export const displayedRunStatus = (
  status: AgentStatus | string | null | undefined,
  lastTurnFailed: boolean | null | undefined,
): AgentStatus => {
  if (status === AgentStatus.Offline && lastTurnFailed === true) return AgentStatus.Error;
  return (status ?? AgentStatus.Offline) as AgentStatus;
};
