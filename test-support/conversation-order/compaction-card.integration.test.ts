import 'reflect-metadata';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { HistoryBuilder, type SyntheticHistory } from './syntheticRunHistory';
import { followAgentStream, openStoppedRun, type Row, type SetClock } from './conversationEntryPoints';
import { ClaudeCompactionOperationTracker } from '../../autobyteus-server-ts/src/agent-execution/backends/claude/session/claude-compaction-operation-tracker';
import { ClaudeSessionEventConverter } from '../../autobyteus-server-ts/src/agent-execution/backends/claude/events/claude-session-event-converter';
import { buildGrokBuildCompactionStatusPayload } from '../../autobyteus-server-ts/src/agent-execution/backends/grok/grok-build-compaction-status-payload';
import { buildDeepSeekHarnessCompactionStatusPayload } from '../../autobyteus-server-ts/src/agent-execution/backends/deepseek-harness/deepseek-harness-compaction-status-payload';
import { buildAgyCompactionStatusPayload } from '../../autobyteus-server-ts/src/agent-execution/backends/antigravity/stream/agy-compaction-status-payload';
import {
  CLAUDE_AUTO_COMPACTION_FRAMES,
  CLAUDE_AUTO_FAILED_COMPACTION_FRAMES,
  type ClaudeFrame,
} from '../../autobyteus-server-ts/tests/fixtures/claude-compaction/claude-compaction-frames';

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: async () => ({ data: { getRunFileChanges: [] } }) }) }));

/**
 * autobyteus-60: a provider compaction inside a turn shows its card where it happened. The turn keeps its id and runs
 * on after the compaction (Claude, Grok, DeepSeek, Antigravity), so the output after it is a new response block and the
 * card stands between the two.
 *
 * The other cases of this folder compare the ways of opening with each other, which a placement all of them get wrong
 * alike would pass. Here every way is compared with the order the work happened in.
 *
 * While the turn runs, a view that connects gets the whole turn from the stream. Once the turn is stored, the node's
 * history keeps what is in the run's active trace file: a successful compaction moves what came before it into an
 * archive segment, which the chat does not read (`docs/modules/run_history.md`, Archive / Rotation / Retention
 * Boundaries). A view that connects then starts at the last successful compaction's card. A failed compaction moves
 * nothing.
 */

const setClock: SetClock = (at) => vi.setSystemTime(at);

