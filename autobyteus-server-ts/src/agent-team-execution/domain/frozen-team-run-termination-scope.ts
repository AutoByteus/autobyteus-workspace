import type { AgentOperationResult } from "../../agent-execution/domain/agent-operation-result.js";

/** One immutable Team subtree captured after materialization admission closes. */
export interface FrozenTeamRunTerminationScope {
  fenceAgentRunsForRootShutdown(onFenced?: (address: string) => void): Promise<AgentOperationResult>;
  finish(): Promise<AgentOperationResult>;
}
