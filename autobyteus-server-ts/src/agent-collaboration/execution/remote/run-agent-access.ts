import { peerOwnerMetadata } from "autobyteus-ts/agent/message/peer-owner-metadata.js";
import type { AgentPresentationMessage, RemoteAgentStatus } from "@autobyteus/agent-presentation-contracts";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { RUN_NOT_ACTIVE, type AgentOperationResult } from "../../../agent-execution/domain/agent-operation-result.js";
import type { RemoteOwnerCommand } from "./remote-run-channel.js";

/** One presentation message of one of the run's own agents (an Agent run's own agent, a Team's members). */
export type RunAgentPresentationListener = (agentRunId: string, message: AgentPresentationMessage) => void;
export type RunAgentObservation = Readonly<{ close(): void }>;
/** The node whose owner sends a command, by this node's name for it (the peer's registered name). */
export type RemoteOwner = Readonly<{ nodeName: string }>;
/**
 * A live run agent's status and how many background tasks it has running (autobyteus-448); `lastTurnFailed`
 * (autobyteus-83): its latest turn failed and the failure is open (read only while `status` is `offline`).
 */
export type RunAgentStatusEntry = Readonly<{ agentRunId: string; status: RemoteAgentStatus; backgroundTasksRunning: number; lastTurnFailed: boolean }>;
/**
 * A run agent's status as a presentation message: its current status, background task count and open failure when
 * followed, or `offline` with `0` when its run ends (with whether its latest failure is still open in its file).
 */
export const runAgentStatusFrame = (status: string, backgroundTasksRunning: number, lastTurnFailed: boolean): AgentPresentationMessage => ({ type: "AGENT_STATUS", payload: {
  status, background_tasks_running: backgroundTasksRunning, last_turn_failed: lastTurnFailed, trigger: null, tool_name: null, error_message: null, error_details: null, recoverableBlock: null,
} } as AgentPresentationMessage);

/**
 * autobyteus-278 (AR-401): a run a peer started, as the node that runs it serves the peer's owner. Each root kind's
 * manager offers it from where that kind keeps its agents (a standalone run's own agent, a Team root's members); only
 * the agents the back-link pairs with are observed or commanded. The link check precedes every call.
 */
export type RunAgentAccess = Readonly<{
  /**
   * Follows the run across agent restores or root restores (idle shutdown) until closed, or until the run ends by stop,
   * terminate or delete through any path: then `onEnded` runs once and the observation is closed (DS-006). `null` when
   * there is no such run.
   */
  observeRunAgents(runId: string, onPresentation: RunAgentPresentationListener, onEnded: () => void): Promise<RunAgentObservation | null>;
  executeOwnerCommand(runId: string, agentRunId: string, command: RemoteOwnerCommand, owner: RemoteOwner): Promise<AgentOperationResult>;
  /** The live statuses of the paired agents; an agent that is not live is not listed (offline). */
  runAgentStatuses(runId: string): readonly RunAgentStatusEntry[];
}>;

/**
 * The user input an owner message becomes (DS-004a, SR-006): the owner's text under a heading naming the peer's
 * owner, so the agent, the stored conversation and both nodes' windows read who wrote it. This is the heading's one
 * owner, as `buildTaskWorkText` owns the task header. It is the run's input on its node (REQ-803 as clarified at
 * SR-004), not a run-to-run message. `message_id` and `dedupe_key` pass through unchanged, so the sending window
 * matches its echo to the streamed message (N-405).
 */
export const remoteOwnerUserMessage = (
  command: Extract<RemoteOwnerCommand, { kind: "post_message" }>,
  owner: RemoteOwner,
): AgentInputUserMessage => AgentInputUserMessage.fromDict({
  content: `From the owner of node "${owner.nodeName}":\n\n${command.content}`,
  context_files: null,
  // The owner is a person of another node (autobyteus-677 S-5): rows show "Owner of node <name>", never "You".
  metadata: { input_origin: "user_message", message_id: command.messageId, dedupe_key: command.dedupeKey, ...peerOwnerMetadata({ nodeName: owner.nodeName }) },
});

const pathRefusal = (code: string, message: string): AgentOperationResult => Object.freeze({ accepted: false, code, message });
export const notPairedRefusal = (agentRunId: string): AgentOperationResult =>
  pathRefusal("TARGET_NOT_PERMITTED", `AgentRun '${agentRunId}' is not one of this run's own agents.`);
export const notLiveRefusal = (agentRunId: string): AgentOperationResult =>
  pathRefusal(RUN_NOT_ACTIVE, `AgentRun '${agentRunId}' is not running.`);
