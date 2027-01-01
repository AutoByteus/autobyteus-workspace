import type { ContentBlock, InitializeResponse, McpServer, SessionConfigOption, SessionNotification } from "@agentclientprotocol/sdk";
import type { AgentToolMcpDescriptor } from "../../../agent-tools/mcp/agent-tool-mcp-session.js";
import type { ProviderCallObservation } from "../../../credential-proxy/provider-relays/provider-call-observation.js";
import type { AgentSegmentType } from "../../domain/agent-segment.js";
import type { RuntimeNotSignedInStartError } from "../../domain/runtime-not-signed-in-error.js";

export type AcpToolCallStatus = "pending" | "in_progress" | "completed" | "failed";

/**
 * Accumulated standard ACP view of one tool call (`tool_call`, `tool_call_update`, or a
 * permission request's `toolCall`). `meta` is the opaque `_meta` object for agent profiles.
 */
export type AcpToolCallSnapshot = Readonly<{
  toolCallId: string;
  title: string | null;
  kind: string | null;
  status: AcpToolCallStatus;
  rawInput: unknown;
  rawOutput: unknown;
  content: readonly unknown[];
  locations: readonly Readonly<{ path: string }>[];
  meta: Readonly<Record<string, unknown>> | null;
}>;

/** Canonical AutoByteus tool identity for a card; `result`/`error` only for terminal calls. */
export type AcpToolCallProjection = Readonly<{
  toolName: string;
  segmentType: AgentSegmentType;
  arguments: Record<string, unknown>;
  result?: unknown;
  error?: string;
}>;

/** Provider-reported phase of a context compaction. */
export type AcpCompactionPhase = "started" | "completed" | "failed" | "cancelled";

/** The system notice that says what woke the agent for a prompt it started itself (`SYSTEM_TASK_NOTIFICATION`). */
export type AcpPromptNotice = Readonly<{ content: string; senderId: string }>;

export type AcpExtensionRequest = Readonly<{ method: string; params: Record<string, unknown> }>;

/**
 * How an agent takes a message into a turn it is running (autobyteus-925). The agent later says what became of the
 * message (`message_settled`).
 */
export interface AcpRunningTurnMessages {
  /** The request that sends `prompt` into the running turn, under the session's own id for the message. */
  deliver(sessionId: string, messageId: string, prompt: readonly ContentBlock[]): AcpExtensionRequest;
  /** The request that moves this tool call's running command to the background. */
  moveToBackground(sessionId: string, toolCallId: string): AcpExtensionRequest;
  isShellCommand(call: AcpToolCallSnapshot): boolean;
}

/**
 * Typed outcome of a session update, extension notification or provider call observation.
 * `activity` is turn activity the agent sends no ACP frame for (its model is still streaming).
 * `prompt_running` / `prompt_completed` are the agent's own prompt signals: a prompt it runs (the client's prompt, or
 * one it queued itself, e.g. after a background command ended) and that prompt's end. The session decides what they
 * mean (`AcpAgentSession`, provider-started turns); a profile that never reports them keeps client turns only.
 */
export type AcpSessionEffect =
  | Readonly<{ kind: "usage"; payload: Record<string, unknown> }>
  /** `details` are the agent's own fields, read back only by the profile's payload builder. */
  | Readonly<{ kind: "compaction"; phase: AcpCompactionPhase; eventId: string | null; details: Record<string, unknown> }>
  | Readonly<{ kind: "activity" }>
  /** The prompt notice can travel with the running signal or follow it separately. */
  | Readonly<{ kind: "prompt_running"; promptId: string; startedByAgent: boolean; notice: AcpPromptNotice | null }>
  | Readonly<{ kind: "prompt_notice"; promptId: string; notice: AcpPromptNotice }>
  /**
   * `mayBeResentMessage`: the prompt ended without a name that says what started it, so it can be a message that missed
   * its turn. Also true for a wake of the agent's own that did nothing.
   */
  | Readonly<{ kind: "prompt_completed"; promptId: string; stopReason: string; failure: string | null; mayBeResentMessage: boolean }>
  /** A message sent into the running turn: the turn took it, or the agent runs it next as a prompt of its own. */
  | Readonly<{ kind: "message_settled"; messageId: string; outcome: "taken" | "runs_next" }>;

