import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { computed, ref } from 'vue';
import DesktopTile from '../../DesktopTile.vue';
import { NODE_DESKTOP_TARGET, type DesktopStreamEnd, type NodeDesktopTarget } from '~/utils/desktopStreamClient';

const session = vi.hoisted(() => ({ current: null as any, target: null as unknown }));

vi.mock('~/composables/useVncSession', () => ({
  useVncSession: (target: unknown) => {
    session.target = target;
    return session.current;
  },
}));
vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({
    t: (key: string, params?: Record<string, string>) => (params ? `${key} ${JSON.stringify(params)}` : key),
  }),
}));

const makeSession = () => {
  const connectionStatus = ref<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const mode = ref<'view' | 'control'>('view');
  const streamEnd = ref<DesktopStreamEnd | null>(null);
  return {
    connectionStatus,
    mode,
    streamEnd,
    isConnected: computed(() => connectionStatus.value === 'connected'),
    isConnecting: computed(() => connectionStatus.value === 'connecting'),
    setContainer: vi.fn(),
    refreshViewport: vi.fn(),
    connect: vi.fn((next: 'view' | 'control' = 'view') => {
      mode.value = next;
      streamEnd.value = null;
      connectionStatus.value = 'connecting';
    }),
    disconnect: vi.fn(() => {
      connectionStatus.value = 'disconnected';
      streamEnd.value = null;
    }),
    switchMode: vi.fn(),
  };
};

let visibility: DocumentVisibilityState = 'visible';
const setVisibility = (state: DocumentVisibilityState) => {
  visibility = state;
  document.dispatchEvent(new Event('visibilitychange'));
};

const COMPUTER: DesktopTarget = { kind: 'computer', computerId: 'cmp_0a1b2c3d4e' };

const mountTile = async (target: NodeDesktopTarget = NODE_DESKTOP_TARGET) => {
  const wrapper = mount(DesktopTile, {
    props: { target },
    attachTo: document.body,
    global: { stubs: { Icon: true, Teleport: true }, mocks: { $t: (key: string) => key } },
  });
  await flushPromises();
  return wrapper;
};

