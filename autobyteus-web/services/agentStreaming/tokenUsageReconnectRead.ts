import { useTokenUsageMeterStore } from '~/stores/tokenUsageMeterStore';
import { agentRunIdOf, type AgentRunReadSubject } from '~/types/agent/agentRunReadSubject';

const reread = (request: Promise<unknown>, runId: string): void => {
  void request.catch((error: unknown) => console.warn('Could not refresh token usage for', runId, error));
};

// Follow the projection each stream supplies: a delegated Team member uses its own run summary.
export const rereadAgentStreamUsage = (subject: AgentRunReadSubject): void => {
  if (subject.kind === 'peerRun') return;
  const store = useTokenUsageMeterStore();
  const runId = agentRunIdOf(subject);
  if (store.isRunSummaryInUse(runId)) reread(store.fetchAgentRunSummary(runId), runId);
  if (subject.kind === 'run' && store.isStandaloneRunSummaryInUse(runId)) {
    reread(store.fetchStandaloneRunSummary(runId), runId);
  }
};

export const rereadTeamStreamUsage = (teamRunId: string, agentRunIds: readonly string[]): void => {
  const store = useTokenUsageMeterStore();
  for (const agentRunId of agentRunIds) {
    const member = { teamRunId, agentRunId };
    if (store.isTeamMemberSummaryInUse(member)) reread(store.fetchTeamMemberSummary(member), agentRunId);
  }
  store.requireTeamRunSummaryRefresh(teamRunId);
};

export const rereadOrgStreamUsage = (agentRunIds: readonly string[]): void => {
  const store = useTokenUsageMeterStore();
  for (const runId of agentRunIds) {
    if (store.isRunSummaryInUse(runId)) reread(store.fetchAgentRunSummary(runId), runId);
  }
};
