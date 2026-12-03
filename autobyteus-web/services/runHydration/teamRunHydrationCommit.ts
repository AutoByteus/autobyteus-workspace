import type { TeamRunHydrationCandidate } from './teamRunContextHydrationService';
import { showFocusedTeamMember } from '~/services/teamExecution/teamMemberStreams';
import { useCollaborationParticipantMessagesStore } from '~/services/collaborationMessages/collaborationParticipantMessages';
import { useRunTreeStore } from '~/stores/runTreeStore';
import { treeRowOfAgent } from '~/utils/runTree/runTreeAgents';

/**
 * The committed Team context is a new build (open, restore, launch or stream recovery): its focused member shows from
 * its own stream (autobyteus-688 C-6). Its read names the running Team's live sequence and base (SR-006), so the Team
 * tab's lists reload only when a message could have been missed; a stopped Team's read names none, so they reload.
 */
export const markCommittedTeamRunHydrationAuthority = (
  candidate: TeamRunHydrationCandidate,
): void => {
  showFocusedTeamMember(candidate.hydratedContext);
  // The Team holds its own members and the agents of the runs in its tree (SR-084).
  useCollaborationParticipantMessagesStore().reloadRoot('agent_team', candidate.teamRunId, candidate.rebuild,
    (agentRunId) => candidate.hydratedContext.view.getMemberAddress(agentRunId) !== null
      || treeRowOfAgent(useRunTreeStore().rowsOf({ kind: 'agent_team', runId: candidate.teamRunId }), agentRunId) !== null);
};
