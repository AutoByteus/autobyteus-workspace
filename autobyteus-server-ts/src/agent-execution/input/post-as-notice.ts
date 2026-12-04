import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { readPresentAsNotice } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import type { AgentRunInputOptions } from "./agent-run-input-contract.js";

/**
 * The post options of an input presented as a notice (autobyteus-646 R-10; autobyteus-677 S-2). The message must carry its
 * `present_as_notice` tag and a `message_id` (the notice's one id, the same as its recorded trace's). The run shows its
 * notice in the turn the input enters (autobyteus-688 C-3); the post adds nothing else.
 */
export const presentAsNoticePostOptions = (message: AgentInputUserMessage): AgentRunInputOptions => {
  const messageId = message.metadata?.message_id;
  if (!readPresentAsNotice(message.metadata) || typeof messageId !== "string" || !messageId.trim()) {
    throw new Error("An input posted as a notice needs its present_as_notice tag and a message_id.");
  }
  return {};
};

/** Posts an input presented as a notice through `post`, the target run's own input path (a run's `postUserMessage`, a
 * Team member's `post_message` command). */
export const postAsNotice = <Result>(
  post: (message: AgentInputUserMessage, postOptions: AgentRunInputOptions) => Promise<Result>,
  message: AgentInputUserMessage,
): Promise<Result> => post(message, presentAsNoticePostOptions(message));
