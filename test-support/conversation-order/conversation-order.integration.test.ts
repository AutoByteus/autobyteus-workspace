import 'reflect-metadata';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { HISTORIES, type SyntheticHistory } from './syntheticRunHistory';
import { RUNTIME_HANDOVER_NOTICE_SENDER_ID } from '../../autobyteus-server-ts/src/agent-execution/domain/system-task-notification-senders';
import { followAgentStream, openRootMember, openStoppedRun, withoutTurn, type Row, type SetClock } from './conversationEntryPoints';

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: async () => ({ data: { getRunFileChanges: [] } }) }) }));
vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => ({
  applyRunNavigationEffect: () => true, refreshRunNavigationTopology: () => undefined, refreshTreeQuietly: () => undefined,
}) }));

/**
 * autobyteus-688 A-1 (REQ-A1): one synthetic history, every way a conversation is opened, the same rows in the same order.
 * The reference is E2, the stopped run opened (or reloaded): the stored window the node serves. Every other way follows
 * the run to the same end, so it must show the same rows. Today's windows are cut differently (the node counts 100 stored
 * events, the view 100 visual rows; investigation-notes audit item 6): the comparison starts at the first row both show,
 * and the only difference allowed is rows missing at the oldest edge. Part B tightens this to full equality.
 */

const setClock: SetClock = (at) => vi.setSystemTime(at);

beforeEach(() => {
  setActivePinia(createPinia());
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => vi.useRealTimers());

/** The history's own inputs and tool calls, in its order: the oracle of what a whole history holds. */
const inputTexts = (history: SyntheticHistory) => history.steps.flatMap((step) => step.kind === 'input' ? [step.message.content] : []);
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

/**
 * The two windows agree: one is the other's newest part. Returns how many rows the longer one has beyond the shorter at
 * its oldest edge (0: equal).
 */
const expectSameWindow = (actual: readonly Row[], reference: readonly Row[]): number => {
  const [shorter, longer] = actual.length <= reference.length ? [actual, reference] : [reference, actual];
  const edge = longer.length - shorter.length;
  expect(show(longer.slice(edge)), 'the rows both views show, newest last').toEqual(show(shorter));
  return edge;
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
  'H-mixed :: E4 Team member opened mid-turn while its Team runs': 'F-2, fixed by B step 3 (members on their own stream): '
    + 'the member load replaces the conversation with the stored window, which holds a text segment only from its SEGMENT_END, '
    + 'so the text streaming when the member is opened is lost',
  'H-mixed :: E5 Org member opened mid-turn while its Org runs': 'F-2, fixed by B step 3 (members on their own stream): '
    + 'the member load replaces the conversation with the stored window, which holds a text segment only from its SEGMENT_END, '
    + 'so the text streaming when the member is opened is lost',
  'H-mixed :: E3 active run opened mid-turn': 'F-4, fixed by B steps 1 and 2 (every input entering a turn is one event with its turn; the snapshot sends frames): '
    + 'a stored inter-agent message carries no turn (historical-replay-events-to-conversation.ts), so a snapshot taken in its '
    + 'turn keeps it from storage while the rest of the turn comes from frames, which then open a second block',
  'H-handover :: E6': 'F-3, fixed by B step 4 (earlier history): the earlier pages have no notice visual, so the runtime '
    + 'switch\'s marker is not shown when browsing',
  'H-mixed :: E6': 'F-3, fixed by B step 4 (earlier history): the earlier pages have no notice visual, so the preface and '
    + 'standalone notices are not shown when browsing',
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
      expectSameWindow(await entry.open(history), reference);
    });
  }

  const e6 = caseOf(name, 'E6', 'E6 browsing the earlier pages, newest page first, shows the run\'s whole history in order');
  e6.run(e6.title, async () => {
    const history = build();
    const opened = await openStoppedRun(history, setClock);
    // Browse mode shows the pages it loaded (AgentConversationFeed's browse items), oldest first.
    const browsed = withoutTurn(opened.earlierRows);
    // Their newest rows are the window the stopped run shows.
    expectSameWindow(browsed, withoutTurn(opened.view.rows));
    // And they hold the whole history: every input, tool call and notice of the history, once each, in its order.
    expect(browsed.filter((row) => row[0] === 'user' || row[0] === 'inter_agent').map((row) => row[2]))
      .toEqual(inputTexts(history));
    expect(browsed.filter((row) => row[0] === 'tool').map((row) => row[3]!.split(':')[0])).toEqual(toolCalls(history));
    expect(browsed.filter((row) => row[0] === 'notice').map((row) => row[2])).toEqual(noticeTexts(history));
  });
});

describe('the founder\'s shape (H-handover, E4)', () => {
  it('a member opened after its summary, while its Team runs, ends with the summary; the earlier reads stay out of the conversation', async () => {
    const history = HISTORIES.hHandover();
    // Opened after the last step, as the founder opened it (the Team still running: live tool authority).
    const view = await openRootMember(history, 'agent_team', history.steps.length, setClock);
    // His precondition: the member's stored window no longer holds the reading turn (its Activity list still does, live).
    const reading = (entry: { invocationId?: string | null }) => entry.invocationId?.startsWith('turn-2-call-') === true;
    expect(view.storedAtOpen?.hasEarlierActiveTraceEvents).toBe(true);
    expect(view.storedAtOpen?.conversation.some(reading)).toBe(false);
    // The last row is the summary text (its turn is not compared: a block's turn is newer than some releases this runs on).
    expect(view.rows.at(-1)?.slice(0, 4)).toEqual(['text', null, 'Summary. You are not needed until round 2.', null]);
    // None of the eleven reads is drawn: their turn is older than the window.
    expect(view.rows.filter((row) => row[3]?.startsWith('turn-2-call-')).map((row) => row[3])).toEqual([]);
  });
});
