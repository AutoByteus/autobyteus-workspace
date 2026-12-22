import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, reactive } from 'vue';

const fetchNodeDesktop = vi.hoisted(() => vi.fn());
const list = vi.hoisted(() => vi.fn());
const act = vi.hoisted(() => vi.fn());
const endpoints = vi.hoisted(() => ({ rest: 'http://node-a.example:8001/rest' }));
const viewed = vi.hoisted(() => ({ context: null as any }));
const activity = vi.hoisted(() => ({ byRun: null as any }));
const tileFocus = vi.hoisted(() => vi.fn());

vi.mock('~/utils/desktopStreamClient', () => ({
  fetchNodeDesktop,
  NODE_DESKTOP_TARGET: { kind: 'node' },
}));
vi.mock('~/utils/computersClient', () => ({
  computersClient: { list, act },
  NodeRefusal: class NodeRefusal extends Error {},
}));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => endpoints, isEmbeddedWindow: true }),
}));
vi.mock('~/stores/activeContextStore', () => ({
  useActiveContextStore: () => viewed.context,
}));
vi.mock('~/stores/agentActivityStore', () => ({
  useAgentActivityStore: () => ({ getToolActivities: (runId: string) => activity.byRun[runId] ?? [] }),
}));
vi.mock('~/composables/useControlledComputerNodes', () => ({
  useControlledComputerNodes: () => ({ ensure: async () => false, follow: async () => undefined }),
}));

type Target = { kind: string; computerId?: string };

/** The tile, reduced to its target, its title, its stream-end report and its focus. */
const TileStub = defineComponent({
  name: 'DesktopTile',
  props: { target: { type: Object, required: true }, label: { type: String, default: undefined }, tag: { type: String, default: undefined } },
  emits: ['stream-ended'],
  setup(props, { expose }) {
    expose({ focus: () => tileFocus((props.target as Target).computerId ?? 'node') });
    return () => h('div', { 'data-testid': 'tile-stub', 'data-target': (props.target as Target).computerId ?? 'node', 'data-label': props.label ?? '', 'data-tag': props.tag ?? '' });
  },
});

const runComputer = (computerId: string, runId: string, state = 'ready', agentName: string | null = null) => ({
  computerId, kind: 'plain', state, owner: { kind: 'run', runId, agentName, conversation: 'Compare prices', application: null },
  folders: [], appliedFolders: [], nodeId: null, nodeAddress: null, newRelease: null, progress: null, note: null,
});
const keptComputer = (computerId: string, name: string, state = 'stopped') => ({
  ...runComputer(computerId, '', state), owner: { kind: 'user', name },
});
const answer = (...computers: unknown[]) => ({ computers, limits: { running: 4, kept: 4 }, firstDownload: { plain: false, autobyteus: false } });

let mounted: VueWrapper | null = null;
// The availability answer, the focus request and the store are kept per window: each case loads the modules afresh.
const mountPanel = async () => {
  const { createPinia, setActivePinia } = await import('pinia');
  const pinia = createPinia();
  setActivePinia(pinia);
  const { default: ComputersPanel } = await import('../../ComputersPanel.vue');
  mounted = mount(ComputersPanel, { global: { plugins: [pinia], stubs: { DesktopTile: TileStub, NuxtLink: { template: '<a data-testid="computers-shared-folders-link"><slot /></a>' } } } });
  await flushPromises();
  return mounted;
};

const tiles = (wrapper: VueWrapper) => wrapper.findAll('[data-testid="tile-stub"]').map((tile) => tile.attributes('data-target'));
const settledCall = (invocationId: string, toolName: string) => ({ invocationId, toolName, status: 'success' });

