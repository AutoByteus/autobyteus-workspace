import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { SwitchProposalPayload } from "../../../agent-execution/domain/switch-proposal-payload.js";
import type { AgentInputStateDto, CompactionRecoveryEventDto, CompactionRecoveryBlockDto } from "@autobyteus/agent-presentation-contracts";
import type { JsonValue } from "@autobyteus/agent-presentation-contracts";
import type { AgentRunStatusHint } from "../../../agent-execution/domain/agent-run-event.js";
import type { CollaborationMemberExecutionIdentity } from "../domain/root-execution-identity.js";
import type { AgentSegmentType } from "../../../agent-execution/domain/agent-segment.js";
import type {
  AgentRunFileChangeArtifactType,
  AgentRunFileChangeSourceTool,
  AgentRunFileChangeStatus,
} from "../../../agent-execution/domain/agent-run-file-change.js";
import type { TokenUsageRunSummaryPayload } from "../../../agent-execution/domain/agent-run-token-usage.js";
import type { ModelCallThroughput } from "../../../agent-execution/domain/model-call-throughput.js";
import type { AgentBackgroundTask } from "../../../agent-execution/domain/agent-background-task.js";

type Correlated<T extends string, D> = Readonly<{
  eventType: T;
  details: Readonly<D>;
  statusHint: AgentRunStatusHint;
  /** The node's time of the event, epoch ms (autobyteus-628 D-3): the run's `AgentRunEvent.occurredAt`, or its producer's. */
  occurredAt: number;
}>;

export type AgentPresentationContextPath = Readonly<{
  path: string;
  type: string | null;
}>;

export type AgentPresentationStatusDetails = Readonly<{
  status: "offline" | "initializing" | "idle" | "running" | "error";
  /** Background tasks the agent has running (autobyteus-448); 0 when it has none or its runtime cannot say. */
  backgroundTasksRunning: number;
  /** The agent's latest turn failed and the failure is open; read only when `status` is `offline` (autobyteus-83). */
  lastTurnFailed: boolean;
  trigger: string | null;
  toolName: string | null;
  errorMessage: string | null;
  errorDetails: string | null;
  recoverableBlock: CompactionRecoveryBlockDto | null;
}>;

type AgentPresentationErrorEvidence =
  | Readonly<{ errorScope: "turn"; errorEffect: "diagnostic" | "terminal"; turnId: string }>
  | Readonly<{ errorScope: "runtime"; errorEffect: "terminal"; turnId: null }>
  | Readonly<{ errorScope: null; errorEffect: null; turnId: null }>;

type AgentPresentationErrorDetails = Readonly<{
  keyProblem?: KeyProblem;
  code: string;
  message: string;
  details?: string | null;
  providerStatus?: number | string | null;
  providerCode?: string | null;
  providerRequestId?: string | null;
}> & AgentPresentationErrorEvidence;

export type AgentPresentationTokenUsageDetails = Readonly<{
  usageEventId: string;
  idempotencyKey: string;
  observedAt: string;
  turnId: string | null;
  llmCallId: string | null;
  modelProvider: string | null;
  modelIdentifier: string | null;
  modelValue: string | null;
  usageScope: "per_call" | "per_turn" | "cumulative_snapshot";
  inputTokenSemantic: "gross_includes_cache" | "base_excludes_cache" | "unknown";
  standardInputTokens: number | null;
  cacheMissInputTokens: number | null;
  cacheReadInputTokens: number | null;
  cacheCreationInputTokens: number | null;
  cacheCreation5mInputTokens: number | null;
  cacheCreation1hInputTokens: number | null;
  cacheState: "positive" | "zero_reported" | "not_reported" | "unsupported_or_local" | "unknown";
  reasoningOutputTokens: number | null;
  billableOutputTokens: number | null;
  meterDeltaInputTokens: number | null;
  meterDeltaOutputTokens: number | null;
  meterDeltaTotalTokens: number | null;
  inputPricePerMillion: number | null;
  outputPricePerMillion: number | null;
  cachedInputReadPricePerMillion: number | null;
  cachedInputWritePricePerMillion: number | null;
  cachedInputWrite5mPricePerMillion: number | null;
  cachedInputWrite1hPricePerMillion: number | null;
  estimatedApiInputCost: number | null;
  estimatedApiStandardInputCost: number | null;
  estimatedApiCacheReadInputCost: number | null;
  estimatedApiCacheCreationInputCost: number | null;
  estimatedApiCacheCreation5mInputCost: number | null;
  estimatedApiCacheCreation1hInputCost: number | null;
  estimatedApiOutputCost: number | null;
  estimatedApiReasoningOutputCost: number | null;
  estimatedApiTotalCost: number | null;
  currency: string | null;
  apiCostStatus: "estimated" | "price_missing" | "partial_price_missing" | "mixed" | "local_no_api_bill";
  missingPriceDimensions: readonly string[];
  pricingPolicyKey: string | null;
  selectedPricingTierId: string | null;
  latestPromptTokens: number | null;
  effectiveContextWindowTokens: number | null;
  contextWindowUsagePercent: number | null;
  contextCompactionThresholdTokens: number | null;
  reportsModelCall: boolean;
  outputThroughput: ModelCallThroughput | null;
  runSummaryAfterEvent: Omit<TokenUsageRunSummaryPayload, "root_team_run_id"> | null;
  qualityFlags: readonly string[];
}>;

