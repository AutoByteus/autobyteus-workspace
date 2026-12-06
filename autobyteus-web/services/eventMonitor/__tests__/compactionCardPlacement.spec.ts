import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { applyAgentStreamSnapshot } from '~/services/agentStreaming/agentStreamSnapshotApplication';
import { handleCompactionStatus } from '~/services/agentStreaming/handlers/agentStatusHandler';
import { handleSegmentContent, handleSegmentEnd, handleSegmentStart } from '~/services/agentStreaming/handlers/segmentHandler';
import { parseServerMessage } from '~/services/agentStreaming/protocol/messageParser';
import { buildRecentEventMonitorPresentation } from '~/services/eventMonitor/recentEventMonitorWindow';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { foldHistory, historyFrame, type HistoryFrame } from '~/test-support/historyFrames';
import type { AgentContext } from '~/types/agent/AgentContext';

/**
 * autobyteus-60: a compaction card is shown where the compaction happened, between the agent's output before it and
 * after it, live and after a reload (a first open or a reconnect of an open view). A runtime that keeps its turn id
 * across a compaction (Claude, Grok, DeepSeek Harness, Antigravity) is the case that matters: the rest of the turn
 * must not continue the block the compaction ended. Rows are read through the production presentation builder.
 */
const RUN = 'run-1';
const TURN = 'turn-T';
const iso = (seconds: number) => new Date(seconds * 1000).toISOString();

type ClaudeSurface = 'claude.status_compacting' | 'claude.compact_boundary';

/** A live Claude compaction event (the node's claude-compaction-status-payload): both events carry the operation id. */
const claudeCompaction = (operationId: string, surface: ClaudeSurface, seconds: number) => ({
  kind: 'provider_compaction_boundary', provider: 'claude', source_surface: surface,
  boundary_key: `claude:sess-1:${surface}:${operationId}:${TURN}`, provider_session_id: 'sess-1', provider_event_id: operationId,
  turn_id: TURN, status: surface === 'claude.status_compacting' ? 'compacting' : 'compacted',
  rotation_eligible: surface === 'claude.compact_boundary', occurred_at: iso(seconds),
});

const compactLive = (context: AgentContext, operationId: string, seconds: number) => {
  handleCompactionStatus(claudeCompaction(operationId, 'claude.status_compacting', seconds), context);
  handleCompactionStatus(claudeCompaction(operationId, 'claude.compact_boundary', seconds + 0.5), context);
};

/**
 * The same compaction as the node's history frames give it: one stored trace per boundary key, so two frames, each with
 * the live operation id as `provider_event_id`.
 */
const storedCompaction = (operationId: string, seconds: number): HistoryFrame[] => [
  { type: 'COMPACTION_STATUS', payload: { ...claudeCompaction(operationId, 'claude.status_compacting', seconds),
    phase: 'started', status: 'started' } },
  { type: 'COMPACTION_STATUS', payload: { ...claudeCompaction(operationId, 'claude.compact_boundary', seconds + 0.5),
    phase: 'completed' } },
];

const writeLive = (context: AgentContext, id: string, content: string, seconds: number, turnId = TURN) => {
  const segment = { id, turn_id: turnId, segment_type: 'text' as const, occurred_at: iso(seconds) };
  handleSegmentStart(segment, context);
  handleSegmentContent({ ...segment, delta: content }, context);
  handleSegmentEnd({ id, turn_id: turnId }, context);
};

const stored = (id: string, content: string, seconds: number) => historyFrame.segment({ turnId: TURN, id, content, ts: seconds });

const OPENING: HistoryFrame[] = [
  historyFrame.turnStarted(TURN, 1),
  historyFrame.user({ turnId: TURN, messageId: 'u1', content: 'Do the work.', ts: 1 }),
];
const USER = 'USER:Do the work.';

/** A view that has the user's message and takes the rest of the turn live. */
const liveView = () => foldHistory(RUN, OPENING);

/** The rows the conversation shows, in order. */
const rows = (context: AgentContext): string[] =>
  buildRecentEventMonitorPresentation(context.conversation, useAgentActivityStore().getCompactionActivities(RUN)).map((item) => {
    if (item.kind === 'compaction') return `CARD(${item.activity.phase})`;
    if (item.kind === 'notice') return 'NOTICE';
    if (item.message.type === 'user') return `USER:${item.message.text}`;
    return `AGENT:[${item.message.segments.map((segment) => (segment as { content: string }).content).join(' | ')}]`;
  });

