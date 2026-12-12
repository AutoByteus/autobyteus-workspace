import { createCollaborationMemberExecutionIdentity, createTeamRootExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import { turnFailedOf } from "../../agent-execution/turn-failures/turn-failure-records.js";
import type { AgentRunMemoryLocator } from "../../agent-collaboration/execution/services/agent-run-memory-locator.js";
import type { TeamExecutionIndex } from "../services/team-execution-index.js";
import { restingMemoryDirOf } from "./team-member-memory-dirs.js";
import { createTeamAgentStatusDetails, createTeamAgentStatusSnapshot, type TeamAgentStatusSnapshot } from "./team-agent-status.js";

/**
 * A Team run's leaf statuses: its live leaves, plus `offline` for every agent of its tree without a live execution
 * (shut-down children). Moved out of `RootTeamRun` unchanged (autobyteus-646, its size). A dormant agent stays `offline`
 * (liveness); `lastTurnFailed` says whether its latest failure is still open in its file (autobyteus-83), read from the
 * member's folder when a client path asks for it (the liveness readers of these snapshots ask for `status` only).
 */
export const teamLeafAgentStatusSnapshots = (
  teamRunId: string,
  live: readonly TeamAgentStatusSnapshot[],
  index: Pick<TeamExecutionIndex, "listAgentExecutions" | "getMemoryPlacementForAgent">,
  locator?: AgentRunMemoryLocator,
): readonly TeamAgentStatusSnapshot[] => {
  const reported = new Set(live.map((snapshot) => snapshot.execution.agentRunId));
  const root = createTeamRootExecutionIdentity(teamRunId);
  const dormant = index.listAgentExecutions()
    .filter((agent) => !reported.has(agent.agentRunId))
    .map((agent) => createTeamAgentStatusSnapshot({
      execution: createCollaborationMemberExecutionIdentity({ root, memberAddress: agent.address, agentRunId: agent.agentRunId }),
      details: createTeamAgentStatusDetails({ status: "offline", backgroundTasksRunning: 0, lastTurnFailed: () => turnFailedOf("offline", restingMemoryDirOf(index, locator, agent)) }),
    }));
  return Object.freeze([...live, ...dormant]);
};
