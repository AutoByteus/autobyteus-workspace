import { agentInputStateSchema, compactionRecoveryBlockSchema, compactionRecoveryEventSchema } from "./agent-input-state-dto.js";
import { z } from "zod";
import {
  agentAddressSchema,
  finiteNumberSchema,
  jsonValueSchema,
  nonEmptyStringSchema,
  nullableFiniteNumberSchema,
  nullableNonEmptyStringSchema,
  serverTimeSchema,
} from "./schema-helpers.js";
import { agentTokenUsageUpdateSchema } from "./token-usage-presentation-dto.js";

const turnId = nullableNonEmptyStringSchema;
const segmentType = z.enum(["text", "tool_call", "write_file", "edit_file", "run_bash", "reasoning", "media"]);
const toolCore = { invocation_id: nonEmptyStringSchema, tool_name: nonEmptyStringSchema, turn_id: turnId };
/**
 * `occurred_at`: the time the run's node recorded the event (autobyteus-628 D-3), on the messages whose reader creates or
 * times a conversation row (an agent message, a tool call and its Activity row, a notice, an error, a compaction row).
 */
const occurredAt = { occurred_at: serverTimeSchema };
/** Why a run had no usable provider key; `label` and `vault` are null when unknown and for the node's own vault. */
export const keyProblemSchema = z.object({
  problem: z.enum([
    "NO_KEY_IN_USE", "VAULT_NOT_REACHABLE", "ACCESS_KEY_REFUSED", "SHARING_OFF", "KEY_REMOVED", "KEY_REJECTED_BY_PROVIDER",
  ]),
  keyring: nonEmptyStringSchema,
  label: nullableNonEmptyStringSchema,
  vault: z.object({ name: nonEmptyStringSchema, address: nonEmptyStringSchema }).strict().nullable(),
}).strict();
const status = {
  recoverableBlock: compactionRecoveryBlockSchema.nullable(),
  status: z.enum(["offline", "initializing", "idle", "running", "error"]),
  /** Background tasks the agent has running (work beyond its turn; autobyteus-448). */
  background_tasks_running: z.number().int().nonnegative(),
  /**
   * The agent's latest turn failed and the failure is still open (autobyteus-83): read only when `status` is `offline` (a
   * live agent repeats `status === "error"`); `offline` keeps meaning "not live".
   */
  last_turn_failed: z.boolean(),
  trigger: nullableNonEmptyStringSchema,
  tool_name: nullableNonEmptyStringSchema,
  error_message: nullableNonEmptyStringSchema,
  error_details: nullableNonEmptyStringSchema,
};
const executionIdentity = z.object({ agent_run_id: nonEmptyStringSchema, member_address: agentAddressSchema }).strict();
const contextPath = z.object({ path: nonEmptyStringSchema, type: nullableNonEmptyStringSchema }).strict();

/** Runtime-neutral background-task vocabulary; runtime-specific task types are mapped by each server backend. */
export const backgroundTaskKindSchema = z.enum(["shell", "subagent", "monitor", "workflow", "other"]);
export const backgroundTaskStatusSchema = z.enum(["running", "completed", "failed", "stopped"]);
/** Why an ended task ended, when its runtime says so: its time limit, low memory, or the end of its run. */
export const backgroundTaskEndReasonSchema = z.enum(["time_limit", "low_memory", "run_ended"]);
export type BackgroundTaskKind = z.infer<typeof backgroundTaskKindSchema>;
export type BackgroundTaskStatus = z.infer<typeof backgroundTaskStatusSchema>;
export type BackgroundTaskEndReason = z.infer<typeof backgroundTaskEndReasonSchema>;

