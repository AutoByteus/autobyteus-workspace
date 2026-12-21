import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type {
  RunProjectionActivityStatus,
  RunProjectionActivityType,
  RunProjectionCompactionPhase,
  RunProjectionSourceDetailLevel,
} from "./run-projection-types.js";
import type { ContextFileReference } from "autobyteus-ts/agent/message/context-file-reference.js";
import type { RawTraceMedia } from "autobyteus-ts/memory/models/raw-trace-item.js";

interface HistoricalReplayMessageEventBase {
  eventId: string;
  turnGroupId: string;
  kind: "message";

  content: string | null;
  media: RawTraceMedia | null;
  ts: number | null;
}

export type HistoricalReplayMessageEvent = HistoricalReplayMessageEventBase & (
  | {
      role: "user";
      messageId?: string;
      dedupeKey?: string;
      fileAttachments?: readonly ContextFileReference[];
      /** The sender AgentRun of an agent-to-agent delivery (RD-004); absent for user input. */
      senderId?: string | null;
      /** The peer node whose owner wrote it (autobyteus-677 S-5); absent for this node's person. */
      peerOwnerNode?: string;
      /** The platform notice the runtime read in front of it, shown with it (autobyteus-83 REQ-011); absent for none. */
      preface?: string;
    }
  | { role: string | null; fileAttachments?: never; senderId?: never; messageId?: never; dedupeKey?: never; peerOwnerNode?: never; preface?: never }
);

export interface HistoricalReplayReasoningEvent {
  eventId: string;
  turnGroupId: string;
  kind: "reasoning";
  content: string | null;
  media: RawTraceMedia | null;
  ts: number | null;
}

export interface HistoricalReplayToolEvent {
  eventId: string;
  turnGroupId: string;
  kind: "tool";
  invocationId: string;
  toolName: string;
  toolArgs: Record<string, unknown> | null;
  toolResult: unknown | null;
  toolError: string | null;
  content: string | null;
  media: RawTraceMedia | null;
  ts: number | null;
  activityType: RunProjectionActivityType;
  status: RunProjectionActivityStatus;
  logs: string[];
  detailLevel: RunProjectionSourceDetailLevel;
}

export interface HistoricalReplayCompactionEvent {
  eventId: string;
  turnGroupId: string;
  kind: "compaction";
  activityId: string;
  phase: RunProjectionCompactionPhase;
  message: string;
  turnId: string | null;
  compactionOperationId: string | null;
  requestedTurnId: string | null;
  executionTurnId: string | null;
  provider: string | null;
  sourceSurface: string | null;
  boundaryKey: string | null;
  providerEventId: string | null;
  providerSessionId: string | null;
  trigger: string | null;
  preTokens: number | null;
  rawTraceCount: number | null;
  semanticFactCount: number | null;
  rotationEligible: boolean | null;
  ts: number | null;
  detailLevel: RunProjectionSourceDetailLevel;
}

/** A system notice in the conversation (Claude background-task notices). */
export interface HistoricalReplaySystemTaskNotificationEvent {
  eventId: string;
  turnGroupId: string;
  kind: "system_task_notification";
  senderId: string | null;
  content: string;
  /** The notice's one id (autobyteus-526); null for a notice stored before it. */
  messageId: string | null;
  /** The platform notice the runtime read in front of this notice (autobyteus-83 REQ-011); absent for none. */
  preface?: string;
  details?: Readonly<Record<string, unknown>>;
  ts: number | null;
}

/**
 * A turn that ended with an error and without an answer (autobyteus-83): from the run's `turn_failure` raw trace, placed in
 * its turn's group at the end of the turn. `ts` is when it happened, in seconds like the traces' `ts`.
 */
export interface HistoricalReplayTurnFailureEvent {
  eventId: string;
  turnGroupId: string;
  kind: "turn_failure";
  turnId: string;
  code: string;
  message: string;
  errorKind: "usage_limit" | null;
  runtimeKind: string;
  llmModelIdentifier: string;
  accountLabel?: string;
  accountId?: string;
  keyProblem?: KeyProblem;
  ts: number;
}

export interface HistoricalReplaySystemInstructionEvent {
  eventId: string;
  kind: "system_instruction";
  activityId: string;
  content: string;
  ts: number;
}

export type HistoricalReplayEvent =
  | HistoricalReplayMessageEvent
  | HistoricalReplayReasoningEvent
  | HistoricalReplayToolEvent
  | HistoricalReplayCompactionEvent
  | HistoricalReplaySystemTaskNotificationEvent
  | HistoricalReplayTurnFailureEvent
  | HistoricalReplaySystemInstructionEvent;

export type EventMonitorReplayEvent = Exclude<
  HistoricalReplayEvent,
  HistoricalReplaySystemInstructionEvent
>;

export const isEventMonitorReplayEvent = (
  event: HistoricalReplayEvent,
): event is EventMonitorReplayEvent => event.kind !== "system_instruction";
