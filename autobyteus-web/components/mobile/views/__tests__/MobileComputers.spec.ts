// The phone's Computers (autobyteus-996): what the screen shows for the route, from the node's answers. The real store,
// list rule and navigation; the node's two answers and the viewer are stubbed.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, nextTick, reactive } from 'vue';
import type { Router } from 'vue-router';

const fetchNodeDesktop = vi.hoisted(() => vi.fn());
const list = vi.hoisted(() => vi.fn());
const act = vi.hoisted(() => vi.fn());
const endpoints = vi.hoisted(() => ({ rest: 'http://node-a.example:8001/rest' }));
const viewed = vi.hoisted(() => ({ context: null as any }));

vi.mock('~/utils/desktopStreamClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/utils/desktopStreamClient')>()),
  fetchNodeDesktop,
}));
vi.mock('~/utils/computersClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/utils/computersClient')>()),
  computersClient: { list, act },
}));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => endpoints, isEmbeddedWindow: false }),
}));
vi.mock('~/stores/activeContextStore', () => ({ useActiveContextStore: () => viewed.context }));
vi.mock('~/stores/agentActivityStore', () => ({ useAgentActivityStore: () => ({ getToolActivities: () => [] }) }));
vi.mock('~/composables/useControlledComputerNodes', () => ({
  useControlledComputerNodes: () => ({ ensure: async () => false, follow: async () => undefined }),
}));
vi.mock('~/components/mobile/views/MobileDesktopViewer.vue', () => ({
  default: defineComponent({
    name: 'MobileDesktopViewer',
    props: { target: { type: Object, required: true }, title: { type: String, required: true } },
    emits: ['back', 'stream-ended'],
    setup: (props) => () => h('div', { 'data-testid': 'viewer', 'data-target': (props.target as { computerId?: string }).computerId ?? 'node', 'data-title': props.title }),
  }),
}));

const runComputer = (computerId: string, state = 'ready') => ({
  computerId, kind: 'plain', state, owner: { kind: 'run', runId: 'run-1', agentName: 'Researcher', conversation: null, application: null },
  folders: [], appliedFolders: [], nodeId: null, nodeAddress: null, newRelease: null, progress: null as unknown, note: null,
});
const keptComputer = (computerId: string, name: string, state = 'stopped') => ({ ...runComputer(computerId, state), owner: { kind: 'user', name } });
const answer = (...computers: unknown[]) => ({ computers, limits: { running: 4, kept: 8 }, firstDownload: { plain: false, autobyteus: false } });

const ROW = 'agent:run-1';
let mounted: VueWrapper | null = null;
let router: Router;

/** A page of the phone: its own store, and the node desktop's answer is asked anew. */
const openPage = async () => {
  const { createPinia, setActivePinia } = await import('pinia');
  const pinia = createPinia();
  setActivePinia(pinia);
  return pinia;
};
/** Over the run screen, as the ⋮ menu and a card open it; `reload`: with nothing under it. */
const show = async (keys: Record<string, string> = {}, { pinia, reload }: { pinia?: Awaited<ReturnType<typeof openPage>>; reload?: boolean } = {}) => {
  const { createMobileTestRouter } = await import('~/composables/mobile/__tests__/mobileTestRouter');
  const asked = { row: ROW, screen: 'desktop', ...keys };
  router = await createMobileTestRouter(reload ? asked : { row: ROW, screen: 'run' });
  if (!reload) await router.push({ path: '/mobile', query: asked });
  const { default: MobileComputers } = await import('../MobileComputers.vue');
  mounted = mount(MobileComputers, { props: { pageVisible: true }, global: { plugins: [router, pinia ?? await openPage()] } });
  await flushPromises();
  return mounted;
};

const query = () => ({ ...router.currentRoute.value.query });
const rows = (wrapper: VueWrapper) => wrapper.findAll('[data-testid="mobile-computer-row"]').map((row) => row.attributes('data-computer'));
const row = (wrapper: VueWrapper, id: string) => wrapper.get(`[data-testid="mobile-computer-row"][data-computer="${id}"]`);
const viewer = (wrapper: VueWrapper) => wrapper.find('[data-testid="viewer"]');
const endStream = async (wrapper: VueWrapper, state: string) => {
  wrapper.getComponent({ name: 'MobileDesktopViewer' }).vm.$emit('stream-ended', { state, messageKey: 'x' });
  await flushPromises();
};