const compaction = {
  phase: nullableNonEmptyStringSchema, kind: nullableNonEmptyStringSchema, status: nullableNonEmptyStringSchema,
  turn_id: turnId, compaction_operation_id: nullableNonEmptyStringSchema, requested_turn_id: nullableNonEmptyStringSchema,
  execution_turn_id: nullableNonEmptyStringSchema, selected_block_count: nullableFiniteNumberSchema,
  compacted_block_count: nullableFiniteNumberSchema, raw_trace_count: nullableFiniteNumberSchema,
  summary_char_count: nullableFiniteNumberSchema, compaction_invocation_id: nullableNonEmptyStringSchema,
  summarizer_provider: nullableNonEmptyStringSchema, completion_status: nullableNonEmptyStringSchema,
  compaction_model_identifier: nullableNonEmptyStringSchema, completion_reason: nullableNonEmptyStringSchema,
  summary_token_count: nullableFiniteNumberSchema, error_message: nullableNonEmptyStringSchema,
  provider: nullableNonEmptyStringSchema, source_surface: nullableNonEmptyStringSchema,
  boundary_key: nullableNonEmptyStringSchema, provider_event_id: nullableNonEmptyStringSchema,
  provider_session_id: nullableNonEmptyStringSchema, provider_thread_id: nullableNonEmptyStringSchema,
  provider_timestamp: nullableFiniteNumberSchema, trigger: nullableNonEmptyStringSchema,
  pre_tokens: nullableFiniteNumberSchema, rotation_eligible: z.boolean().nullable(),
  ...occurredAt,
};

