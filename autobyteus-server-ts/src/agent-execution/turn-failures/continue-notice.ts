import { randomUUID } from "node:crypto";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY } from "autobyteus-ts/agent/message/system-task-notification-metadata.js";
import { presentAsNoticeMetadata } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { CONTINUE_TEXT } from "../domain/continue-notice-text.js";
import { FAILED_TURN_CONTINUE_SENDER_ID } from "../domain/system-task-notification-senders.js";
import type { AgentRunInputOptions } from "../input/agent-run-input-contract.js";
import { presentAsNoticePostOptions } from "../input/post-as-notice.js";

/** The notice a continue posts and how it is posted. */
export type ContinueNotice = Readonly<{ notice: AgentInputUserMessage; postOptions: AgentRunInputOptions }>;

/**
 * The input the user's Continue sends the agent (autobyteus-83 DS-007): one SYSTEM message, the one continue sentence, shown
 * in the conversation as a notice ("Continued after an error") and recorded with its sender, so it is in the run's history. The
 * platform runs no tool and reads no failed request: the agent continues from its own record (its session, or the
 * hand-over's journal after a switch). A new message each time, with its own id.
 */
export const buildContinueNotice = (): ContinueNotice => {
  const notice = new AgentInputUserMessage(CONTINUE_TEXT, SenderType.SYSTEM, null, {
    sender_id: FAILED_TURN_CONTINUE_SENDER_ID,
    message_id: randomUUID(),
    [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true,
    ...presentAsNoticeMetadata({ senderId: FAILED_TURN_CONTINUE_SENDER_ID }),
  });
  return Object.freeze({ notice, postOptions: presentAsNoticePostOptions(notice) });
};
