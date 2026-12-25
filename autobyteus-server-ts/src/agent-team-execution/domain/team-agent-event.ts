import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { SwitchProposalPayload } from "../../agent-execution/domain/switch-proposal-payload.js";
import type { AgentInputStateDto, AgentTokenUsageUpdate, CompactionRecoveryEventDto, JsonValue } from "@autobyteus/agent-presentation-contracts";
import type { AgentRunStatusHint } from "../../agent-execution/domain/agent-run-event.js";
import type { CollaborationMemberExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { TeamAgentStatusDetails } from "./team-agent-status.js";
import type { AgentSegmentType } from "../../agent-execution/domain/agent-segment.js";
import type {
  AgentRunFileChangeArtifactType,
  AgentRunFileChangeSourceTool,
  AgentRunFileChangeStatus,
} from "../../agent-execution/domain/agent-run-file-change.js";
import type { AgentBackgroundTask } from "../../agent-execution/domain/agent-background-task.js";

type Correlated<T extends string, D> = Readonly<{
  eventType: T;
  details: Readonly<D>;
  statusHint: AgentRunStatusHint;
  /** The node's time of the event, epoch ms (autobyteus-628 D-3). */
  occurredAt: number;
}>;

type TeamAgentErrorEvidence =
  | Readonly<{ errorScope: "turn"; errorEffect: "diagnostic" | "terminal"; turnId: string }>
  | Readonly<{ errorScope: "runtime"; errorEffect: "terminal"; turnId: null }>
  | Readonly<{ errorScope: null; errorEffect: null; turnId: null }>;

type TeamAgentErrorDetails = Readonly<{
  keyProblem?: KeyProblem;
  code: string;
  message: string;
  details?: string | null;
  providerStatus?: number | string | null;
  providerCode?: string | null;
  providerRequestId?: string | null;
}> & TeamAgentErrorEvidence;

export type TeamAgentEvent =
  | Correlated<"SYSTEM_INSTRUCTIONS_SUPPLIED", { traceId: string; content: string; ts: number }>
  | Correlated<"TURN_STARTED", { turnId: string | null }>
  | Correlated<"TURN_COMPLETED", { turnId: string | null; reason: string | null }>
  | Correlated<"TURN_INTERRUPTED", { turnId: string | null; reason: string | null }>
  /** The failed turn's current switch suggestion. The newest revision wins. */
  | Correlated<"SWITCH_PROPOSAL_UPDATED", SwitchProposalPayload>
  /** A failed turn, once per turn (the presentation adapter's `TURN_FAILED`; a usage-limit classification may repeat it). */
  | Correlated<"TURN_FAILED", { turnId: string; code: string; message: string; errorKind: "usage_limit" | null; runtimeKind: string; llmModelIdentifier: string; accountIdentityId?: string; keyProblem?: KeyProblem }>
  | Correlated<"SEGMENT_START", { segmentId: string; turnId: string; segmentType: AgentSegmentType; metadata: JsonValue | null }>
  | Correlated<"SEGMENT_CONTENT", { segmentId: string; turnId: string; segmentType: AgentSegmentType; delta: string }>
  | Correlated<"SEGMENT_END", { segmentId: string; turnId: string; metadata: JsonValue | null; interrupted: boolean; reason: string | null; failed: boolean; error: string | null }>
  | Correlated<"AGENT_STATUS", TeamAgentStatusDetails>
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
  | Correlated<"TOKEN_USAGE_UPDATED", AgentTokenUsageUpdate>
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
  | Correlated<"SYSTEM_TASK_NOTIFICATION", { sender: Readonly<{ kind: "system"; senderId: string | null }> | Readonly<{ kind: "execution"; identity: CollaborationMemberExecutionIdentity }>; content: string; messageId: string | null }>
  | Correlated<"ARTIFACT_PERSISTED", { artifactId: string; path: string; artifactType: string; status: "available"; description: string | null; revisionId: string; createdAt: string; updatedAt: string }>
  | Correlated<"FILE_CHANGE", { fileChangeId: string; path: string; fileType: AgentRunFileChangeArtifactType; status: AgentRunFileChangeStatus; sourceTool: AgentRunFileChangeSourceTool; sourceInvocationId: string | null; content: string | null; createdAt: string; updatedAt: string }>
  | Correlated<"ERROR", TeamAgentErrorDetails>;
