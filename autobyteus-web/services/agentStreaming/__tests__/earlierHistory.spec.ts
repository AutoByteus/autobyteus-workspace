import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick, reactive } from 'vue';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { AIMessage, Conversation } from '~/types/conversation';
import type { AgentRunReadSubject } from '~/types/agent/agentRunReadSubject';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { commitRecentEventMonitorEffect } from '~/services/eventMonitor/recentEventMonitorMutationCoordinator';
import { applyAgentStreamSnapshot } from '../agentStreamSnapshotApplication';
import { parseServerMessage } from '../protocol/messageParser';
import { foldAgentFrames } from '../agentStreamMessageProjector';
import { HISTORY_WINDOW_ROWS, firstShownTurnId, trimToHistoryWindow } from '../historyWindow';
import { useEarlierHistory, type FetchEarlierHistoryPage } from '../earlierHistory';
import { foldHistory, historyFrame, type HistoryFrame } from '~/test-support/historyFrames';

vi.mock('~/services/runHydration/runFileChangeHydrationService', () => ({
  fetchRunFileChanges: vi.fn(async () => []),
  hydrateRunFileChanges: vi.fn(),
}));

/**
 * autobyteus-688 C-4, C-5, DEC-006, DEC-015: a view holds its newest whole turns (its window) and scrolls up into the
 * whole turns before its first shown turn, put into the one conversation.
 */
const RUN = 'run-1';
const SUBJECT: AgentRunReadSubject = { kind: 'run', runId: RUN };

/** Turn `n` as stored: the person's input, then the agent's `rows - 1` text rows and one tool call. */
const turn = (n: number, rows = 4): HistoryFrame[] => [
  historyFrame.turnStarted(`t${n}`, n),
  historyFrame.user({ turnId: `t${n}`, messageId: `u${n}`, content: `input ${n}`, ts: n }),
  ...Array.from({ length: rows - 2 }, (_, index) => historyFrame.segment({ turnId: `t${n}`, id: `t${n}-s${index}`, content: `row ${n}.${index}`, ts: n })).flat(),
  ...historyFrame.tool({ turnId: `t${n}`, invocationId: `t${n}-call`, toolName: 'read_file', arguments: { path: `/f${n}` }, ts: n }),
  historyFrame.turnCompleted(`t${n}`, n),
];
const turns = (from: number, to: number, rows = 4): HistoryFrame[] =>
  Array.from({ length: to - from + 1 }, (_, index) => turn(from + index, rows)).flat();
/** The turns a view shows, in order, once each (a turnless row as `-`). */
const shownTurns = (conversation: Conversation): string[] => conversation.messages
  .map((message) => message.turnId ?? '-').filter((turnId, index, all) => index === 0 || all[index - 1] !== turnId);
const rowsOf = (conversation: Conversation): number =>
  conversation.messages.reduce((sum, message) => sum + (message.type === 'user' ? 1 : Math.max(1, message.segments.length)), 0);
const live = (context: AgentContext, frames: HistoryFrame[]) => {
  foldAgentFrames(context, frames.map((frame) => parseServerMessage(JSON.stringify(frame))));
  commitRecentEventMonitorEffect(context, 'STRUCTURAL');
};
const snapshot = (context: AgentContext, frames: HistoryFrame[], earlier: string | null) => applyAgentStreamSnapshot(RUN, context,
  { frames: frames.map((frame) => parseServerMessage(JSON.stringify(frame))), earlier, input_state: null, base_sequence: 0, live_sequence_id: null } as never);

beforeEach(() => setActivePinia(createPinia()));

