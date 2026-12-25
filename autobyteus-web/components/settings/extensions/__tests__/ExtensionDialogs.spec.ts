import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { reactive } from 'vue';
import ExtensionDialogs from '~/components/settings/extensions/ExtensionDialogs.vue';

// autobyteus-808 DS-016b (CRR-001 CR-2): the Computer Engine's Remove goes through the computers store, which forgets
// the kept computers' nodes once it is removed; another extension is removed alone.
const extensions = vi.hoisted(() => ({
  removeFor: null as string | null, logFor: null, logLines: [] as string[], remove: vi.fn(async () => true),
  turnOffFor: null as string | null, setEnabled: vi.fn(async () => undefined), warning: null as { text: string; translations: null } | null, removeWarning: null as { text: string; translations: null } | null,
  itemOf(id: string) {
    const provides = id === 'shared-file-system' ? 'shared-file-system' : null;
    return { id, name: id === 'shared-file-system' ? 'Shared File System' : id, description: '', translations: null, catalogVersion: '1.0.0', provides, enabled: true, turnOffWarning: this.warning, removeWarning: this.removeWarning };
  },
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

  it('autobyteus-945: an extension that says what Remove ends shows its own text, with this node\'s name', async () => {
    const wrapper = mount(ExtensionDialogs, { props: { nodeName: 'Home Mac' }, global: { stubs: { Teleport: true } } });
    extensions.removeWarning = { text: 'Removing ends the VPN on {node} for: Laptop, Pixel 9.', translations: null };
    store.removeFor = 'private-network-autobyteus';
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    expect(wrapper.get('[data-testid="extension-remove-dialog"]').text()).toContain('Removing ends the VPN on Home Mac for: Laptop, Pixel 9.');
    wrapper.unmount();
    store.removeFor = null;
    extensions.removeWarning = null;
  });

  it('AC-005: Cancel closes the dialog and removes nothing', async () => {
    const wrapper = mount(ExtensionDialogs, { props: { nodeName: 'Embedded Node' }, global: { stubs: { Teleport: true } } });
    store.removeFor = 'voice-input';
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    await wrapper.find('[data-testid="extension-remove-dialog"] button').trigger('click'); // Cancel is the first button in the dialog's footer
    expect(store.removeFor).toBe(null);
    expect(extensions.remove).not.toHaveBeenCalled();
    expect(computers.confirmRemoveEngine).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});

describe('ExtensionDialogs engine Update card (autobyteus-808 flow 5.9, AC-012)', () => {
  beforeEach(() => { computers.confirmUpdate.mockClear(); computers.updateAsk = false; });

  it('Confirm asks the computers store to update, which carries out the real version transition', async () => {
    computers.updateAsk = true; // `computers` is a plain mock object (not reactive), so the flag must be set before mount
    const wrapper = mount(ExtensionDialogs, { props: { nodeName: 'Embedded Node' }, global: { stubs: { Teleport: true } } });
    await wrapper.vm.$nextTick();
    await wrapper.find('[data-testid="engine-update-confirm"]').trigger('click');
    expect(computers.confirmUpdate).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('Cancel closes the card and starts no update (no success on failure or cancellation; state is kept)', async () => {
    computers.updateAsk = true;
    const wrapper = mount(ExtensionDialogs, { props: { nodeName: 'Embedded Node' }, global: { stubs: { Teleport: true } } });
    await wrapper.vm.$nextTick();
    await wrapper.find('[data-testid="engine-update-cancel"]').trigger('click');
    expect(computers.updateAsk).toBe(false);
    expect(computers.confirmUpdate).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});

describe('ExtensionDialogs Shared File System (autobyteus-834)', () => {
  const open = async () => {
    const wrapper = mount(ExtensionDialogs, { props: { nodeName: 'Embedded Node' }, global: { stubs: { Teleport: true } }, attachTo: document.body });
    await wrapper.vm.$nextTick();
    return wrapper;
  };

  it('Turn off says what stops, with this node\'s name, starts on Cancel, and turns off only on confirm', async () => {
    extensions.warning = { text: '{node} stops sharing projects. Agents working in that folder get errors.', translations: null };
    const wrapper = await open();
    store.turnOffFor = 'shared-file-system';
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    const dialog = wrapper.get('[data-testid="extension-turn-off-dialog"]');
    expect(dialog.text()).toContain('Turn off Shared File System?');
    expect(dialog.text()).toContain('Embedded Node stops sharing projects. Agents working in that folder get errors.');
    expect(document.activeElement).toBe(wrapper.get('[data-testid="extension-turn-off-cancel"]').element);
    await wrapper.get('[data-testid="extension-turn-off-cancel"]').trigger('click');
    expect(wrapper.find('[data-testid="extension-turn-off-dialog"]').exists()).toBe(false);
    expect(extensions.setEnabled).not.toHaveBeenCalled();
    store.turnOffFor = 'shared-file-system';
    await wrapper.vm.$nextTick();
    await wrapper.get('[data-testid="extension-turn-off-confirm"]').trigger('click');
    expect(extensions.setEnabled).toHaveBeenCalledWith('shared-file-system', false);
    store.turnOffFor = null;
    wrapper.unmount();
  });

  it('Remove has this role\'s own text', async () => {
    const wrapper = await open();
    store.removeFor = 'shared-file-system';
    await wrapper.vm.$nextTick();
    expect(wrapper.get('[data-testid="extension-remove-dialog"]').text()).toContain('This deletes Shared File System from Embedded Node. It stops sharing and disconnects first');
    store.removeFor = null;
    wrapper.unmount();
  });
});
