import { createCollaborationMemberExecutionIdentity, createTeamRootExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import { createTeamAgentStatusDetails, createTeamAgentStatusSnapshot, type TeamAgentStatusSnapshot } from "../../agent-team-execution/domain/team-agent-status.js";
import type { TeamRunExecutionTreeSnapshot } from "../../agent-team-execution/domain/team-run-execution-tree.js";
import { TeamExecutionIndex } from "../../agent-team-execution/services/team-execution-index.js";
import { AgentRunMemoryLocator } from "../../agent-collaboration/execution/services/agent-run-memory-locator.js";
import { turnFailedOf } from "../../agent-execution/turn-failures/turn-failure-records.js";

/**
 * A stopped team run's own agents in its view: each member offline (it runs nothing); `lastTurnFailed` says whether its
 * latest failure is still open in its file (autobyteus-83), found by the placement its tree gives it.
 */
export const storedTeamPackageSnapshot = (
  tree: TeamRunExecutionTreeSnapshot,
  locator: AgentRunMemoryLocator = new AgentRunMemoryLocator(),
): Readonly<{
  tree: TeamRunExecutionTreeSnapshot; statuses: readonly TeamAgentStatusSnapshot[]; inputStates: readonly []; leavingMembers: readonly [];
}> => {
  const root = createTeamRootExecutionIdentity(tree.rootTeam.teamRunId);
  const index = new TeamExecutionIndex(tree);
  // A stopped run has no member finishing its turn: its former members are not shown.
  return Object.freeze({ tree, inputStates: Object.freeze([]) as readonly [], leavingMembers: Object.freeze([]) as readonly [], statuses: Object.freeze(index.listAgentExecutions()
    .map((agent) => createTeamAgentStatusSnapshot({
      execution: createCollaborationMemberExecutionIdentity({ root, memberAddress: agent.address, agentRunId: agent.agentRunId }),
      details: createTeamAgentStatusDetails({ status: "offline", backgroundTasksRunning: 0,
        lastTurnFailed: turnFailedOf("offline", locator.getMemoryDir(index.getMemoryPlacementForAgent(agent.agentRunId), agent.agentRunId)) }),
    }))) });
};
