import { randomUUID } from "node:crypto";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { presentAsNoticeMetadata } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY } from "autobyteus-ts/agent/message/system-task-notification-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { RUNTIME_CHANGE_NOTICE_SENDER_ID } from "../domain/system-task-notification-senders.js";

/** What a run that was stopped at work is told about it, the same after an account change and after a switch. */
export const stoppedWorkLines = (input: Readonly<{ interruptedTurn: boolean }>): readonly string[] => [
  ...(input.interruptedTurn
    ? ["Your previous turn did not finish; check the results of any tool calls that were running before you repeat them."]
    : []),
  "If you started any background tasks, they were stopped. Check what you still need: restart it, or continue your work.",
];

/**
 * The notice to an agent that was stopped at work because its runtime or model was being changed (autobyteus-98): a
 * SYSTEM message shown as a notice and recorded with its sender. It names no runtime or model, and it is true too when
 * the agent goes on with the launch it had, because the new one could not be saved.
 */
export const buildRuntimeChangeNotice = (input: Readonly<{ interruptedTurn: boolean }>): AgentInputUserMessage =>
  new AgentInputUserMessage([
    "[Platform notice — agent runtime or model change]",
    "",
    "You were stopped because your agent runtime or model was being changed, and now continue.",
    ...stoppedWorkLines(input),
  ].join("\n"), SenderType.SYSTEM, null, {
    sender_id: RUNTIME_CHANGE_NOTICE_SENDER_ID,
    message_id: `runtime-change:${randomUUID()}`,
    [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true,
    ...presentAsNoticeMetadata({ senderId: RUNTIME_CHANGE_NOTICE_SENDER_ID }),
  });
