import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { NodeRefusal } from '~/utils/computersClient';
import { firstDownload, shownStateOf, useManagedComputersStore } from '~/stores/managedComputersStore';

const client = vi.hoisted(() => ({
  list: vi.fn(), create: vi.fn(), act: vi.fn(), close: vi.fn(), edit: vi.fn(), remove: vi.fn(), accessCode: vi.fn(), restartEngine: vi.fn(),
}));
const ensure = vi.hoisted(() => vi.fn(async () => true));
const follow = vi.hoisted(() => vi.fn(async () => undefined));
const forget = vi.hoisted(() => vi.fn(async () => undefined));
const updateExtension = vi.hoisted(() => vi.fn(async () => undefined));
const removeExtension = vi.hoisted(() => vi.fn(async () => true));
const endpoints = vi.hoisted(() => ({ rest: 'http://node-a.example:8001/rest' }));

vi.mock('~/utils/computersClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/utils/computersClient')>()),
  computersClient: client,
}));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => endpoints, isEmbeddedWindow: true }),
}));
vi.mock('~/stores/extensionsStore', () => ({ useExtensionsStore: () => ({ update: updateExtension, remove: removeExtension }) }));
vi.mock('~/composables/useControlledComputerNodes', () => ({ useControlledComputerNodes: () => ({ ensure, follow, forget }) }));

type Shape = { computerId: string; kind?: 'plain' | 'autobyteus'; state?: string; folders?: string[]; progress?: unknown };
const kept = (name: string, { computerId, kind = 'plain', state = 'stopped', folders = [], progress = null }: Shape) => ({
  computerId, kind, state, owner: { kind: 'user', name }, folders, appliedFolders: folders,
  nodeId: kind === 'autobyteus' ? `srv_${computerId}` : null, nodeAddress: null, newRelease: null, progress, note: null,
});
const temporary = (computerId: string, runId: string, state = 'ready') => ({
  ...kept('', { computerId, state }), owner: { kind: 'run', runId, agentName: 'Researcher', conversation: null, application: null },
});

let computers: unknown[] = [];
const answer = () => ({ computers, limits: { running: 2, kept: 2 }, firstDownload: { plain: true, autobyteus: true } });
const refusal = (code: string, message = `refused: ${code}`) => new NodeRefusal(409, code, message);

beforeEach(() => {
  setActivePinia(createPinia());
  computers = [];
  Object.values(client).forEach((spy) => spy.mockReset());
  client.list.mockImplementation(async () => answer());
  ensure.mockClear();
  follow.mockClear();
  forget.mockClear();
  updateExtension.mockClear();
  removeExtension.mockReset();
  removeExtension.mockResolvedValue(true);
});
afterEach(() => vi.useRealTimers());

