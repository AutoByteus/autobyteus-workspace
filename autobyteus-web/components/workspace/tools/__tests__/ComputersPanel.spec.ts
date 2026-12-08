import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, reactive } from 'vue';

const fetchNodeDesktop = vi.hoisted(() => vi.fn());
const fetchRunComputers = vi.hoisted(() => vi.fn());
const endpoints = vi.hoisted(() => ({ rest: 'http://node-a.example:8001/rest' }));
const viewed = vi.hoisted(() => ({ context: null as any }));
const activity = vi.hoisted(() => ({ byRun: null as any }));
const tileFocus = vi.hoisted(() => vi.fn());

vi.mock('~/utils/desktopStreamClient', () => ({
  fetchNodeDesktop,
  fetchRunComputers,
  NODE_DESKTOP_TARGET: { kind: 'node' },
}));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => endpoints }),
}));
vi.mock('~/stores/activeContextStore', () => ({
  useActiveContextStore: () => viewed.context,
}));
vi.mock('~/stores/agentActivityStore', () => ({
  useAgentActivityStore: () => ({ getToolActivities: (runId: string) => activity.byRun[runId] ?? [] }),
}));

type Target = { kind: string; computerId?: string };

/** The tile, reduced to its target, its stream-end report and its focus. */
const TileStub = defineComponent({
  name: 'DesktopTile',
  props: { target: { type: Object, required: true } },
  emits: ['stream-ended'],
  setup(props, { expose }) {
    expose({ focus: () => tileFocus((props.target as Target).computerId ?? 'node') });
    return () => h('div', { 'data-testid': 'tile-stub', 'data-target': (props.target as Target).computerId ?? 'node' });
  },
});

// The availability answer and the focus request are kept per window: each case loads the modules afresh.
const mountPanel = async () => {
  const { default: ComputersPanel } = await import('../ComputersPanel.vue');
  const wrapper = mount(ComputersPanel, { global: { stubs: { DesktopTile: TileStub } } });
  await flushPromises();
  return wrapper;
};

const tiles = (wrapper: Awaited<ReturnType<typeof mountPanel>>) =>
  wrapper.findAll('[data-testid="tile-stub"]').map((tile) => tile.attributes('data-target'));

const settledCall = (invocationId: string, toolName: string) => ({ invocationId, toolName, status: 'success' });

