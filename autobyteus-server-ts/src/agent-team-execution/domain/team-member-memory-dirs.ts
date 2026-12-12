import { AgentRunMemoryLocator } from "../../agent-collaboration/execution/services/agent-run-memory-locator.js";
import type { IndexedAgentExecution, TeamExecutionIndex } from "../services/team-execution-index.js";

/**
 * Where a Team run's members keep their memory, and so their failed turns (autobyteus-83): read from the run's own index and
 * placement, now; nothing is restored. Split from `RootTeamRun` (its size).
 */
type MemberIndex = Pick<TeamExecutionIndex, "listAgentExecutions" | "getMemoryPlacementForAgent">;

/** A member's folder. */
export const restingMemoryDirOf = (index: MemberIndex, locator: AgentRunMemoryLocator | undefined, agent: IndexedAgentExecution): string =>
  (locator ?? new AgentRunMemoryLocator()).getMemoryDir(index.getMemoryPlacementForAgent(agent.agentRunId), agent.agentRunId);

/** Where a current member keeps its memory; null when the run has no such member. */
export const memberMemoryDirOf = (index: MemberIndex, locator: AgentRunMemoryLocator | undefined, agentRunId: string): string | null => {
  const agent = index.listAgentExecutions().find((candidate) => candidate.agentRunId === agentRunId);
  return agent ? restingMemoryDirOf(index, locator, agent) : null;
};
