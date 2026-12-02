import { useAgentSelectionStore, type WorkspaceSelectionIntent, type SupersededSelection } from '~/stores/agentSelectionStore';
import { useAgentTeamContextsStore } from '~/stores/agentTeamContextsStore';
import { showTeamMember } from '~/services/teamExecution/teamMemberStreams';
import { MemberOpenSupersededError } from '~/services/agentStreaming/memberAgentStreams';

export type TeamMemberInspectionResult =
  | SupersededSelection
  | Readonly<{
    disposition: 'committed';
    teamRunId: string;
    agentRunId: string;
    memberAddress: string;
  }>
  | Readonly<{
    disposition: 'rejected';
    code: string;
    message: string;
  }>;

export const inspectMountedTeamMember = async (input: {
  teamRunId: string;
  agentRunId: string;
  selectionIntent?: WorkspaceSelectionIntent;
  commit: (result: Readonly<{
    teamRunId: string;
    agentRunId: string;
    memberAddress: string;
  }>) => void;
}): Promise<TeamMemberInspectionResult> => {
  const intent = input.selectionIntent ?? useAgentSelectionStore().beginSelectionIntent();
  if (!intent.isCurrent()) return { disposition: 'superseded' };
  const teamRunId = input.teamRunId.trim();
  const agentRunId = input.agentRunId.trim();
  try {
    const contexts = useAgentTeamContextsStore();
    const team = contexts.getTeamContextById(teamRunId);
    if (!team || team.view.getRootTeamRunId() !== teamRunId) {
      throw new Error(`Team context '${teamRunId}' is not mounted.`);
    }
    if (!team.view.hasAgentRun(agentRunId)) {
      throw new Error(`AgentRun '${agentRunId}' is not retained in the mounted Team.`);
    }
    const memberAddress = team.view.getMemberAddress(agentRunId);
    if (!memberAddress) throw new Error(`AgentRun '${agentRunId}' has no address in the mounted Team.`);
    const committed = Object.freeze({ teamRunId, agentRunId, memberAddress });
    // The member shows from its own stream (autobyteus-688 C-6). DEC-016: the selection succeeds at its first snapshot;
    // until then the earlier focus and its stream stay, and a failure before it rejects the selection.
    await showTeamMember(team, agentRunId, { commit: () => {
      if (!intent.isCurrent()) throw new MemberOpenSupersededError(agentRunId);
      const focus = team.view.focusAgentForInspection(agentRunId);
      if (focus.disposition === 'rejected' || team.view.getFocusedAgentRunId() !== agentRunId) {
        throw new Error(focus.disposition === 'rejected' ? focus.message : `AgentRun '${agentRunId}' could not be focused.`);
      }
      input.commit(committed);
    } });
    return Object.freeze({ disposition: 'committed' as const, ...committed });
  } catch (error) {
    if (!intent.isCurrent() || error instanceof MemberOpenSupersededError) return { disposition: 'superseded' };
    return Object.freeze({
      disposition: 'rejected' as const,
      code: 'TEAM_MEMBER_INSPECTION_FAILED',
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