describe('MobileComputers', () => {
  beforeEach(() => {
    vi.resetModules();
    viewed.context = reactive({ activeAgentContext: { state: { runId: 'run-1' } } });
    fetchNodeDesktop.mockResolvedValue({ available: false });
    list.mockResolvedValue(answer());
  });

  afterEach(() => {
    mounted?.unmount();
    mounted = null;
    fetchNodeDesktop.mockReset();
    list.mockReset();
    act.mockReset();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("lists the run's computers, the ones the user keeps and the node desktop, each with its state", async () => {
    fetchNodeDesktop.mockResolvedValue({ available: true });
    list.mockResolvedValue(answer(runComputer('cmp_t'), keptComputer('cmp_books', 'Books', 'ready'), keptComputer('cmp_travel', 'Travel'),
      { ...runComputer('cmp_other'), owner: { kind: 'run', runId: 'run-2', agentName: 'Other', conversation: null, application: null } }));
    const wrapper = await show();

    expect(wrapper.get('[data-testid="mobile-screen-title"]').text()).toBe('Computers');
    // A computer that was stopped when first seen comes after the running ones, as on the desktop.
    expect(rows(wrapper)).toEqual(['cmp_t', 'cmp_books', 'cmp_travel', 'node-desktop']);
    expect(row(wrapper, 'cmp_t').text()).toContain("Researcher's computer");
    expect(row(wrapper, 'cmp_t').get('[data-testid="mobile-computer-row-state"]').text()).toBe('Running · Temporary');
    expect(row(wrapper, 'cmp_books').get('[data-testid="mobile-computer-row-state"]').text()).toBe('Running');
    expect(row(wrapper, 'cmp_travel').get('[data-testid="mobile-computer-row-state"]').text()).toBe('Stopped');
    expect(row(wrapper, 'cmp_travel').find('[data-testid="mobile-computer-row-start"]').exists()).toBe(true);
    expect(row(wrapper, 'cmp_t').element.tagName).toBe('BUTTON');
    expect(row(wrapper, 'cmp_travel').element.tagName).toBe('DIV');
    expect(row(wrapper, 'node-desktop').text()).toBe('Node desktop');
  });

  it("a tap opens the computer's viewer under its name; ← gives the list back", async () => {
    list.mockResolvedValue(answer(runComputer('cmp_t')));
    const wrapper = await show();
    await row(wrapper, 'cmp_t').trigger('click');
    await flushPromises();
    expect(query()).toEqual({ row: ROW, screen: 'desktop', computerId: 'cmp_t' });
    expect(viewer(wrapper).attributes()).toMatchObject({ 'data-target': 'cmp_t', 'data-title': "Researcher's computer" });
    wrapper.getComponent({ name: 'MobileDesktopViewer' }).vm.$emit('back');
    await flushPromises();
    expect(query()).toEqual({ row: ROW, screen: 'desktop' });
    expect(rows(wrapper)).toEqual(['cmp_t']);
  });

  it('decides only from a list asked for since he arrived, not from the one of his last look', async () => {
    const pinia = await openPage();
    const { useManagedComputersStore } = await import('~/stores/managedComputersStore');
    list.mockResolvedValue(answer(keptComputer('cmp_k', 'Books')));
    await useManagedComputersStore().refresh();
    let give!: (value: unknown) => void;
    list.mockImplementation(() => new Promise((resolve) => { give = resolve; }));
    await new Promise((resolve) => setTimeout(resolve, 2));

    // Opened at that computer (its card): the old list says Stopped, so nothing is decided from it.
    const wrapper = await show({ computerId: 'cmp_k' }, { pinia });
    expect(wrapper.get('[data-testid="mobile-computers-checking"]').text()).toBe("Checking this run's computers…");
    expect(viewer(wrapper).exists()).toBe(false);
    expect(query()).toEqual({ row: ROW, screen: 'desktop', computerId: 'cmp_k' });

    give(answer(keptComputer('cmp_k', 'Books', 'ready')));
    await flushPromises();
    expect(viewer(wrapper).attributes('data-target')).toBe('cmp_k');
    expect(query()).toEqual({ row: ROW, screen: 'desktop', computerId: 'cmp_k' });
  });

  it("goes straight to the node desktop when there is nothing else, in the list's place (one tap, as before)", async () => {
    fetchNodeDesktop.mockResolvedValue({ available: true });
    const wrapper = await show();
    expect(query()).toEqual({ row: ROW, screen: 'desktop', nodeDesktop: '1' });
    expect(viewer(wrapper).attributes()).toMatchObject({ 'data-target': 'node', 'data-title': 'Computers' });
    router.back();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(query()).toEqual({ row: ROW, screen: 'run' });
  });

  it('that is decided on arrival only: not for a list he comes back to from a viewer, nor for one he is looking at', async () => {
    fetchNodeDesktop.mockResolvedValue({ available: true });
    // Reloaded at a computer that is gone: ← is the list, with nothing in it but the node desktop.
    list.mockResolvedValue(answer());
    const atViewer = await show({ computerId: 'cmp_gone' }, { reload: true });
    atViewer.getComponent({ name: 'MobileDesktopViewer' }).vm.$emit('back');
    await new Promise((resolve) => setTimeout(resolve, 5));
    await flushPromises();
    expect(query()).toEqual({ row: ROW, screen: 'desktop' });
    expect(rows(atViewer)).toEqual(['node-desktop']);
    atViewer.unmount();

    vi.resetModules();
    list.mockResolvedValue(answer(runComputer('cmp_t')));
    const atList = await show();
    expect(rows(atList)).toEqual(['cmp_t', 'node-desktop']);
    list.mockResolvedValue(answer());
    const { useManagedComputersStore } = await import('~/stores/managedComputersStore');
    await useManagedComputersStore().refresh();
    await flushPromises();
    expect(rows(atList)).toEqual(['node-desktop']);
    expect(query()).toEqual({ row: ROW, screen: 'desktop' });
  });

  it("says when the run has no computer and the node no desktop, in the desktop tab's words", async () => {
    const wrapper = await show();
    expect(wrapper.get('[data-testid="mobile-computers-empty"]').text()).toBe('This run has no computers.');
    expect(rows(wrapper)).toEqual([]);
  });

  it('offers Retry when the list or the node could not be asked', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    fetchNodeDesktop.mockRejectedValueOnce(new Error('down')).mockResolvedValue({ available: true });
    list.mockRejectedValueOnce(new Error('down')).mockResolvedValue(answer(runComputer('cmp_t')));
    const wrapper = await show();
    expect(query()).toEqual({ row: ROW, screen: 'desktop' });
    expect(wrapper.find('[data-testid="mobile-computers-empty"]').exists()).toBe(false);

    await wrapper.get('[data-testid="mobile-computers-error"] button').trigger('click');
    await flushPromises();
    expect(rows(wrapper)).toEqual(['cmp_t']);
    await wrapper.get('[data-testid="mobile-node-desktop-error"] button').trigger('click');
    await flushPromises();
    expect(rows(wrapper)).toEqual(['cmp_t', 'node-desktop']);
  });

  it.each(['stopped', 'starting', 'stopping'])('a %s computer has no screen: its card leads to the list, where its state shows', async (state) => {
    list.mockResolvedValue(answer(keptComputer('cmp_k', 'Books', state)));
    const wrapper = await show({ computerId: 'cmp_k' });
    await flushPromises();
    expect(query()).toEqual({ row: ROW, screen: 'desktop' });
    expect(viewer(wrapper).exists()).toBe(false);
    expect(rows(wrapper)).toEqual(['cmp_k']);
  });

  it('opens the viewer for a computer that is not listed, or when the list cannot be asked: the viewer says what is wrong', async () => {
    const gone = await show({ computerId: 'cmp_gone' });
    expect(viewer(gone).attributes()).toMatchObject({ 'data-target': 'cmp_gone', 'data-title': 'Computers' });
    gone.unmount();

    vi.resetModules();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    list.mockRejectedValue(new Error('down'));
    const unasked = await show({ computerId: 'cmp_t' });
    expect(viewer(unasked).attributes('data-target')).toBe('cmp_t');
  });

  it('asks the list again when the stream ends as gone: a removed computer keeps its viewer, under its name', async () => {
    list.mockResolvedValue(answer(runComputer('cmp_t')));
    const wrapper = await show({ computerId: 'cmp_t' });
    const asked = list.mock.calls.length;
    await endStream(wrapper, 'not-allowed');
    expect(list).toHaveBeenCalledTimes(asked);

    list.mockResolvedValue(answer());
    await endStream(wrapper, 'gone');
    expect(list).toHaveBeenCalledTimes(asked + 1);
    expect(viewer(wrapper).attributes()).toMatchObject({ 'data-target': 'cmp_t', 'data-title': "Researcher's computer" });
    expect(query()).toEqual({ row: ROW, screen: 'desktop', computerId: 'cmp_t' });
  });

  it('a computer that stopped while viewed takes him to the list', async () => {
    list.mockResolvedValue(answer(keptComputer('cmp_k', 'Books', 'ready')));
    const wrapper = await show();
    await row(wrapper, 'cmp_k').trigger('click');
    await flushPromises();
    list.mockResolvedValue(answer(keptComputer('cmp_k', 'Books', 'stopped')));
    await endStream(wrapper, 'disconnected');
    await new Promise((resolve) => setTimeout(resolve, 5));
    await flushPromises();
    expect(query()).toEqual({ row: ROW, screen: 'desktop' });
    expect(row(wrapper, 'cmp_k').find('[data-testid="mobile-computer-row-start"]').exists()).toBe(true);
  });

  it('asks nothing while the page is hidden, and at once when it is back', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    list.mockResolvedValue(answer(runComputer('cmp_t')));
    const wrapper = await show();
    const asked = list.mock.calls.length;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(list).toHaveBeenCalledTimes(asked + 1);

    await wrapper.setProps({ pageVisible: false });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(list).toHaveBeenCalledTimes(asked + 1);

    await wrapper.setProps({ pageVisible: true });
    await nextTick();
    expect(list).toHaveBeenCalledTimes(asked + 2);
    expect(rows(wrapper)).toEqual(['cmp_t']);
  });

  it('Start starts a stopped computer; while it starts the row says so with its download, then it opens on a tap', async () => {
    list.mockResolvedValue(answer(keptComputer('cmp_k', 'Books')));
    const wrapper = await show();
    act.mockImplementation(async () => {
      list.mockResolvedValue(answer({ ...keptComputer('cmp_k', 'Books', 'starting'), progress: { what: 'desktop', version: null, doneBytes: 0, totalBytes: 1.2e9 } }));
    });
    await row(wrapper, 'cmp_k').get('[data-testid="mobile-computer-row-start"]').trigger('click');
    await flushPromises();
    expect(act).toHaveBeenCalledWith(endpoints, 'cmp_k', 'start');
    expect(row(wrapper, 'cmp_k').get('[data-testid="mobile-computer-row-state"]').text()).toBe('Starting…');
    expect(row(wrapper, 'cmp_k').find('[data-testid="mobile-computer-row-download"]').exists()).toBe(true);
    expect(row(wrapper, 'cmp_k').find('[data-testid="mobile-computer-row-start"]').exists()).toBe(false);

    list.mockResolvedValue(answer(keptComputer('cmp_k', 'Books', 'ready')));
    const { useManagedComputersStore } = await import('~/stores/managedComputersStore');
    await useManagedComputersStore().refresh();
    await flushPromises();
    await row(wrapper, 'cmp_k').trigger('click');
    await flushPromises();
    expect(viewer(wrapper).attributes()).toMatchObject({ 'data-target': 'cmp_k', 'data-title': 'Books' });
  });

  it("says under the row why a Start was refused: four running, or the node's own words", async () => {
    list.mockResolvedValue(answer(keptComputer('cmp_k', 'Books')));
    const wrapper = await show();
    const { NodeRefusal } = await import('~/utils/computersClient');
    const note = () => row(wrapper, 'cmp_k').get('[data-testid="mobile-computer-row-note"]').text();

    act.mockRejectedValue(new NodeRefusal(409, 'COMPUTER_LIMIT_REACHED', 'full'));
    await row(wrapper, 'cmp_k').get('[data-testid="mobile-computer-row-start"]').trigger('click');
    await flushPromises();
    expect(note()).toContain('4');

    act.mockRejectedValue(new NodeRefusal(409, 'COMPUTER_ENGINE_NOT_INSTALLED', 'Install the Computer Engine.'));
    await row(wrapper, 'cmp_k').get('[data-testid="mobile-computer-row-start"]').trigger('click');
    await flushPromises();
    expect(note()).toContain('Install the Computer Engine.');
  });
});
