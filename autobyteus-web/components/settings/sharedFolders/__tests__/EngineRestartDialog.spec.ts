import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import EngineRestartDialog from '../EngineRestartDialog.vue';
import { useManagedComputersStore } from '~/stores/managedComputersStore';

// AC-010 (UC-007 Confirm/Later/Cancel): the restart bar's "Later" is proven directly on the store
// (sharedFoldersStore.spec.ts: `store.later = true`); this is the card itself, opened by the bar's
// "Restart now" (`computers.restartAsk = true`) - its own Confirm and Cancel.
const client = vi.hoisted(() => ({ list: vi.fn(), restartEngine: vi.fn() }));
const endpoints = vi.hoisted(() => ({ rest: 'http://node-a.example:8001/rest' }));

vi.mock('~/utils/computersClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/utils/computersClient')>()),
  computersClient: client,
}));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => endpoints, isEmbeddedWindow: true }),
}));
vi.mock('~/stores/extensionsStore', () => ({ useExtensionsStore: () => ({ update: vi.fn(), remove: vi.fn() }) }));
vi.mock('~/composables/useControlledComputerNodes', () => ({
  useControlledComputerNodes: () => ({ ensure: vi.fn(async () => true), follow: vi.fn(async () => undefined), forget: vi.fn(async () => undefined) }),
}));

const kept = (name: string, computerId: string, state = 'stopped') => ({
  computerId, kind: 'plain', state, owner: { kind: 'user', name }, folders: [], appliedFolders: [],
  nodeId: null, nodeAddress: null, newRelease: null, progress: null, note: null,
});
const temporary = (computerId: string, runId: string) => ({
  ...kept('', computerId, 'ready'),
  owner: { kind: 'run', runId, agentName: 'Researcher', conversation: 'Draft the report', application: null },
});

beforeEach(() => {
  setActivePinia(createPinia());
  client.list.mockReset();
  client.restartEngine.mockReset().mockResolvedValue(undefined);
});

describe('EngineRestartDialog', () => {
  it('Confirm asks the store to restart, naming what closes', async () => {
    client.list.mockResolvedValue({
      computers: [kept('Books', 'c1'), temporary('t1', 'run_1')], limits: { running: 2, kept: 2 }, firstDownload: { plain: true, autobyteus: true },
    });
    const store = useManagedComputersStore();
    await store.refresh();
    store.restartAsk = true;
    const wrapper = mount(EngineRestartDialog);
    expect(wrapper.get('[data-testid="engine-restart-agents"]').text()).toContain('Researcher');
    await wrapper.get('[data-testid="engine-restart-confirm"]').trigger('click');
    expect(client.restartEngine).toHaveBeenCalledTimes(1);
  });

  it('Cancel closes the card and restarts nothing', async () => {
    client.list.mockResolvedValue({ computers: [], limits: { running: 2, kept: 2 }, firstDownload: { plain: true, autobyteus: true } });
    const store = useManagedComputersStore();
    await store.refresh();
    store.restartAsk = true;
    const wrapper = mount(EngineRestartDialog);
    await wrapper.get('[data-testid="engine-restart-cancel"]').trigger('click');
    expect(store.restartAsk).toBe(false);
    expect(client.restartEngine).not.toHaveBeenCalled();
  });
});
