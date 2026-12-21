import { readKeyProblem, type KeyProblem } from '../../secrets/key-problem.js';
import { randomUUID } from 'node:crypto';
import { readNoticeDetails, type NoticeDetails } from '../../agent/message/present-as-notice-metadata.js';
import { contextFileReferenceToDict, type ContextFileReference } from '../../agent/message/context-file-reference.js';
import { parseRawTraceFileAttachments, validateFileAttachments } from './raw-trace-attachments.js';
import { TURN_FAILURE_TRACE_TYPE } from '../turn-failure-trace.js';

export type RawTraceMedia = {
  images?: string[];
  audio?: string[];
  video?: string[];
};

export type RawTraceItemOptions = {
  id: string;
  ts: number;
  turnId: string;
  seq: number;
  traceType: string;
  content: string;
  sourceEvent: string;
  media?: RawTraceMedia | null;
  fileAttachments?: readonly ContextFileReference[];
  toolName?: string | null;
  toolCallId?: string | null;
  toolArgs?: Record<string, unknown> | null;
  /** On a `tool_call`: the declared tool the model called (`call_tool`) when not `toolName` itself. */
  calledThrough?: string | null;
  toolResult?: unknown;
  toolError?: string | null;
  correlationId?: string | null;
  senderId?: string | null;
  messageId?: string;
  dedupeKey?: string;
  /** On a `user` trace: the peer node whose owner wrote it (autobyteus-677 REQ-003); absent for this node's person. */
  peerOwnerNode?: string | null;
  /**
   * On a `user` or `system_task_notification` trace: the platform notice the model read in front of this input, shown with
   * it under "Show the full message" (autobyteus-83 REQ-011). Absent for an input that carried none; an older trace has none.
   */
  preface?: string | null;
  /** Opaque display data on a system notification, never part of the text the model reads. */
  details?: NoticeDetails | null;
  /**
   * On a `turn_failure` trace (autobyteus-83 SR-009): the failure's code, its kind (`usage_limit`, else none) and the launch
   * the turn failed on. `content` holds the error message.
   */
  errorCode?: string | null;
  errorKind?: string | null;
  runtimeKind?: string | null;
  llmModelIdentifier?: string | null;
  /** Why the failed turn had no usable key, when that is why it failed. */
  accountLabel?: string | null;
  accountId?: string | null;
  keyProblem?: KeyProblem | null;
};

/**
 * A new raw-trace id: the time it was observed plus a random part. Several traces can be written in one
 * millisecond (a turn takes several inputs at one request boundary), and a compaction refuses duplicate ids.
 */
export const createRawTraceId = (observedAtMs: number = Date.now()): string => `rt_${observedAtMs}_${randomUUID()}`;

export class RawTraceItem {
  id: string;
  ts: number;
  turnId: string;
  seq: number;
  traceType: string;
  content: string;
  sourceEvent: string;
  media: RawTraceMedia | null;
  readonly fileAttachments: readonly ContextFileReference[];
  toolName: string | null;
  toolCallId: string | null;
  toolArgs: Record<string, unknown> | null;
  calledThrough: string | null;
  toolResult: unknown | undefined;
  toolError: string | null | undefined;
  correlationId: string | null;
  senderId: string | null;
  readonly messageId?: string;
  readonly dedupeKey?: string;
  readonly peerOwnerNode?: string;
  readonly preface?: string;
  readonly details?: NoticeDetails;
  /** A `turn_failure` trace's failure fields; `errorKind` is null when the failure has no kind. */
  readonly errorCode?: string;
  readonly errorKind?: string | null;
  readonly runtimeKind?: string;
  readonly llmModelIdentifier?: string;
  readonly accountLabel?: string;
  readonly accountId?: string;
  readonly keyProblem?: KeyProblem;

  constructor(options: RawTraceItemOptions) {
    this.id = options.id;
    this.ts = options.ts;
    this.turnId = options.turnId;
    this.seq = options.seq;
    this.traceType = options.traceType;
    this.content = options.content;
    this.sourceEvent = options.sourceEvent;
    this.media = options.media ?? null;
    this.fileAttachments = validateFileAttachments(options.fileAttachments ?? []);
    if (this.traceType !== 'user' && this.fileAttachments.length) {
      throw new TypeError('Only user raw traces may contain file_attachments.');
    }
    this.toolName = options.toolName ?? null;
    this.toolCallId = options.toolCallId ?? null;
    this.toolArgs = options.toolArgs ?? null;
    this.calledThrough = options.calledThrough ?? null;
    this.toolResult = options.toolResult;
    this.toolError = options.toolError;
    this.correlationId = options.correlationId ?? null;
    this.senderId = options.senderId ?? null;
    if (this.traceType === 'user') {
      this.messageId = normalizeInputKey(options.messageId);
      this.dedupeKey = normalizeInputKey(options.dedupeKey);
      this.peerOwnerNode = normalizeInputKey(options.peerOwnerNode);
      this.preface = normalizeInputKey(options.preface);
    } else if (this.traceType === 'system_task_notification') {
      // A notice's one id (autobyteus-526), the same as on its published notice.
      this.messageId = normalizeInputKey(options.messageId);
      this.preface = normalizeInputKey(options.preface);
      this.details = options.details ?? undefined;
    } else if (this.traceType === TURN_FAILURE_TRACE_TYPE) {
      this.errorCode = normalizeInputKey(options.errorCode);
      this.errorKind = normalizeInputKey(options.errorKind) ?? null;
      this.runtimeKind = normalizeInputKey(options.runtimeKind);
      this.llmModelIdentifier = normalizeInputKey(options.llmModelIdentifier);
      this.accountLabel = options.accountLabel ?? undefined;
      this.accountId = options.accountId ?? undefined;
      this.keyProblem = options.keyProblem ?? undefined;
    }
  }

