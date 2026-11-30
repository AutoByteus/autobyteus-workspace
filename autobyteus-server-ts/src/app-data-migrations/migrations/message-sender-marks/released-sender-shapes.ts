/**
 * The released source shapes `20261130_message_sender_marks` recognizes (frozen copies; never the current builders):
 * the full generated header of a delegation's work packet and the heading of a peer node's owner's message, as every
 * released build wrote them. A user trace is converted only when its whole header matches one of them; a message that
 * merely quotes one line (a near miss) stays the person's own.
 *
 * Task header (`buildTaskAssigneeWorkPacket` / `buildTaskWorkText`), by release:
 * - v1.4.91 … v1.4.99: `Task delegator address: <address>`, `Task delegator AgentRun ID: <run id>`, ``, `Description:`.
 * - v1.5.5 on: the sender line (address and run id; run id only; or, from v1.5.8, run id on a node), its reply line, ``,
 *   from v1.5.9-beta.9 for a saved Task its two Task lines, then `Description:`. The node reply line gained
 *   ` and node set to "<node>".` in v1.5.14-beta.7 (autobyteus-587); both are recognized.
 * Peer owner heading (`remoteOwnerUserMessage`, from v1.5.9-beta.3; one shape): `From the owner of node "<name>":`, ``.
 */

const REPLY_ADDRESS = "When you finish, or need something you can't get yourself, tell that agent using send_message_to with recipient_address set to that sender address or target_agent_run_id set to that sender run id (one of them, not both).";
const REPLY_RUN_ID = "When you finish, or need something you can't get yourself, tell that agent using send_message_to with target_agent_run_id set to that sender run id.";
const replyOnNode = (node: string): string =>
  `When you finish, or need something you can't get yourself, tell that agent using send_message_to with target_agent_run_id set to that sender run id and node set to "${node}".`;
const GET_PROJECT_TASK_LINE = "If you have get_project_task, it reads this Task again, including comments added later.";

const FROM_ADDRESS = /^You have a new task from the agent with sender address "([^"]+)" and sender run id "([^"]+)"\.$/;
const FROM_NODE = /^You have a new task from the agent with sender run id "([^"]+)" on node "(.+)"\.$/;
const FROM_RUN_ID = /^You have a new task from the agent with sender run id "([^"]+)"\.$/;
const DELEGATOR_ADDRESS_V1 = /^Task delegator address: \S.*$/;
const DELEGATOR_RUN_ID_V1 = /^Task delegator AgentRun ID: \S+$/;
const TASK_LINE = /^Task: \S+ in Project \S+$/;

/** The reply line each 1.5 sender line was released with. */
const releasedReplies = (sender: string): readonly string[] | null => {
  if (FROM_ADDRESS.test(sender)) return [REPLY_ADDRESS];
  const onNode = FROM_NODE.exec(sender);
  if (onNode) return [REPLY_RUN_ID, replyOnNode(onNode[2]!)];
  if (FROM_RUN_ID.test(sender)) return [REPLY_RUN_ID];
  return null;
};

/** Whether `content` begins with a released delegation work packet's full header. */
export const isReleasedTaskPacket = (content: string): boolean => {
  const lines = content.split("\n");
  if (DELEGATOR_ADDRESS_V1.test(lines[0] ?? "")) {
    return DELEGATOR_RUN_ID_V1.test(lines[1] ?? "") && lines[2] === "" && lines[3] === "Description:";
  }
  const replies = releasedReplies(lines[0] ?? "");
  if (!replies || !replies.includes(lines[1] ?? "") || lines[2] !== "") return false;
  if (lines[3] === "Description:") return true;
  return TASK_LINE.test(lines[3] ?? "") && lines[4] === GET_PROJECT_TASK_LINE && lines[5] === "Description:";
};

const PEER_OWNER_HEADING = /^From the owner of node "([^\n]+?)":\n\n/;

/** The node named by a released peer owner heading at the start of `content`, or null. */
export const releasedPeerOwnerNode = (content: string): string | null => {
  const node = PEER_OWNER_HEADING.exec(content)?.[1]?.trim();
  return node ? node : null;
};

/** Text every candidate file contains (a byte pre-check: a file without any holds nothing to convert). */
export const SENDER_SHAPE_MARKERS: readonly string[] = ["You have a new task from the agent", "Task delegator address: ", "From the owner of node "];
