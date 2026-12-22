import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref, watch, type EffectScope } from 'vue';
import { print, type DocumentNode, type OperationDefinitionNode } from 'graphql';
import { useMobileAccounts } from '../useMobileAccounts';

/**
 * The phone's accounts of its paired node (autobyteus-902): the reading loop, and the rule that settles a switch only by
 * what the node says. A stand-in node plays the change as `AgentRuntimeStatusService.useAccount` does it (change flag
 * up, sign-in check, choice written, runs stopped, flag down, answer), in fake time over a connection that can break.
 */
const io = vi.hoisted(() => ({ query: vi.fn(), mutate: vi.fn(), forget: vi.fn() }));
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: io.query, mutate: io.mutate }) }));
vi.mock('~/services/runContinuation/nodeRuntimeReading', () => ({ forgetNodeRuntimeReading: io.forget }));

const KIND = 'claude_agent_sdk';
const emailOf = (id: string) => `${id.toLowerCase()}@example.test`;
const operationName = (document: DocumentNode) => (document.definitions[0] as OperationDefinitionNode).name!.value;

/** What the node and the connection do, in milliseconds from the switch. */
interface Scenario {
  refuse?: string;
  checkMs?: number;
  stopMs?: number;
  down?: Array<[number, number]>;
  requestLost?: boolean;
  answerLost?: boolean;
  hang?: boolean;
  /** `false`: a node that doesn't say whether an account change runs. */
  field?: boolean;
  /** Another device's change: from, until, and the account it leaves in use. */
  other?: [number, number, string?];
  hidden?: [number, number];
  unreadable?: boolean;
}

const node = { scenario: {} as Scenario, sentAt: null as number | null, readingsDown: false };
const since = () => (node.sentAt === null ? -1 : Date.now() - node.sentAt);
const isDown = (at: number) => node.readingsDown || (node.scenario.down ?? []).some(([from, until]) => at >= from && at < until);
const busyElsewhere = () => !!node.scenario.other && node.scenario.other[0] <= 0 && node.scenario.other[1] > 0;

const activeAccount = (at: number): string => {
  const { refuse, checkMs = 1000, requestLost, other } = node.scenario;
  if (other?.[2] && at >= other[1]) return other[2];
  const written = node.sentAt !== null && !requestLost && !isDown(0) && !busyElsewhere() && !refuse;
  return written && at >= checkMs ? 'B' : 'A';
};
const changeRuns = (at: number): boolean => {
  const { checkMs = 1000, stopMs = 1000, refuse, requestLost, other } = node.scenario;
  const over = refuse ? checkMs : checkMs + stopMs;
  const ours = node.sentAt !== null && !requestLost && !isDown(0) && !busyElsewhere() && at >= 0 && at < over;
  return ours || (!!other && at >= other[0] && at < other[1]);
};

const account = (id: string, active: string) => ({ id, active: id === active, state: 'SIGNED_IN', email: emailOf(id), organization: null });
const row = (at: number, input: Record<string, unknown> = {}) => {
  const unreadable = node.scenario.unreadable && at >= 0;
  return {
    runtimeKind: KIND, installed: true, accountsMode: unreadable ? 'UNREADABLE' : 'SEVERAL',
    accounts: unreadable ? [] : ['A', 'B', 'C'].map((id) => account(id, activeAccount(at))),
    runningAgentCount: 2, operation: null, checkInProgress: false, checkedAt: '2026-12-22T09:00:00.000Z',
    accountChangeInProgress: node.scenario.field === false ? false : changeRuns(at),
    ...input,
  };
};

const after = <T>(ms: number, value: () => T) => new Promise<T>((resolve, reject) => setTimeout(() => {
  try { resolve(value()); } catch (error) { reject(error); }
}, Math.max(0, ms)));

/** A reading takes 200 ms; one begun while the connection is down is never answered. */
const answerReading = () => (isDown(since()) ? new Promise(() => undefined) : after(200, () => ({ data: { agentRuntimes: [row(since())] } })));

