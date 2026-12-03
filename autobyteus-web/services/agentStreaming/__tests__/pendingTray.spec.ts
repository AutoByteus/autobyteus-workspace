import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import type { AgentInputStateDto } from '@autobyteus/agent-presentation-contracts';
import { applyLiveAgentFrame } from '../agentStreamMessageProjector';
import { applyAgentStreamSnapshot } from '../agentStreamSnapshotApplication';
import { parseServerMessage } from '../protocol/messageParser';
import { showOwnSend } from '../pendingTray';
import { applyOfflineOrTerminalCleanup } from '~/services/runStatus/agentRuntimeStatusState';
import { buildRecentEventMonitorPresentation } from '~/services/eventMonitor/recentEventMonitorWindow';
import { foldHistory, historyFrame, type HistoryFrame } from '~/test-support/historyFrames';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { UserMessage } from '~/types/conversation';

vi.mock('~/services/runHydration/runFileChangeHydrationService', () => ({ fetchRunFileChanges: vi.fn(async () => []), hydrateRunFileChanges: vi.fn() }));

/**
 * autobyteus-688 C-3 (CR-688-05): the pending tray. Input not yet in a turn (queued, held, forwarded; this page's own
 * sends not yet shown by the node) is the run's input state, shown after the rows and never among them. Its
 * `USER_MESSAGE` row takes it out, where the fold reaches it. So a message typed while a turn runs never splits that
 * turn: the live view is the reload's.
 */
const RUN = 'run-1';
type Entry = AgentInputStateDto['entries'][number];
const entry = (id: string, state: Entry['state'], turnId: string | null = null): Entry => ({
  sequence: 1, message_id: id, dedupe_key: `input:${id}`, turn_id: turnId, state, content: `input ${id}`, sender_type: 'user',
  sender_peer_node: null, accepted_at: '2026-12-01T09:00:00.000Z', file_attachments: [],
} as Entry);
const inputState = (revision: number, entries: Entry[]): HistoryFrame =>
  ({ type: 'AGENT_INPUT_STATE', payload: { run_instance_id: 'live-1', revision, entries, recoverableBlock: null } });
const live = (context: AgentContext, ...frames: (HistoryFrame | HistoryFrame[])[]) => {
  for (const frame of frames.flat()) applyLiveAgentFrame(parseServerMessage(JSON.stringify(frame)), { kind: 'standalone', context, runId: RUN });
};
/** What the view shows, in order: each row (a user's message by its text; the agent's block by its texts), then the tray. */
const shown = (context: AgentContext) => buildRecentEventMonitorPresentation(context.conversation, [], context.state.pendingMessages)
  .map((item) => item.kind !== 'message' ? item.kind : item.message.type === 'user'
    ? `user: ${item.message.text}${item.message.pendingInput ? ` (${item.message.pendingInput.state})` : ''}`
    : `agent: ${item.message.segments.map((segment) => 'content' in segment ? segment.content : segment.type).join(' + ')}`);
/** The first turn, running: its input A, then its first output. */
const runningTurn = () => foldHistory(RUN, [historyFrame.turnStarted('t1'), historyFrame.user({ turnId: 't1', messageId: 'A', dedupeKey: 'input:A', content: 'input A' }),
  ...historyFrame.segment({ turnId: 't1', id: 's1', content: 'part one' })]);

beforeEach(() => setActivePinia(createPinia()));

describe('a message queued while a turn runs (CR-688-05)', () => {
  it('waits in the tray, after the rows; the turn\'s next output joins its block; its row comes with its own turn', () => {
    const context = runningTurn();
    live(context, inputState(1, [entry('A', 'forwarded', 't1'), entry('B', 'queued')]));
    expect(shown(context)).toEqual(['user: input A', 'agent: part one', 'user: input B (queued)']);
    expect(context.conversation.messages.some((row) => row.type === 'user' && row.messageId === 'B')).toBe(false);

    live(context, historyFrame.segment({ turnId: 't1', id: 's2', content: 'part two' }));
    expect(shown(context)).toEqual(['user: input A', 'agent: part one + part two', 'user: input B (queued)']);

    live(context, historyFrame.turnCompleted('t1'), inputState(2, [entry('B', 'queued')]), historyFrame.turnStarted('t2'),
      historyFrame.user({ turnId: 't2', messageId: 'B', dedupeKey: 'input:B', content: 'input B' }),
      inputState(3, [entry('B', 'forwarded', 't2')]), historyFrame.segment({ turnId: 't2', id: 's3', content: 'answer' }));
    expect(shown(context)).toEqual(['user: input A', 'agent: part one + part two', 'user: input B', 'agent: answer']);
    expect(context.state.pendingMessages).toEqual([]);
  });

  it('a forwarded input whose row the view shows is not in the tray: a running turn\'s input is never after its output (681 S-6)', () => {
    const context = runningTurn();
    live(context, inputState(1, [entry('A', 'forwarded', 't1')]));
    expect(shown(context)).toEqual(['user: input A', 'agent: part one']);
  });
});

