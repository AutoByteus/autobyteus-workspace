import type { HistoricalReplayEvent } from "../../src/run-history/projection/historical-replay-event-types.js";
import { historyFrames } from "../../src/services/agent-streaming/history-frames.js";
import type { RunHistoryProvider } from "../../src/run-history/projection/run-projection-types.js";

/**
 * autobyteus-688 DEC-014: the one read of stored history is frames (`agentRunHistoryPage`, the agent stream snapshot).
 * Suites that check what a run stored assert on entries; this turns frames into them, one entry per stored row, in order:
 *
 * - `message`, role `user`: the input's row (`messageId`, `dedupeKey`, `fileAttachments`, `peerOwnerNode`, `preface`, `turnId`);
 * - `inter_agent_message`, role `user`: an agent's message (`senderAgentRunId`, `messageId`, `preface`);
 * - `message`, role `assistant`: the agent's text (`turnId`, `media` when the row carried media);
 * - `reasoning`: the agent's reasoning (`turnId`);
 * - `tool_call`: a tool call with its outcome (`invocationId`, `toolName`, `toolArgs`, `toolResult`, `toolError`,
 *   `toolStatus`: `executing` when no outcome was stored, `success`, `error`, `denied`, `interrupted`);
 * - `system_task_notification`: a notice (`senderId`, `messageId`, `preface`).
 *
 * Turn, compaction, instruction and log frames are not rows of the conversation and give no entry.
 */
export type HistoryEntry = Readonly<Record<string, any>> & { kind: string; role: string | null; content: string | null };
export type HistoryFrame = Readonly<{ type: string; payload: Record<string, any> }>;

const TOOL_OUTCOMES: Record<string, { status: string; field: "result" | "error" | "reason" }> = {
  TOOL_EXECUTION_SUCCEEDED: { status: "success", field: "result" },
  TOOL_EXECUTION_FAILED: { status: "error", field: "error" },
  TOOL_DENIED: { status: "denied", field: "reason" },
  TOOL_EXECUTION_INTERRUPTED: { status: "interrupted", field: "reason" },
};

export const historyEntriesOfFrames = (frames: readonly HistoryFrame[]): HistoryEntry[] => {
  const entries: Record<string, any>[] = [];
  const segments = new Map<string, Record<string, any>>();
  const tools = new Map<string, Record<string, any>>();
  for (const { type, payload } of frames) {
    if (type === "USER_MESSAGE") {
      entries.push({ kind: "message", role: "user", content: payload.content, messageId: payload.message_id,
        ...(payload.turn_id ? { turnId: payload.turn_id } : {}),
        ...(payload.dedupe_key ? { dedupeKey: payload.dedupe_key } : {}),
        ...(payload.context_file_paths?.length ? { fileAttachments: payload.context_file_paths.map((file: Record<string, any>) =>
          ({ uri: file.uri, fileType: file.file_type, fileName: file.file_name ?? null })) } : {}),
        ...(payload.sender_peer_node ? { peerOwnerNode: payload.sender_peer_node } : {}),
        ...(payload.preface ? { preface: payload.preface } : {}) });
    } else if (type === "INTER_AGENT_MESSAGE") {
      entries.push({ kind: "inter_agent_message", role: "user", content: payload.content, senderAgentRunId: payload.sender_agent_id,
        ...(payload.message_id ? { messageId: payload.message_id } : {}),
        ...(payload.preface ? { preface: payload.preface } : {}) });
    } else if (type === "SEGMENT_START") {
      // A stored row's media (`images`, `audio`, `video`) is a media segment after its text (`<row id>:<type>`).
      const mediaKey = payload.metadata?.media_type === "image" ? "images" : payload.metadata?.media_type;
      const media = payload.segment_type === "media" ? { [mediaKey]: payload.metadata?.urls ?? [] } : null;
      const owner = media ? segments.get(String(payload.id).slice(0, String(payload.id).lastIndexOf(":"))) : null;
      if (owner) { owner.media = { ...(owner.media ?? {}), ...media }; continue; }
      const entry = { kind: payload.segment_type === "reasoning" ? "reasoning" : "message",
        role: payload.segment_type === "reasoning" ? null : "assistant", content: media ? null : "",
        ...(payload.turn_id ? { turnId: payload.turn_id } : {}), ...(media ? { media } : {}) };
      segments.set(String(payload.id), entry);
      entries.push(entry);
    } else if (type === "SEGMENT_CONTENT") {
      const entry = segments.get(String(payload.id));
      if (entry) entry.content = `${entry.content ?? ""}${payload.delta ?? ""}`;
    } else if (type === "TOOL_EXECUTION_STARTED") {
      const entry = { kind: "tool_call", role: null, content: null, invocationId: payload.invocation_id, toolName: payload.tool_name,
        toolArgs: payload.arguments ?? null, toolResult: null, toolError: null, toolStatus: "executing",
        ...(payload.turn_id ? { turnId: payload.turn_id } : {}) };
      tools.set(String(payload.invocation_id), entry);
      entries.push(entry);
    } else if (TOOL_OUTCOMES[type]) {
      const entry = tools.get(String(payload.invocation_id));
      const outcome = TOOL_OUTCOMES[type]!;
      if (!entry) continue;
      entry.toolStatus = outcome.status;
      // An outcome frame carries the stored result of every outcome that stored one (F-API-4: failed, denied and
      // interrupted ones too), and the error or reason of a call that did not succeed.
      entry.toolResult = payload.result ?? null;
      if (outcome.field !== "result") entry.toolError = payload[outcome.field] ?? null;
    } else if (type === "SYSTEM_TASK_NOTIFICATION") {
      entries.push({ kind: "system_task_notification", role: null, content: payload.content, senderId: payload.sender_id,
        ...(payload.message_id ? { messageId: payload.message_id } : {}),
        ...(payload.preface ? { preface: payload.preface } : {}) });
    }
  }
  return entries as HistoryEntry[];
};

