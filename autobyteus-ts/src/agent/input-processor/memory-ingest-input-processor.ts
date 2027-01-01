import { BaseAgentUserInputMessageProcessor } from './base-user-input-processor.js';
import type { AgentInputUserMessage } from '../message/agent-input-user-message.js';
import type { AgentContext } from '../context/agent-context.js';
import type { UserMessageReceivedEvent } from '../events/agent-events.js';
import { buildLLMUserMessage } from '../message/multimodal-message-builder.js';
import { partitionRawTraceAttachments } from '../../memory/models/raw-trace-attachments.js';
import { SenderType } from '../sender-type.js';
import { resolveInterAgentSenderId } from '../message/inter-agent-sender.js';
import { LLMUserMessage } from '../../llm/user-message.js';
import { noticeTextShownWithInput, readPlatformInputPreface, stripPlatformInputPreface } from '../message/platform-input-preface-metadata.js';
import { readPresentAsNotice } from '../message/present-as-notice-metadata.js';
import { readPeerOwnerNode } from '../message/peer-owner-metadata.js';

// Older native records used the input source for both halves of a notice-first pair. Replay leaves
// new notice records in place, even next to another input written in the same millisecond.
export const NATIVE_INPUT_TRACE_SOURCE_EVENT = 'LLMUserMessageReadyEvent';
export const NATIVE_NOTICE_TRACE_SOURCE_EVENT = 'PlatformNotice';

export class MemoryIngestInputProcessor extends BaseAgentUserInputMessageProcessor {
  static getOrder(): number {
    return 900;
  }

  async process(
    message: AgentInputUserMessage,
    context: AgentContext,
    triggeringEvent: UserMessageReceivedEvent
  ): Promise<AgentInputUserMessage> {
    const memoryManager = context.state.memoryManager;
    if (!memoryManager) {
      return message;
    }

    const turnId = context.state.activeTurn?.turnId;
    if (!turnId) {
      if (message.senderType === SenderType.TOOL) {
        throw new Error(
          `MemoryIngestInputProcessor cannot ingest TOOL continuation input without an active turn for agent '${context.agentId}'.`
        );
      }
      throw new Error(
        `MemoryIngestInputProcessor cannot ingest non-tool user input without an active turn for agent '${context.agentId}'.`
      );
    }

    if (message.senderType === SenderType.TOOL) {
      return message;
    }

    const llmUserMessage = buildLLMUserMessage(message);
    const original = triggeringEvent.agentInputUserMessage;
    const fileAttachments = original.recordingFileAttachments
      ?? partitionRawTraceAttachments(original.contextFiles ?? []).fileAttachments;
    const identity = {
      messageId: typeof original.metadata?.message_id === 'string' ? original.metadata.message_id : undefined,
      dedupeKey: typeof original.metadata?.dedupe_key === 'string' ? original.metadata.dedupe_key : undefined,
      // autobyteus-677 S-5: another node's owner wrote it; the user trace keeps whose message it is. Absent (as its
      // siblings) for this node's person (CR-001).
      peerOwnerNode: readPeerOwnerNode(original.metadata) ?? undefined,
    };

    // autobyteus-646 R-10: an input presented as a notice is recorded as a system notice trace from its sender.
    const presentAsNotice = readPresentAsNotice(original.metadata);
    const preface = readPlatformInputPreface(original.metadata);
    const notices = preface?.notices ?? [];
    const shownPreface = noticeTextShownWithInput(notices);
    const input = preface
      ? new LLMUserMessage({ ...llmUserMessage, content: stripPlatformInputPreface(llmUserMessage.content, preface) })
      : llmUserMessage;

    // Record in the same order as the live rows; the model still receives the combined message.
    const inputId = presentAsNotice
      ? memoryManager.appendRawTrace({
        turnId, traceType: 'system_task_notification', content: input.content, senderId: presentAsNotice.senderId,
        sourceEvent: NATIVE_NOTICE_TRACE_SOURCE_EVENT, messageId: identity.messageId, preface: shownPreface, details: presentAsNotice.details,
      }).id
      : memoryManager.ingestUserMessage(input, turnId, NATIVE_INPUT_TRACE_SOURCE_EVENT, fileAttachments,
        resolveInterAgentSenderId(original.metadata), { ...identity, preface: shownPreface });
    const traceIds = [inputId];
    for (const notice of notices) {
      if (notice.recordAsNotice === false) continue;
      traceIds.push(memoryManager.appendRawTrace({
        turnId, traceType: 'system_task_notification', content: notice.content, senderId: notice.senderId,
        sourceEvent: NATIVE_NOTICE_TRACE_SOURCE_EVENT, messageId: notice.noticeId,
      }).id);
    }

    // One working-context entry links to all of this input's traces.
    context.state.activeTurn?.recordInputRawTraceIds(triggeringEvent, traceIds);
    console.debug(`MemoryIngestInputProcessor stored processed user input with turnId ${turnId}`);
    return message;
  }
}