describe('ComputersPanel', () => {
  beforeEach(() => {
    vi.resetModules();
    viewed.context = reactive({ activeAgentContext: { state: { runId: 'run-1' } } });
    activity.byRun = reactive({});
  });

  afterEach(() => {
    mounted?.unmount();
    mounted = null;
    fetchNodeDesktop.mockReset();
    list.mockReset();
    act.mockReset();
    tileFocus.mockReset();
    delete (window as any).electronAPI;
    vi.restoreAllMocks();
  });

  it("shows a tile per computer of the viewed run, named after its agent and tagged Temporary, above the node desktop tile", async () => {
    fetchNodeDesktop.mockResolvedValue({ available: true });
    list.mockResolvedValue(answer(
      runComputer('cmp_aaaaaaaaaa', 'run-1', 'ready', 'Research Assistant'), runComputer('cmp_bbbbbbbbbb', 'run-1'),
      runComputer('cmp_cccccccccc', 'run-2'), keptComputer('cmp_kkkkkkkkkk', 'Books', 'ready'),
    ));
    const wrapper = await mountPanel();
    expect(list).toHaveBeenCalledWith(endpoints);
    // A browser shows no kept computer: they are managed in the desktop app.
    expect(tiles(wrapper)).toEqual(['cmp_aaaaaaaaaa', 'cmp_bbbbbbbbbb', 'node']);
    const first = wrapper.findAll('[data-testid="tile-stub"]')[0]!;
    expect(first.attributes('data-label')).toBe("Research Assistant's computer");
    expect(first.attributes('data-tag')).toBe('Temporary');
    expect(wrapper.find('[data-testid="computers-shared-folders-link"]').exists()).toBe(false);
  });

  it('shows a starting computer as a full-size tile saying Starting…, without a screen', async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    list.mockResolvedValue(answer(runComputer('cmp_aaaaaaaaaa', 'run-1'), runComputer('cmp_bbbbbbbbbb', 'run-1', 'starting')));
    const wrapper = await mountPanel();
    expect(tiles(wrapper)).toEqual(['cmp_aaaaaaaaaa']);
    expect(wrapper.get('[data-testid="stopped-computer-tile"]').text()).toContain('Starting');
    expect(wrapper.find('[data-testid="computers-empty"]').exists()).toBe(false);
  });

  it('says the run has no computers when it has none and the node has no desktop; a Docker node shows its desktop alone', async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    list.mockResolvedValue(answer());
    const wrapper = await mountPanel();
    expect(wrapper.get('[data-testid="computers-empty"]').text()).toBe('No computers');
    wrapper.unmount();

    // Another window: the node's desktop answer is asked afresh.
    vi.resetModules();
    fetchNodeDesktop.mockResolvedValue({ available: true });
    const docker = await mountPanel();
    expect(tiles(docker)).toEqual(['node']);
  });

  it("another run's view shows its own computers", async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    list.mockResolvedValue(answer(runComputer('cmp_aaaaaaaaaa', 'run-1'), runComputer('cmp_cccccccccc', 'run-2')));
    const wrapper = await mountPanel();
    expect(tiles(wrapper)).toEqual(['cmp_aaaaaaaaaa']);
    viewed.context.activeAgentContext = { state: { runId: 'run-2' } };
    await flushPromises();
    expect(tiles(wrapper)).toEqual(['cmp_cccccccccc']);
  });

  it("asks again when one of the run's create_computer, stop_computer or destroy_computer calls settles, not for other tools", async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    list.mockResolvedValueOnce(answer()).mockResolvedValueOnce(answer(runComputer('cmp_aaaaaaaaaa', 'run-1'))).mockResolvedValue(answer());
    const wrapper = await mountPanel();
    expect(list).toHaveBeenCalledTimes(1);

    activity.byRun['run-1'] = [settledCall('call-0', 'run_bash')];
    await flushPromises();
    expect(list).toHaveBeenCalledTimes(1);

    activity.byRun['run-1'] = [settledCall('call-0', 'run_bash'), settledCall('call-1', 'create_computer')];
    await flushPromises();
    expect(list).toHaveBeenCalledTimes(2);
    expect(tiles(wrapper)).toEqual(['cmp_aaaaaaaaaa']);

    activity.byRun['run-1'] = [...activity.byRun['run-1'], settledCall('call-2', 'destroy_computer')];
    await flushPromises();
    expect(list).toHaveBeenCalledTimes(3);
    expect(tiles(wrapper)).toEqual([]);

    activity.byRun['run-1'] = [...activity.byRun['run-1'], settledCall('call-3', 'stop_computer')];
    await flushPromises();
    expect(list).toHaveBeenCalledTimes(4);
  });

  it("asks again when a computer tile's stream ends gone or disconnected, so a removed computer disappears", async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    list.mockResolvedValueOnce(answer(runComputer('cmp_aaaaaaaaaa', 'run-1'))).mockResolvedValue(answer());
    const wrapper = await mountPanel();
    wrapper.findComponent(TileStub).vm.$emit('stream-ended', { state: 'too-many', messageKey: 'k' });
    await flushPromises();
    expect(list).toHaveBeenCalledTimes(1);

    wrapper.findComponent(TileStub).vm.$emit('stream-ended', { state: 'gone', messageKey: 'k' });
    await flushPromises();
    expect(list).toHaveBeenCalledTimes(2);
    expect(tiles(wrapper)).toEqual([]);
  });

  it("Open computer: the panel connects that computer's tile once it is listed", async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    list.mockResolvedValue(answer(runComputer('cmp_aaaaaaaaaa', 'run-1'), runComputer('cmp_bbbbbbbbbb', 'run-1')));
    const { useComputerFocus } = await import('~/composables/useComputerFocus');
    const shown: string[] = [];
    await useComputerFocus().openComputer('cmp_bbbbbbbbbb', (tab) => { shown.push(tab); });
    expect(shown).toEqual(['computers']);

    await mountPanel();
    expect(tileFocus).toHaveBeenCalledExactlyOnceWith('cmp_bbbbbbbbbb');
    expect(useComputerFocus().focusRequest.value).toBeNull();
  });

  it('Open computer for a computer not listed asks once more, then drops the request', async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    list.mockResolvedValueOnce(answer()).mockResolvedValueOnce(answer(runComputer('cmp_aaaaaaaaaa', 'run-1')));
    const { useComputerFocus } = await import('~/composables/useComputerFocus');
    await useComputerFocus().openComputer('cmp_aaaaaaaaaa', () => undefined);
    await mountPanel();
    expect(list).toHaveBeenCalledTimes(2);
    expect(tileFocus).toHaveBeenCalledWith('cmp_aaaaaaaaaa');

    list.mockResolvedValue(answer());
    await useComputerFocus().openComputer('cmp_gonegonego', () => undefined);
    await flushPromises();
    expect(list).toHaveBeenCalledTimes(3);
    expect(useComputerFocus().focusRequest.value).toBeNull();
  });

  it("shows that the computers or the node desktop cannot be fetched, each with its own Retry", async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    fetchNodeDesktop.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ available: true });
    list.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(answer(runComputer('cmp_aaaaaaaaaa', 'run-1')));
    const wrapper = await mountPanel();
    expect(wrapper.get('[data-testid="computers-error"]').text()).toContain('Cannot list computers');
    expect(wrapper.get('[data-testid="node-desktop-error"]').text()).toContain('Cannot reach node');

    await wrapper.get('[data-testid="computers-error"] button').trigger('click');
    await wrapper.get('[data-testid="node-desktop-error"] button').trigger('click');
    await flushPromises();
    expect(tiles(wrapper)).toEqual(['cmp_aaaaaaaaaa', 'node']);
  });

  it('in the desktop app, the kept computers join the list: a stopped one shows Stopped and Start, which starts it on the node', async () => {
    (window as any).electronAPI = {};
    fetchNodeDesktop.mockResolvedValue({ available: false });
    list.mockResolvedValueOnce(answer(runComputer('cmp_aaaaaaaaaa', 'run-1'), keptComputer('cmp_kkkkkkkkkk', 'Books')))
      .mockResolvedValue(answer(runComputer('cmp_aaaaaaaaaa', 'run-1'), keptComputer('cmp_kkkkkkkkkk', 'Books', 'starting')));
    act.mockResolvedValue(keptComputer('cmp_kkkkkkkkkk', 'Books', 'starting'));
    const wrapper = await mountPanel();
    const stopped = wrapper.get('[data-testid="stopped-computer-tile"]');
    expect(stopped.text()).toContain('Books');
    expect(stopped.text()).toContain('Stopped');
    expect(wrapper.find('[data-testid="computers-shared-folders-link"]').exists()).toBe(true);

    await wrapper.get('[data-testid="stopped-tile-start-cmp_kkkkkkkkkk"]').trigger('click');
    await flushPromises();
    expect(act).toHaveBeenCalledWith(endpoints, 'cmp_kkkkkkkkkk', 'start');
    // It turns on in place: still after the running computer, now Starting…
    expect(wrapper.get('[data-testid="stopped-computer-tile"]').text()).toContain('Starting');
  });
});