/** A stored replay's entries, through the node's history frames (the same frames a view folds). */
export const historyEntries = (runId: string, replay: readonly HistoricalReplayEvent[]): HistoryEntry[] =>
  historyEntriesOfFrames(historyFrames(runId, replay).map((frame) => frame.toJSON() as unknown as HistoryFrame));

/** A run's stored window (C-5) as entries, read by its history provider as its snapshot reads it. */
export const windowEntries = async (
  provider: RunHistoryProvider,
  input: Omit<Parameters<RunHistoryProvider["readHistory"]>[0], "subject" | "page">,
): Promise<HistoryEntry[]> => {
  const read = await provider.readHistory({ ...input, subject: { agentRunId: input.source.runId, root: null } });
  return historyEntries(input.source.runId, read.replay);
};

/** The run's Team or Org, when it is one of its members (the history read's `root`). */
export type HistoryRoot = Readonly<{ kind: "agent_team" | "agent_org"; runId: string }> | null;
type Gql = (query: string, variables?: Record<string, unknown>) => Promise<Record<string, any>>;

/** The one read of a run's stored history (autobyteus-688 C-4, DEC-014): `agentRunHistoryPage` with no cursor is its window. */
export const HISTORY_WINDOW_QUERY = `query($agentRunId: String!, $root: AgentRunHistoryRoot) {
  agentRunHistoryPage(agentRunId: $agentRunId, root: $root) { frames earlier }
}`;

/** A run's stored window, read over GraphQL as a view reads it, as entries (an e2e suite's stored-conversation read). */
export const storedWindowEntries = async (gql: Gql, agentRunId: string, root: HistoryRoot = null): Promise<HistoryEntry[]> =>
  historyEntriesOfFrames(((await gql(HISTORY_WINDOW_QUERY, { agentRunId, root })).agentRunHistoryPage?.frames ?? []) as HistoryFrame[]);

/**
 * The compactions a view keeps from history frames: one per operation (its `compaction_operation_id`, else its provider
 * event, else its boundary), at its latest phase, in first-seen order, as a view's Activity folds them.
 */
export const historyCompactions = (frames: readonly HistoryFrame[]): Array<Record<string, any>> => {
  const byOperation = new Map<string, Record<string, any>>();
  for (const { type, payload } of frames) {
    if (type !== "COMPACTION_STATUS") continue;
    const key = String(payload.compaction_operation_id ?? payload.provider_event_id ?? payload.boundary_key ?? byOperation.size);
    byOperation.set(key, { kind: "compaction", phase: payload.phase, compactionOperationId: payload.compaction_operation_id ?? null,
      providerEventId: payload.provider_event_id ?? null, providerSessionId: payload.provider_session_id ?? null,
      boundaryKey: payload.boundary_key ?? null, trigger: payload.trigger ?? null, turnId: payload.turn_id ?? null });
  }
  return [...byOperation.values()];
};

/** A view's Activity from history frames: each tool call at its outcome (`kind: "tool"`), then each compaction. */
export const historyActivities = (frames: readonly HistoryFrame[]): Array<Record<string, any>> => [
  ...historyEntriesOfFrames(frames).filter((entry) => entry.kind === "tool_call").map((entry) => ({ kind: "tool",
    invocationId: entry.invocationId, toolName: entry.toolName, status: entry.toolStatus, arguments: entry.toolArgs,
    result: entry.toolResult, error: entry.toolError })),
  ...historyCompactions(frames),
];

/** History frames as a reopened view shows them: its `conversation` entries and its `activities`. */
export const historyViewOfFrames = (frames: readonly HistoryFrame[]) =>
  ({ frames, conversation: historyEntriesOfFrames(frames), activities: historyActivities(frames) });

/** A stored replay as a reopened view shows it. */
export const historyView = (runId: string, replay: readonly HistoricalReplayEvent[]) =>
  historyViewOfFrames(historyFrames(runId, replay).map((frame) => frame.toJSON() as unknown as HistoryFrame));