describe('the window (C-5)', () => {
  it('keeps the newest whole turns holding at least 100 rows; a turn is never split', () => {
    const context = foldHistory(RUN, turns(1, 40));
    expect(trimToHistoryWindow(context.state.conversation)).toBe(true);
    // 25 turns of 4 rows hold exactly 100.
    expect(shownTurns(context.state.conversation)).toEqual(Array.from({ length: 25 }, (_, index) => `t${16 + index}`));
    expect(rowsOf(context.state.conversation)).toBe(HISTORY_WINDOW_ROWS);
  });

  it('trims a block that holds several turns by its rows\' own turns', () => {
    // No turn end came between them: one block holds turn a's row and turn b's hundred.
    const context = foldHistory(RUN, [
      ...historyFrame.segment({ turnId: 'a', id: 'a-0', content: 'from a' }),
      ...Array.from({ length: 100 }, (_, index) => historyFrame.segment({ turnId: 'b', id: `b-${index}`, content: `from b ${index}` })).flat(),
    ]);
    expect(context.state.conversation.messages).toHaveLength(1);
    expect(trimToHistoryWindow(context.state.conversation)).toBe(true);
    expect(rowsOf(context.state.conversation)).toBe(100);
    expect(firstShownTurnId(context.state.conversation)).toBe('b');
  });

  // autobyteus-688 F-API-2: a runtime switch's marker is a notice of no turn, even when the next turn's output joins its block.
  it('counts a switch marker as its own unit, and a page never anchors at it', () => {
    const context = foldHistory(RUN, [
      historyFrame.notice({ messageId: 'marker-1', senderId: 'system.runtime_handover', content: 'Switched runtime.' }),
      ...Array.from({ length: 100 }, (_, index) => historyFrame.segment({ turnId: 'tb', id: `tb-${index}`, content: `tb ${index}` })).flat(),
    ]);
    expect(context.state.conversation.messages).toHaveLength(1);
    expect(firstShownTurnId(context.state.conversation)).toBe('tb');
    expect(trimToHistoryWindow(context.state.conversation)).toBe(true);
    expect(rowsOf(context.state.conversation)).toBe(100);
    const segments = (context.state.conversation.messages[0] as AIMessage).segments;
    expect(segments.some((segment) => segment.type === 'system_task_notification')).toBe(false);
  });

  // autobyteus-83: a failed turn's card is one row of its own turn, as the node counts its TURN_FAILED event.
  it('counts a failed turn\'s card in its own turn, even in a block that holds several turns', () => {
    const context = foldHistory(RUN, [
      ...historyFrame.segment({ turnId: 'a', id: 'a-0', content: 'from a' }),
      historyFrame.turnFailed({ turnId: 'a' }),
      ...Array.from({ length: 100 }, (_, index) => historyFrame.segment({ turnId: 'b', id: `b-${index}`, content: `from b ${index}` })).flat(),
    ]);
    expect(trimToHistoryWindow(context.state.conversation)).toBe(true);
    const kept = (context.state.conversation.messages as AIMessage[]).flatMap((message) => message.segments);
    expect(kept.some((segment) => segment.type === 'turn_failure')).toBe(false);
    expect(rowsOf(context.state.conversation)).toBe(100);
    expect(firstShownTurnId(context.state.conversation)).toBe('b');
  });

  it('counts a row with no turn as its own unit', () => {
    const context = foldHistory(RUN, [historyFrame.user({ messageId: 'loose', content: 'no turn' }), ...turns(1, 2)]);
    expect(trimToHistoryWindow(context.state.conversation)).toBe(false);
    expect(firstShownTurnId(context.state.conversation)).toBe('t1');
  });
});

