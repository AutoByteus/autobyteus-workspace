/**
 * The demo's stored conversation as history frames (autobyteus-688 C-1, C-2), as the node's `historyFrames` gives a
 * stored window: each turn opened and closed, an input's row right after its turn's start, then its output. The demo
 * stores no turns, so a new turn begins at each input that follows output.
 */
import { DEMO_USAGE_LIMIT } from './content/runs';

type Frame = { type: string; payload: Record<string, unknown> };

/** One stored row of the demo's conversation, in the shape its content is written in. */
export interface DemoStoredEntry {
  kind: string;
  role?: string | null;
  content?: string | null;
  invocationId?: string | null;
  toolName?: string | null;
  toolArgs?: Record<string, unknown> | null;
  toolResult?: unknown | null;
  toolError?: string | null;
  media?: Record<string, string[]> | null;
  fileAttachments?: ReadonlyArray<{ uri: string; fileType: string; fileName: string | null }>;
  messageId?: string;
  dedupeKey?: string;
  senderId?: string | null;
  senderAgentRunId?: string | null;
  senderAddress?: string | null;
  /** The platform text the agent read in front of this row's input (autobyteus-83 REQ-011). */
  preface?: string;
  ts?: number | null;
}

const at = (ts: number | null | undefined): string => new Date((ts ?? 0) * 1000).toISOString();
const FAILED_ON = { runtime_kind: DEMO_USAGE_LIMIT.runtimeKind, llm_model_identifier: DEMO_USAGE_LIMIT.llmModelIdentifier } as const;
const isInput = (entry: DemoStoredEntry): boolean =>
  (entry.kind === 'message' && entry.role === 'user') || entry.kind === 'inter_agent_message' || entry.kind === 'system_task_notification';

export const demoHistoryFrames = (runId: string, entries: readonly DemoStoredEntry[]): Frame[] => {
  const frames: Frame[] = [];
  let turn: string | null = null;
  let turns = 0;
  let output = false;
  let lastAt = at(null);
  const close = () => {
    if (turn) frames.push({ type: 'TURN_COMPLETED', payload: { turn_id: turn, reason: null, occurred_at: lastAt } });
    turn = null;
  };
  entries.forEach((entry, index) => {
    const occurredAt = at(entry.ts);
    lastAt = occurredAt;
    if (!turn || (isInput(entry) && output)) {
      close();
      turns += 1;
      turn = `${runId}-stored-turn-${turns}`;
      output = false;
      frames.push({ type: 'TURN_STARTED', payload: { turn_id: turn, occurred_at: occurredAt } });
    }
    const id = `${runId}-stored-${index}`;
    const segment = (segmentType: string, content: string) => {
      frames.push({ type: 'SEGMENT_START', payload: { id, turn_id: turn, segment_type: segmentType, metadata: null, occurred_at: occurredAt } });
      frames.push({ type: 'SEGMENT_CONTENT', payload: { id, turn_id: turn, segment_type: segmentType, delta: content, occurred_at: occurredAt } });
      frames.push({ type: 'SEGMENT_END', payload: { id, turn_id: turn, metadata: null, interrupted: false, reason: null, failed: false, error: null } });
    };
    if (entry.kind === 'message' && entry.role === 'user') {
      frames.push({ type: 'USER_MESSAGE', payload: {
        turn_id: turn, message_id: entry.messageId ?? id, dedupe_key: entry.dedupeKey ?? null, content: entry.content ?? '',
        context_file_paths: (entry.fileAttachments ?? []).map((file: { uri: string; fileType: string; fileName?: string | null }) => ({ uri: file.uri, file_type: file.fileType, file_name: file.fileName ?? null })),
        image_urls: [], sender_peer_node: null, ...(entry.preface ? { preface: entry.preface } : {}), occurred_at: occurredAt,
      } });
    } else if (entry.kind === 'inter_agent_message') {
      frames.push({ type: 'INTER_AGENT_MESSAGE', payload: {
        turn_id: turn, message_id: entry.messageId ?? id, sender_agent_id: entry.senderAgentRunId ?? entry.senderId ?? '',
        sender_agent_name: entry.senderAddress ?? null, recipient_role_name: '', content: entry.content ?? '',
        message_type: 'agent_message', reference_files: [], ...(entry.preface ? { preface: entry.preface } : {}), occurred_at: occurredAt,
      } });
    } else if (entry.kind === 'system_task_notification') {
      frames.push({ type: 'SYSTEM_TASK_NOTIFICATION', payload: {
        sender_id: entry.senderId ?? 'system', content: entry.content ?? '', message_id: entry.messageId ?? null, turn_id: turn,
        ...(entry.preface ? { preface: entry.preface } : {}), occurred_at: occurredAt,
      } });
    } else if (entry.kind === 'turn_failure') {
      // The failure, then the error that ends the turn: the node's order (autobyteus-83 DS-002).
      output = true;
      frames.push({ type: 'TURN_FAILED', payload: { turn_id: turn, code: 'CODEX_USAGE_LIMIT', message: entry.content ?? '', error_kind: 'usage_limit', ...FAILED_ON, occurred_at: occurredAt } });
      frames.push({ type: 'ERROR', payload: { code: 'CODEX_USAGE_LIMIT', message: entry.content ?? '', error_scope: 'turn', error_effect: 'terminal', turn_id: turn, occurred_at: occurredAt } });
    } else if (entry.kind === 'message' && entry.content) {
      output = true;
      segment('text', entry.content);
    } else if (entry.kind === 'reasoning' && entry.content) {
      output = true;
      segment('reasoning', entry.content);
    } else if (entry.kind === 'tool_call' && entry.invocationId) {
      output = true;
      const base = { invocation_id: entry.invocationId, tool_name: entry.toolName ?? 'tool', turn_id: turn, arguments: entry.toolArgs ?? {} };
      frames.push({ type: 'TOOL_EXECUTION_STARTED', payload: { ...base, occurred_at: occurredAt } });
      frames.push(entry.toolError
        ? { type: 'TOOL_EXECUTION_FAILED', payload: { ...base, error: entry.toolError, occurred_at: occurredAt } }
        : { type: 'TOOL_EXECUTION_SUCCEEDED', payload: { ...base, result: entry.toolResult ?? null, occurred_at: occurredAt } });
    }
  });
  close();
  return frames;
};
