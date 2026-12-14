import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick, reactive } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { NodeRefusal } from '~/utils/computersClient';
import { displayPathIn, inComputerName, useSharedFoldersStore } from '~/stores/sharedFoldersStore';

const client = vi.hoisted(() => ({ list: vi.fn(), add: vi.fn(), setAccess: vi.fn(), remove: vi.fn(), setSharedRootAccess: vi.fn() }));
const computers = vi.hoisted(() => ({ state: null as unknown as { anyRunning: boolean; restartedAt: number } }));

vi.mock('~/utils/computersClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/utils/computersClient')>()),
  sharedFoldersClient: client,
}));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ rest: 'http://node-a.example:8001/rest' }) }),
}));
vi.mock('~/stores/managedComputersStore', () => ({ useManagedComputersStore: () => computers.state }));

const HOME = '/Users/anna';
const folder = (name: string, extra: Record<string, unknown> = {}) => ({
  name, path: `${HOME}/${name}`, writable: false, canBeWritable: true, missing: false, waiting: null, ...extra,
});
let added: ReturnType<typeof folder>[] = [];
const listed = () => ({ sharedRoot: { path: `${HOME}/AutoByteus-Shared`, writable: true, canBeWritable: true, missing: false }, added, maxAdded: 2 });
const refused = (status: number, code: string, details: Record<string, unknown> = {}) => new NodeRefusal(status, code, code, details);
const picker = vi.fn();

beforeEach(() => {
  setActivePinia(createPinia());
  computers.state = reactive({ anyRunning: false, restartedAt: 0 });
  added = [];
  Object.values(client).forEach((spy) => spy.mockReset());
  client.list.mockImplementation(async () => listed());
  picker.mockReset();
  window.electronAPI = { showFolderDialog: picker, openFolder: vi.fn() } as never;
});

