import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { AgentOperationResult } from "../../agent-execution/domain/agent-operation-result.js";
import type { AgentRun } from "../../agent-execution/domain/agent-run.js";
import type { AgentRunInputOptions, AgentRunInputReservationResult } from "../../agent-execution/input/agent-run-input-contract.js";
import type { TeamBackendKind } from "../domain/team-backend-kind.js";
import type { TeamAgentStatusSnapshot } from "../domain/team-agent-status.js";
import type { TeamRun } from "../domain/team-run.js";
import type { PreparedLocalExecutionTermination } from "../../agent-collaboration/execution/domain/prepared-local-execution-termination.js";
import type { TeamMemberExecutionCommand } from "../domain/team-member-execution-command.js";
import type { RuntimeTeamRunContext } from "../domain/team-run-context.js";
import type { FrozenTeamRunTerminationScope } from "../domain/frozen-team-run-termination-scope.js";
import type { ConfiguredAgentSelection, RetainedAgentExecutionControl } from "../../agent-collaboration/execution/domain/configured-agent-execution.js";

/** What an automatic runtime switch needs of one direct member (autobyteus-646 R-1): its quiet stop and its selection swap. */
export type TeamMemberSwitchControl = Readonly<{
  tryPrepareTerminationIfQuiescent(): Promise<PreparedLocalExecutionTermination | null>;
  replaceSelection(selection: ConfiguredAgentSelection): void;
}>;

/**
 * One direct member's control (autobyteus-729 AR-002): the switch's, plus what a live Save needs: whether it is stopped,
 * its activation fence and the user's stop.
 */
export type TeamMemberControl = TeamMemberSwitchControl
  & Pick<RetainedAgentExecutionControl, "isStopped" | "withActivationFence" | "releaseRuntimeForUserStop">;

/** Exact local boundary for one concrete TeamRun. */
export interface TeamRunBackend {
  readonly teamRunId: string;
  readonly teamBackendKind: TeamBackendKind;
  getRuntimeContext(): RuntimeTeamRunContext | null;
  isActive(): boolean;
  isTerminated(): boolean;
  getInputStateSnapshots(): readonly import("../../agent-collaboration/execution/domain/live-agent-input-snapshot.js").LiveAgentInputSnapshot[];
  getLeafAgentStatusSnapshots(): readonly TeamAgentStatusSnapshot[];
  hasOpenExecutionWork(): boolean;
  reserveDirectAgentInput(agentRunId: string, message: AgentInputUserMessage, options?: AgentRunInputOptions): Promise<AgentRunInputReservationResult>;
  deliverToDirectAgent(agentRunId: string, message: AgentInputUserMessage): Promise<AgentOperationResult>;
  executeDirectAgentCommand(agentRunId: string, command: TeamMemberExecutionCommand): Promise<AgentOperationResult>;
  /** A direct member's control; null when the agent is not a direct member. */
  directAgentControl(agentRunId: string): TeamMemberControl | null;
  /** This direct member's agent, made ready without input; refuses an agent that is not a direct member. */
  ensureDirectAgentReady(agentRunId: string): Promise<AgentRun>;
  /** The leaving members stop (each when quiet); `stopped` is told for each one (DS-004). */
  followMembership(leavingAgentRunIds: readonly string[], stopped: (agentRunId: string) => void): void;
  /** The members whose execution is live (a handle that has not stopped); a plain synchronous read (N-14). */
  liveExecutionIds(): ReadonlySet<string>;
  /** A stopped member's handle goes. */
  removeStoppedHandle(agentRunId: string): void;
  cancelRuntimeActivation(): void;
  releaseOwnedRuntime(): Promise<AgentOperationResult>;
  prepareTermination(): Promise<PreparedLocalExecutionTermination>;
  tryPrepareTerminationIfQuiescent(): Promise<PreparedLocalExecutionTermination | null>;
  freezeForRootTermination(): FrozenTeamRunTerminationScope;
  terminate(): Promise<AgentOperationResult>;
}