describe('the tray across a snapshot', () => {
  const snapshot = (frames: HistoryFrame[], state: Entry[] | null) => ({ frames, earlier: null, base_sequence: 0, live_sequence_id: null,
    input_state: state === null ? null : { run_instance_id: 'live-1', revision: 9, entries: state, recoverableBlock: null } });
  const frames = () => [historyFrame.turnStarted('t1'), historyFrame.user({ turnId: 't1', messageId: 'A', dedupeKey: 'input:A', content: 'input A' }),
    ...historyFrame.segment({ turnId: 't1', id: 's1', content: 'part one' })];
  const ownSend = (): UserMessage => ({ type: 'user', text: 'own send', timestamp: null, messageId: 'own', dedupeKey: 'input:own', contextFilePaths: [] });

  it('one without input state keeps the input state\'s entries; an own send the node has not shown leaves (540 D-3)', () => {
    const context = runningTurn();
    live(context, inputState(1, [entry('A', 'forwarded', 't1'), entry('B', 'queued')]));
    showOwnSend(context.state, ownSend());
    applyAgentStreamSnapshot(RUN, context, snapshot(frames(), null) as never);
    expect(shown(context)).toEqual(['user: input A', 'agent: part one', 'user: input B (queued)']);
  });

  it('one with the node\'s input state replaces the tray: an own send the node does not show leaves it', () => {
    const context = runningTurn();
    showOwnSend(context.state, ownSend());
    applyAgentStreamSnapshot(RUN, context, snapshot(frames(), [entry('A', 'forwarded', 't1'), entry('B', 'queued')]) as never);
    expect(shown(context)).toEqual(['user: input A', 'agent: part one', 'user: input B (queued)']);
  });
});

describe('this page\'s own send in the tray', () => {
  it('stays through an input state that does not show it yet, merges into its entry, and its row keeps its mentions', () => {
    const context = runningTurn();
    const own: UserMessage = { type: 'user', text: 'ask @Reviewer', timestamp: null, messageId: 'C', dedupeKey: 'input:C', contextFilePaths: [],
      mentionNames: ['Reviewer'] };
    expect(showOwnSend(context.state, own)).toBe(own);
    live(context, inputState(1, [entry('A', 'forwarded', 't1')]));
    expect(shown(context)).toEqual(['user: input A', 'agent: part one', 'user: ask @Reviewer']);
    live(context, inputState(2, [entry('A', 'forwarded', 't1'), entry('C', 'queued')]));
    expect(context.state.pendingMessages).toMatchObject([{ messageId: 'C', pendingInput: { state: 'queued' }, mentionNames: ['Reviewer'] }]);
    // Shown once: a second show of the same input answers the entry that shows it.
    expect(showOwnSend(context.state, { ...own })).toBe(context.state.pendingMessages[0]);
    live(context, historyFrame.turnCompleted('t1'), historyFrame.turnStarted('t2'),
      historyFrame.user({ turnId: 't2', messageId: 'C', dedupeKey: 'input:C', content: 'input C' }));
    expect(context.state.pendingMessages).toEqual([]);
    expect(context.conversation.messages.at(-1)).toMatchObject({ type: 'user', messageId: 'C', text: 'input C', mentionNames: ['Reviewer'], turnId: 't2' });
    expect(context.conversation.messages.at(-1)).not.toHaveProperty('pendingInput');
  });

  it('the run going offline takes the input state\'s entries out of the tray; an own send stays until its send is decided', () => {
    const context = runningTurn();
    const own: UserMessage = { type: 'user', text: 'own send', timestamp: null, messageId: 'own', dedupeKey: 'input:own', contextFilePaths: [] };
    showOwnSend(context.state, own);
    live(context, inputState(1, [entry('A', 'forwarded', 't1'), entry('B', 'queued')]));
    applyOfflineOrTerminalCleanup(context, AgentStatus.Offline);
    expect(context.state.pendingMessages.map((message) => message.messageId)).toEqual(['own']);
  });
});

describe('the tray\'s rows', () => {
  it('follow the rows, keyed by their input, so the row that replaces an entry keeps its key', () => {
    const context = runningTurn();
    live(context, inputState(1, [entry('A', 'forwarded', 't1'), entry('B', 'queued')]));
    const before = buildRecentEventMonitorPresentation(context.conversation, [], context.state.pendingMessages);
    expect(before.map((item) => item.key).at(-1)).toBe('user:B');
    live(context, historyFrame.turnCompleted('t1'), historyFrame.turnStarted('t2'),
      historyFrame.user({ turnId: 't2', messageId: 'B', dedupeKey: 'input:B', content: 'input B' }));
    const after = buildRecentEventMonitorPresentation(context.conversation, [], context.state.pendingMessages);
    expect(after.map((item) => item.key).at(-1)).toBe('user:B');
  });
});