beforeEach(() => {
  setActivePinia(createPinia());
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => vi.useRealTimers());

/** One compaction's COMPACTION_STATUS payloads, built by the runtime's own code. */
type Compaction = Readonly<{ phase: 'completed' | 'failed'; payloads: (turnId: string) => Record<string, unknown>[] }>;

/** The recorded SDK frames of one Claude compaction through the session's tracker and converter. */
const claude = (frames: readonly ClaudeFrame[], phase: Compaction['phase'], nth: number): Compaction => ({ phase,
  payloads: (turnId) => {
    const tracker = new ClaudeCompactionOperationTracker();
    const converter = new ClaudeSessionEventConverter('run-compaction');
    return frames.flatMap((frame) => tracker
      .observeFrame({ ...frame, uuid: `${nth}-${String(frame.uuid)}` }, { turnId, sessionId: 'session-1' })
      .flatMap((event) => converter.convert(event))
      .map((event) => event.payload));
  } });

const acp = (build: typeof buildGrokBuildCompactionStatusPayload, nth: number): Compaction => ({ phase: 'completed',
  payloads: (turnId) => (['started', 'completed'] as const).map((phase) => build({ sessionId: 'session-1', turnId, phase,
    operationId: `operation-${nth}`, eventId: `event-${nth}-${phase}`, trigger: 'auto', reason: null,
    details: { tokens_used: 128_000, tokens_before: 128_000, tokens_after: 1_500, elapsed_ms: 16_000 } })) });

const antigravity = (nth: number): Compaction => ({ phase: 'completed',
  payloads: (turnId) => [buildAgyCompactionStatusPayload({ conversationId: 'session-1', turnId, stepIndex: nth, durationSeconds: 16 })] });

const claudeDone = (nth: number) => claude(CLAUDE_AUTO_COMPACTION_FRAMES, 'completed', nth);
const claudeFailed = (nth: number) => claude(CLAUDE_AUTO_FAILED_COMPACTION_FRAMES, 'failed', nth);
const grok = (nth: number) => acp(buildGrokBuildCompactionStatusPayload, nth);
const deepSeek = (nth: number) => acp(buildDeepSeekHarnessCompactionStatusPayload, nth);

const SHAPES: readonly Readonly<{ name: string; first: Compaction; second: Compaction }>[] = [
  { name: 'Claude', first: claudeDone(1), second: claudeDone(2) },
  { name: 'Claude, the second compaction failed', first: claudeDone(1), second: claudeFailed(2) },
  { name: 'Claude, both compactions failed', first: claudeFailed(1), second: claudeFailed(2) },
  { name: 'Grok', first: grok(1), second: grok(2) },
  { name: 'DeepSeek Harness', first: deepSeek(1), second: deepSeek(2) },
  { name: 'Antigravity (completion only)', first: antigravity(1), second: antigravity(2) },
];

const USER = 'Run the long job; the context will be compacted twice.';
const call = (name: string) => ({ tool: 'run_bash', command: `make ${name}`, result: `${name} done` });

/** One turn compacted twice between its texts and tools, then an ordinary turn. */
const history = (first: Compaction, second: Compaction): SyntheticHistory => {
  const builder = new HistoryBuilder('run-compaction');
  builder.turn({ text: USER, parts: [
    { text: 'Part one.' }, call('one'), { compact: first.payloads },
    { text: 'Part two.' }, call('two'), { compact: second.payloads },
    { text: 'Part three.' }, call('three'), { text: 'All three are done.' },
  ] });
  builder.turn({ text: 'And one more.', parts: [{ text: 'One more is done.' }] });
  return builder.build('H-compacted', { boundary: 0, midTurn: 0 });
};

/** Every row, in the order the work happened. */
const wholeTurn = (first: Compaction, second: Compaction): string[] => [
  `user | ${USER}`,
  'text | Part one. | turn-1',
  'tool | run_bash | turn-1-call-2:success | turn-1',
  `compaction | ${first.phase} | turn-1`,
  'text | Part two. | turn-1',
  'tool | run_bash | turn-1-call-5:success | turn-1',
  `compaction | ${second.phase} | turn-1`,
  'text | Part three. | turn-1',
  'tool | run_bash | turn-1-call-8:success | turn-1',
  'text | All three are done. | turn-1',
  'user | And one more.',
  'text | One more is done. | turn-2',
];

/** The rows once the turn is stored: from the last successful compaction's card on. */
const stored = (first: Compaction, second: Compaction): string[] => {
  const rows = wholeTurn(first, second);
  const from = second.phase === 'completed' ? 6 : first.phase === 'completed' ? 3 : 0;
  return rows.slice(from);
};

const show = (rows: readonly Row[]) => rows.map((row) => row.filter((part) => part !== null).join(' | '));

type CompactionView = Readonly<{ label: string; rows: string[]; open: () => Promise<Row[]> }>;

/** Opens every view in its own store, and fails with the views that differ and the rows of the first of them. */
const expectRows = async (views: readonly CompactionView[]) => {
  const wrong: string[] = [];
  let first: Readonly<{ shown: string[]; expected: string[] }> | null = null;
  for (const view of views) {
    setActivePinia(createPinia());
    const shown = show(await view.open());
    if (JSON.stringify(shown) === JSON.stringify(view.rows)) continue;
    wrong.push(view.label);
    first ??= { shown, expected: view.rows };
  }
  expect({ wrong, first }).toEqual({ wrong: [], first: null });
};

const compactionSteps = (run: SyntheticHistory) => run.steps.flatMap((step, index) =>
  step.kind === 'event' && step.event.eventType === 'COMPACTION_STATUS' ? [index] : []);
const stepsFrom = (run: SyntheticHistory, from: number) => Array.from({ length: run.steps.length + 1 - from }, (_, i) => from + i);

// A case here opens up to a hundred views one after the other. A case that times out goes on opening them while the next
// case runs, in the same store, so the timeout leaves room for a loaded machine.
describe.each(SHAPES)('autobyteus-60 a compaction inside a turn: $name', { timeout: 120_000 }, ({ first, second }) => {
  const run = history(first, second);
  const live = wholeTurn(first, second);
  // A view connecting before this step takes the compacted turn from the stream, a later one from the stored history.
  const turnStored = run.steps.findIndex((step) => step.kind === 'event' && step.event.eventType === 'TURN_COMPLETED') + 1;
  const connectedBefore = (step: number) => step < turnStored ? live : stored(first, second);

  it('shows both cards where they happened live, and the stored cards in their places after a reload', async () => {
    await expectRows([
      { label: 'live from the start', rows: live, open: async () => (await followAgentStream(run, 0, setClock)).rows },
      { label: 'stopped run reloaded', rows: stored(first, second),
        open: async () => (await openStoppedRun(run, setClock)).view.rows },
    ]);
  });

  it('shows them there when the run is opened at any step, also while it compacts', async () => {
    await expectRows(stepsFrom(run, 0).map((at) => ({ label: `opened before step ${at}`, rows: connectedBefore(at),
      open: async () => (await followAgentStream(run, at, setClock)).rows })));
  });

  it('shows them there when the page reconnects at any step, also while the run compacts', async () => {
    await expectRows(stepsFrom(run, 1).map((at) => ({ label: `reconnected before step ${at}`, rows: connectedBefore(at),
      open: async () => (await followAgentStream(run, 0, setClock, { dropAt: at, reconnectAt: at })).rows })));
  });

  it('shows them there when the run goes on while the page is disconnected', async () => {
    // The connection is lost right before and right after each compaction report, and comes back at any later step.
    const drops = compactionSteps(run).flatMap((at) => [at, at + 1]);
    await expectRows(drops.flatMap((dropAt) => stepsFrom(run, dropAt + 1).map((reconnectAt) => ({
      label: `lost before step ${dropAt}, back before step ${reconnectAt}`, rows: connectedBefore(reconnectAt),
      open: async () => (await followAgentStream(run, 0, setClock, { dropAt, reconnectAt })).rows }))));
  });
});
