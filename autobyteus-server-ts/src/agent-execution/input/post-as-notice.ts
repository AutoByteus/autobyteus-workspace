import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { readPresentAsNotice } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import type { AgentRunInputOptions } from "./agent-run-input-contract.js";

/** The notice a run shows for an input presented as a notice: its sender, its text, its own id and its turn. */
export type ForwardedNotice = Readonly<{ senderId: string; content: string; messageId: string; turnId: string | null }>;

export type ForwardedNoticePublisher = (notice: ForwardedNotice) => Promise<void>;

/**
 * The post options of an input presented as a notice (autobyteus-646 R-10; autobyteus-677 S-2): once the input is
 * forwarded, `publish` shows its notice, with the message's own `message_id` and the turn it went into. The message
 * must carry its `present_as_notice` tag and a `message_id` (the notice's one id, the same as its recorded trace's).
 */
export const presentAsNoticePostOptions = (message: AgentInputUserMessage, publish: ForwardedNoticePublisher): AgentRunInputOptions => {
  const notice = readPresentAsNotice(message.metadata);
  const messageId = message.metadata?.message_id;
  if (!notice || typeof messageId !== "string" || !messageId.trim()) {
    throw new Error("An input posted as a notice needs its present_as_notice tag and a message_id.");
  }
  return {
    lifecycleObserver: (fact) => {
      if (fact.kind !== "forwarded") return;
      void publish({ senderId: notice.senderId, content: message.content, messageId, turnId: fact.turnId ?? null }).catch(() => undefined);
    },
  };
};

/**
 * Posts an input presented as a notice through `post`, the target run's own input path (a run's `postUserMessage`, a
 * Team member's `post_message` command), with the options that show its notice once it is forwarded.
 */
export const postAsNotice = <Result>(
  post: (message: AgentInputUserMessage, postOptions: AgentRunInputOptions) => Promise<Result>,
  message: AgentInputUserMessage,
  publish: ForwardedNoticePublisher,
): Promise<Result> => post(message, presentAsNoticePostOptions(message, publish));