export const agentPresentationPayloadSchemas = {
  SYSTEM_INSTRUCTIONS_SUPPLIED: z.object({ trace_id: nonEmptyStringSchema, content: z.string(), ts: finiteNumberSchema.positive() }).strict(),
  TURN_STARTED: z.object({ turn_id: turnId }).strict(),
  TURN_COMPLETED: z.object({ turn_id: turnId, reason: nullableNonEmptyStringSchema }).strict(),
  TURN_INTERRUPTED: z.object({ turn_id: turnId, reason: nullableNonEmptyStringSchema }).strict(),
  /** The failed turn's current switch suggestion. The newest revision wins. */
  SWITCH_PROPOSAL_UPDATED: z.object({
    turn_id: z.string().min(1),
    status: z.enum(["asking", "ready"]),
    ask_ms_left: z.number().int().nonnegative().nullable(),
    proposal: z.object({
      runtimeKind: z.string(), llmModelIdentifier: z.string(), llmConfig: z.record(z.string(), z.unknown()),
    }).strict().nullable(),
    proposed_by: z.string().nullable(),
    reason: z.string().nullable(),
    router_failure: z.object({ code: z.string(), detail: z.string().nullable() }).strict().nullable(),
    revision: z.number().int().positive(),
  }).strict().refine(payload => (payload.status === "ready") === (payload.ask_ms_left === null)),
  /**
   * A turn ended with an error and without an answer (autobyteus-83): one per failed turn. `message` is the error's
   * message as the wire carries it (it may be empty); `error_kind` is `usage_limit` when the failure is a usage limit;
   * `runtime_kind` and `llm_model_identifier` name the launch the turn failed on. `key_problem` is there only when the
   * turn failed for want of a usable key: which problem, whose key, and the other node's vault it comes from (`null`: own).
   */
  TURN_FAILED: z.object({
    turn_id: nonEmptyStringSchema, code: nonEmptyStringSchema, message: z.string(), error_kind: z.literal("usage_limit").nullable(),
    runtime_kind: nonEmptyStringSchema, llm_model_identifier: nonEmptyStringSchema, account_identity_id: nonEmptyStringSchema.optional(), key_problem: keyProblemSchema.optional(), ...occurredAt,
  }).strict(),
  SEGMENT_START: z.object({ segment_id: nonEmptyStringSchema, turn_id: nonEmptyStringSchema, segment_type: segmentType, metadata: jsonValueSchema.nullable(), ...occurredAt }).strict(),
  SEGMENT_CONTENT: z.object({ segment_id: nonEmptyStringSchema, turn_id: nonEmptyStringSchema, segment_type: segmentType, delta: z.string(), ...occurredAt }).strict(),
  SEGMENT_END: z.object({ segment_id: nonEmptyStringSchema, turn_id: nonEmptyStringSchema, metadata: jsonValueSchema.nullable(), interrupted: z.boolean(), reason: nullableNonEmptyStringSchema, failed: z.boolean(), error: nullableNonEmptyStringSchema }).strict(),
  AGENT_STATUS: z.object(status).strict(),
  COMPACTION_STATUS: z.object(compaction).strict(),
  COMPACTION_BLOCKED: compactionRecoveryEventSchema,
  COMPACTION_RESUMED: compactionRecoveryEventSchema,
  AGENT_INPUT_STATE: agentInputStateSchema,
  TOKEN_USAGE_UPDATED: agentTokenUsageUpdateSchema,
  ASSISTANT_COMPLETE: z.object({ content: z.string().nullable(), reasoning: z.string().nullable(), usage: jsonValueSchema.nullable(), image_urls: z.array(nonEmptyStringSchema), audio_urls: z.array(nonEmptyStringSchema), video_urls: z.array(nonEmptyStringSchema) }).strict(),
  TOOL_APPROVAL_REQUESTED: z.object({ ...toolCore, arguments: jsonValueSchema, ...occurredAt }).strict(),
  TOOL_APPROVED: z.object({ ...toolCore, reason: nullableNonEmptyStringSchema, ...occurredAt }).strict(),
  TOOL_DENIED: z.object({ ...toolCore, arguments: jsonValueSchema.nullable(), reason: nullableNonEmptyStringSchema, error: nullableNonEmptyStringSchema, ...occurredAt }).strict(),
  TOOL_EXECUTION_STARTED: z.object({ ...toolCore, arguments: jsonValueSchema.nullable(), ...occurredAt }).strict(),
  TOOL_EXECUTION_SUCCEEDED: z.object({ ...toolCore, arguments: jsonValueSchema.nullable(), result: jsonValueSchema.nullable(), ...occurredAt }).strict(),
  TOOL_EXECUTION_FAILED: z.object({ ...toolCore, arguments: jsonValueSchema.nullable(), error: nonEmptyStringSchema, ...occurredAt }).strict(),
  TOOL_EXECUTION_INTERRUPTED: z.object({ ...toolCore, arguments: jsonValueSchema.nullable(), reason: nonEmptyStringSchema, ...occurredAt }).strict(),
  /** Timed: a log that arrives before its call's start creates the call's row (autobyteus-628 D-3). */
  TOOL_LOG: z.object({ log_entry: z.string(), tool_invocation_id: nonEmptyStringSchema, tool_name: nonEmptyStringSchema, turn_id: turnId, ...occurredAt }).strict(),
  BACKGROUND_TASK_UPDATED: z.object({ task_id: nonEmptyStringSchema, kind: backgroundTaskKindSchema, description: z.string(), command: z.string().nullable(), status: backgroundTaskStatusSchema, summary: z.string().nullable(), end_reason: backgroundTaskEndReasonSchema.nullable(), exit_code: z.number().int().nullable(), started_at: nonEmptyStringSchema }).strict(),
  /** `message_id`: the notice's one id, the same on every copy (autobyteus-526); null for a notice that has none. */
  SYSTEM_TASK_NOTIFICATION: z.object({ sender: z.union([z.object({ kind: z.literal("system"), sender_id: nonEmptyStringSchema.nullable().optional() }).strict(), z.object({ kind: z.literal("execution"), identity: executionIdentity }).strict()]), content: z.string(), message_id: nonEmptyStringSchema.nullable(),
    /** The platform notice the runtime read in front of this input, shown with it (autobyteus-83 REQ-011); absent for none. */
    preface: z.string().min(1).optional(),
    details: z.record(z.string(), z.unknown()).optional(), ...occurredAt }).strict(),
  ARTIFACT_PERSISTED: z.object({ artifact_id: nonEmptyStringSchema, path: nonEmptyStringSchema, artifact_type: nonEmptyStringSchema, status: z.literal("available"), description: z.string().nullable(), revision_id: nonEmptyStringSchema, created_at: nonEmptyStringSchema, updated_at: nonEmptyStringSchema }).strict(),
  FILE_CHANGE: z.object({ file_change_id: nonEmptyStringSchema, path: nonEmptyStringSchema, file_type: nonEmptyStringSchema, status: nonEmptyStringSchema, source_tool: nonEmptyStringSchema, source_invocation_id: nullableNonEmptyStringSchema, content: z.string().nullable(), created_at: nonEmptyStringSchema, updated_at: nonEmptyStringSchema }).strict(),
  MEMBER_INPUT_MESSAGE: z.object({ message_id: nonEmptyStringSchema, dedupe_key: nonEmptyStringSchema, content: z.string(), input_origin: z.enum(["user_message", "inter_agent_delivery"]), received_at: nonEmptyStringSchema, context_file_paths: z.array(contextPath), sender_agent_run_id: nonEmptyStringSchema.nullable(), parent_communication_message_id: nonEmptyStringSchema.nullable(),
    /** The peer node whose owner wrote this input (autobyteus-677 REQ-003); null for this node's person and for agents. */
    sender_peer_node: nonEmptyStringSchema.nullable().optional() }).strict(),
} as const;

