import type { LLMUserMessage } from '../llm/user-message.js';
import type { ContextFileReference } from '../agent/message/context-file-reference.js';
import type { ToolResultEvent } from '../agent/events/agent-events.js';
import type { ToolInvocation } from '../agent/tool-invocation.js';
import { toModelToolCall } from '../agent/tool-search/call-tool.js';
import type { ToolCallSpec } from '../llm/utils/messages.js';
import type { CompleteResponse } from '../llm/utils/response-types.js';
import { createRawTraceId, RawTraceItem, type RawTraceItemOptions } from './models/raw-trace-item.js';
import { createToolCallIdentity, type ToolCallIdentity } from './models/tool-call-identity.js';

type NextSeq = (turnId: string) => number;

export const buildNativeAssistantResponseTraces = (
  response: CompleteResponse,
  turnId: string,
  sourceEvent: string,
  nextSeq: NextSeq,
): RawTraceItem[] => {
  const observedAtMs = Date.now();
  const buildTrace = (traceType: 'reasoning' | 'assistant', content: string): RawTraceItem =>
    new RawTraceItem({
      id: createRawTraceId(observedAtMs),
      ts: observedAtMs / 1000,
      turnId,
      seq: nextSeq(turnId),
      traceType,
      content,
      sourceEvent,
    });
  const traces: RawTraceItem[] = [];
  if (response.reasoning?.length) traces.push(buildTrace('reasoning', response.reasoning));
  traces.push(buildTrace('assistant', response.content ?? ''));
  return traces;
};

/**
 * One tool call's two records (DS-003): the raw `tool_call` trace holds the real tool (`toolName`,
 * `toolArgs`, `calledThrough`); the working-context `toolCall` holds the call as the model made it
 * (`call_tool` with `{name, arguments}` when it was called through it), which providers replay.
 */
export type NativeToolCallRegistration = {
  identity: ToolCallIdentity;
  toolName: string;
  toolArgs: Record<string, unknown>;
  calledThrough: string | null;
  toolCall: ToolCallSpec;
};

export const normalizeNativeToolCallBatch = (
  toolInvocations: readonly ToolInvocation[],
  turnId?: string,
): NativeToolCallRegistration[] => {
  let batchTurnId: string | null = null;
  return toolInvocations.map((invocation) => {
    const identity = createToolCallIdentity(invocation.turnId ?? turnId, invocation.id);
    if (!identity) {
      throw new Error('Every native tool call requires a non-empty turnId and tool invocation id; the batch was rejected.');
    }
    if (!batchTurnId) batchTurnId = identity.turnId;
    else if (batchTurnId !== identity.turnId) {
      throw new Error('All native tool calls in a batch must belong to the same turnId.');
    }
    const toolName = invocation.name.trim();
    if (!toolName) {
      throw new Error('Every native tool call requires a non-empty tool name; the batch was rejected.');
    }
    const toolArgs = structuredClone(invocation.arguments);
    return {
      identity,
      toolName,
      toolArgs,
      calledThrough: invocation.calledThrough,
      toolCall: {
        id: identity.toolCallId,
        ...toModelToolCall(toolName, structuredClone(toolArgs), invocation.calledThrough),
        nativeToolCallContext: invocation.nativeToolCallContext,
      },
    };
  });
};

export const buildNativeToolCallTrace = (
  registration: NativeToolCallRegistration,
  nextSeq: NextSeq,
): RawTraceItem => new RawTraceItem({
  id: `rt_${Date.now()}_${registration.identity.turnId}_${registration.identity.toolCallId}_call`,
  ts: Date.now() / 1000,
  turnId: registration.identity.turnId,
  seq: nextSeq(registration.identity.turnId),
  traceType: 'tool_call',
  content: '',
  sourceEvent: 'PendingToolInvocationEvent',
  toolName: registration.toolName,
  toolCallId: registration.identity.toolCallId,
  toolArgs: registration.toolArgs,
  calledThrough: registration.calledThrough,
});

export type NativeToolResultRegistration = {
  event: ToolResultEvent;
  identity: ToolCallIdentity;
};

export const normalizeNativeToolResultBatch = (
  events: readonly ToolResultEvent[],
  turnId?: string,
): NativeToolResultRegistration[] => {
  let batchTurnId: string | null = null;
  return events.map((event) => {
    const identity = createToolCallIdentity(event.turnId ?? turnId, event.toolInvocationId);
    if (!identity) {
      throw new Error('Every native tool result requires a non-empty turnId and toolInvocationId; the batch was rejected.');
    }
    if (!batchTurnId) batchTurnId = identity.turnId;
    else if (batchTurnId !== identity.turnId) {
      throw new Error('All native tool results in a batch must belong to the same turnId.');
    }
    return { event, identity };
  });
};

export const buildNativeToolResultTrace = (
  registration: NativeToolResultRegistration,
  canonicalToolName: string,
  sourceEvent: string,
  nextSeq: NextSeq,
  correlationId?: string | null,
): RawTraceItem => {
  const { event, identity } = registration;
  const toolError = event.error?.trim() || (event.isDenied ? 'Tool execution denied.' : null);
  return new RawTraceItem({
    id: `rt_${Date.now()}_${identity.turnId}_${identity.toolCallId}_result`,
    ts: Date.now() / 1000,
    turnId: identity.turnId,
    seq: nextSeq(identity.turnId),
    traceType: 'tool_result',
    content: event.isDenied ? 'Tool execution denied.' : '',
    sourceEvent,
    toolName: canonicalToolName,
    toolCallId: identity.toolCallId,
    toolArgs: event.toolArgs ?? null,
    toolResult: event.result === undefined ? null : event.result,
    toolError,
    correlationId: correlationId ?? null,
  });
};

/** Native media and processed text remain LLM-owned; non-media references are captured from original input. */
export function buildNativeUserMessageTrace(
  llmUserMessage: LLMUserMessage,
  input: { turnId: string; seq: number; sourceEvent: string; fileAttachments: readonly ContextFileReference[]; senderId?: string | null } & Pick<RawTraceItemOptions, 'messageId' | 'dedupeKey' | 'peerOwnerNode' | 'preface'>,
): RawTraceItem {
  const observedAtMs = Date.now();
  return new RawTraceItem({
    id: createRawTraceId(observedAtMs), ts: observedAtMs / 1000,
    turnId: input.turnId, seq: input.seq, sourceEvent: input.sourceEvent,
    traceType: 'user', content: llmUserMessage.content,
    fileAttachments: input.fileAttachments,
    senderId: input.senderId ?? null,
    messageId: input.messageId,
    dedupeKey: input.dedupeKey,
    peerOwnerNode: input.peerOwnerNode,
    preface: input.preface,
    media: {
      images: llmUserMessage.image_urls ?? [],
      audio: llmUserMessage.audio_urls ?? [],
      video: llmUserMessage.video_urls ?? [],
    },
  });
}