describe('managedComputersStore', () => {
  it('shows 8 as the most that stay until the node has answered with its limits', async () => {
    const store = useManagedComputersStore();
    expect(store.limits).toEqual({ running: 4, kept: 8 });
    await store.refresh();
    expect(store.limits).toEqual({ running: 2, kept: 2 });
  });

  it('says when the answer it shows was asked for, a failed answer too; an answer overtaken by a later ask is not it', async () => {
    const clock = vi.spyOn(performance, 'now');
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const store = useManagedComputersStore();
    expect(store.answerAskedAt).toBe(-1);

    clock.mockReturnValue(100);
    let giveFirst!: (value: unknown) => void;
    client.list.mockImplementationOnce(() => new Promise((resolve) => { giveFirst = resolve; }));
    const first = store.refresh();
    clock.mockReturnValue(200);
    await store.refresh();
    expect(store.answerAskedAt).toBe(200);
    giveFirst(answer());
    await first;
    expect(store.answerAskedAt).toBe(200);

    clock.mockReturnValue(300);
    client.list.mockRejectedValueOnce(new Error('down'));
    await store.refresh();
    expect([store.status, store.answerAskedAt]).toEqual(['error', 300]);
    vi.restoreAllMocks();
  });

  it('shows the node list split into kept and temporary computers, with what runs and the limits', async () => {
    computers = [kept('Research', { computerId: 'c1', state: 'ready' }), kept('Books', { computerId: 'c2' }), temporary('t1', 'run_1', 'starting')];
    const store = useManagedComputersStore();
    await store.refresh();
    expect(store.kept.map((computer) => computer.computerId)).toEqual(['c1', 'c2']);
    expect(store.temporary.map((computer) => computer.computerId)).toEqual(['t1']);
    expect(store.running.map((computer) => computer.computerId)).toEqual(['c1', 't1']);
    expect([store.anyRunning, store.runningFull, store.keptFull]).toEqual([true, true, true]);
    expect(store.needsDownload).toEqual({ plain: true, autobyteus: true });
    expect(follow).toHaveBeenCalledWith(store.kept);
    expect(shownStateOf({ state: 'ready' })).toBe('running');
    expect(firstDownload('autobyteus', true)).toEqual({ gb: 1.1, minutes: 2 });
  });

  it('turns a refused action into the row note and asks for the list again', async () => {
    computers = [kept('Research', { computerId: 'c1' })];
    const store = useManagedComputersStore();
    client.act.mockRejectedValueOnce(refusal('COMPUTER_LIMIT_REACHED'));
    expect(await store.startComputer('c1')).toBe(false);
    expect(store.note).toEqual({ id: 'c1', kind: 'runningFull' });
    client.act.mockRejectedValueOnce(refusal('COMPUTER_ENGINE_UNAVAILABLE', 'The engine is not installed.'));
    await store.stopComputer('c1');
    expect(store.note).toEqual({ id: 'c1', kind: 'refused', message: 'The engine is not installed.' });
    client.act.mockResolvedValueOnce({});
    expect(await store.startComputer('c1')).toBe(true);
    expect(store.note).toBeNull();
    expect(client.act.mock.calls.map((call) => call.slice(1))).toEqual([['c1', 'start'], ['c1', 'stop'], ['c1', 'start']]);
    expect(client.list).toHaveBeenCalledTimes(3);
  });

  it('checks a name against the name rules and the other kept computers', async () => {
    computers = [kept('Research', { computerId: 'c1' })];
    const store = useManagedComputersStore();
    await store.refresh();
    expect(store.nameProblem('  ')).toBeNull();
    expect(store.nameProblem('Books/2')).toBe('chars');
    expect(store.nameProblem("Anna's computer – 2")).toBe('chars');
    expect(store.nameProblem("Anna's computer-2")).toBeNull();
    expect(store.nameProblem('research ')).toBe('taken');
    expect(store.nameProblem('Research', 'c1')).toBeNull();
  });

  it('opens a stopped kept computer by starting it first, and does not go there when the start is refused', async () => {
    computers = [kept('Research', { computerId: 'c1' }), temporary('t1', 'run_1')];
    const store = useManagedComputersStore();
    await store.refresh();
    client.act.mockRejectedValueOnce(refusal('COMPUTER_LIMIT_REACHED'));
    await store.open('c1');
    expect(store.goTo).toBeNull();
    client.act.mockResolvedValueOnce({});
    await store.open('c1');
    expect(store.goTo).toMatchObject({ id: 'c1', runId: null });
    await store.open('t1');
    expect(store.goTo).toMatchObject({ id: 't1', runId: 'run_1' });
    expect(client.act).toHaveBeenCalledTimes(2);
  });

  it('makes a computer, closes the form, and opens it once the node says it runs', async () => {
    const store = useManagedComputersStore();
    store.newOpen = true;
    client.create.mockImplementationOnce(async () => {
      computers = [kept('Research', { computerId: 'c9', state: 'starting' })];
      return computers[0];
    });
    expect(await store.create({ name: ' Research ', kind: 'plain', folders: ['AutoByteus-Shared'] })).toBeNull();
    expect(client.create.mock.calls[0][1]).toEqual({ name: 'Research', kind: 'plain', folders: ['AutoByteus-Shared'] });
    expect([store.newOpen, store.recentId, store.goTo]).toEqual([false, 'c9', null]);
    computers = [kept('Research', { computerId: 'c9', state: 'ready' })];
    await store.refresh();
    expect(store.goTo).toMatchObject({ id: 'c9' });
    client.create.mockRejectedValueOnce(refusal('COMPUTER_NAME_TAKEN', 'A computer is already named Research.'));
    expect(await store.create({ name: 'Research', kind: 'plain', folders: [] })).toBe('A computer is already named Research.');
  });

  it('sends only what an edit changed, and restarts a running computer when its folders apply now', async () => {
    computers = [kept('Research', { computerId: 'c1', state: 'ready', folders: ['AutoByteus-Shared'] })];
    const store = useManagedComputersStore();
    await store.refresh();
    client.edit.mockResolvedValue({});
    client.act.mockResolvedValue({});
    await store.saveEdit('c1', { name: 'Books', folders: ['AutoByteus-Shared'], when: 'now' });
    await store.saveEdit('c1', { name: 'Research', folders: ['Books', 'AutoByteus-Shared'], when: 'next' });
    await store.saveEdit('c1', { name: 'Research', folders: ['Books'], when: 'now' });
    expect(client.edit.mock.calls.map((call) => call.slice(1))).toEqual([
      ['c1', { name: 'Books' }], ['c1', { folders: ['Books', 'AutoByteus-Shared'] }], ['c1', { folders: ['Books'] }],
    ]);
    expect(client.act.mock.calls.map((call) => call.slice(1))).toEqual([['c1', 'restart']]);
  });

  it('deletes and closes only the computer the question was about', async () => {
    const store = useManagedComputersStore();
    await store.confirmDelete();
    store.deleteFor = 'c1';
    await store.confirmDelete();
    store.closeFor = 't1';
    await store.confirmClose();
    expect(client.remove.mock.calls.map((call) => call[1])).toEqual(['c1']);
    expect(client.close.mock.calls.map((call) => call[1])).toEqual(['t1']);
    expect([store.deleteFor, store.closeFor]).toEqual([null, null]);
  });

  it('a deleted computer With AutoByteus takes its node entry with it; a refused Delete keeps it (DS-011)', async () => {
    computers = [kept('Books', { computerId: 'c1', kind: 'autobyteus' }), kept('Research', { computerId: 'c2' })];
    const store = useManagedComputersStore();
    await store.refresh();
    client.remove.mockRejectedValueOnce(refusal('COMPUTER_NOT_FOUND'));
    store.deleteFor = 'c1';
    await store.confirmDelete();
    expect(forget).not.toHaveBeenCalled();
    store.deleteFor = 'c1';
    await store.confirmDelete();
    store.deleteFor = 'c2';
    await store.confirmDelete();
    expect(forget.mock.calls).toEqual([['srv_c1']]);
  });

  it("the engine's Remove forgets the kept computers' node entries once it is removed, and none when it is not (DS-016b)", async () => {
    computers = [kept('Books', { computerId: 'c1', kind: 'autobyteus' }), kept('Research', { computerId: 'c2' }), kept('Notes', { computerId: 'c3', kind: 'autobyteus' })];
    const store = useManagedComputersStore();
    await store.refresh();
    removeExtension.mockResolvedValueOnce(false);
    await store.confirmRemoveEngine();
    expect(forget).not.toHaveBeenCalled();
    await store.confirmRemoveEngine();
    expect(removeExtension.mock.calls).toEqual([['computer-engine'], ['computer-engine']]);
    expect(forget.mock.calls).toEqual([['srv_c1'], ['srv_c3']]);
  });

  it('counts as running while the engine restarts, and marks the restart when it is done', async () => {
    const store = useManagedComputersStore();
    store.restartAsk = true;
    let duringRestart: unknown[] = [];
    client.restartEngine.mockImplementationOnce(async () => { duringRestart = [store.phase, store.anyRunning]; });
    await store.restartEngine();
    expect(duringRestart).toEqual(['restarting', true]);
    expect([store.restartAsk, store.phase, store.anyRunning, store.restartedAt]).toEqual([false, 'idle', false, 1]);
    store.updateAsk = true;
    await store.confirmUpdate();
    expect(updateExtension).toHaveBeenCalledWith('computer-engine');
    expect([store.updateAsk, store.restartedAt]).toEqual([false, 2]);
  });

  it('shows a download in GB with the minutes left at the assumed rate, then at the rate it shows', () => {
    vi.useFakeTimers();
    const store = useManagedComputersStore();
    const downloading = (doneBytes: number) => kept('Research', {
      computerId: 'c1', state: 'starting', progress: { what: 'desktop', version: null, doneBytes, totalBytes: 2.4e9 },
    }) as never;
    expect(store.downloadOf(downloading(1.2e9))).toEqual({ what: 'desktop', version: null, doneGb: 1.2, totalGb: 2.4, minutesLeft: 2 });
    vi.advanceTimersByTime(6000);
    expect(store.downloadOf(downloading(2.1e9))?.minutesLeft).toBe(1);
    expect(store.downloadOf(kept('Research', { computerId: 'c1', state: 'starting' }) as never)).toBeNull();
  });

  it('starts a stopped AutoByteus computer for its window, waits while it starts, then adds its node', async () => {
    vi.useFakeTimers();
    computers = [kept('Research', { computerId: 'c1', kind: 'autobyteus' }), kept('Plain', { computerId: 'c2' })];
    const store = useManagedComputersStore();
    await store.refresh();
    expect(await store.readyForWindow('c2')).toBe(false);
    const research = (state: string) => ({ ...answer(), computers: [kept('Research', { computerId: 'c1', kind: 'autobyteus', state })] });
    client.act.mockResolvedValueOnce({});
    client.list.mockResolvedValueOnce(research('starting')).mockResolvedValueOnce(research('ready'));
    const ready = store.readyForWindow('c1');
    await vi.advanceTimersByTimeAsync(1500);
    expect(await ready).toBe(true);
    expect(client.list).toHaveBeenCalledTimes(3);
    expect(ensure).toHaveBeenCalledWith(expect.objectContaining({ computerId: 'c1', state: 'ready' }));
  });

  it('asks for the list while a panel shows it: every 10 s, every 1.5 s while one starts, and stops with the last panel', async () => {
    vi.useFakeTimers();
    const store = useManagedComputersStore();
    const first = store.observe();
    const second = store.observe();
    await vi.advanceTimersByTimeAsync(0);
    expect(client.list).toHaveBeenCalledTimes(1);
    computers = [kept('Research', { computerId: 'c1', state: 'starting' })];
    await vi.advanceTimersByTimeAsync(10_000);
    expect(client.list).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1500);
    expect(client.list).toHaveBeenCalledTimes(3);
    first();
    await vi.advanceTimersByTimeAsync(1500);
    expect(client.list).toHaveBeenCalledTimes(4);
    second();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(client.list).toHaveBeenCalledTimes(4);
  });
});
