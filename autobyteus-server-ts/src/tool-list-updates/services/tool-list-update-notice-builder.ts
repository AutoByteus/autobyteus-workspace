import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { presentAsNoticeMetadata } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY } from "autobyteus-ts/agent/message/system-task-notification-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { TOOL_LIST_UPDATE_NOTICE_SENDER_ID } from "../../agent-execution/domain/system-task-notification-senders.js";
import type { ToolListDiff } from "./tool-list-diff.js";

export const TOOL_LIST_UPDATE_NOTICE_HEADER = "[Platform notice — tools updated]";

/**
 * The short notice the agent and the web see: the header (the web labels the card by its sender),
 * then one sentence per side of the change, naming exactly the tools added and removed.
 */
export const buildToolListUpdateNoticeText = (diff: ToolListDiff): string => {
  const parts: string[] = [];
  if (diff.added.length > 0) parts.push(`Now available: ${diff.added.join(", ")}.`);
  if (diff.removed.length > 0) parts.push(`No longer available: ${diff.removed.join(", ")}.`);
  return [TOOL_LIST_UPDATE_NOTICE_HEADER, "", `Your tools changed. ${parts.join(" ")}`].join("\n");
};

/** The run publishes this input as its own notice, followed by any notices it carries. */
export const buildToolListUpdateNoticeMessage = (text: string, noticeId: string): AgentInputUserMessage =>
  new AgentInputUserMessage(text, SenderType.SYSTEM, null, {
    sender_id: TOOL_LIST_UPDATE_NOTICE_SENDER_ID,
    [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true,
    message_id: noticeId,
    ...presentAsNoticeMetadata({ senderId: TOOL_LIST_UPDATE_NOTICE_SENDER_ID }),
  });