  toDict(): Record<string, unknown> {
    const data: Record<string, unknown> = {
      id: this.id,
      ts: this.ts,
      turn_id: this.turnId,
      seq: this.seq,
      trace_type: this.traceType,
      content: this.content,
      source_event: this.sourceEvent
    };

    if (this.media) data.media = this.media;
    if (this.fileAttachments.length) data.file_attachments = this.fileAttachments.map(contextFileReferenceToDict);
    if (this.toolName) data.tool_name = this.toolName;
    if (this.toolCallId) data.tool_call_id = this.toolCallId;
    if (this.toolArgs) data.tool_args = this.toolArgs;
    if (this.calledThrough) data.called_through = this.calledThrough;
    if (this.toolResult !== undefined) data.tool_result = this.toolResult;
    if (this.toolError !== undefined) data.tool_error = this.toolError;
    if (this.correlationId) data.correlation_id = this.correlationId;
    if (this.senderId) data.sender_id = this.senderId;
    if (this.traceType === 'user') {
      if (this.messageId) data.message_id = this.messageId;
      if (this.dedupeKey) data.dedupe_key = this.dedupeKey;
      if (this.peerOwnerNode) data.peer_owner_node = this.peerOwnerNode;
      if (this.preface) data.preface = this.preface;
    } else if (this.traceType === 'system_task_notification') {
      if (this.messageId) data.message_id = this.messageId;
      if (this.preface) data.preface = this.preface;
      if (this.details) data.details = this.details;
    } else if (this.traceType === TURN_FAILURE_TRACE_TYPE) {
      if (this.errorCode) data.error_code = this.errorCode;
      data.error_kind = this.errorKind ?? null;
      if (this.runtimeKind) data.runtime_kind = this.runtimeKind;
      if (this.llmModelIdentifier) data.llm_model_identifier = this.llmModelIdentifier;
      if (this.accountLabel) data.account_label = this.accountLabel;
      if (this.accountId) data.account_id = this.accountId;
      if (this.keyProblem) data.key_problem = this.keyProblem;
    }

    return data;
  }

  static fromDict(data: Record<string, unknown>): RawTraceItem {
    return new RawTraceItem({
      id: String(data.id),
      ts: Number(data.ts),
      turnId: String(data.turn_id),
      seq: Number(data.seq),
      traceType: String(data.trace_type),
      content: typeof data.content === 'string' ? data.content : '',
      sourceEvent: String(data.source_event),
      fileAttachments: parseRawTraceFileAttachments(data.file_attachments, String(data.trace_type)),
      media: (data.media as RawTraceMedia | undefined) ?? null,
      toolName: typeof data.tool_name === 'string' ? data.tool_name : null,
      toolCallId: typeof data.tool_call_id === 'string' ? data.tool_call_id : null,
      toolArgs: (data.tool_args as Record<string, unknown> | undefined) ?? null,
      calledThrough: typeof data.called_through === 'string' ? data.called_through : null,
      toolResult: Object.prototype.hasOwnProperty.call(data, 'tool_result') ? data.tool_result : undefined,
      toolError: Object.prototype.hasOwnProperty.call(data, 'tool_error')
        ? typeof data.tool_error === 'string' ? data.tool_error : null
        : undefined,
      correlationId: typeof data.correlation_id === 'string' ? data.correlation_id : null,
      senderId: typeof data.sender_id === 'string' ? data.sender_id : null,
      messageId: normalizeInputKey(data.message_id),
      dedupeKey: normalizeInputKey(data.dedupe_key),
      peerOwnerNode: normalizeInputKey(data.peer_owner_node),
      preface: normalizeInputKey(data.preface),
      details: readNoticeDetails(data.details),
      errorCode: normalizeInputKey(data.error_code),
      errorKind: normalizeInputKey(data.error_kind),
      runtimeKind: normalizeInputKey(data.runtime_kind),
      llmModelIdentifier: normalizeInputKey(data.llm_model_identifier),
      accountLabel: normalizeInputKey(data.account_label),
      accountId: normalizeInputKey(data.account_id),
      keyProblem: readKeyProblem(data.key_problem)
    });
  }
}

const normalizeInputKey = (value: unknown): string | undefined =>
  typeof value === 'string' ? value.trim() || undefined : undefined;