describe('DesktopTile', () => {
  beforeEach(() => {
    session.current = makeSession();
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1200);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(675);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('opens a View only stream when it mounts in a visible window', async () => {
    const wrapper = await mountTile();
    expect(session.current.setContainer).toHaveBeenCalledTimes(1);
    expect(session.current.connect).toHaveBeenCalledWith('view');
    wrapper.unmount();
    expect(session.current.disconnect).toHaveBeenCalled();
  });

  it('opens no stream while the window is hidden, and opens one when it becomes visible', async () => {
    visibility = 'hidden';
    await mountTile();
    expect(session.current.connect).not.toHaveBeenCalled();

    setVisibility('visible');
    expect(session.current.connect).toHaveBeenCalledWith('view');
  });

  it('ends the stream when the window is hidden and reconnects in View only when it is visible again', async () => {
    await mountTile();
    session.current.connectionStatus.value = 'connected';
    session.current.mode.value = 'control';
    session.current.connect.mockClear();

    setVisibility('hidden');
    expect(session.current.disconnect).toHaveBeenCalledTimes(1);
    expect(session.current.connect).not.toHaveBeenCalled();

    setVisibility('visible');
    expect(session.current.connect).toHaveBeenCalledTimes(1);
    expect(session.current.connect).toHaveBeenCalledWith('view');
  });

  it('does not reconnect on visibility after the user disconnected', async () => {
    const wrapper = await mountTile();
    session.current.connectionStatus.value = 'connected';
    await flushPromises();
    await wrapper.get('[data-testid="desktop-tile-disconnect"]').trigger('click');
    session.current.connect.mockClear();

    setVisibility('hidden');
    setVisibility('visible');
    expect(session.current.connect).not.toHaveBeenCalled();
    expect(wrapper.get('[data-testid="desktop-tile-connect"]').text())
      .toBe('workspace.components.workspace.tools.DesktopTile.connect');
  });

  it('switches mode with the mode button and shows the current mode', async () => {
    const wrapper = await mountTile();
    session.current.connectionStatus.value = 'connected';
    await flushPromises();

    const modeButton = wrapper.get('[data-testid="desktop-tile-mode"]');
    expect(modeButton.text()).toBe('workspace.components.workspace.tools.DesktopTile.view_only');
    expect(wrapper.get('[data-testid="desktop-tile-status"]').text())
      .toBe('workspace.components.workspace.tools.DesktopTile.connected_view_only');
    await modeButton.trigger('click');
    expect(session.current.switchMode).toHaveBeenCalledWith('control');

    session.current.mode.value = 'control';
    await flushPromises();
    expect(wrapper.get('[data-testid="desktop-tile-mode"]').text())
      .toBe('workspace.components.workspace.tools.DesktopTile.control');
    await wrapper.get('[data-testid="desktop-tile-mode"]').trigger('click');
    expect(session.current.switchMode).toHaveBeenLastCalledWith('view');
  });

  it('offers Reconnect after the node desktop disconnected, and it opens View only', async () => {
    const wrapper = await mountTile();
    session.current.connectionStatus.value = 'disconnected';
    session.current.streamEnd.value = {
      state: 'disconnected',
      messageKey: 'workspace.components.workspace.tools.DesktopTile.desktop_disconnected',
    };
    session.current.mode.value = 'control';
    session.current.connect.mockClear();
    await flushPromises();

    expect(wrapper.get('[data-testid="desktop-tile-status"]').text())
      .toBe('workspace.components.workspace.tools.DesktopTile.desktop_disconnected');
    const reconnect = wrapper.get('[data-testid="desktop-tile-connect"]');
    expect(reconnect.text()).toBe('workspace.components.workspace.tools.DesktopTile.reconnect');
    await reconnect.trigger('click');
    expect(session.current.connect).toHaveBeenCalledWith('view');
  });

  it('shows too many viewers with Retry, which opens View only (AC-021)', async () => {
    const wrapper = await mountTile();
    session.current.connectionStatus.value = 'disconnected';
    session.current.streamEnd.value = {
      state: 'too-many',
      messageKey: 'workspace.components.workspace.tools.DesktopTile.too_many_viewers',
    };
    session.current.connect.mockClear();
    await flushPromises();
    expect(wrapper.get('[data-testid="desktop-tile-status"]').text())
      .toBe('workspace.components.workspace.tools.DesktopTile.too_many_viewers');
    const retry = wrapper.get('[data-testid="desktop-tile-connect"]');
    expect(retry.text()).toBe('workspace.components.workspace.tools.DesktopTile.retry');
    await retry.trigger('click');
    expect(session.current.connect).toHaveBeenCalledWith('view');
  });

  it('offers no Connect when the viewer is not allowed or the node has no shared desktop', async () => {
    const wrapper = await mountTile();
    session.current.connectionStatus.value = 'disconnected';
    for (const end of [
      { state: 'not-allowed', messageKey: 'workspace.components.workspace.tools.DesktopTile.not_allowed' },
      { state: 'unavailable', messageKey: 'workspace.components.workspace.tools.DesktopTile.no_shared_desktop' },
    ] as const) {
      session.current.streamEnd.value = end;
      await flushPromises();
      expect(wrapper.find('[data-testid="desktop-tile-connect"]').exists()).toBe(false);
      expect(wrapper.get('[data-testid="desktop-tile-status"]').text()).toBe(end.messageKey);
    }
  });

  it('shows the node desktop by its title on the node route', async () => {
    const wrapper = await mountTile();
    expect(session.target).toEqual({ kind: 'node' });
    expect(wrapper.get('[data-testid="desktop-tile"]').attributes('data-desktop-target')).toBe('node');
    expect(wrapper.get('[data-testid="desktop-tile-title"]').text()).toBe('workspace.components.workspace.tools.DesktopTile.title');
  });

  it("shows a computer's screen titled by its ID, connecting in View only like the node desktop (AC-006)", async () => {
    const wrapper = await mountTile(COMPUTER);
    expect(session.target).toEqual(COMPUTER);
    expect(wrapper.get('[data-testid="desktop-tile"]').attributes('data-desktop-target')).toBe('cmp_0a1b2c3d4e');
    expect(wrapper.get('[data-testid="desktop-tile-title"]').text())
      .toBe('workspace.components.workspace.tools.DesktopTile.computer_title {"computerId":"cmp_0a1b2c3d4e"}');
    expect(session.current.connect).toHaveBeenCalledWith('view');
  });

  it('says gone for a removed computer, offers no Connect, and reports how the stream ended', async () => {
    const wrapper = await mountTile(COMPUTER);
    session.current.connectionStatus.value = 'disconnected';
    const end = { state: 'gone', messageKey: 'workspace.components.workspace.tools.DesktopTile.computer_gone' } as const;
    session.current.streamEnd.value = end;
    await flushPromises();
    expect(wrapper.get('[data-testid="desktop-tile-status"]').text()).toBe(end.messageKey);
    expect(wrapper.get('[data-testid="desktop-tile-gone"]').text()).toBe(end.messageKey);
    expect(wrapper.find('[data-testid="desktop-tile-connect"]').exists()).toBe(false);
    expect(wrapper.emitted('stream-ended')).toEqual([[end]]);
  });

  it('Open computer focus connects a stopped tile in View only and leaves an open stream alone', async () => {
    const wrapper = await mountTile(COMPUTER);
    session.current.connectionStatus.value = 'connected';
    session.current.mode.value = 'control';
    await flushPromises();
    session.current.connect.mockClear();
    (wrapper.vm as unknown as { focus: () => void }).focus();
    expect(session.current.connect).not.toHaveBeenCalled();

    await wrapper.get('[data-testid="desktop-tile-disconnect"]').trigger('click');
    await flushPromises();
    (wrapper.vm as unknown as { focus: () => void }).focus();
    expect(session.current.connect).toHaveBeenCalledWith('view');
  });
});