describe('ComputersPanel', () => {
  beforeEach(() => {
    vi.resetModules();
    viewed.context = reactive({ activeAgentContext: { state: { runId: 'run-1' } } });
    activity.byRun = reactive({});
  });

  afterEach(() => {
    fetchNodeDesktop.mockReset();
    fetchRunComputers.mockReset();
    tileFocus.mockReset();
    vi.restoreAllMocks();
  });

  it('shows a tile per computer of the viewed run, above the node desktop tile (AC-006)', async () => {
    fetchNodeDesktop.mockResolvedValue({ available: true });
    fetchRunComputers.mockResolvedValue([
      { computerId: 'cmp_aaaaaaaaaa', state: 'ready' },
      { computerId: 'cmp_bbbbbbbbbb', state: 'ready' },
    ]);
    const wrapper = await mountPanel();
    expect(fetchRunComputers).toHaveBeenCalledWith(endpoints, 'run-1');
    expect(tiles(wrapper)).toEqual(['cmp_aaaaaaaaaa', 'cmp_bbbbbbbbbb', 'node']);
  });

  it('shows the computers when the node has no desktop (a Mac node), and a starting one without a screen', async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    fetchRunComputers.mockResolvedValue([
      { computerId: 'cmp_aaaaaaaaaa', state: 'ready' },
      { computerId: 'cmp_bbbbbbbbbb', state: 'starting' },
    ]);
    const wrapper = await mountPanel();
    expect(tiles(wrapper)).toEqual(['cmp_aaaaaaaaaa']);
    expect(wrapper.get('[data-testid="computer-starting"]').text()).toContain('Starting');
    expect(wrapper.find('[data-testid="computers-empty"]').exists()).toBe(false);
  });

  it('says the run has no computers when it has none and the node has no desktop', async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    fetchRunComputers.mockResolvedValue([]);
    const wrapper = await mountPanel();
    expect(wrapper.get('[data-testid="computers-empty"]').text()).toBe('No computers');
    expect(tiles(wrapper)).toEqual([]);
  });

  it('on a Docker node with no computers, shows the node desktop alone', async () => {
    fetchNodeDesktop.mockResolvedValue({ available: true });
    fetchRunComputers.mockResolvedValue([]);
    const wrapper = await mountPanel();
    expect(tiles(wrapper)).toEqual(['node']);
    expect(wrapper.find('[data-testid="computers-empty"]').exists()).toBe(false);
  });

  it("another run's view shows its own computers", async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    fetchRunComputers.mockImplementation(async (_endpoints: unknown, runId: string) =>
      [{ computerId: runId === 'run-1' ? 'cmp_aaaaaaaaaa' : 'cmp_cccccccccc', state: 'ready' }]);
    const wrapper = await mountPanel();
    expect(tiles(wrapper)).toEqual(['cmp_aaaaaaaaaa']);
    viewed.context.activeAgentContext = { state: { runId: 'run-2' } };
    await flushPromises();
    expect(fetchRunComputers).toHaveBeenLastCalledWith(endpoints, 'run-2');
    expect(tiles(wrapper)).toEqual(['cmp_cccccccccc']);
  });

  it("asks again when one of the run's create_computer or destroy_computer calls settles, not for other tools", async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    fetchRunComputers.mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ computerId: 'cmp_aaaaaaaaaa', state: 'ready' }])
      .mockResolvedValueOnce([]);
    const wrapper = await mountPanel();
    expect(fetchRunComputers).toHaveBeenCalledTimes(1);

    activity.byRun['run-1'] = [settledCall('call-0', 'run_bash')];
    await flushPromises();
    expect(fetchRunComputers).toHaveBeenCalledTimes(1);

    activity.byRun['run-1'] = [settledCall('call-0', 'run_bash'), settledCall('call-1', 'create_computer')];
    await flushPromises();
    expect(fetchRunComputers).toHaveBeenCalledTimes(2);
    expect(tiles(wrapper)).toEqual(['cmp_aaaaaaaaaa']);

    activity.byRun['run-1'] = [...activity.byRun['run-1'], settledCall('call-2', 'destroy_computer')];
    await flushPromises();
    expect(fetchRunComputers).toHaveBeenCalledTimes(3);
    expect(tiles(wrapper)).toEqual([]);
  });

  it("asks again when a computer tile's stream ends gone or disconnected, so a removed computer disappears", async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    fetchRunComputers.mockResolvedValueOnce([{ computerId: 'cmp_aaaaaaaaaa', state: 'ready' }]).mockResolvedValue([]);
    const wrapper = await mountPanel();
    wrapper.findComponent(TileStub).vm.$emit('stream-ended', { state: 'too-many', messageKey: 'k' });
    await flushPromises();
    expect(fetchRunComputers).toHaveBeenCalledTimes(1);

    wrapper.findComponent(TileStub).vm.$emit('stream-ended', { state: 'gone', messageKey: 'k' });
    await flushPromises();
    expect(fetchRunComputers).toHaveBeenCalledTimes(2);
    expect(tiles(wrapper)).toEqual([]);
  });

  it("Open computer: the panel connects that computer's tile once it is listed", async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    fetchRunComputers.mockResolvedValue([
      { computerId: 'cmp_aaaaaaaaaa', state: 'ready' },
      { computerId: 'cmp_bbbbbbbbbb', state: 'ready' },
    ]);
    const { useComputerFocus } = await import('~/composables/useComputerFocus');
    const shown: string[] = [];
    await useComputerFocus().openComputer('cmp_bbbbbbbbbb', (tab) => { shown.push(tab); });
    expect(shown).toEqual(['computers']);

    await mountPanel();
    expect(tileFocus).toHaveBeenCalledTimes(1);
    expect(tileFocus).toHaveBeenCalledWith('cmp_bbbbbbbbbb');
    expect(useComputerFocus().focusRequest.value).toBeNull();
  });

  it('Open computer for a computer not listed asks once more, then drops the request', async () => {
    fetchNodeDesktop.mockResolvedValue({ available: false });
    fetchRunComputers.mockResolvedValueOnce([]).mockResolvedValueOnce([{ computerId: 'cmp_aaaaaaaaaa', state: 'ready' }]);
    const { useComputerFocus } = await import('~/composables/useComputerFocus');
    await useComputerFocus().openComputer('cmp_aaaaaaaaaa', () => undefined);
    await mountPanel();
    expect(fetchRunComputers).toHaveBeenCalledTimes(2);
    expect(tileFocus).toHaveBeenCalledWith('cmp_aaaaaaaaaa');

    fetchRunComputers.mockResolvedValue([]);
    await useComputerFocus().openComputer('cmp_gonegonego', () => undefined);
    await flushPromises();
    expect(fetchRunComputers).toHaveBeenCalledTimes(3);
    expect(useComputerFocus().focusRequest.value).toBeNull();
  });

  it("shows that the run's computers or the node desktop cannot be fetched, each with its own Retry", async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    fetchNodeDesktop.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ available: true });
    fetchRunComputers.mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce([{ computerId: 'cmp_aaaaaaaaaa', state: 'ready' }]);
    const wrapper = await mountPanel();
    expect(wrapper.get('[data-testid="computers-error"]').text()).toContain('Cannot list computers');
    expect(wrapper.get('[data-testid="node-desktop-error"]').text()).toContain('Cannot reach node');

    await wrapper.get('[data-testid="computers-error"] button').trigger('click');
    await wrapper.get('[data-testid="node-desktop-error"] button').trigger('click');
    await flushPromises();
    expect(tiles(wrapper)).toEqual(['cmp_aaaaaaaaaa', 'node']);
  });
});
