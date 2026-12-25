import {
  agentInputStateSchema, compactionRecoveryEventSchema, compactionRecoveryBlockSchema,
  jsonValueSchema,
  type AgentTokenUsageUpdate,
  type JsonValue,
} from "@autobyteus/agent-presentation-contracts";
import {
  AgentRunEventType,
  type AgentRunEvent,
  type AgentRunStatusHint,
} from "../../../agent-execution/domain/agent-run-event.js";
import type { AgentPresentationEvent, UntimedAgentPresentationEvent } from "./agent-presentation-event.js";
import type { CollaborationMemberExecutionIdentity } from "../domain/root-execution-identity.js";
import { backgroundTasksRunningOf, normalizeAgentApiStatus } from "../../../agent-execution/domain/agent-status-payload.js";
import { isAgentSegmentType } from "../../../agent-execution/domain/agent-segment.js";
import { resolveAgentRunErrorEvidence } from "../../../agent-execution/domain/agent-run-error-evidence.js";
import type {
  AgentRunFileChangeArtifactType,
  AgentRunFileChangePayload,
  AgentRunFileChangeSourceTool,
  AgentRunFileChangeStatus,
} from "../../../agent-execution/domain/agent-run-file-change.js";
import { tokenUsageUpdateOf } from "../../../agent-execution/domain/token-usage-update.js";
import { parseBackgroundTaskUpdatedPayload } from "../../../agent-execution/domain/agent-background-task.js";
import { readSwitchProposalPayload } from "../../../agent-execution/domain/switch-proposal-payload.js";
import { readKeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import { readTurnFailedPayload } from "../../../agent-execution/domain/turn-failure-payload.js";

export type AgentRunPresentationAdaptationResult =
  | Readonly<{ kind: "publish"; event: AgentPresentationEvent }>
  | Readonly<{ kind: "filtered_collaboration_duplicate" }>
  /** An event that is never presented (autobyteus-646 R-16: a late error classification, read only by the detector). */
  | Readonly<{ kind: "not_presented" }>
  | Readonly<{ kind: "rejected"; code: "AGENT_PRESENTATION_ADMISSION_FAILED"; message: string }>;

export type ResolvePresentationIdentityByAgentRunId = (agentRunId: string) => CollaborationMemberExecutionIdentity | null;

const raw = (payload: Record<string, unknown>, snake: string, camel?: string): unknown =>
  payload[snake] ?? (camel ? payload[camel] : undefined);
const text = (value: unknown): string | null => typeof value === "string" && value.trim() ? value.trim() : null;
const stringValue = (value: unknown): string => typeof value === "string" ? value : "";
const number = (value: unknown): number | null => typeof value === "number" && Number.isFinite(value) ? value : null;
const boolean = (value: unknown): boolean | null => typeof value === "boolean" ? value : null;
const strings = (value: unknown): readonly string[] => Object.freeze(
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [],
);
const json = (value: unknown): JsonValue | null => {
  if (value == null) return null;
  const result = jsonValueSchema.safeParse(value);
  if (!result.success) throw new Error("opaque event data is not JSON-safe");
  return result.data;
};
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const required = (value: unknown, field: string): string => {
  const result = text(value);
  if (!result) throw new Error(`${field} is required`);
  return result;
};
const exactKeys = (payload: Record<string, unknown>, allowed: readonly string[]): void => {
  if (Object.keys(payload).some((key) => !allowed.includes(key))) {
    throw new Error("segment payload contains unsupported fields");
  }
};
const optionalBoolean = (payload: Record<string, unknown>, key: string): void => {
  if (Object.prototype.hasOwnProperty.call(payload, key) && typeof payload[key] !== "boolean") {
    throw new Error(`${key} is invalid`);
  }
};
const optionalString = (payload: Record<string, unknown>, key: string): void => {
  if (Object.prototype.hasOwnProperty.call(payload, key) && typeof payload[key] !== "string") {
    throw new Error(`${key} is invalid`);
  }
};
const segmentType = (value: unknown) => {
  if (!isAgentSegmentType(value)) throw new Error("segment_type is invalid");
  return value;
};
const errorEvidence = (event: AgentRunEvent) => {
  const evidence = resolveAgentRunErrorEvidence(event);
  switch (evidence?.kind) {
    case "TURN_DIAGNOSTIC": return { errorScope: "turn" as const, errorEffect: "diagnostic" as const, turnId: evidence.turnId };
    case "TURN_TERMINAL": return { errorScope: "turn" as const, errorEffect: "terminal" as const, turnId: evidence.turnId };
    case "RUNTIME_GLOBAL": return { errorScope: "runtime" as const, errorEffect: "terminal" as const, turnId: null };
    default: return { errorScope: null, errorEffect: null, turnId: null };
  }
};
const providerErrorEvidence = (payload: Record<string, unknown>) => ({
  ...(typeof payload.details === "string" ? { details: payload.details } : {}),
  ...(typeof payload.provider_status === "number" || typeof payload.provider_status === "string" || payload.provider_status === null
    ? { providerStatus: payload.provider_status }
    : {}),
  ...(typeof payload.provider_code === "string" || payload.provider_code === null
    ? { providerCode: payload.provider_code }
    : {}),
  ...(typeof payload.provider_request_id === "string" || payload.provider_request_id === null
    ? { providerRequestId: payload.provider_request_id }
    : {}),
});
const statusHint = (event: AgentRunEvent): AgentRunStatusHint => event.statusHint ?? null;
type UntimedAdaptationResult =
  | Readonly<{ kind: "publish"; event: UntimedAgentPresentationEvent }>
  | Exclude<AgentRunPresentationAdaptationResult, { kind: "publish" }>;

const correlated = <T extends UntimedAgentPresentationEvent>(event: T): Readonly<{ kind: "publish"; event: T }> =>
  Object.freeze({ kind: "publish", event: Object.freeze(event) });

const fileChangePayloadKeys = [
  "id",
  "runId",
  "path",
  "type",
  "status",
  "sourceTool",
  "sourceInvocationId",
  "content",
  "createdAt",
  "updatedAt",
] as const satisfies readonly (keyof AgentRunFileChangePayload)[];
const fileChangeArtifactTypes = new Set<AgentRunFileChangeArtifactType>([
  "file", "image", "audio", "video", "pdf", "csv", "excel", "other",
]);
const fileChangeStatuses = new Set<AgentRunFileChangeStatus>([
  "streaming", "pending", "available", "failed",
]);
const fileChangeSourceTools = new Set<AgentRunFileChangeSourceTool>([
  "write_file", "edit_file", "generated_output",
]);

const fileChangeEnum = <T extends string>(value: unknown, allowed: ReadonlySet<T>, field: string): T => {
  if (typeof value !== "string" || !allowed.has(value as T)) throw new Error(`${field} is invalid`);
  return value as T;
};

const requiredNullableText = (payload: Record<string, unknown>, key: string): string | null => {
  if (!Object.prototype.hasOwnProperty.call(payload, key)) throw new Error(`${key} is required`);
  return payload[key] === null ? null : required(payload[key], key);
};

type PresentationFileChangeDetails = Extract<AgentPresentationEvent, { eventType: "FILE_CHANGE" }>["details"];

const fileChange = (event: AgentRunEvent): PresentationFileChangeDetails => {
  const payload = event.payload;
  if (Object.keys(payload).some((key) => !fileChangePayloadKeys.includes(key as keyof AgentRunFileChangePayload))) {
    throw new Error("FILE_CHANGE payload contains unsupported fields");
  }
  const payloadRunId = required(payload.runId, "runId");
  if (payloadRunId !== event.runId) throw new Error("runId does not match the AgentRun event");
  const content = Object.prototype.hasOwnProperty.call(payload, "content") ? payload.content : null;
  if (content !== null && typeof content !== "string") throw new Error("content is invalid");
  return Object.freeze({
    fileChangeId: required(payload.id, "id"),
    path: required(payload.path, "path"),
    fileType: fileChangeEnum(payload.type, fileChangeArtifactTypes, "type"),
    status: fileChangeEnum(payload.status, fileChangeStatuses, "status"),
    sourceTool: fileChangeEnum(payload.sourceTool, fileChangeSourceTools, "sourceTool"),
    sourceInvocationId: requiredNullableText(payload, "sourceInvocationId"),
    content,
    createdAt: required(payload.createdAt, "createdAt"),
    updatedAt: required(payload.updatedAt, "updatedAt"),
  });
};

const tokenUsage = (payload: Record<string, unknown>, { agentRunId, root }: CollaborationMemberExecutionIdentity): AgentTokenUsageUpdate => {
  const claimedRoot = text(payload.root_team_run_id);
  // AgentOrg and Agent roots attribute usage by AgentRun; no Team root is claimed.
  if (claimedRoot !== (root.rootSubjectKind === "agent_team" ? root.rootRunId : null)) {
    throw new Error(`root_team_run_id does not match the ${root.rootSubjectKind} execution`);
  }
  const update = tokenUsageUpdateOf(payload);
  if (update.run_id !== agentRunId) throw new Error("run_id does not match the AgentRun event");
  return update;
};

export class AgentRunPresentationAdapter {
  constructor(private readonly resolveIdentityByAgentRunId: ResolvePresentationIdentityByAgentRunId) {}

  adapt(event: AgentRunEvent): AgentRunPresentationAdaptationResult {
    try {
      const result = this.adaptKnown(event);
      if (result.kind !== "publish") return result;
      // The run's one time for the event (autobyteus-628 D-3): every stream that shows it reads this.
      if (event.occurredAt === undefined) throw new Error("the event has no occurredAt: its run did not deliver it");
      return Object.freeze({ kind: "publish", event: Object.freeze({ ...result.event, occurredAt: event.occurredAt }) as AgentPresentationEvent });
    } catch (error) {
      return Object.freeze({
        kind: "rejected",
        code: "AGENT_PRESENTATION_ADMISSION_FAILED",
        message: `Rejected ${event.eventType}: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  private adaptKnown(event: AgentRunEvent): UntimedAdaptationResult {
    const p = event.payload;
    const hint = statusHint(event);
    switch (event.eventType) {
      case AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED: {
        exactKeys(p, ["trace_id", "content", "ts"]);
        if (typeof p.trace_id !== "string" || p.trace_id.trim().length === 0) {
          throw new Error("trace_id is invalid");
        }
        if (typeof p.content !== "string") throw new Error("content is invalid");
        if (typeof p.ts !== "number" || !Number.isFinite(p.ts) || p.ts <= 0) {
          throw new Error("ts is invalid");
        }
        return correlated({
          eventType: "SYSTEM_INSTRUCTIONS_SUPPLIED",
          details: { traceId: p.trace_id, content: p.content, ts: p.ts },
          statusHint: null,
        });
      }
      case AgentRunEventType.TURN_STARTED:
        return correlated({ eventType: "TURN_STARTED", details: { turnId: text(raw(p, "turn_id", "turnId")) }, statusHint: hint });
      case AgentRunEventType.TURN_COMPLETED:
        return correlated({ eventType: "TURN_COMPLETED", details: { turnId: text(raw(p, "turn_id", "turnId")), reason: text(p.reason) }, statusHint: hint });
      case AgentRunEventType.TURN_INTERRUPTED:
        return correlated({ eventType: "TURN_INTERRUPTED", details: { turnId: text(raw(p, "turn_id", "turnId")), reason: text(p.reason) }, statusHint: hint });
      case AgentRunEventType.SWITCH_PROPOSAL_UPDATED:
        return correlated({ eventType: "SWITCH_PROPOSAL_UPDATED", details: readSwitchProposalPayload(event.payload), statusHint: null });
      case AgentRunEventType.TURN_FAILED: {
        const failed = readTurnFailedPayload(event);
        if (!failed) throw new Error("TURN_FAILED payload is invalid");
        return correlated({ eventType: "TURN_FAILED", details: { turnId: failed.turn_id, code: failed.code, message: failed.message, errorKind: failed.error_kind, runtimeKind: failed.runtime_kind, llmModelIdentifier: failed.llm_model_identifier, ...(failed.account_identity_id ? { accountIdentityId: failed.account_identity_id } : {}), ...(failed.key_problem ? { keyProblem: failed.key_problem } : {}) }, statusHint: null });
      }
      case AgentRunEventType.SEGMENT_START: {
        exactKeys(p, ["id", "turn_id", "segment_type", "metadata"]);
        return correlated({ eventType: "SEGMENT_START", details: { segmentId: required(p.id, "id"), turnId: required(p.turn_id, "turn_id"), segmentType: segmentType(p.segment_type), metadata: json(p.metadata) }, statusHint: hint });
      }
      case AgentRunEventType.SEGMENT_CONTENT: {
        exactKeys(p, ["id", "turn_id", "segment_type", "delta"]);
        if (typeof p.delta !== "string") throw new Error("delta is invalid");
        return correlated({ eventType: "SEGMENT_CONTENT", details: { segmentId: required(p.id, "id"), turnId: required(p.turn_id, "turn_id"), segmentType: segmentType(p.segment_type), delta: stringValue(p.delta) }, statusHint: hint });
      }
      case AgentRunEventType.SEGMENT_END: {
        exactKeys(p, ["id", "turn_id", "metadata", "interrupted", "reason", "failed", "error"]);
        optionalBoolean(p, "interrupted");
        optionalString(p, "reason");
        optionalBoolean(p, "failed");
        optionalString(p, "error");
        return correlated({ eventType: "SEGMENT_END", details: { segmentId: required(p.id, "id"), turnId: required(p.turn_id, "turn_id"), metadata: json(p.metadata), interrupted: boolean(p.interrupted) ?? false, reason: text(p.reason), failed: boolean(p.failed) ?? false, error: text(p.error) }, statusHint: hint });
      }
      case AgentRunEventType.AGENT_STATUS:
        return correlated({ eventType: "AGENT_STATUS", details: {
          status: normalizeAgentApiStatus(p.status), backgroundTasksRunning: backgroundTasksRunningOf(p.background_tasks_running),
          lastTurnFailed: p.last_turn_failed === true,
          trigger: text(p.trigger),
          toolName: text(raw(p, "tool_name", "toolName")), errorMessage: text(raw(p, "error_message", "errorMessage")),
          errorDetails: text(raw(p, "error_details", "errorDetails")),
          recoverableBlock: compactionRecoveryBlockSchema.nullable().parse(p.recoverableBlock ?? null),
        }, statusHint: hint });
      case AgentRunEventType.AGENT_INPUT_STATE:
        return correlated({ eventType: "AGENT_INPUT_STATE", details: agentInputStateSchema.parse(p), statusHint: null });
      case AgentRunEventType.COMPACTION_BLOCKED:
      case AgentRunEventType.COMPACTION_RESUMED:
        return correlated({ eventType: event.eventType, details: compactionRecoveryEventSchema.parse(p), statusHint: null });
      case AgentRunEventType.COMPACTION_STATUS:
        return correlated({ eventType: "COMPACTION_STATUS", details: {
          phase: text(p.phase), kind: text(p.kind), status: text(p.status), turnId: text(raw(p, "turn_id", "turnId")),
          compactionOperationId: text(raw(p, "compaction_operation_id", "compactionOperationId")), requestedTurnId: text(raw(p, "requested_turn_id", "requestedTurnId")), executionTurnId: text(raw(p, "execution_turn_id", "executionTurnId")),
          selectedBlockCount: number(raw(p, "selected_block_count", "selectedBlockCount")), compactedBlockCount: number(raw(p, "compacted_block_count", "compactedBlockCount")), rawTraceCount: number(raw(p, "raw_trace_count", "rawTraceCount")), summaryCharCount: number(raw(p, "summary_char_count", "summaryCharCount")),
          compactionInvocationId: text(raw(p, "compaction_invocation_id", "compactionInvocationId")), summarizerProvider: text(raw(p, "summarizer_provider", "summarizerProvider")), completionStatus: text(raw(p, "completion_status", "completionStatus")), compactionModelIdentifier: text(raw(p, "compaction_model_identifier", "compactionModelIdentifier")), completionReason: text(raw(p, "completion_reason", "completionReason")), summaryTokenCount: number(raw(p, "summary_token_count", "summaryTokenCount")),
          errorMessage: text(raw(p, "error_message", "errorMessage")), provider: text(p.provider), sourceSurface: text(raw(p, "source_surface", "sourceSurface")), boundaryKey: text(raw(p, "boundary_key", "boundaryKey")), providerEventId: text(raw(p, "provider_event_id", "providerEventId")), providerSessionId: text(raw(p, "provider_session_id", "providerSessionId")), providerThreadId: text(raw(p, "provider_thread_id", "providerThreadId")), providerTimestamp: number(raw(p, "provider_timestamp", "providerTimestamp")), trigger: text(p.trigger), preTokens: number(raw(p, "pre_tokens", "preTokens")), rotationEligible: boolean(raw(p, "rotation_eligible", "rotationEligible")),
        }, statusHint: hint });
      case AgentRunEventType.TOKEN_USAGE_UPDATED: {
        const identity = this.resolveIdentityByAgentRunId(event.runId);
        if (!identity) throw new Error("run_id does not resolve in the active collaboration root");
        return correlated({ eventType: "TOKEN_USAGE_UPDATED", details: tokenUsage(p, identity), statusHint: hint });
      }
      case AgentRunEventType.ASSISTANT_COMPLETE:
        return correlated({ eventType: "ASSISTANT_COMPLETE", details: { content: typeof p.content === "string" ? p.content : null, reasoning: typeof p.reasoning === "string" ? p.reasoning : null, usage: json(p.usage), imageUrls: strings(raw(p, "image_urls", "imageUrls")), audioUrls: strings(raw(p, "audio_urls", "audioUrls")), videoUrls: strings(raw(p, "video_urls", "videoUrls")) }, statusHint: hint });
      case AgentRunEventType.TOOL_APPROVAL_REQUESTED:
        return correlated({ eventType: "TOOL_APPROVAL_REQUESTED", details: { invocationId: required(raw(p, "invocation_id", "invocationId"), "invocation_id"), toolName: required(raw(p, "tool_name", "toolName"), "tool_name"), turnId: text(raw(p, "turn_id", "turnId")), arguments: json(p.arguments) ?? Object.freeze({}) }, statusHint: hint });
      case AgentRunEventType.TOOL_APPROVED:
        return correlated({ eventType: "TOOL_APPROVED", details: { invocationId: required(raw(p, "invocation_id", "invocationId"), "invocation_id"), toolName: required(raw(p, "tool_name", "toolName"), "tool_name"), turnId: text(raw(p, "turn_id", "turnId")), reason: text(p.reason) }, statusHint: hint });
      case AgentRunEventType.TOOL_DENIED:
        return correlated({ eventType: "TOOL_DENIED", details: { invocationId: required(raw(p, "invocation_id", "invocationId"), "invocation_id"), toolName: required(raw(p, "tool_name", "toolName"), "tool_name"), turnId: text(raw(p, "turn_id", "turnId")), arguments: json(p.arguments), reason: text(p.reason), error: text(p.error) }, statusHint: hint });
      case AgentRunEventType.TOOL_EXECUTION_STARTED:
        return correlated({ eventType: "TOOL_EXECUTION_STARTED", details: { invocationId: required(raw(p, "invocation_id", "invocationId"), "invocation_id"), toolName: required(raw(p, "tool_name", "toolName"), "tool_name"), turnId: text(raw(p, "turn_id", "turnId")), arguments: json(p.arguments) }, statusHint: hint });
      case AgentRunEventType.TOOL_EXECUTION_SUCCEEDED:
        return correlated({ eventType: "TOOL_EXECUTION_SUCCEEDED", details: { invocationId: required(raw(p, "invocation_id", "invocationId"), "invocation_id"), toolName: required(raw(p, "tool_name", "toolName"), "tool_name"), turnId: text(raw(p, "turn_id", "turnId")), arguments: json(p.arguments), result: json(p.result) }, statusHint: hint });
      case AgentRunEventType.TOOL_EXECUTION_FAILED:
        return correlated({ eventType: "TOOL_EXECUTION_FAILED", details: { invocationId: required(raw(p, "invocation_id", "invocationId"), "invocation_id"), toolName: required(raw(p, "tool_name", "toolName"), "tool_name"), turnId: text(raw(p, "turn_id", "turnId")), arguments: json(p.arguments), error: required(p.error, "error") }, statusHint: hint });
      case AgentRunEventType.TOOL_EXECUTION_INTERRUPTED:
        return correlated({ eventType: "TOOL_EXECUTION_INTERRUPTED", details: { invocationId: required(raw(p, "invocation_id", "invocationId"), "invocation_id"), toolName: required(raw(p, "tool_name", "toolName"), "tool_name"), turnId: text(raw(p, "turn_id", "turnId")), arguments: json(p.arguments), reason: required(p.reason, "reason") }, statusHint: hint });
      case AgentRunEventType.TOOL_LOG:
        return correlated({ eventType: "TOOL_LOG", details: { logEntry: stringValue(raw(p, "log_entry", "logEntry")), toolInvocationId: required(raw(p, "tool_invocation_id", "toolInvocationId"), "tool_invocation_id"), toolName: required(raw(p, "tool_name", "toolName"), "tool_name"), turnId: text(raw(p, "turn_id", "turnId")) }, statusHint: hint });
      case AgentRunEventType.BACKGROUND_TASK_UPDATED:
        return correlated({ eventType: "BACKGROUND_TASK_UPDATED", details: parseBackgroundTaskUpdatedPayload(p), statusHint: hint });
      case AgentRunEventType.SYSTEM_TASK_NOTIFICATION: {
        const senderRunId = text(raw(p, "sender_run_id", "senderRunId"));
        const sender = senderRunId
          ? (() => { const identity = this.resolveIdentityByAgentRunId(senderRunId); if (!identity) throw new Error("sender_run_id does not resolve in the active collaboration root"); return Object.freeze({ kind: "execution" as const, identity }); })()
          : Object.freeze({ kind: "system" as const, senderId: text(raw(p, "sender_id", "senderId")) });
        return correlated({ eventType: "SYSTEM_TASK_NOTIFICATION", details: { sender, content: stringValue(p.content), messageId: text(raw(p, "message_id", "messageId")),
          preface: typeof p.preface === "string" && p.preface.length > 0 ? p.preface : null,
          ...(isRecord(p.details) ? { noticeDetails: p.details } : {}),
        }, statusHint: hint });
      }
      case AgentRunEventType.ARTIFACT_PERSISTED:
        return correlated({ eventType: "ARTIFACT_PERSISTED", details: { artifactId: required(raw(p, "artifact_id", "id"), "artifact_id"), path: required(p.path, "path"), artifactType: required(raw(p, "artifact_type", "type"), "artifact_type"), status: "available", description: typeof p.description === "string" ? p.description : null, revisionId: required(raw(p, "revision_id", "revisionId"), "revision_id"), createdAt: required(raw(p, "created_at", "createdAt"), "created_at"), updatedAt: required(raw(p, "updated_at", "updatedAt"), "updated_at") }, statusHint: hint });
      case AgentRunEventType.FILE_CHANGE:
        return correlated({ eventType: "FILE_CHANGE", details: fileChange(event), statusHint: hint });
      // autobyteus-646 R-16: read only by the usage-limit detector; never presented.
      case AgentRunEventType.ERROR_CLASSIFIED:
        return Object.freeze({ kind: "not_presented" });
      case AgentRunEventType.ERROR: {
        const problem = readKeyProblem(p.key_problem);
        return correlated({ eventType: "ERROR", details: {
          code: required(p.code, "code"),
          message: required(p.message, "message"),
          ...(problem ? { keyProblem: problem } : {}),
          ...providerErrorEvidence(p),
          ...errorEvidence(event),
        }, statusHint: hint });
      }
      // An input's row in its turn (C-3): a member's row reaches the root stream as the root's MEMBER_INPUT_MESSAGE until the
      // member is shown from its own stream (Part B step 3).
      case AgentRunEventType.USER_MESSAGE:
      case AgentRunEventType.INTER_AGENT_MESSAGE:
        return Object.freeze({ kind: "not_presented" });
    }
  }
}