const answerSwitch = () => {
  node.sentAt = Date.now();
  const { refuse, checkMs = 1000, stopMs = 1000, down = [], requestLost, answerLost, hang } = node.scenario;
  const got = !requestLost && !isDown(0);
  const code = !got ? null : busyElsewhere() ? 'AGENT_RUNTIME_BUSY' : refuse ?? null;
  const over = !got || busyElsewhere() ? 0 : code ? checkMs : checkMs + stopMs;
  const failsAt = !got ? 100 : down.map(([from]) => from).find((from) => from < over) ?? (answerLost ? over : null);
  if (hang) return new Promise(() => undefined);
  if (failsAt !== null) return after(failsAt, () => { throw Object.assign(new Error('Failed to fetch'), { graphQLErrors: [] }); });
  return after(over, () => ({ data: { useAgentRuntimeAccount: { code, agentsNotStopped: code ? null : 0 } } }));
};

const advance = async (ms: number) => { await vi.advanceTimersByTimeAsync(ms); await nextTick(); };
const readings = () => io.query.mock.calls.length;
const checks = () => io.mutate.mock.calls.filter(([options]) => operationName(options.mutation) === 'CheckAgentRuntimes').length;

let scope: EffectScope;
const open = ref(true);
const visible = ref(true);
const start = () => {
  scope = effectScope();
  return scope.run(() => useMobileAccounts({ open: () => open.value, pageVisible: () => visible.value }))!;
};
/** The screen is open and read; the loop's next reading is 3 s from here. */
const opened = async () => {
  const accounts = start();
  await advance(400);
  return accounts;
};

beforeEach(() => {
  vi.useFakeTimers();
  open.value = true;
  visible.value = true;
  Object.assign(node, { scenario: {}, sentAt: null, readingsDown: false });
  io.forget.mockReset();
  io.query.mockReset().mockImplementation(answerReading);
  io.mutate.mockReset().mockImplementation((options: { mutation: DocumentNode }) => (
    operationName(options.mutation) === 'CheckAgentRuntimes' ? after(100, () => ({ data: { checkAgentRuntimes: true } })) : answerSwitch()
  ));
});
afterEach(() => {
  scope?.stop();
  vi.useRealTimers();
});

