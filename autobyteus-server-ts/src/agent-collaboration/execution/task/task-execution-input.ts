import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { presentAsNoticeMetadata } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY } from "autobyteus-ts/agent/message/system-task-notification-metadata.js";
import { TASK_DELEGATION_NOTICE_SENDER_ID } from "../../../agent-execution/domain/system-task-notification-senders.js";
import type { CollaborationMemberExecutionIdentity } from "../domain/root-execution-identity.js";
import { getAgentTeamAddressBasename } from "../../domain/agent-team-address.js";
import type { ExactAgentMessageInput } from "../services/active-collaboration-root-directory.js";
import { TaskDelegationError } from "./task-delegation-command.js";

export const requireTaskString = (value: unknown, field: string): string => {
  const normalized = typeof value === "string" ? value.trim() : "";
  if (!normalized) throw new TaskDelegationError("VALIDATION_ERROR", `${field} is required.`);
  return normalized;
};

export const validateTaskReferenceFiles = async (values: readonly string[]): Promise<readonly string[]> => {
  const result: string[] = [];
  for (const value of values) {
    const normalized = value.trim();
    if (!path.isAbsolute(normalized) || path.normalize(normalized) !== normalized) {
      throw new TaskDelegationError("INVALID_REFERENCE_FILE", `Reference file '${value}' must be a normalized absolute path.`);
    }
    const stat = await fs.stat(normalized);
    if (!stat.isFile()) throw new TaskDelegationError("INVALID_REFERENCE_FILE", `Reference '${normalized}' is not a file.`);
    result.push(normalized);
  }
  return Object.freeze(result);
};

/** A saved Project Task's identity in the worker's first message (REQ-017): the Task key and its Project. */
export type DelegatedProjectTask = Readonly<{ taskKey: string; projectId: string }>;

/** The one Task line both first messages of a saved Task carry (a new delegated run and an existing one). */
const taskIdentityLines = (task: DelegatedProjectTask): string[] => [
  `Task: ${task.taskKey} in Project ${task.projectId}`,
  "If you have get_project_task, it reads this Task again, including comments added later.",
];

/**
 * The task itself: a saved Task's identity line, its description, a saved Task's comments (texts, oldest first; no
 * block when none) and any reference files.
 */
const taskBodyLines = (task: DelegatedProjectTask | undefined, description: string, comments: readonly string[], referenceFiles: readonly string[]): string[] => [
  ...(task ? taskIdentityLines(task) : []),
  "Description:", description,
  ...(comments.length ? ["", "Comments:", ...comments.map((comment) => `- ${comment}`)] : []),
  ...(referenceFiles.length ? ["", "Reference files:", ...referenceFiles.map((file) => `- ${file}`)] : []),
];

/**
 * The delegated work as the task agent's first message (wording §7.1, SR-015): who gave it, described only
 * by the handles send_message_to takes (its sender address when that address reaches it, design T-5, and
 * its sender run id; never a name), the reply instruction, the description and any reference files.
 */
export const buildTaskWorkText = (input: {
  delegator: Pick<CollaborationMemberExecutionIdentity, "agentRunId">;
  /** The delegator's address when it reaches the delegator run-wide (T-5); null otherwise. */
  delegatorAddress: string | null;
  /** The delegator's node, this owner's label for it, when the delegator runs on a peer node (CM-11). */
  delegatorNode?: string | null;
  description: string;
  /** A saved Task's comment texts, oldest first; none for described work. */
  comments?: readonly string[];
  /** A saved Project Task's key and Project; none for described work. */
  task?: DelegatedProjectTask;
  referenceFiles: readonly string[];
}): string => {
  const runId = input.delegator.agentRunId;
  const [from, reply] = input.delegatorNode
    // autobyteus-587 RF-14: an agent on another node is always named with its node.
    ? [`You have a new task from the agent with sender run id "${runId}" on node "${input.delegatorNode}".`,
      `When you finish, or need something you can't get yourself, tell that agent using send_message_to with target_agent_run_id set to that sender run id and node set to "${input.delegatorNode}".`]
    : input.delegatorAddress
    ? [`You have a new task from the agent with sender address "${input.delegatorAddress}" and sender run id "${runId}".`,
      "When you finish, or need something you can't get yourself, tell that agent using send_message_to with recipient_address set to that sender address or target_agent_run_id set to that sender run id (one of them, not both)."]
    : [`You have a new task from the agent with sender run id "${runId}".`,
      "When you finish, or need something you can't get yourself, tell that agent using send_message_to with target_agent_run_id set to that sender run id."];
  return [from, reply, "", ...taskBodyLines(input.task, input.description, input.comments ?? [], input.referenceFiles)].join("\n");
};

/**
 * The child's first message: the delegated work, which its agent reads, presented to the person as a "New task" notice
 * (autobyteus-677 S-1), never as their own message. It has its own id: its notice's and its recorded trace's. Post it
 * with `postAsNotice`, which shows the notice once it is forwarded.
 */
export const buildTaskAssigneeWorkPacket = (input: Parameters<typeof buildTaskWorkText>[0]): AgentInputUserMessage =>
  new AgentInputUserMessage(buildTaskWorkText(input), SenderType.SYSTEM, null, {
    message_id: randomUUID(),
    [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true,
    ...presentAsNoticeMetadata({ senderId: TASK_DELEGATION_NOTICE_SENDER_ID }),
  });

/** A task agent may hold several Tasks: its other open ones are named, and its reports should name the Task they are about. */
const otherOpenTasksSentence = (others: readonly string[]): string => others.length === 0
  ? "Your previous Task is closed; this is the work to do now."
  : `Your ${others.length === 1 ? "Task" : "Tasks"} ${others.join(", ")} ${others.length === 1 ? "is" : "are"} still open; name the Task key in each report.`;

/**
 * A saved Task given to an existing task agent, delivered as a message from the delegator (so its
 * header already names the sender and gives the ID). The reference files travel as the message's
 * reference files (listed by the delivery, not repeated here).
 */
export const buildExistingDelegatedRunTaskMessage = (input: {
  /** The Task's agent-facing ID (a Project Task's key). */
  taskReference: string;
  /** The Task's Project (with the key, the Task line). */
  projectId: string;
  description: string;
  /** The Task's comment texts, oldest first. */
  comments: readonly string[];
  /** The task agent's other open Tasks (references, oldest first); empty when its previous Task is closed. */
  otherOpenTaskReferences: readonly string[];
}): string => [
  `New Task assigned to you: ${input.taskReference}. ${otherOpenTasksSentence(input.otherOpenTaskReferences)}`,
  "",
  ...taskBodyLines({ taskKey: input.taskReference, projectId: input.projectId }, input.description, input.comments, []),
].join("\n");

export const TASK_ASSIGNMENT_MESSAGE_TYPE = "task_assignment";
/** The exact message input (the shape every root's exact delivery takes) that carries a new Task from its delegator. */
export const buildTaskWorkMessageInput = (delegator: CollaborationMemberExecutionIdentity, targetAgentRunId: string,
  content: string, referenceFiles: readonly string[]): ExactAgentMessageInput => ({
  sender: { kind: "agent", identity: delegator, displayName: getAgentTeamAddressBasename(delegator.memberAddress) ?? delegator.agentRunId },
  targetAgentRunId, content, messageType: TASK_ASSIGNMENT_MESSAGE_TYPE, referenceFiles,
});