export type AgentPresentationEvent =
  | Correlated<"SYSTEM_INSTRUCTIONS_SUPPLIED", { traceId: string; content: string; ts: number }>
  | Correlated<"TURN_STARTED", { turnId: string | null }>
  | Correlated<"TURN_COMPLETED", { turnId: string | null; reason: string | null }>
  | Correlated<"TURN_INTERRUPTED", { turnId: string | null; reason: string | null }>
  | Correlated<"SWITCH_PROPOSAL_UPDATED", SwitchProposalPayload>
  | Correlated<"TURN_FAILED", { turnId: string; code: string; message: string; errorKind: "usage_limit" | null; runtimeKind: string; llmModelIdentifier: string; accountLabel?: string; accountId?: string; keyProblem?: KeyProblem }>
  | Correlated<"SEGMENT_START", { segmentId: string; turnId: string; segmentType: AgentSegmentType; metadata: JsonValue | null }>
  | Correlated<"SEGMENT_CONTENT", { segmentId: string; turnId: string; segmentType: AgentSegmentType; delta: string }>
  | Correlated<"SEGMENT_END", { segmentId: string; turnId: string; metadata: JsonValue | null; interrupted: boolean; reason: string | null; failed: boolean; error: string | null }>
  | Correlated<"AGENT_STATUS", AgentPresentationStatusDetails>
  | Correlated<"AGENT_INPUT_STATE", AgentInputStateDto>
  | Correlated<"COMPACTION_BLOCKED", CompactionRecoveryEventDto>
  | Correlated<"COMPACTION_RESUMED", CompactionRecoveryEventDto>
  | Correlated<"COMPACTION_STATUS", {
      phase: string | null; kind: string | null; status: string | null; turnId: string | null;
      compactionOperationId: string | null; requestedTurnId: string | null; executionTurnId: string | null;
      selectedBlockCount: number | null; compactedBlockCount: number | null; rawTraceCount: number | null; summaryCharCount: number | null;
      compactionInvocationId: string | null; summarizerProvider: string | null; completionStatus: string | null;
      compactionModelIdentifier: string | null; completionReason: string | null; summaryTokenCount: number | null;
      errorMessage: string | null; provider: string | null; sourceSurface: string | null; boundaryKey: string | null;
      providerEventId: string | null; providerSessionId: string | null; providerThreadId: string | null;
      providerTimestamp: number | null; trigger: string | null; preTokens: number | null; rotationEligible: boolean | null;
    }>
  | Correlated<"TOKEN_USAGE_UPDATED", AgentPresentationTokenUsageDetails>
  | Correlated<"ASSISTANT_COMPLETE", { content: string | null; reasoning: string | null; usage: JsonValue | null; imageUrls: readonly string[]; audioUrls: readonly string[]; videoUrls: readonly string[] }>
  | Correlated<"TOOL_APPROVAL_REQUESTED", { invocationId: string; toolName: string; turnId: string | null; arguments: JsonValue }>
  | Correlated<"TOOL_APPROVED", { invocationId: string; toolName: string; turnId: string | null; reason: string | null }>
  | Correlated<"TOOL_DENIED", { invocationId: string; toolName: string; turnId: string | null; arguments: JsonValue | null; reason: string | null; error: string | null }>
  | Correlated<"TOOL_EXECUTION_STARTED", { invocationId: string; toolName: string; turnId: string | null; arguments: JsonValue | null }>
  | Correlated<"TOOL_EXECUTION_SUCCEEDED", { invocationId: string; toolName: string; turnId: string | null; arguments: JsonValue | null; result: JsonValue | null }>
  | Correlated<"TOOL_EXECUTION_FAILED", { invocationId: string; toolName: string; turnId: string | null; arguments: JsonValue | null; error: string }>
  | Correlated<"TOOL_EXECUTION_INTERRUPTED", { invocationId: string; toolName: string; turnId: string | null; arguments: JsonValue | null; reason: string }>
  | Correlated<"TOOL_LOG", { logEntry: string; toolInvocationId: string; toolName: string; turnId: string | null }>
  | Correlated<"BACKGROUND_TASK_UPDATED", AgentBackgroundTask>
  | Correlated<"SYSTEM_TASK_NOTIFICATION", {
      sender: Readonly<{ kind: "system"; senderId: string | null }> | Readonly<{ kind: "execution"; identity: CollaborationMemberExecutionIdentity }>;
      content: string;
      messageId: string | null;
      preface: string | null;
      noticeDetails?: Readonly<Record<string, unknown>>;
    }>
  | Correlated<"ARTIFACT_PERSISTED", { artifactId: string; path: string; artifactType: string; status: "available"; description: string | null; revisionId: string; createdAt: string; updatedAt: string }>
  | Correlated<"FILE_CHANGE", { fileChangeId: string; path: string; fileType: AgentRunFileChangeArtifactType; status: AgentRunFileChangeStatus; sourceTool: AgentRunFileChangeSourceTool; sourceInvocationId: string | null; content: string | null; createdAt: string; updatedAt: string }>
  | Correlated<"MEMBER_INPUT_MESSAGE", { messageId: string; dedupeKey: string; content: string; inputOrigin: "user_message" | "inter_agent_delivery"; receivedAt: string; contextFilePaths: readonly AgentPresentationContextPath[]; senderAgentRunId: string | null; parentCommunicationMessageId: string | null; senderPeerNode: string | null }>
  | Correlated<"ERROR", AgentPresentationErrorDetails>;

/** A presentation event before its time is attached: what an adapter builds from an event's payload. */
export type UntimedAgentPresentationEvent = AgentPresentationEvent extends infer E
  ? E extends AgentPresentationEvent ? Omit<E, "occurredAt"> : never
  : never;