describe('sharedFoldersStore', () => {
  it('names a folder as computers see it and shows paths from the home folder', () => {
    expect(inComputerName('  Tax  Papers ')).toBe('tax-papers');
    const shown = displayPathIn(HOME);
    expect([shown(HOME), shown(`${HOME}/Books`), shown('/Volumes/Disk'), displayPathIn(null)(`${HOME}/Books`)])
      .toEqual(['~', '~/Books', '/Volumes/Disk', `${HOME}/Books`]);
  });

  it('shows the node list and counts what waits for the engine restart', async () => {
    added = [folder('Books', { waiting: 'add' }), folder('Gone', { waiting: 'access', missing: true }), folder('Tax')];
    const store = useSharedFoldersStore();
    await store.refresh();
    expect(store.rootFolder).toEqual({ ...listed().sharedRoot, name: 'AutoByteus-Shared', waiting: null });
    expect([store.status, store.maxAdded, store.waitingCount]).toEqual(['loaded', 2, 1]);
    expect(store.displayPath(`${HOME}/Books`)).toBe('~/Books');
  });

  it('adds a picked folder under its own name and points at it', async () => {
    const store = useSharedFoldersStore();
    picker.mockResolvedValueOnce({ canceled: true, path: null });
    await store.startPick();
    picker.mockResolvedValueOnce({ canceled: false, path: `${HOME}/Books` });
    client.add.mockImplementationOnce(async () => { added = [folder('Books', { waiting: 'add' })]; return added[0]; });
    await store.startPick();
    expect(client.add.mock.calls.map((call) => call.slice(1))).toEqual([[`${HOME}/Books`, undefined]]);
    expect([store.added.length, store.recentName, store.draft]).toEqual([1, 'Books', null]);
  });

  it('opens the draft with the node suggestion when the folder name is taken, then marks a taken or invalid name given there', async () => {
    const store = useSharedFoldersStore();
    client.add.mockRejectedValueOnce(refused(409, 'SHARED_FOLDER_NAME_TAKEN', { suggestedName: 'Books 2' }));
    picker.mockResolvedValueOnce({ canceled: false, path: '/Volumes/Disk/Books' });
    await store.startPick();
    expect(store.draft).toEqual({ path: '/Volumes/Disk/Books', name: 'Books 2', problem: null, takenBy: null });
    store.setDraftName('  Old Books ');
    client.add.mockRejectedValueOnce(refused(409, 'SHARED_FOLDER_NAME_TAKEN'));
    await store.submitDraft();
    expect(store.draft).toEqual({ path: '/Volumes/Disk/Books', name: 'Old Books', problem: 'taken', takenBy: 'Old Books' });
    store.setDraftName('Books/old');
    client.add.mockRejectedValueOnce(refused(400, 'SHARED_FOLDER_NAME_INVALID'));
    await store.submitDraft();
    expect(store.draft).toMatchObject({ name: 'Books/old', problem: 'chars', takenBy: null });
    store.setDraftName('   ');
    await store.submitDraft();
    expect(client.add.mock.calls.map((call) => call.slice(1))).toEqual([
      ['/Volumes/Disk/Books', undefined], ['/Volumes/Disk/Books', 'Old Books'], ['/Volumes/Disk/Books', 'Books/old'],
    ]);
    store.cancelDraft();
    expect(store.draft).toBeNull();
  });

  it('shows why a folder cannot be added, and that the list is full without opening the picker', async () => {
    const store = useSharedFoldersStore();
    client.add.mockRejectedValueOnce(refused(400, 'SHARED_FOLDER_REFUSED', { reason: 'insideAdded', entry: 'Books' }));
    picker.mockResolvedValueOnce({ canceled: false, path: `${HOME}/Books/2024` });
    await store.startPick();
    expect(store.refusal).toEqual({ path: `${HOME}/Books/2024`, reason: 'insideAdded', name: 'Books' });
    client.add.mockRejectedValueOnce(refused(409, 'SHARED_FOLDER_LIMIT'));
    picker.mockResolvedValueOnce({ canceled: false, path: `${HOME}/Tax` });
    await store.startPick();
    expect(store.refusal).toEqual({ path: `${HOME}/Tax`, reason: 'full' });
    added = [folder('Books'), folder('Tax')];
    await store.refresh();
    await store.startPick();
    expect(store.refusal).toEqual({ path: '', reason: 'full' });
    expect(picker).toHaveBeenCalledTimes(2);
    client.add.mockRejectedValueOnce(refused(400, 'INVALID_REQUEST'));
    await expect(store.submitDraft()).resolves.toBeUndefined();
    store.draft = { path: '/x', name: 'x', problem: null, takenBy: null };
    await expect(store.submitDraft()).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
  });

  it('notes that running computers keep the access AutoByteus-Shared had', async () => {
    const store = useSharedFoldersStore();
    await store.setAccess(null, false);
    expect(store.runningKeepNote).toBe(false);
    computers.state.anyRunning = true;
    await store.setAccess(null, false);
    expect(store.runningKeepNote).toBe(true);
    client.setAccess.mockResolvedValueOnce(folder('Books', { writable: true, waiting: 'access' }));
    await store.setAccess('Books', true);
    expect([store.runningKeepNote, store.recentName]).toEqual([false, 'Books']);
    expect(client.setSharedRootAccess.mock.calls.map((call) => call[1])).toEqual([false, false]);
    expect(client.setAccess.mock.calls.map((call) => call.slice(1))).toEqual([['Books', true]]);
  });

  it('keeps a removed folder waiting while computers run, and clears what waited once none runs', async () => {
    added = [folder('Books'), folder('Tax', { waiting: 'add' })];
    const store = useSharedFoldersStore();
    await store.refresh();
    computers.state.anyRunning = true;
    store.askRemove('Books');
    await store.confirmRemove();
    store.askRemove('Tax');
    await store.confirmRemove();
    expect(client.remove.mock.calls.map((call) => call[1])).toEqual(['Books', 'Tax']);
    expect(store.removedWaiting).toEqual(['Books']);
    store.later = true;
    computers.state.anyRunning = false;
    await nextTick();
    expect([store.removedWaiting, store.later]).toEqual([[], false]);
  });
});
