import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { reactive } from 'vue';
import ExtensionDialogs from '~/components/settings/extensions/ExtensionDialogs.vue';

// autobyteus-808 DS-016b (CRR-001 CR-2): the Computer Engine's Remove goes through the computers store, which forgets
// the kept computers' nodes once it is removed; another extension is removed alone.
const extensions = vi.hoisted(() => ({
  removeFor: null as string | null, logFor: null, logLines: [] as string[], remove: vi.fn(async () => true),
  itemOf: (id: string) => ({ id, name: id, description: '', translations: null, catalogVersion: '1.0.0' }),
}));
const computers = vi.hoisted(() => ({ kept: [] as unknown[], updateAsk: false, refresh: vi.fn(async () => undefined), confirmRemoveEngine: vi.fn(async () => undefined), confirmUpdate: vi.fn() }));

// The same reactive proxy here and in the test: the dialog follows `removeFor`.
vi.mock('~/stores/extensionsStore', async () => { const { reactive } = await import('vue'); return { useExtensionsStore: () => reactive(extensions) }; });
vi.mock('~/stores/managedComputersStore', () => ({ useManagedComputersStore: () => computers }));

const store = reactive(extensions);
beforeEach(() => {
  extensions.remove.mockClear();
  computers.confirmRemoveEngine.mockClear();
  computers.kept = [{ owner: { kind: 'user', name: 'Books' } }];
});

const confirmRemoveOf = async (id: string) => {
  const wrapper = mount(ExtensionDialogs, { props: { nodeName: 'Embedded Node' }, global: { stubs: { Teleport: true } } });
  store.removeFor = id;
  await wrapper.vm.$nextTick();
  await wrapper.vm.$nextTick();
  await wrapper.find('[data-testid="extension-remove-confirm"]').trigger('click');
  wrapper.unmount();
  store.removeFor = null;
};

describe('ExtensionDialogs Remove', () => {
  it("the Computer Engine's Remove goes through the computers store, which forgets its kept computers' nodes", async () => {
    await confirmRemoveOf('computer-engine');
    expect(computers.confirmRemoveEngine).toHaveBeenCalledTimes(1);
    expect(extensions.remove).not.toHaveBeenCalled();
  });

  it('another extension is removed alone', async () => {
    await confirmRemoveOf('voice-input');
    expect(extensions.remove).toHaveBeenCalledWith('voice-input');
    expect(computers.confirmRemoveEngine).not.toHaveBeenCalled();
  });
});
