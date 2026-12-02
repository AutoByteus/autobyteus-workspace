import type { AgentTeamContext } from '~/types/agent/AgentTeamContext';
import { MemberOpenSupersededError, releaseMemberStream, showMemberStream, shownMemberOf } from '~/services/agentStreaming/memberAgentStreams';

const rootOf = (teamRunId: string) => ({ kind: 'agent_team' as const, runId: teamRunId });

/**
 * Shows one of the Team's own members from its own stream (autobyteus-688 C-6): its snapshot replaces the member's view,
 * then its frames continue it. A run the Team delegated is not one of them: it is its own run (autobyteus-461 rule 2).
 * DEC-016: resolves at the member's first applied snapshot, where `commit` (the caller's focus) runs; rejects when the
 * open fails before it, and the shown member stays (`showMemberStream`).
 */
export const showTeamMember = (team: AgentTeamContext, agentRunId: string, options: Readonly<{ commit?: () => void }> = {}): Promise<void> => {
  const id = agentRunId.trim();
  const agent = team.view.getAgentContext(id);
  const memberAddress = team.view.getMemberAddress(id);
  if (!agent || agent.state.runId !== id || !memberAddress) {
    return Promise.reject(new Error(`AgentRun '${id}' is not a retained member of Team '${team.view.getRootTeamRunId()}'.`));
  }
  return showMemberStream({ kind: 'teamMember', teamRunId: team.view.getRootTeamRunId(), memberAddress, agentRunId: id }, agent, options);
};

/**
 * The Team's view was rebuilt (a fresh snapshot, a recovery): its focused member opens on the rebuilt context. The focus is
 * the view's own, not a new selection, so a failed open is only reported; the member's stream retries when it is shown
 * again.
 */
export const showFocusedTeamMember = (team: AgentTeamContext): void => {
  const focused = team.view.getFocusedAgentRunId();
  if (!focused || !team.view.getAgentContext(focused)) return;
  showTeamMember(team, focused).catch((error: unknown) => {
    if (!(error instanceof MemberOpenSupersededError)) console.warn(`Team '${team.view.getRootTeamRunId()}': its focused member did not open.`, error);
  });
};

/** The member the Team's view shows from its own stream, if any. */
export const shownTeamMemberOf = (teamRunId: string): string | null => shownMemberOf(rootOf(teamRunId));

/** The Team's view is gone: its member's stream closes. */
export const releaseTeamMemberStream = (teamRunId: string): void => releaseMemberStream(rootOf(teamRunId));
