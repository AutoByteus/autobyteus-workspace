import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { useSharedFoldersStore } from '~/stores/sharedFoldersStore';
import { useManagedComputersStore } from '~/stores/managedComputersStore';
import { sharedFoldersClient } from '~/utils/computersClient';
import SharedFoldersPanel from '../SharedFoldersPanel.vue';
import ComputerDialogs from '../ComputerDialogs.vue';

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ isWindowsOwnWindow: true, isEmbeddedWindow: true, getBoundEndpoints: () => ({}) }),
}));
vi.mock('~/utils/windowsOperation', () => ({ windowsOperation: (run: () => Promise<void>) => run() }));
vi.mock('~/composables/useControlledComputerNodes', () => ({ useControlledComputerNodes: () => ({}) }));

const windowsPath = 'D:\\My Files\\AutoByteus-Shared';
const linuxPath = '/home/vncuser/AutoByteus-Shared';
const listed = (missing: boolean) => ({
  sharedRoot: { path: linuxPath, writable: true, canBeWritable: true, missing },
  added: [{ name: 'Books', path: '/mnt/d/Books', writable: false, canBeWritable: true, missing: false, waiting: null }],
  maxAdded: 10,
});

describe('DS-B3a: Windows implicit share', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubGlobal('electronAPI', {
      listWindowsFolders: async () => ({ ok: true, folders: [{ windowsPath, linuxPath, implicit: true, writable: true }] }),
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('uses the node mount state despite the implicit Windows grant, then restores access on refresh', async () => {
    const list = vi.spyOn(sharedFoldersClient, 'list').mockResolvedValue(listed(true));
    const store = useSharedFoldersStore();
    const panel = mount(SharedFoldersPanel);
    try {
      await flushPromises();
      const root = panel.get('[data-testid="shared-folder-row-root"]');
      expect(root.get('[data-testid="shared-folder-missing"]').text()).toBe('Missing');
      expect(root.text()).toContain(windowsPath + ' · not shared right now');
      expect(root.text()).toContain('Your AutoByteus could not share this folder when it started. Restart Your AutoByteus from its ⋯ menu to try again.');
      expect(root.text()).not.toContain('always shared');
      for (const id of ['shared-folder-access-root', 'shared-folder-open-root', 'shared-folders-hint']) {
        expect(root.find('[data-testid="' + id + '"]').exists()).toBe(false);
      }
      list.mockResolvedValue(listed(false));
      await store.refresh();
      await flushPromises();
      expect(root.text()).toContain(windowsPath + ' · always shared');
      expect(root.text()).not.toContain('Restart Your AutoByteus');
      expect(root.find('[data-testid="shared-folder-missing"]').exists()).toBe(false);
      expect(root.find('[data-testid="shared-folder-access-root"]').exists()).toBe(true);
      expect(root.find('[data-testid="shared-folder-open-root"]').exists()).toBe(true);
      expect(root.find('[data-testid="shared-folders-hint"]').exists()).toBe(true);
    } finally { panel.unmount(); }
  });

  it.each(['new', 'kept'])('excludes a missing root from the %s computer choices without forgetting a saved selection', async (mode) => {
    const store = useManagedComputersStore();
    const folders = useSharedFoldersStore();
    folders.list = listed(true);
    vi.spyOn(store, 'byId').mockImplementation(id => id === 'desk' ? {
      computerId: 'desk', kind: 'plain', owner: { kind: 'user', name: 'Desk' }, state: 'stopped',
      folders: ['AutoByteus-Shared'], appliedFolders: [], nodeId: null, nodeAddress: null,
      newRelease: null, progress: null, note: null,
    } : null);
    const dialog = mount(ComputerDialogs, { global: { stubs: { teleport: true } } });
    try {
      if (mode === 'new') store.newOpen = true;
      else store.editFor = 'desk';
      await flushPromises();
      const root = '[data-testid="computer-form-folder-autobyteus-shared"]';
      expect(dialog.find('[data-testid="computer-form-folder-books"]').exists()).toBe(true);
      expect(dialog.find(root).exists()).toBe(false);
      folders.list = { ...listed(true), added: [] };
      await flushPromises();
      expect(dialog.find('[data-testid="computer-form-folders"]').exists()).toBe(false);
      folders.list = listed(false);
      await flushPromises();
      expect((dialog.get(root).element as HTMLInputElement).checked).toBe(mode === 'kept');
    } finally { dialog.unmount(); }
  });
});
