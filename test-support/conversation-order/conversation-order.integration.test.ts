import 'reflect-metadata';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { HISTORIES, type SyntheticHistory } from './syntheticRunHistory';
import { RUNTIME_HANDOVER_NOTICE_SENDER_ID } from '../../autobyteus-server-ts/src/agent-execution/domain/system-task-notification-senders';
import { followAgentStream, openRootMember, openStoppedRun, type Row, type SetClock } from './conversationEntryPoints';

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: async () => ({ data: { getRunFileChanges: [] } }) }) }));

/**
 * autobyteus-688 A-1 (REQ-A1): one synthetic history, every way a conversation is opened, the same rows in the same order.
 * The reference is E2, the stopped run opened (or reloaded): the stored window the node serves. Every other way follows
 * the run to the same end, so it must show the same rows. Part B step 4 cut every window by one rule (C-5: the newest
 * whole turns holding at least 100 rows, on the node and in the view), so every way shows exactly the reference's rows.
 */

const setClock: SetClock = (at) => vi.setSystemTime(at);

beforeEach(() => {
  setActivePinia(createPinia());
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => vi.useRealTimers());

/** The history's own inputs and tool calls, in its order: the oracle of what a whole history holds. */
const inputTexts = (history: SyntheticHistory) => history.steps.flatMap((step) => step.kind === 'input' ? [step.text] : []);
/**
 * The notices a whole history shows: each runtime switch's marker (written into the run's file at the switch; the
 * hand-over notice that rides the next input is that marker's live echo, not a row of its own) and every other notice.
 */
const noticeTexts = (history: SyntheticHistory) => history.steps.flatMap((step) => {
  if (step.kind === 'switch') return [step.markerText];
  if (step.kind !== 'event' || step.event.eventType !== 'SYSTEM_TASK_NOTIFICATION') return [];
  return step.event.payload.sender_id === RUNTIME_HANDOVER_NOTICE_SENDER_ID ? [] : [String(step.event.payload.content)];
});
const toolCalls = (history: SyntheticHistory) => history.steps.flatMap((step) =>
  step.kind === 'event' && step.event.eventType === 'TOOL_EXECUTION_STARTED' ? [String(step.event.payload.invocation_id)] : []);

const show = (rows: readonly Row[]) => rows.map((row) => row.filter((part) => part !== null).join(' | '));

/** The two views show the same rows, in the same order (full equality, Part B step 4). */
const expectSameRows = (actual: readonly Row[], reference: readonly Row[]): void => {
  expect(show(actual), 'the rows the view shows, newest last').toEqual(show(reference));
};

type EntryPoint = Readonly<{ id: string; open: (history: SyntheticHistory) => Promise<Row[]> }>;

const ENTRY_POINTS: readonly EntryPoint[] = [
  { id: 'E1 live from the start', open: async (h) => (await followAgentStream(h, 0, setClock)).rows },
  { id: 'E3 active run opened at a turn boundary', open: async (h) => (await followAgentStream(h, h.cuts.boundary, setClock)).rows },
  { id: 'E3 active run opened mid-turn', open: async (h) => (await followAgentStream(h, h.cuts.midTurn, setClock)).rows },
  { id: 'E4 Team member opened at a turn boundary while its Team runs',
    open: async (h) => (await openRootMember(h, 'agent_team', h.cuts.boundary, setClock)).rows },
  { id: 'E4 Team member opened mid-turn while its Team runs',
    open: async (h) => (await openRootMember(h, 'agent_team', h.cuts.midTurn, setClock)).rows },
  { id: 'E5 Org member opened at a turn boundary while its Org runs',
    open: async (h) => (await openRootMember(h, 'agent_org', h.cuts.boundary, setClock)).rows },
  { id: 'E5 Org member opened mid-turn while its Org runs',
    open: async (h) => (await openRootMember(h, 'agent_org', h.cuts.midTurn, setClock)).rows },
];

/**
 * Cases that fail today for a product defect Part B removes (DEC-008): each is recorded with its finding (investigation-notes
 * F-2 to F-4), its cause and the B step that fixes it. `it.fails` passes while the defect is there and turns red when it is
 * gone: the case then becomes an ordinary one.
 */
const KNOWN: Readonly<Record<string, string>> = {
  // F-2 (a member opened while its text streams lost that text) was fixed by B step 3: H-mixed E4 and E5 are ordinary cases.
  // F-4 (an agent's message splitting a turn opened mid-turn) was fixed by B steps 1 and 2: H-mixed E3 is an ordinary case.
  // F-3 (the earlier pages showed no notices) was fixed by B step 4: a page is history frames folded into the one
  // conversation, so H-handover E6 and H-mixed E6 are ordinary cases.
};
const caseOf = (history: string, entry: string, title: string) => {
  const known = KNOWN[`${history} :: ${entry}`];
  return known ? { run: it.fails, title: `${title} [fails today: ${known}]` } : { run: it, title };
};

describe.each(Object.values(HISTORIES).map((build) => [build().name, build] as const))('%s', (name, build) => {
  for (const entry of ENTRY_POINTS) {
    const { run, title } = caseOf(name, entry.id, `${entry.id} shows the stopped run's rows, in its order`);
    run(title, async () => {
      const history = build();
      const reference = (await openStoppedRun(history, setClock)).view.rows;
      expect(reference.length).toBeGreaterThan(0);
      // A fresh store per view: the reference's activities are not the next view's.
      setActivePinia(createPinia());
      expectSameRows(await entry.open(history), reference);
    });
  }

  const e6 = caseOf(name, 'E6', 'E6 scrolling up to the beginning shows the run\'s whole history in order');
  e6.run(e6.title, async () => {
    const history = build();
    const opened = await openStoppedRun(history, setClock);
    // The earlier pages go before the window, in the one conversation (DEC-006): its newest rows are the window.
    const scrolled = opened.scrolled.rows;
    // A history longer than its window is read in pages; one that fits has none.
    expect(opened.pageCount > 0).toBe(opened.hadEarlier);
    expect(opened.hadEarlier).toBe(name !== 'H-mixed' && name !== 'H-queued' && name !== 'H-failed');
    expect(show(scrolled.slice(scrolled.length - opened.view.rows.length))).toEqual(show(opened.view.rows));
    // And it holds the whole history: every input, tool call and notice of the history, once each, in its order.
    expect(scrolled.filter((row) => row[0] === 'user' || row[0] === 'inter_agent').map((row) => row[2]))
      .toEqual(inputTexts(history));
    expect(scrolled.filter((row) => row[0] === 'tool').map((row) => row[3]!.split(':')[0])).toEqual(toolCalls(history));
    expect(scrolled.filter((row) => row[0] === 'notice').map((row) => row[2])).toEqual(noticeTexts(history));
  });
});

describe('failed turns (H-failed, autobyteus-83)', () => {
  // The three failures of the history, each at its own turn: turn-2 and turn-5 end at once after their output, turn-4 holds a
  // provider compaction before its last text.
  const FAILED_TURNS = ['turn-2', 'turn-4', 'turn-5'];

  it('every way of opening shows each failure once, as one card at its turn, after that turn\'s output and before the next input', async () => {
    const history = HISTORIES.hFailed();
    const views = [
      ['E2 stopped run opened', (await openStoppedRun(history, setClock)).view.rows],
      ['E6 scrolled to the beginning', (await openStoppedRun(history, setClock)).scrolled.rows],
      ['E1 live from the start', (await followAgentStream(history, 0, setClock)).rows],
      ['E3 opened mid-turn, before the first failure', (await followAgentStream(history, history.cuts.midTurn, setClock)).rows],
      ['E4 Team member opened at a boundary', (await openRootMember(history, 'agent_team', history.cuts.boundary, setClock)).rows],
    ] as const;
    for (const [title, rows] of views) {
      setActivePinia(createPinia());
      expect(rows.filter((row) => row[0] === 'failure').map((row) => row[4]), `${title}: the cards`).toEqual(FAILED_TURNS);
      expect(rows.filter((row) => row[0] === 'error'), `${title}: a failure shows no error row of its own`).toEqual([]);
      for (const turn of FAILED_TURNS) {
        const own = rows.map((row, index) => [row, index] as const).filter(([row]) => row[4] === turn && row[0] !== 'failure');
        const card = rows.findIndex((row) => row[0] === 'failure' && row[4] === turn);
        // Everything the turn did comes before its card; the next row after the card is the next turn's input (or the end).
        expect(own.every(([, index]) => index < card), `${title}: ${turn}'s output precedes its card`).toBe(true);
        expect(['user', undefined], `${title}: ${turn}'s card is followed by the next input`).toContain(rows[card + 1]?.[0]);
      }
    }
  });
});

describe('the founder\'s shape (H-handover, E4)', () => {
  it('a member opened after its summary, while its Team runs, ends with the summary; the earlier reads stay out of the conversation', async () => {
    const history = HISTORIES.hHandover();
    // Opened after the last step, as the founder opened it (the Team still running: live tool authority).
    const view = await openRootMember(history, 'agent_team', history.steps.length, setClock);
    // His precondition: the member's stored window no longer holds the reading turn.
    const reading = (item: { kind: string; invocationId?: string | null }) => item.kind === 'tool' && item.invocationId?.startsWith('turn-2-call-') === true;
    expect(view.windowAtOpen?.earlier).not.toBeNull();
    expect(view.windowAtOpen?.replay.some(reading as never)).toBe(false);
    // The last row is the summary text (its turn is not compared: a block's turn is newer than some releases this runs on).
    expect(view.rows.at(-1)?.slice(0, 4)).toEqual(['text', null, 'Summary. You are not needed until round 2.', null]);
    // None of the eleven reads is drawn: their turn is older than the window.
    expect(view.rows.filter((row) => row[3]?.startsWith('turn-2-call-')).map((row) => row[3])).toEqual([]);
  });
});
