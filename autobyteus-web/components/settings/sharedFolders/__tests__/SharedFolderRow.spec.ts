import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { useSharedFoldersStore } from '~/stores/sharedFoldersStore';
import SharedFolderRow from '../SharedFolderRow.vue';

vi.mock('~/composables/useLocalization', () => ({ useLocalization: () => ({ t: (key: string) => key }) }));
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => ({}) }));
vi.mock('~/stores/managedComputersStore', () => ({
  useManagedComputersStore: () => ({ kept: [], anyRunning: false, restartedAt: 0 }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('Shared folder row (AC-007, AC-008)', () => {
  for (const [kind, name, suffix] of [
    ['shared', 'AutoByteus-Shared', 'root'],
    ['added', 'Tax Papers', 'tax-papers'],
  ] as const) {
    it(`opens and copies the full ${kind} path and only offers removal for added folders`, async () => {
      const pinia = createPinia();
      setActivePinia(pinia);
      const store = useSharedFoldersStore();
      const folder = { name, path: `/Users/anna/${name}`, writable: false, canBeWritable: true, missing: false, waiting: null };
      store.list = {
        sharedRoot: { path: '/Users/anna/AutoByteus-Shared', writable: true, canBeWritable: true, missing: false },
        added: kind === 'added' ? [folder] : [], maxAdded: 10,
      };
      const openFolder = vi.fn().mockResolvedValue(undefined);
      const writeText = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal('electronAPI', { openFolder });
      vi.stubGlobal('navigator', { clipboard: { writeText } });
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const row = mount(SharedFolderRow, { props: { folder, kind }, global: { plugins: [pinia] } });
      const button = (action: string) => row.get(`[data-testid="shared-folder-${suffix}-${action}"]`);
      try {
        expect(row.text()).toContain(`~/${name}`);
        await row.get(`[data-testid="shared-folder-open-${suffix}"]`).trigger('click');
        expect(openFolder).toHaveBeenCalledWith(folder.path);
        await button('more').trigger('click');
        expect(row.find(`[data-testid="shared-folder-${suffix}-remove"]`).exists()).toBe(kind === 'added');
        await button('copy').trigger('click');
        await flushPromises();
        expect(writeText).toHaveBeenCalledWith(folder.path);
        expect(store.copiedPath).toBe(folder.path);
        if (kind === 'added') {
          await button('more').trigger('click');
          await button('remove').trigger('click');
          expect(store.removeFor).toBe(name);
        }
      } finally {
        row.unmount();
      }
    });
  }
});
