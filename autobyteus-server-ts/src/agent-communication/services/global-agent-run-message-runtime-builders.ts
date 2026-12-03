import { randomUUID } from "node:crypto";
import { receivedMessageEnvelope } from "../../agent-collaboration/execution/communication/received-message-envelope.js";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import type { AgentRunMessageSenderContext } from "../domain/agent-run-message-sender.js";

const resolveMessageType = (value: string | null | undefined): string => {
  if (typeof value !== "string" || value.trim().length === 0) {
    return "agent_message";
  }
  return value.trim();
};

const normalizeReferenceFiles = (
  referenceFiles: string[] | null | undefined,
): string[] => {
  if (!Array.isArray(referenceFiles)) {
    return [];
  }
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const value of referenceFiles) {
    if (typeof value !== "string") {
      continue;
    }
    const trimmed = value.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    normalized.push(trimmed);
  }
  return normalized;
};

export type DirectAgentRunMessageRuntimeInput = {
  sender: AgentRunMessageSenderContext;
  targetAgentRunId: string;
  content: string;
  messageType?: string | null;
  referenceFiles?: string[] | null;
  createdAt?: string | null;
  messageId?: string | null;
};

export const buildDirectAgentRunMessageId = (): string =>
  `direct_inter_agent_${randomUUID()}`;

export const buildDirectAgentRunVisibleMessageContent = (
  input: DirectAgentRunMessageRuntimeInput,
): string => {
  return receivedMessageEnvelope({ runId: input.sender.senderRunId, address: null }, input.content,
    normalizeReferenceFiles(input.referenceFiles));
};

export const buildDirectAgentRunInputMessage = (
  input: DirectAgentRunMessageRuntimeInput,
): AgentInputUserMessage => {
  const referenceFiles = normalizeReferenceFiles(input.referenceFiles);
  const messageId = input.messageId?.trim() || buildDirectAgentRunMessageId();
  return new AgentInputUserMessage(
    buildDirectAgentRunVisibleMessageContent(input),
    SenderType.AGENT,
    null,
    {
      message_id: messageId,
      // The one name of an agent's delivered message (autobyteus-688 REQ-A5): the recorder keeps its sender from it.
      input_origin: "inter_agent_delivery",
      sender_agent_id: input.sender.senderRunId,
      sender_agent_name: input.sender.senderName,
      sender_runtime_kind: input.sender.runtimeKind ?? null,
      receiver_run_id: input.targetAgentRunId,
      original_message_type: resolveMessageType(input.messageType),
      reference_files: referenceFiles,
    },
  );
};
