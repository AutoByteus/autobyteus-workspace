import type { ContextFileReference } from "autobyteus-ts/agent/message/context-file-reference.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { AgentRunMetadata } from "../store/agent-run-metadata-types.js";
import type { HistoricalReplayEvent } from "./historical-replay-event-types.js";

export type RunProjectionActivityType =
  | "tool_call"
  | "write_file"
  | "terminal_command"
  | "edit_file";

export type RunProjectionActivityStatus =
  | "parsing"
  | "parsed"
  | "awaiting-approval"
  | "approved"
  | "executing"
  | "success"
  | "error"
  | "denied"
  | "interrupted";

export type RunProjectionCompactionPhase =
  | "requested"
  | "started"
  | "completed"
  | "failed";

export type RunProjectionSourceDetailLevel = "full" | "source_limited";

export interface RunProjectionConversationEntry {
  kind: string;
  invocationId?: string | null;
  role?: string | null;
  content?: string | null;
  toolName?: string | null;
  toolArgs?: Record<string, unknown> | null;
  toolResult?: unknown | null;
  toolError?: string | null;
  /** A tool entry's status as the replay decided it (autobyteus-609 D-D2): the web shows it, it does not re-derive it. */
  toolStatus?: RunProjectionActivityStatus;
  media?: Record<string, string[]> | null;
  fileAttachments?: readonly ContextFileReference[];
  messageId?: string;
  dedupeKey?: string;
  senderId?: string | null;
  /** A user message's peer owner node (autobyteus-677 REQ-003): another node's owner wrote it. */
  peerOwnerNode?: string;
  /** `inter_agent_message` only: the sender AgentRun and, when its root can resolve it, its address. */
  senderAgentRunId?: string | null;
  senderAddress?: string | null;
  /**
   * The raw trace turn of an agent's own output. The server keeps or leaves out the entry of an agent stream snapshot
   * by it (autobyteus-461 SR-087); the web reads it so live output of the same turn continues the loaded response
   * block instead of opening a new one (autobyteus-681 S-1).
   */
  turnId?: string;
  ts?: number | null;
}

export interface RunProjectionToolActivityEntry {
  kind: "tool";
  invocationId: string;
  toolName: string;
  type: RunProjectionActivityType;
  status: RunProjectionActivityStatus;
  arguments?: Record<string, unknown> | null;
  logs?: string[] | null;
  result?: unknown | null;
  error?: string | null;
  ts?: number | null;
  detailLevel?: RunProjectionSourceDetailLevel | null;
}

export interface RunProjectionCompactionActivityEntry {
  kind: "compaction";
  activityId: string;
  phase: RunProjectionCompactionPhase;
  message: string;
  turnId?: string | null;
  compactionOperationId?: string | null;
  requestedTurnId?: string | null;
  executionTurnId?: string | null;
  selectedBlockCount?: number | null;
  compactedBlockCount?: number | null;
  rawTraceCount?: number | null;
  semanticFactCount?: number | null;
  compactionAgentDefinitionId?: string | null;
  compactionAgentName?: string | null;
  compactionRuntimeKind?: string | null;
  compactionModelIdentifier?: string | null;
  compactionRunId?: string | null;
  compactionTaskId?: string | null;
  provider?: string | null;
  sourceSurface?: string | null;
  boundaryKey?: string | null;
  providerEventId?: string | null;
  providerSessionId?: string | null;
  trigger?: string | null;
  preTokens?: number | null;
  rotationEligible?: boolean | null;
  errorMessage?: string | null;
  ts?: number | null;
  updatedTs?: number | null;
  detailLevel?: RunProjectionSourceDetailLevel | null;
}

export interface RunProjectionSystemInstructionActivityEntry {
  kind: "system_instruction";
  activityId: string;
  content: string;
  ts: number;
}

export type RunProjectionActivityEntry =
  | RunProjectionToolActivityEntry
  | RunProjectionCompactionActivityEntry
  | RunProjectionSystemInstructionActivityEntry;

export interface RunProjectionSourceDescriptor {
  runId: string;
  runtimeKind: RuntimeKind;
  workspaceRootPath: string | null;
  memoryDir: string | null;
  platformRunId: string | null;
  metadata: AgentRunMetadata | null;
}

export interface RunProjectionProviderInput {
  source: RunProjectionSourceDescriptor;
}

/**
 * A run's stored window (autobyteus-688 C-1, until C-4/C-5 replace it at step 4): its replay events in stored order, and
 * `earlier`, the id of the window's first event when stored history lies before it, else null.
 */
export interface RunHistoryWindow {
  replay: HistoricalReplayEvent[];
  earlier: string | null;
}

export interface RunProjectionProvider {
  readonly runtimeKind?: RuntimeKind;
  buildProjection(input: RunProjectionProviderInput): Promise<RunProjection | null>;
  /** The stored window as replay events, for the agent stream snapshot (autobyteus-688 C-1). */
  buildHistoryWindow?(input: RunProjectionProviderInput): Promise<RunHistoryWindow>;
}

export interface RunProjection {
  runId: string;
  conversation: RunProjectionConversationEntry[];
  activities: RunProjectionActivityEntry[];
  summary: string | null;
  lastActivityAt: string | null;
  hasEarlierActiveTraceEvents: boolean;
}

/**
 * Fills `senderAddress` on inter-agent replay items from the root's execution index (the
 * sender's address is needed for its display name; the stored trace has only its run ID).
 */
export const resolveInterAgentSenderAddresses = (
  conversation: RunProjectionConversationEntry[],
  addressOf: (agentRunId: string) => string | null,
): RunProjectionConversationEntry[] => conversation.map((entry) =>
  entry.kind === "inter_agent_message" && entry.senderAgentRunId
    ? { ...entry, senderAddress: addressOf(entry.senderAgentRunId) }
    : entry);