describe('useMobileAccounts: settling a switch', () => {
  /** Plays the switch until it is settled, as the prototype does, and tells what was said at that moment. */
  const play = async (scenario: Scenario) => {
    node.scenario = scenario;
    const accounts = await opened();
    void accounts.switchTo(KIND, 'B');
    for (let at = 0; at < 120_000 && accounts.pending.value[KIND]; at += 100) {
      if (scenario.hidden) visible.value = !(at >= scenario.hidden[0] && at < scenario.hidden[1]);
      await advance(100);
    }
    const note = accounts.notes[KIND] ?? null;
    return { accounts, note, pending: accounts.pending.value[KIND] ?? null, truth: activeAccount(since()) };
  };

  it.each<[string, Scenario, string]>([
    ['answered, switched', {}, 'switched'],
    ['refused: signed out', { refuse: 'ACCOUNT_NOT_SIGNED_IN' }, 'ended'],
    ['refused: another change runs for 20 s', { other: [0, 20_000] }, 'busy'],
    ['drops after 0.5 s for 12 s, the node did it', { down: [[500, 12_500]] }, 'switched'],
    ['never reached the node', { requestLost: true }, 'answerLost A'],
    ['drops, back while the node still stops agents (15 s)', { stopMs: 15_000, down: [[500, 5000]] }, 'switched'],
    ['drops, then the check fails (slow check 9 s)', { refuse: 'ACCOUNT_NOT_SIGNED_IN', checkMs: 9000, down: [[500, 4000]] }, 'answerLost A'],
    ['short gap, answer lost', { answerLost: true }, 'switched'],
    ['no answer and no error (hanging request), switched', { hang: true }, 'switched'],
    ['hanging request, a long stop of 40 s is not called lost', { stopMs: 40_000 }, 'switched'],
    ['no answer at all during a stop of 40 s: waited for, never guessed', { hang: true, stopMs: 40_000 }, 'switched'],
    ['away for a minute', { down: [[500, 60_000]] }, 'switched'],
    ['lost, and the desktop then switches back', { down: [[500, 9000]], other: [9000, 14_000, 'A'] }, 'answerLost A'],
    ['done, phone put away; the desktop then chooses C; phone opened', { hidden: [500, 30_000], other: [9000, 14_000, 'C'] }, 'none'],
    ['done, phone put away; the desktop goes back to A; phone opened', { hidden: [500, 30_000], other: [9000, 14_000, 'A'] }, 'none'],
    ['done, but the accounts cannot be read then', { unreadable: true }, 'none'],
    ['answer lost, and the accounts cannot be read then', { answerLost: true, unreadable: true }, 'none'],
  ])('%s', async (_name, scenario, expected) => {
    const { note, pending, truth } = await play(scenario);
    expect(pending).toBeNull();
    expect(note === null ? 'none' : note.kind === 'answerLost' ? `answerLost ${note.active.email![0]!.toUpperCase()}` : note.kind).toBe(expected);
    if (note?.kind === 'switched') expect(truth).toBe('B');
    expect(io.forget).toHaveBeenCalledTimes(1);
  });

  it('control: a gap during a 9 s check is settled rightly only because the node says that the change runs', async () => {
    const gap: Scenario = { checkMs: 9000, down: [[500, 900]] };
    expect((await play(gap)).note).toMatchObject({ kind: 'switched' });
    scope.stop();
    node.sentAt = null;
    const without = await play({ ...gap, field: false });
    expect(without.note).toMatchObject({ kind: 'answerLost', active: { email: emailOf('A') } });
    // It was wrong: the node switches after its check, and the list takes the note back.
    await advance(10_000);
    expect(activeAccount(since())).toBe('B');
    expect(without.accounts.notes[KIND]).toBeUndefined();
  });

  it('claims nothing while the answer is lost, and says that the node is unreachable after two missed readings', async () => {
    node.scenario = { down: [[500, 12_500]] };
    const accounts = await opened();
    void accounts.switchTo(KIND, 'B');
    await advance(100);
    expect(accounts.pending.value[KIND]).toMatchObject({ accountId: 'B', lost: false, who: { email: emailOf('B') } });
    await advance(500);
    expect(accounts.pending.value[KIND]).toMatchObject({ lost: true });
    expect(accounts.link.value).toBe('ready');
    await advance(16_000);
    expect(accounts.link.value).toBe('unreachable');
    expect(accounts.pending.value[KIND]).toBeDefined();
    await advance(5000);
    expect(accounts.link.value).toBe('ready');
    expect(accounts.notes[KIND]).toMatchObject({ kind: 'switched', notStopped: 0, from: { email: emailOf('A') } });
  });

  it('takes a GraphQL error as the node\'s answer, and says how many agents could not be stopped', async () => {
    const accounts = await opened();
    io.mutate.mockImplementationOnce(() => after(500, () => { throw Object.assign(new Error('nope'), { graphQLErrors: [{ message: 'nope' }] }); }));
    void accounts.switchTo(KIND, 'B');
    await advance(1000);
    expect(accounts.notes[KIND]).toMatchObject({ kind: 'failed' });
    expect(accounts.pending.value[KIND]).toBeUndefined();

    io.mutate.mockImplementationOnce(() => { node.sentAt = Date.now(); return after(2000, () => ({ data: { useAgentRuntimeAccount: { code: null, agentsNotStopped: 2 } } })); });
    void accounts.switchTo(KIND, 'B');
    expect(accounts.notes[KIND]).toBeUndefined();
    await advance(2500);
    expect(accounts.notes[KIND]).toMatchObject({ kind: 'switched', notStopped: 2 });
  });

  it('gives a late answer to the switch it was sent for, never to a newer one of the same runtime', async () => {
    const accounts = await opened();
    let answerFirst!: (value: unknown) => void;
    io.mutate.mockImplementationOnce(() => new Promise((resolve) => { answerFirst = resolve; }));
    void accounts.switchTo(KIND, 'B');
    // Nothing is heard and no change runs: lost after two readings, settled by the next one.
    await advance(10_000);
    expect(accounts.pending.value[KIND]).toBeUndefined();
    io.mutate.mockImplementationOnce(() => new Promise(() => undefined));
    void accounts.switchTo(KIND, 'C');
    answerFirst({ data: { useAgentRuntimeAccount: { code: 'ACCOUNT_NOT_SIGNED_IN' } } });
    await advance(100);
    expect(accounts.pending.value[KIND]).toMatchObject({ accountId: 'C', lost: false });
    expect(accounts.notes[KIND]).toBeUndefined();
  });

  it('switches only to an account of the list, one switch of a runtime at a time', async () => {
    const accounts = await opened();
    void accounts.switchTo(KIND, 'missing');
    void accounts.switchTo('codex_app_server', 'B');
    expect(io.mutate.mock.calls.filter(([options]) => operationName(options.mutation) === 'UseAgentRuntimeAccount')).toHaveLength(0);
    void accounts.switchTo(KIND, 'B');
    void accounts.switchTo(KIND, 'C');
    const sent = io.mutate.mock.calls.filter(([options]) => operationName(options.mutation) === 'UseAgentRuntimeAccount');
    expect(sent.map(([options]) => options.variables)).toEqual([{ runtimeKind: KIND, accountId: 'B' }]);
  });

  it('keeps a note until the next switch, until the screen is left, or until another account comes into use', async () => {
    const accounts = await opened();
    void accounts.switchTo(KIND, 'B');
    await advance(4000);
    expect(accounts.notes[KIND]).toMatchObject({ kind: 'switched' });
    await advance(10_000);
    expect(accounts.notes[KIND]).toBeDefined();
    node.scenario = { other: [since(), since() + 1, 'C'] };
    await advance(4000);
    expect(accounts.notes[KIND]).toBeUndefined();

    node.scenario = {};
    node.sentAt = null;
    await advance(4000);
    void accounts.switchTo(KIND, 'B');
    await advance(4000);
    expect(accounts.notes[KIND]).toBeDefined();
    open.value = false;
    await advance(0);
    expect(accounts.notes[KIND]).toBeUndefined();
  });

  it('goes on reading while a switch is pending after the screen is left, and shows its note on coming back', async () => {
    node.scenario = { stopMs: 10_000 };
    const accounts = await opened();
    void accounts.switchTo(KIND, 'B');
    open.value = false;
    const before = readings();
    await advance(12_000);
    expect(readings()).toBeGreaterThan(before);
    expect(accounts.notes[KIND]).toMatchObject({ kind: 'switched' });
    const settled = readings();
    await advance(20_000);
    expect(readings()).toBe(settled);
    open.value = true;
    await advance(400);
    expect(accounts.notes[KIND]).toMatchObject({ kind: 'switched' });
  });
});

