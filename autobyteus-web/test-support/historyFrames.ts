import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import type { AgentRunConfig } from '~/types/agent/AgentRunConfig';
import type { Conversation } from '~/types/conversation';
import { foldAgentFrames } from '~/services/agentStreaming/agentStreamMessageProjector';
import { parseServerMessage } from '~/services/agentStreaming/protocol/messageParser';

/**
 * A stored run's history frames, for specs of a reopened view (autobyteus-688 C-1, DEC-014): the frames the node's
 * `historyFrames` gives for stored rows (a snapshot's window, or an earlier page), in the shape the stream's parser
 * accepts. `foldHistory` folds them into a fresh view as the snapshot does.
 */
export type HistoryFrame = { type: string; payload: Record<string, unknown> };

const AT = '2026-11-23T16:55:09.000Z';
const at = (seconds?: number): string => (seconds ? new Date(seconds * 1000).toISOString() : AT);

export const historyFrame = {
  turnStarted: (turnId: string, ts?: number): HistoryFrame => ({ type: 'TURN_STARTED', payload: { turn_id: turnId, occurred_at: at(ts) } }),
  turnCompleted: (turnId: string, ts?: number): HistoryFrame =>
    ({ type: 'TURN_COMPLETED', payload: { turn_id: turnId, reason: null, occurred_at: at(ts) } }),
  user: (input: {
    turnId?: string | null; messageId: string; content: string; dedupeKey?: string | null; ts?: number;
    files?: Array<{ uri: string; fileType: string; fileName?: string | null }>; senderPeerNode?: string | null; preface?: string;
  }): HistoryFrame => ({ type: 'USER_MESSAGE', payload: {
    turn_id: input.turnId ?? null, message_id: input.messageId, dedupe_key: input.dedupeKey ?? null, content: input.content,
    context_file_paths: (input.files ?? []).map((file) => ({ uri: file.uri, file_type: file.fileType, file_name: file.fileName ?? null })),
    image_urls: [], sender_peer_node: input.senderPeerNode ?? null, ...(input.preface ? { preface: input.preface } : {}), occurred_at: at(input.ts),
  } }),
  interAgent: (input: { turnId?: string | null; messageId: string; senderAgentId: string; content: string; ts?: number; preface?: string }): HistoryFrame =>
    ({ type: 'INTER_AGENT_MESSAGE', payload: {
      turn_id: input.turnId ?? null, message_id: input.messageId, sender_agent_id: input.senderAgentId, sender_agent_name: null,
      recipient_role_name: '', content: input.content, message_type: 'agent_message', reference_files: [],
      ...(input.preface ? { preface: input.preface } : {}), occurred_at: at(input.ts),
    } }),
  notice: (input: { turnId?: string | null; messageId: string; senderId: string; content: string; ts?: number; preface?: string }): HistoryFrame =>
    ({ type: 'SYSTEM_TASK_NOTIFICATION', payload: {
      sender_id: input.senderId, content: input.content, message_id: input.messageId, turn_id: input.turnId ?? null,
      ...(input.preface ? { preface: input.preface } : {}), occurred_at: at(input.ts),
    } }),
  /** A turn that ended with an error and without an answer (autobyteus-83): the failure frame, before the error that ends the turn. */
  turnFailed: (input: { turnId: string; code?: string; message?: string; errorKind?: 'usage_limit' | null; runtimeKind?: string; model?: string; ts?: number }): HistoryFrame => ({
    type: 'TURN_FAILED', payload: {
      turn_id: input.turnId, code: input.code ?? 'CODEX_USAGE_LIMIT', message: input.message ?? 'You have hit your usage limit.',
      error_kind: input.errorKind === undefined ? 'usage_limit' : input.errorKind, runtime_kind: input.runtimeKind ?? 'codex_app_server',
      llm_model_identifier: input.model ?? 'gpt-5.5', occurred_at: at(input.ts),
    } }),
  /** Claude's provider compaction boundary: the block of the turn so far ends here, and the rest of the turn opens a new block. */
  providerCompaction: (input: { turnId: string; ts?: number }): HistoryFrame => ({
    type: 'COMPACTION_STATUS', payload: {
      kind: 'provider_compaction_boundary', provider: 'claude', status: 'compacting', turn_id: input.turnId,
      source_surface: 'claude.status_compacting', boundary_key: `boundary-${input.turnId}`, provider_event_id: `operation-${input.turnId}`, occurred_at: at(input.ts),
    } }),
  /** An error frame: a turn's diagnostic or terminal error, or the runtime's. */
  error: (input: { code?: string; message?: string; scope: 'turn' | 'runtime' | null; effect: 'diagnostic' | 'terminal' | null; turnId?: string | null; ts?: number }): HistoryFrame => ({
    type: 'ERROR', payload: {
      code: input.code ?? 'CODEX_USAGE_LIMIT', message: input.message ?? 'You have hit your usage limit.', error_scope: input.scope,
      error_effect: input.effect, turn_id: input.turnId ?? null, occurred_at: at(input.ts),
    } }),
  /** One of the agent's stored rows: its text or reasoning, opened, written and closed. */
  segment: (input: { turnId: string; id: string; content: string; type?: 'text' | 'reasoning'; ts?: number }): HistoryFrame[] => {
    const segmentType = input.type ?? 'text';
    return [
      { type: 'SEGMENT_START', payload: { id: input.id, turn_id: input.turnId, segment_type: segmentType, metadata: null, occurred_at: at(input.ts) } },
      { type: 'SEGMENT_CONTENT', payload: { id: input.id, turn_id: input.turnId, segment_type: segmentType, delta: input.content, occurred_at: at(input.ts) } },
      { type: 'SEGMENT_END', payload: { id: input.id, turn_id: input.turnId, metadata: null, interrupted: false, reason: null, failed: false, error: null } },
    ];
  },
  /** A stored tool call with its outcome. */
  tool: (input: { turnId: string; invocationId: string; toolName: string; arguments?: Record<string, unknown>; result?: unknown; ts?: number }): HistoryFrame[] => {
    const base = { invocation_id: input.invocationId, tool_name: input.toolName, turn_id: input.turnId, arguments: input.arguments ?? {} };
    return [
      { type: 'TOOL_EXECUTION_STARTED', payload: { ...base, occurred_at: at(input.ts) } },
      { type: 'TOOL_EXECUTION_SUCCEEDED', payload: { ...base, result: input.result ?? null, occurred_at: at(input.ts) } },
    ];
  },
};

const CONFIG = { agentDefinitionId: 'agent-1', agentDefinitionName: 'Agent', llmModelIdentifier: 'model' } as unknown as AgentRunConfig;

/** A fresh view of `runId` with `frames` folded in, each through the stream's strict parser, as a snapshot is. */
export const foldHistory = (runId: string, frames: readonly HistoryFrame[], config: AgentRunConfig = CONFIG): AgentContext => {
  const conversation: Conversation = { id: runId, messages: [], createdAt: AT, updatedAt: AT };
  const context = new AgentContext(config, new AgentRunState(runId, conversation));
  foldAgentFrames(context, frames.map((frame) => parseServerMessage(JSON.stringify(frame))));
  return context;
};

/** The conversation a reopened view of `runId` shows for `frames`. */
export const reloadedConversation = (runId: string, frames: readonly HistoryFrame[]): Conversation =>
  foldHistory(runId, frames).state.conversation;