const errorCommon = {
  key_problem: keyProblemSchema.optional(),
  code: nonEmptyStringSchema, message: nonEmptyStringSchema, details: z.string().nullable().optional(),
  provider_status: z.union([z.number().finite(), nonEmptyStringSchema]).nullable().optional(),
  provider_code: nullableNonEmptyStringSchema.optional(), provider_request_id: nullableNonEmptyStringSchema.optional(),
  ...occurredAt,
};
export const agentPresentationErrorPayloadSchemas = {
  unscoped: z.object({ ...errorCommon, error_scope: z.null(), error_effect: z.null(), turn_id: z.null() }).strict(),
  turn: z.object({ ...errorCommon, error_scope: z.literal("turn"), error_effect: z.enum(["diagnostic", "terminal"]), turn_id: nonEmptyStringSchema }).strict(),
  runtime: z.object({ ...errorCommon, error_scope: z.literal("runtime"), error_effect: z.literal("terminal"), turn_id: z.null() }).strict(),
} as const;
export const agentPresentationErrorPayloadSchema = z.union([
  agentPresentationErrorPayloadSchemas.unscoped,
  agentPresentationErrorPayloadSchemas.turn,
  agentPresentationErrorPayloadSchemas.runtime,
]);

type KnownPresentationMessage = {
  [K in keyof typeof agentPresentationPayloadSchemas]: Readonly<{
    type: K;
    payload: Readonly<z.infer<(typeof agentPresentationPayloadSchemas)[K]>>;
  }>
}[keyof typeof agentPresentationPayloadSchemas];
export type AgentPresentationMessage = KnownPresentationMessage | Readonly<{
  type: "ERROR";
  payload: Readonly<z.infer<typeof agentPresentationErrorPayloadSchema>>;
}>;
const variants = Object.entries(agentPresentationPayloadSchemas).map(([type, payload]) =>
  z.object({ type: z.literal(type), payload }).strict());
export const agentPresentationMessageSchema: z.ZodType<AgentPresentationMessage> = z.union([
  ...variants,
  z.object({ type: z.literal("ERROR"), payload: agentPresentationErrorPayloadSchema }).strict(),
] as unknown as [z.ZodTypeAny, z.ZodTypeAny, ...z.ZodTypeAny[]]) as z.ZodType<AgentPresentationMessage>;
export type AgentPresentationMessageType = AgentPresentationMessage["type"];