describe('useMobileAccounts: reading', () => {
  it('reads and checks on opening, then reads every 3 s, asking only what a phone shows', async () => {
    const accounts = start();
    expect(accounts.link.value).toBe('loading');
    expect(accounts.checking.value).toBe(true);
    await advance(400);
    expect(accounts.link.value).toBe('ready');
    expect(accounts.checking.value).toBe(false);
    expect(checks()).toBe(1);
    const options = io.query.mock.calls[0]![0];
    expect(options).toMatchObject({ fetchPolicy: 'no-cache', context: { queryDeduplication: false } });
    expect(print(options.query)).not.toMatch(/\b(key|command|step|error)\b/);
    const before = readings();
    await advance(3000 * 3 + 600);
    expect(readings()).toBe(before + 3);
    expect(checks()).toBe(1);
  });

  it('shows the node\'s runtimes without DeepSeek Harness, and without one a check found missing', async () => {
    io.query.mockImplementation(() => after(200, () => ({ data: { agentRuntimes: [
      row(-1, { runtimeKind: 'codex_app_server' }),
      row(-1, { runtimeKind: 'claude_agent_sdk', installed: false, checkedAt: null }),
      row(-1, { runtimeKind: 'antigravity_cli', installed: false }),
      row(-1, { runtimeKind: 'grok_build', checkInProgress: true }),
      row(-1, { runtimeKind: 'deepseek_harness' }),
    ] } })));
    const accounts = await opened();
    expect(accounts.runtimes.value.map((runtime) => runtime.runtimeKind)).toEqual(['codex_app_server', 'claude_agent_sdk', 'grok_build']);
    expect(accounts.checking.value).toBe(true);
  });

  it('says unreachable after one failed first reading, keeps trying, and is ready at the first good one', async () => {
    node.readingsDown = true;
    const accounts = start();
    await advance(4900);
    expect(accounts.link.value).toBe('loading');
    await advance(200);
    expect(accounts.link.value).toBe('unreachable');
    // The request that was given up is ended too.
    expect(io.query.mock.calls[0]![0].context.fetchOptions.signal.aborted).toBe(true);
    node.readingsDown = false;
    await advance(8500);
    expect(accounts.link.value).toBe('ready');
  });

  it('needs two missed readings in a row later: one failed reading changes nothing', async () => {
    const accounts = await opened();
    const fail = () => Promise.reject(new Error('Failed to fetch'));
    io.query.mockImplementationOnce(fail);
    await advance(3100);
    expect(accounts.link.value).toBe('ready');
    await advance(3300);
    io.query.mockImplementationOnce(fail).mockImplementationOnce(fail);
    await advance(3100);
    expect(accounts.link.value).toBe('ready');
    await advance(3100);
    expect(accounts.link.value).toBe('unreachable');
  });

  it('counts an answer with errors as a missed reading', async () => {
    io.query.mockImplementation(() => after(200, () => ({ data: null, errors: [{ message: 'nope' }] })));
    const accounts = await opened();
    expect(accounts.link.value).toBe('unreachable');
    expect(accounts.runtimes.value).toEqual([]);
  });

  it('reads nothing while the page is hidden, and at once when it is visible again', async () => {
    const accounts = await opened();
    visible.value = false;
    await advance(0);
    const before = readings();
    await advance(60_000);
    expect(readings()).toBe(before);
    node.readingsDown = true;
    visible.value = true;
    await advance(0);
    expect(readings()).toBe(before + 1);
    expect(accounts.link.value).toBe('ready');
    // The first reading after the page was hidden: its failure alone says that the node can't be reached.
    await advance(5000);
    expect(accounts.link.value).toBe('unreachable');
  });

  it('does not count a reading that was running when the page was hidden', async () => {
    const accounts = await opened();
    node.readingsDown = true;
    await advance(3000);
    visible.value = false;
    await advance(0);
    node.readingsDown = false;
    visible.value = true;
    await advance(400);
    expect(accounts.link.value).toBe('ready');
    await advance(6000);
    expect(accounts.link.value).toBe('ready');
  });

  it('shows no earlier list on opening again, and stops reading once the screen is left', async () => {
    const accounts = await opened();
    open.value = false;
    await advance(0);
    const before = readings();
    await advance(20_000);
    expect(readings()).toBe(before);
    open.value = true;
    await advance(0);
    expect(accounts.link.value).toBe('loading');
    expect(accounts.runtimes.value).toEqual([]);
    expect(checks()).toBe(2);
    await advance(400);
    expect(accounts.link.value).toBe('ready');
  });

  it('offers Retry again when a check is not answered in time, and reads nothing once its scope ended', async () => {
    node.readingsDown = true;
    io.mutate.mockImplementation(() => new Promise(() => undefined));
    const accounts = start();
    await advance(4900);
    expect(accounts.checking.value).toBe(true);
    await advance(200);
    expect(accounts.checking.value).toBe(false);
    void accounts.check();
    expect(accounts.checking.value).toBe(true);
    scope.stop();
    const before = readings();
    await advance(30_000);
    expect(readings()).toBe(before);
  });
});