describe('earlier pages (C-4, DEC-006, DEC-015)', () => {
  const setup = (fetchPage: FetchEarlierHistoryPage) => {
    // Reactive, as the contexts store holds a view.
    const context = reactive(foldHistory(RUN, [])) as AgentContext;
    snapshot(context, turns(16, 40), 'cursor-1');
    const earlier = useEarlierHistory({ context: () => context, subject: () => SUBJECT, fetchPage });
    return { context, earlier };
  };

  it('a page after a live trim has no gap: it reads before the view\'s first shown turn', async () => {
    const fetchPage = vi.fn<FetchEarlierHistoryPage>(async (_subject, _before, beforeTurnId) => {
      const first = Number(beforeTurnId.slice(1));
      return { frames: turns(first - 15, first - 1), earlier: 'cursor-2' };
    });
    const { context, earlier } = setup(fetchPage);
    // Live turns arrive and the view trims itself: its first shown turn moves past the snapshot's.
    live(context, turns(41, 43));
    expect(firstShownTurnId(context.state.conversation)).toBe('t19');

    await earlier.loadEarlier();
    expect(fetchPage).toHaveBeenCalledWith(SUBJECT, 'cursor-1', 't19');
    const shown = shownTurns(context.state.conversation);
    expect(shown).toEqual(Array.from({ length: 40 }, (_, index) => `t${4 + index}`));
    expect(context.state.historyCursor).toBe('cursor-2');
    expect(earlier.state.value).toBe('idle');
  });

  it('a repeated turnless first row is shown once', async () => {
    const loose = historyFrame.notice({ messageId: 'restart-1', senderId: 'system.restart_resume', content: 'The application restarted.' });
    const view = [loose, ...turns(30, 54)];
    const fetchPage = vi.fn<FetchEarlierHistoryPage>(async () => ({ frames: [...turns(28, 29), loose], earlier: null }));
    const context = foldHistory(RUN, []);
    snapshot(context, view, 'cursor-1');
    const earlier = useEarlierHistory({ context: () => context, subject: () => SUBJECT, fetchPage });
    expect(firstShownTurnId(context.state.conversation)).toBe('t30');

    await earlier.loadEarlier();
    const notices = context.state.conversation.messages.flatMap((message) => message.type === 'ai' ? message.segments : [])
      .filter((segment) => segment.type === 'system_task_notification');
    expect(notices).toHaveLength(1);
    expect(shownTurns(context.state.conversation).slice(0, 3)).toEqual(['t28', 't29', '-']);
    // The run's beginning is shown: nothing more to read.
    expect(context.state.historyBeginningShown).toBe(true);
    expect(earlier.canLoadEarlier.value).toBe(false);
  });

  it('keeps a loaded page while live rows arrive; the arrow returns the view to its window', async () => {
    const { context, earlier } = setup(async () => ({ frames: turns(1, 15), earlier: null }));
    await earlier.loadEarlier();
    expect(shownTurns(context.state.conversation)[0]).toBe('t1');
    expect(useAgentActivityStore().getActivities(RUN).length).toBeGreaterThan(25);

    live(context, turns(41, 42));
    expect(shownTurns(context.state.conversation)[0]).toBe('t1');
    expect(shownTurns(context.state.conversation).at(-1)).toBe('t42');

    earlier.backToLatest();
    expect(context.state.earlierPagesLoaded).toBe(false);
    expect(shownTurns(context.state.conversation)).toEqual(Array.from({ length: 25 }, (_, index) => `t${18 + index}`));
    expect(useAgentActivityStore().getActivities(RUN).length).toBeLessThanOrEqual(100);
    // The page reached the beginning; back at its window the view reads earlier again (the cursor has no position).
    expect(context.state.historyCursor).toBe('cursor-1');
    expect(earlier.canLoadEarlier.value).toBe(true);
  });

  it('an in-band snapshot gives the view its window only: its loaded pages go', async () => {
    const { context, earlier } = setup(async () => ({ frames: turns(1, 15), earlier: null }));
    await earlier.loadEarlier();
    expect(context.state.earlierPagesLoaded).toBe(true);

    snapshot(context, turns(20, 44), 'cursor-3');
    expect(context.state.earlierPagesLoaded).toBe(false);
    expect(shownTurns(context.state.conversation)).toEqual(Array.from({ length: 25 }, (_, index) => `t${20 + index}`));
    expect(context.state.historyCursor).toBe('cursor-3');
  });

  // C-4: the run's stored history changed since the view read it (a runtime switch, a compaction).
  it('an expired cursor makes the view take a new snapshot: its window and a fresh cursor', async () => {
    const fetchPage = vi.fn<FetchEarlierHistoryPage>(async () => {
      throw new Error('HISTORY_PAGE_EXPIRED: the run\'s stored history changed since this view was read.');
    });
    const context = reactive(foldHistory(RUN, [])) as AgentContext;
    snapshot(context, turns(16, 40), 'cursor-1');
    const renewSnapshot = vi.fn(() => true);
    const earlier = useEarlierHistory({ context: () => context, subject: () => SUBJECT, fetchPage, renewSnapshot });
    await earlier.loadEarlier();
    expect(renewSnapshot).toHaveBeenCalledWith(context);
    expect(earlier.state.value).toBe('renewing');
    expect(context.state.historyCursor).toBeNull();
    expect(earlier.canLoadEarlier.value).toBe(false);

    // The stream's new snapshot (after a switch the trace is a new generation: a new cursor).
    snapshot(context, turns(18, 42), 'cursor-after-switch');
    await nextTick();
    expect(earlier.state.value).toBe('idle');
    expect(earlier.canLoadEarlier.value).toBe(true);
  });

  it('a view with no stream to renew stays as it is, without earlier reads (reopening reads again)', async () => {
    const context = reactive(foldHistory(RUN, [])) as AgentContext;
    snapshot(context, turns(16, 40), 'cursor-1');
    const earlier = useEarlierHistory({ context: () => context, subject: () => SUBJECT, renewSnapshot: () => false,
      fetchPage: async () => { throw new Error('HISTORY_PAGE_EXPIRED'); } });
    await earlier.loadEarlier();
    expect(earlier.state.value).toBe('idle');
    expect(earlier.canLoadEarlier.value).toBe(false);
    expect(shownTurns(context.state.conversation)[0]).toBe('t16');
  });

  it('another failure keeps the view and offers a retry', async () => {
    const fetchPage = vi.fn<FetchEarlierHistoryPage>()
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce({ frames: turns(1, 15), earlier: null });
    const { context, earlier } = setup(fetchPage);
    await earlier.loadEarlier();
    expect(earlier.state.value).toBe('error');
    expect(shownTurns(context.state.conversation)[0]).toBe('t16');

    await earlier.retry();
    expect(earlier.state.value).toBe('idle');
    expect(shownTurns(context.state.conversation)[0]).toBe('t1');
  });

  it('a peer node\'s run has no earlier pages here', () => {
    const context = foldHistory(RUN, []);
    snapshot(context, turns(16, 40), 'cursor-1');
    const earlier = useEarlierHistory({ context: () => context, subject: (): AgentRunReadSubject => ({ kind: 'peerRun', nodeId: 'peer', runId: RUN, agentRunId: RUN }), fetchPage: vi.fn() });
    expect(earlier.canLoadEarlier.value).toBe(false);
  });
});
