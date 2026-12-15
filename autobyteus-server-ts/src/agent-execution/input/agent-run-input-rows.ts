import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { partitionRawTraceAttachments } from "autobyteus-ts/memory/models/raw-trace-attachments.js";
import { prefaceShownWithInput, readPlatformInputPreface } from "autobyteus-ts/agent/message/platform-input-preface-metadata.js";
import { readPresentAsNotice } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { readPeerOwnerNode } from "autobyteus-ts/agent/message/peer-owner-metadata.js";
import { AgentRunEventType, type AgentRunEvent } from "../domain/agent-run-event.js";
import type { AgentRunPreface } from "../domain/agent-run-input-preface.js";
import type { AgentRunTurnStartOrigin } from "../domain/agent-run-event-turn-id.js";
import { detailsOf, interAgentMessageRowPayload, prefaceOf, userMessageRowPayload } from "./agent-run-input-row-payloads.js";

/** An input entering a turn (autobyteus-688 C-3): its message, the turn, and the platform notice it carried, if any. */
export type AgentRunInputRow = Readonly<{
  message: AgentInputUserMessage;
  turnId: string;
  preface: AgentRunPreface | null;
}>;

/**
 * The run's answer to "which input starts this turn", asked by the row step as each turn start passes, with who started
 * the turn (autobyteus-695): a turn the runtime started on its own starts no input.
 */
export type AgentRunInputRowSource = Readonly<{
  rowForTurnStart(turnId: string, origin: AgentRunTurnStartOrigin): AgentRunInputRow | null;
}>;

const text = (value: unknown): string | null => typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

const notice = (runId: string, turnId: string, payload: Readonly<{
  senderId: string;
  content: string;
  messageId: string | null;
  preface?: string;
  details?: Readonly<Record<string, unknown>> | null;
}>): AgentRunEvent => ({
  eventType: AgentRunEventType.SYSTEM_TASK_NOTIFICATION, runId, statusHint: null,
  payload: {
    sender_id: payload.senderId, content: payload.content, message_id: payload.messageId, turn_id: turnId,
    ...prefaceOf(payload.preface), ...detailsOf(payload.details),
  },
});

/**
 * The events an input publishes as it enters its turn, by input kind (design-spec.md C-3): its row, then the platform
 * notice it carried. An input that only is a notice, or is presented as one, publishes that notice and no row. The
 * events are run events like any other: the run stamps their time as it delivers them.
 */
export const inputRowEvents = (runId: string, row: AgentRunInputRow): AgentRunEvent[] => {
  const { message, turnId } = row;
  const metadata = (message.metadata ?? {}) as Record<string, unknown>;
  const events: AgentRunEvent[] = [];
  const ownPreface = readPlatformInputPreface(message.metadata);
  const presented = readPresentAsNotice(message.metadata);
  // The notice the runtime read in front of this input, when the input shows it ("Show the full message", REQ-011).
  const preface = row.preface && prefaceShownWithInput({ recordAsNotice: row.preface.recordAsNotice, originalContent: message.content })
    ? row.preface.text : undefined;
  if (ownPreface && ownPreface.originalContent === null) {
    // A notice-only input (a restart notice): its notice, no row; the recorder keeps no user trace for it.
    events.push(notice(runId, turnId, { senderId: ownPreface.senderId, content: message.content, messageId: ownPreface.noticeId }));
  } else if (presented) {
    // An input presented as a notice (a delegation's work packet, autobyteus-646 R-10): the notice, with its own id.
    events.push(notice(runId, turnId, { senderId: presented.senderId, content: message.content, messageId: text(metadata.message_id), preface, details: presented.details }));
  } else if (metadata.input_origin === "inter_agent_delivery") {
    events.push({ eventType: AgentRunEventType.INTER_AGENT_MESSAGE, runId, statusHint: null, payload: interAgentMessageRowPayload({
      turnId, messageId: text(metadata.message_id), senderAgentRunId: text(metadata.sender_agent_id) ?? "",
      senderAgentName: text(metadata.sender_agent_name), senderRuntimeKind: text(metadata.sender_runtime_kind), receiverRunId: runId,
      content: message.content, messageType: text(metadata.original_message_type), createdAt: null, preface,
    }) });
  } else {
    const { media, fileAttachments } = partitionRawTraceAttachments(message.contextFiles ?? []);
    events.push({ eventType: AgentRunEventType.USER_MESSAGE, runId, statusHint: null, payload: userMessageRowPayload({
      turnId, messageId: text(metadata.message_id), dedupeKey: text(metadata.dedupe_key), content: message.content,
      fileAttachments, media, senderPeerNode: readPeerOwnerNode(message.metadata), preface,
    }) });
  }
  if (row.preface) {
    events.push(notice(runId, turnId, { senderId: row.preface.presentation.senderId, content: row.preface.presentation.content,
      messageId: row.preface.id }));
  }
  return events;
};
