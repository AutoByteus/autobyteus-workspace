import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { ContextFileReference } from "autobyteus-ts/agent/message/context-file-reference.js";
import type { RawTraceMedia } from "autobyteus-ts/memory/models/raw-trace-item.js";

export type RuntimeMemoryTraceType =
  | "user"
  | "assistant"
  | "reasoning"
  | "tool_call"
  | "tool_result"
  | "provider_compaction_boundary"
  | "system_task_notification"
  | "turn_failure";

type RuntimeMemoryTraceInputBase = {
  turnId: string;
  content?: string | null;
  sourceEvent: string;
  ts?: number | null;
};

type RuntimeMemoryNonToolTraceInput = RuntimeMemoryTraceInputBase & {
  traceType: "assistant" | "reasoning";
  media?: RawTraceMedia | null;
  toolName?: never;
  toolCallId?: never;
  toolArgs?: never;
  toolResult?: never;
  toolError?: never;
  correlationId?: string | null;
};

export type RuntimeMemoryToolCallTraceInput = RuntimeMemoryTraceInputBase & {
  traceType: "tool_call";
  toolName: string;
  toolCallId: string;
  toolArgs: Record<string, unknown>;
  toolResult?: never;
  toolError?: never;
  media?: never;
  correlationId?: never;
};

export type RuntimeMemoryToolResultTraceInput = RuntimeMemoryTraceInputBase & {
  traceType: "tool_result";
  toolName: string;
  toolCallId: string;
  toolResult: unknown;
  toolError: string | null;
  toolArgs?: never;
  media?: never;
  correlationId?: never;
};

type RuntimeMemoryProviderBoundaryTraceInput = RuntimeMemoryTraceInputBase & {
  traceType: "provider_compaction_boundary";
  toolResult?: Record<string, unknown>;
  correlationId?: string | null;
  media?: never;
  toolName?: never;
  toolCallId?: never;
  toolArgs?: never;
  toolError?: never;
};

type RuntimeMemoryUserTraceInput = Omit<RuntimeMemoryNonToolTraceInput, "traceType"> & {
  traceType: "user";
  fileAttachments?: readonly ContextFileReference[];
  /** The sender AgentRun of an agent-to-agent delivery (RD-004); absent for user input. */
  senderId?: string | null;
  /** The accepted input's identity, so a loaded conversation matches the live input state (autobyteus-434). */
  messageId?: string;
  dedupeKey?: string;
  /** The peer node whose owner wrote the input (autobyteus-677 S-5); absent for this node's person. */
  peerOwnerNode?: string | null;
  /** The platform notice the runtime read in front of this input, shown with it (autobyteus-83 REQ-011); absent for none. */
  preface?: string | null;
};

/**
 * A system notice shown in the conversation (recorded for Claude background-task notices, the skill and tool-list
 * notices, and the agent runtime switch marker). The marker carries its switch key as `correlationId`, so a retry finds it.
 */
export type RuntimeMemorySystemTaskNotificationTraceInput = RuntimeMemoryTraceInputBase & {
  traceType: "system_task_notification";
  senderId: string;
  /** The notice's one id (autobyteus-526), the same as on its published notice; absent when it has none. */
  messageId?: string;
  /** The platform notice the runtime read in front of this notice's text (an input presented as a notice, autobyteus-83 REQ-011). */
  preface?: string | null;
  details?: Readonly<Record<string, unknown>> | null;
  media?: never;
  toolName?: never;
  toolCallId?: never;
  toolArgs?: never;
  toolResult?: never;
  toolError?: never;
  correlationId?: string;
};

/**
 * A failed turn (autobyteus-83 SR-009): a record of the run's raw traces, written once the turn's own records are written.
 * `content` is the error message as the wire carries it; a later record of the same turn carries the classification.
 */
export type RuntimeMemoryTurnFailureTraceInput = RuntimeMemoryTraceInputBase & {
  traceType: "turn_failure";
  errorCode: string;
  errorKind: string | null;
  runtimeKind: string;
  llmModelIdentifier: string;
  accountLabel?: string;
  accountId?: string;
  keyProblem?: KeyProblem;
  media?: never;
  toolName?: never;
  toolCallId?: never;
  toolArgs?: never;
  toolResult?: never;
  toolError?: never;
  correlationId?: never;
};

export type RuntimeMemoryTraceInput =
  | RuntimeMemoryTurnFailureTraceInput
  | RuntimeMemorySystemTaskNotificationTraceInput
  | RuntimeMemoryUserTraceInput
  | RuntimeMemoryNonToolTraceInput
  | RuntimeMemoryToolCallTraceInput
  | RuntimeMemoryToolResultTraceInput
  | RuntimeMemoryProviderBoundaryTraceInput;

export type ProviderCompactionBoundaryPayload = {
  kind: "provider_compaction_boundary";
  runtime_kind: RuntimeKind;
  provider: "codex" | "claude" | string;
  source_surface:
    | "codex.thread_compacted"
    | "codex.raw_response_compaction_item"
    | "codex.context_compaction_started"
    | "codex.context_compaction_completed"
    | "claude.compact_boundary"
    | "claude.status_compacting"
    | "claude.compaction_failed"
    | string;
  boundary_key: string;
  provider_thread_id?: string | null;
  provider_session_id?: string | null;
  provider_event_id?: string | null;
  provider_response_id?: string | null;
  provider_timestamp?: number | null;
  turn_id?: string | null;
  trigger?: "auto" | "manual" | string | null;
  status?: "compacting" | "compacted" | "failed" | string | null;
  pre_tokens?: number | null;
  post_tokens?: number | null;
  duration_ms?: number | null;
  error_message?: string | null;
  rotation_eligible: boolean;
  semantic_compaction: false;
};