beforeEach(() => setActivePinia(createPinia()));

describe('the compaction card while a run is watched live', () => {
  it('sits between the output before and after a compaction of the same turn', () => {
    const context = liveView();
    writeLive(context, 's1', 'before', 2);
    compactLive(context, 'op-1', 3);
    writeLive(context, 's2', 'after', 4);

    expect(rows(context)).toEqual([USER, 'AGENT:[before]', 'CARD(completed)', 'AGENT:[after]']);
  });

  it('keeps each of two compactions of one turn in its place', () => {
    const context = liveView();
    writeLive(context, 's1', 'part 1', 2);
    compactLive(context, 'op-1', 3);
    writeLive(context, 's2', 'part 2', 4);
    compactLive(context, 'op-2', 5);
    writeLive(context, 's3', 'part 3', 6);

    expect(rows(context)).toEqual([
      USER, 'AGENT:[part 1]', 'CARD(completed)', 'AGENT:[part 2]', 'CARD(completed)', 'AGENT:[part 3]',
    ]);
  });

  it('sits between the two parts when the runtime continues in a new turn (Codex)', () => {
    const context = liveView();
    writeLive(context, 's1', 'before', 2, 'turn-1');
    handleCompactionStatus({ occurred_at: iso(3), phase: 'started', provider: 'codex', compaction_operation_id: 'op-x',
      requested_turn_id: 'turn-1', execution_turn_id: 'turn-2' }, context);
    writeLive(context, 's2', 'after', 4, 'turn-2');

    expect(rows(context)).toEqual([USER, 'AGENT:[before]', 'CARD(started)', 'AGENT:[after]']);
  });
});

describe('the compaction card in a run opened from its history', () => {
  const COMPACTED_TURN: HistoryFrame[] = [
    ...OPENING, ...stored('s1', 'before', 2), ...storedCompaction('op-1', 3), ...stored('s2', 'after', 4),
    historyFrame.turnCompleted(TURN, 4),
  ];

  it('sits where the stored compaction happened', () => {
    const context = foldHistory(RUN, COMPACTED_TURN);

    expect(rows(context)).toEqual([USER, 'AGENT:[before]', 'CARD(completed)', 'AGENT:[after]']);
  });

  it('keeps its place when the opened turn writes on: the live output joins the block after the card', () => {
    const context = foldHistory(RUN, COMPACTED_TURN);
    writeLive(context, 's3', 'live', 5);

    expect(rows(context)).toEqual([USER, 'AGENT:[before]', 'CARD(completed)', 'AGENT:[after | live]']);
  });

  it('sits after the loaded output when the opened turn compacts live', () => {
    // The history of a running turn ends the turn (the node's synthetic end), so the loaded block is already complete.
    const context = foldHistory(RUN, [...OPENING, ...stored('s1', 'before', 2), historyFrame.turnCompleted(TURN, 2)]);
    compactLive(context, 'op-1', 3);
    writeLive(context, 's2', 'live after', 4);

    expect(rows(context)).toEqual([USER, 'AGENT:[before]', 'CARD(completed)', 'AGENT:[live after]']);
  });

  it('stays in place when a live view that saw the compaction reconnects and its snapshot replaces the view', () => {
    const context = liveView();
    writeLive(context, 's1', 'before', 2);
    compactLive(context, 'op-1', 3);
    writeLive(context, 's2', 'after', 4);

    applyAgentStreamSnapshot(RUN, context,
      { frames: COMPACTED_TURN.map((frame) => parseServerMessage(JSON.stringify(frame))), earlier: null, input_state: null,
        base_sequence: 0, live_sequence_id: null },
      // A peer node's run reads no file changes, so the snapshot's one request is left out of this spec.
      { kind: 'peerRun', nodeId: 'node-2', runId: RUN, agentRunId: RUN });
    writeLive(context, 's3', 'live after reconnect', 5);

    expect(rows(context)).toEqual([USER, 'AGENT:[before]', 'CARD(completed)', 'AGENT:[after | live after reconnect]']);
  });
});