/**
 * One COMPACTION_STATUS to build. `operationId` identifies the compaction across its events;
 * `abandoned` is the session closing an open compaction whose turn ended first.
 */
export type AcpCompactionStatusInput = Readonly<{
  sessionId: string;
  turnId: string;
  phase: AcpCompactionPhase | "abandoned";
  operationId: string;
  eventId: string | null;
  details: Record<string, unknown>;
  trigger: "auto" | "manual" | null;
  reason: string | null;
}>;

/**
 * The model calls that messages taken into a prompt brought after a finished answer, each once, and whether the prompt
 * has called a tool. An agent's own turn total can leave such calls out (autobyteus-925).
 */
export type AcpCallsAfterAnswer = Readonly<{ count: number; toolCalled: boolean }>;

export type AcpSessionEffectContext = Readonly<{
  sessionId: string;
  turnId: string | null;
  /** One-based ordinal the next usage effect of this turn would take. */
  callOrdinal: number;
  /** This session has already reported per-call token counts. */
  hasCallUsage: boolean;
  model: string;
  /** Of the running prompt; none once it has ended. */
  callsAfterAnswer: AcpCallsAfterAnswer;
}>;

/** Only the profile reads agent-specific fields from a new, loaded or resumed session. */
export type AcpSessionOpenAnswer = Readonly<{
  configOptions?: readonly SessionConfigOption[] | null;
  [agentField: string]: unknown;
}>;

/** The run's model and reasoning effort, as the session applies them through config options. */
export type AcpConfigSelection = Readonly<{ model: string | null; reasoningEffort: string | null }>;

/** One `session/set_config_option` to send. */
export type AcpConfigOptionValue = Readonly<{ configId: string; value: string }>;

/**
 * Per-agent session concerns. Hooks are pure: the shared session owns ordinals, replay
 * suppression, event emission and when effects apply.
 */
export interface AcpAgentSessionProfile {
  /** Sent with every open, including load and resume. */
  sessionMeta(input: Readonly<{ composedPrompt: string; autoExecuteTools: boolean }>): Record<string, unknown> | undefined;
  mcpServers(descriptor: AgentToolMcpDescriptor): McpServer[];
  /** Time to read the tool list after configuration; null when the agent reads it during open. */
  readonly toolListReadTimeoutMs: number | null;
  projectToolCall(snapshot: AcpToolCallSnapshot): AcpToolCallProjection;
  /**
   * The agent does not report that a tool call has started (ACP `in_progress`): a call it announced starts right away
   * when nobody has to approve it.
   */
  readonly omitsToolCallStart?: true;
  isCompactCommand?(text: string): boolean;
  /**
   * How the agent takes a message into a running turn, decided by its `initialize` answer; null or absent: such a
   * message waits for the turn's end.
   */
  runningTurnMessages?(initialized: InitializeResponse): AcpRunningTurnMessages | null;
  interpretSessionUpdate?(notification: SessionNotification): AcpSessionEffect[];
  interpretExtNotification(
    method: string,
    params: Record<string, unknown>,
    context: AcpSessionEffectContext,
  ): AcpSessionEffect[];
  /** The config options that select the run's model and effort among the session's offered options (in order). */
  configSelection(selection: AcpConfigSelection, opened: AcpSessionOpenAnswer): AcpConfigOptionValue[];
  /** Effects of one provider call of the run; agents whose calls go through no provider relay have none. */
  interpretProviderCall?(observation: ProviderCallObservation, context: AcpSessionEffectContext): AcpSessionEffect[];
  /** Runtime identity of compaction statuses; profiles without it produce no compaction events. */
  buildCompactionStatusPayload?(input: AcpCompactionStatusInput): Record<string, unknown>;
  /**
   * Whether a failed `session/load` or `session/resume` of `sessionId` is the agent's own answer that the session does not
   * exist (a lost runtime session, autobyteus-599), by its exact JSON-RPC shape. Any other failure is false.
   */
  isMissingSession(error: unknown, sessionId: string): boolean;
  /**
   * The agent's own answer, while the run starts, that it is not signed in, as the start error the user reads
   * (autobyteus-22 S-B3); `null` for any other failure. Agents that sign in with an API key have none.
   */
  notSignedInStartError?(error: unknown): RuntimeNotSignedInStartError | null;
}
