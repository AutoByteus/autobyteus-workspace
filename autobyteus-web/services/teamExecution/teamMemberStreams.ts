import type { AgentTeamContext } from '~/types/agent/AgentTeamContext';
import { releaseMemberStream, showMemberStream, shownMemberOf } from '~/services/agentStreaming/memberAgentStreams';

const rootOf = (teamRunId: string) => ({ kind: 'agent_team' as const, runId: teamRunId });

/**
 * Shows one of the Team's own members from its own stream (autobyteus-688 C-6): its snapshot replaces the member's view,
 * then its frames continue it. A run the Team delegated is not one of them: it is its own run (autobyteus-461 rule 2).
 */
export const showTeamMember = (team: AgentTeamContext, agentRunId: string): void => {
  const id = agentRunId.trim();
  const agent = team.view.getAgentContext(id);
  if (!agent || agent.state.runId !== id) {
    throw new Error(`AgentRun '${id}' is not a retained member of Team '${team.view.getRootTeamRunId()}'.`);
  }
  showMemberStream(rootOf(team.view.getRootTeamRunId()), id, agent);
};

/** The Team's view was rebuilt (a fresh snapshot, a recovery): its shown member opens on the rebuilt context. */
export const showFocusedTeamMember = (team: AgentTeamContext): void => {
  const focused = team.view.getFocusedAgentRunId();
  if (focused && team.view.getAgentContext(focused)) showTeamMember(team, focused);
};

/** The member the Team's view shows from its own stream, if any. */
export const shownTeamMemberOf = (teamRunId: string): string | null => shownMemberOf(rootOf(teamRunId));

/** The Team's view is gone: its member's stream closes. */
export const releaseTeamMemberStream = (teamRunId: string): void => releaseMemberStream(rootOf(teamRunId));
