import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, reactive, ref, watch } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import type { ApplicationSurfaceLaunchState } from '~/components/applications/ApplicationSurface.vue';

const mocks = vi.hoisted(() => ({
  retain: vi.fn(),
  release: vi.fn(),
  read: vi.fn(),
  fetchApplications: vi.fn(),
  refused: [] as { id: string; name: string; refusal: string; detail: string }[],
  retry: vi.fn(),
}));

vi.mock('~/services/runningApplications/runningApplicationsFeed', () => ({
  getRunningApplicationsFeed: () => ({ retain: mocks.retain }),
}));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({
    bindingRevision: 0,
    lastReadyError: null,
    waitForBoundBackendReady: vi.fn(async () => true),
    getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }),
  }),
}));
vi.mock('~/stores/applicationStore', () => ({
  useApplicationStore: () => ({
    hasFetched: true,
    applications: [],
    fetchApplications: mocks.fetchApplications,
    unavailableApplications: mocks.refused,
    getCatalogEntryById: (id: string) => mocks.refused.some(app => app.id === id) ? null : ({ id, name: id === 'app-1' ? 'Signal Desk' : 'Notes', iconAssetPath: null }),
  }),
}));
vi.mock('~/utils/application/applicationLaunchReadiness', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/utils/application/applicationLaunchReadiness')>()),
  readApplicationLaunchReadiness: mocks.read,
}));

import MobileApplicationHost from '../MobileApplicationHost.vue';
import { createMobileTestRouter } from '~/composables/mobile/__tests__/mobileTestRouter';
import { useApplicationHostStore } from '~/stores/applicationHostStore';
import { useApplicationLinksStore } from '~/stores/applicationLinksStore';
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore';
import { useVoiceInputStore } from '~/stores/voiceInputStore';

/** The page as the surface reports it; the stub emits it as `ApplicationSurface` does (at once and on every change). */
const surface = ref<ApplicationSurfaceLaunchState>({ state: 'waiting_for_ready', reason: null });
const KeptPageStub = defineComponent({
  name: 'ApplicationKeptPage',
  props: ['applicationId', 'iframeLaunchId', 'presentation'],
  emits: ['launch-state', 'computer-viewer'],
  setup(props, { emit, expose }) {
    expose({ retry: mocks.retry });
    watch(surface, (value) => emit('launch-state', value), { immediate: true });
    return () => h('div', { 'data-testid': 'kept-page', 'data-app': props.applicationId, 'data-presentation': props.presentation });
  },
});
const ConfigureStub = defineComponent({ name: 'MobileApplicationConfigure', emits: ['back', 'saved'], setup: () => () => h('div', { 'data-testid': 'configure' }) });
const ViewerStub = defineComponent({ name: 'MobileDesktopViewer', props: ['target', 'title', 'firstMode'], emits: ['back', 'stream-ended'], setup: () => () => h('div', { 'data-testid': 'desktop-viewer' }) });

const feed = (running: string[], stopped: string[] = [], nodeInstanceId = 'node-1') => useRunningApplicationsStore().applyMessage({
  type: 'RUNNING_APPLICATIONS',
  payload: {
    applications: running.map((applicationId) => ({ applicationId, state: 'RUNNING' as const, workingAgentCount: 0, agentActivityRevision: 0 })),
    stoppedApplicationIds: stopped,
    installedApplicationsRevision: 0,
    nodeInstanceId,
  },
});
const ready = { isLaunchReady: true, blockingReason: null, notice: null, requiredSecretMissing: false };

const mountHost = async (query: Record<string, string> = {}) => {
  const router = await createMobileTestRouter(query);
  const wrapper = mount(MobileApplicationHost, {
    props: { nodeName: 'Office Mac', connected: true },
    global: { plugins: [router], stubs: { ApplicationKeptPage: KeptPageStub, MobileApplicationConfigure: ConfigureStub, MobileDesktopViewer: ViewerStub } },
  });
  await flushPromises();
  return { router, wrapper };
};
/** Enter as the host store does it, without the node: the page is kept and ready at once. */
const enterWithoutNode = () => {
  const host = useApplicationHostStore();
  return vi.spyOn(host, 'enter').mockImplementation((id: string) => { host.attach(id); });
};

beforeEach(() => {
  setActivePinia(createPinia());
  mocks.retain.mockReset().mockReturnValue(mocks.release);
  mocks.release.mockReset();
  mocks.refused = reactive([]);
  mocks.fetchApplications.mockReset().mockResolvedValue([]);
  mocks.read.mockReset().mockResolvedValue(ready);
  mocks.retry.mockReset();
  surface.value = { state: 'waiting_for_ready', reason: null };
});

describe('MobileApplicationHost', () => {
  // ARCH-REV-003 residual risk: the feed stays open from the list into an application and back, and closes on the run
  // list once nothing is kept (DS-005).
  it('keeps the running feed from Applications into an application and back, and releases it on the runs when nothing is kept', async () => {
    enterWithoutNode();
    const { router } = await mountHost();
    expect(mocks.retain).not.toHaveBeenCalled();
    await router.push({ path: '/mobile', query: { screen: 'applications' } });
    await flushPromises();
    expect(mocks.retain).toHaveBeenCalledTimes(1);
    feed(['app-1']);
    await router.push({ path: '/mobile', query: { screen: 'app', app: 'app-1' } });
    await flushPromises();
    expect(useApplicationHostStore().keptApplicationIds).toEqual(['app-1']);
    router.back();
    await flushPromises();
    router.back();
    await flushPromises();
    // On the runs with the page kept: still open (a restart or a stop must still close it).
    expect(router.currentRoute.value.query).toEqual({});
    expect(mocks.retain).toHaveBeenCalledTimes(1);
    expect(mocks.release).not.toHaveBeenCalled();
    useApplicationHostStore().closePage('app-1');
    await flushPromises();
    expect(mocks.release).toHaveBeenCalledTimes(1);
  });

  it('a running application opens at once: "Opening…" until the page is there, then the page under ⋮', async () => {
    const enter = enterWithoutNode();
    feed(['app-1']);
    const { wrapper } = await mountHost({ screen: 'app', app: 'app-1' });
    expect(mocks.read).not.toHaveBeenCalled();
    expect(enter).toHaveBeenCalledWith('app-1', expect.any(String));
    expect(wrapper.get('[data-testid="mobile-application-busy"]').text()).toBe('Opening Signal Desk…');
    expect(wrapper.get('[data-testid="mobile-application-page-app-1"]').attributes('data-presentation')).toBe('phone');
    expect(wrapper.find('[data-testid="mobile-application-menu-button"]').exists()).toBe(false);
    surface.value = { state: 'bootstrapped', reason: null };
    await flushPromises();
    expect(wrapper.find('[data-testid="mobile-application-state"]').exists()).toBe(false);
    expect(wrapper.attributes('data-state')).toBe('open');
    await wrapper.get('[data-testid="mobile-application-menu-button"]').trigger('click');
    expect(wrapper.get('[data-testid="mobile-application-menu"]').text()).toMatch(/Configure\s*Reload page/);
    expect(useApplicationHostStore().controlsMenuOpen).toBe(true);
    const reload = vi.spyOn(useApplicationHostStore(), 'reloadPage');
    await wrapper.get('[data-testid="mobile-application-reload"]').trigger('click');
    expect(reload).toHaveBeenCalledWith('app-1');
  });

  it('an application that isn\'t running starts after its setup reads as ready: "Starting…", never "Opening…"', async () => {
    const enter = enterWithoutNode();
    feed([]);
    const { wrapper } = await mountHost({ screen: 'app', app: 'app-1' });
    expect(mocks.read).toHaveBeenCalledWith(expect.objectContaining({ applicationId: 'app-1', appName: 'Signal Desk', nodeName: 'Office Mac' }));
    expect(enter).toHaveBeenCalledTimes(1);
    expect(wrapper.get('[data-testid="mobile-application-busy"]').text()).toBe('Starting Signal Desk…');
  });

  it('names a refused app reached by link without checking readiness or showing detail; Try again reads the repair', async () => {
    mocks.read.mockImplementation(async () => {
      if (mocks.refused.length) throw new Error("Application 'app-1' was not found.");
      return ready;
    });
    mocks.refused.push({ id: 'app-1', name: 'Reading Room', refusal: 'INVALID', detail: 'Owner diagnostic' });
    const enter = enterWithoutNode();
    const { wrapper } = await mountHost({ screen: 'app', app: 'app-1' });
    expect(wrapper.attributes('data-state')).toBe('open_failed');
    expect(wrapper.get('[data-testid="mobile-application-state-title"]').text()).toBe('Couldn’t open Reading Room');
    expect(wrapper.get('[data-testid="mobile-application-state-text"]').text()).toBe('Its files are damaged.');
    expect(wrapper.get('[data-testid="mobile-application-title"]').text()).toBe('Reading Room');
    expect(wrapper.get('[data-testid="mobile-application-state"]').text()).toContain('RR');
    expect(wrapper.text()).not.toContain('Owner diagnostic');
    expect(mocks.read).not.toHaveBeenCalled();
    expect(enter).not.toHaveBeenCalled();

    mocks.fetchApplications.mockImplementationOnce(async (force) => {
      if (force) mocks.refused.length = 0;
    });
    await wrapper.get('[data-testid="mobile-application-state-try-again"]').trigger('click');
    await flushPromises();
    expect(mocks.fetchApplications).toHaveBeenLastCalledWith(true);
    expect(mocks.read).toHaveBeenCalledTimes(1);
    expect(enter).toHaveBeenCalledWith('app-1', expect.any(String));
  });

  it('not set up: Configure when the phone can finish it, the computer sentence and Try again when a key is missing; nothing starts', async () => {
    const enter = enterWithoutNode();
    feed([]);
    mocks.read.mockResolvedValue({ ...ready, isLaunchReady: false, blockingReason: 'Choose a model for Writer first.' });
    const { wrapper, router } = await mountHost({ screen: 'app', app: 'app-1' });
    expect(wrapper.get('[data-testid="mobile-application-state-title"]').text()).toBe('Signal Desk isn’t set up yet');
    expect(wrapper.get('[data-testid="mobile-application-state-text"]').text()).toBe('Choose a model for Writer first.');
    expect(wrapper.get('[data-testid="mobile-application-state-configure"]').classes()).toContain('bg-blue-600');
    expect(wrapper.find('[data-testid="mobile-application-state-try-again"]').exists()).toBe(false);
    await wrapper.get('[data-testid="mobile-application-state-configure"]').trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ screen: 'app', app: 'app-1', configure: '1' });
    expect(enter).not.toHaveBeenCalled();

    mocks.read.mockResolvedValue({ ...ready, isLaunchReady: false, blockingReason: 'API key is not set.', requiredSecretMissing: true });
    const other = await mountHost({ screen: 'app', app: 'app-2' });
    expect(other.wrapper.get('[data-testid="mobile-application-state-text"]').text()).toBe('Finish setting it up in AutoByteus on your computer.');
    // Try again asks the node again and opens the application once it has been set up.
    mocks.read.mockResolvedValue(ready);
    await other.wrapper.get('[data-testid="mobile-application-state-try-again"]').trigger('click');
    await flushPromises();
    expect(enter).toHaveBeenCalledWith('app-2', expect.any(String));
  });

  it('a refused start says why, with Configure and Try again; a page that fails says "Couldn\'t open" and Try again reloads it', async () => {
    const host = useApplicationHostStore();
    vi.spyOn(host, 'enter').mockImplementation(() => {
      host.launches = { 'app-1': { ...host.getLaunchState('app-1'), status: 'failed', lastError: 'Codex App Server isn’t signed in on Office Mac.' } };
    });
    feed([]);
    const { wrapper } = await mountHost({ screen: 'app', app: 'app-1' });
    expect(wrapper.get('[data-testid="mobile-application-state-title"]').text()).toBe('Couldn’t start Signal Desk');
    expect(wrapper.get('[data-testid="mobile-application-state-text"]').text()).toBe('Codex App Server isn’t signed in on Office Mac.');
    expect(wrapper.findAll('[data-testid="mobile-application-state"] button').map((button) => button.text())).toEqual(['Configure', 'Try again']);

    setActivePinia(createPinia());
    enterWithoutNode();
    feed(['app-1']);
    surface.value = { state: 'failed', reason: 'The page did not answer.' };
    const failed = await mountHost({ screen: 'app', app: 'app-1' });
    expect(failed.wrapper.get('[data-testid="mobile-application-state-title"]').text()).toBe('Couldn’t open Signal Desk');
    await failed.wrapper.get('[data-testid="mobile-application-state-try-again"]').trigger('click');
    expect(mocks.retry).toHaveBeenCalledTimes(1);
  });

  it('the node restarted: the kept page closes and the area says so; stopped on the computer says that instead', async () => {
    enterWithoutNode();
    feed(['app-1']);
    surface.value = { state: 'bootstrapped', reason: null };
    const { wrapper } = await mountHost({ screen: 'app', app: 'app-1' });
    expect(wrapper.attributes('data-state')).toBe('open');
    feed(['app-1'], [], 'node-2');
    await flushPromises();
    expect(useApplicationHostStore().keptApplicationIds).toEqual([]);
    expect(wrapper.get('[data-testid="mobile-application-state-title"]').text()).toBe('Office Mac restarted');
    expect(wrapper.get('[data-testid="mobile-application-state-text"]').text()).toBe('Signal Desk stopped.');

    await wrapper.get('[data-testid="mobile-application-state-try-again"]').trigger('click');
    await flushPromises();
    expect(wrapper.attributes('data-state')).toBe('open');
    feed([], ['app-1'], 'node-2');
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-application-state-title"]').text()).toBe('Signal Desk was stopped');
    expect(wrapper.get('[data-testid="mobile-application-state-text"]').text()).toBe('Stopped from your computer.');
  });

  it('keeps one page: opening another application closes the kept one; reopening the same one shows it as left', async () => {
    const enter = enterWithoutNode();
    feed(['app-1', 'app-2']);
    surface.value = { state: 'bootstrapped', reason: null };
    const { router } = await mountHost({ screen: 'applications' });
    await router.push({ path: '/mobile', query: { screen: 'app', app: 'app-1' } });
    await flushPromises();
    router.back();
    await flushPromises();
    await router.push({ path: '/mobile', query: { screen: 'app', app: 'app-1' } });
    await flushPromises();
    expect(useApplicationHostStore().getLaunchState('app-1').iframeLaunchId).toBeTruthy();
    expect(enter).toHaveBeenCalledTimes(1);
    router.back();
    await flushPromises();
    await router.push({ path: '/mobile', query: { screen: 'app', app: 'app-2' } });
    await flushPromises();
    expect(useApplicationHostStore().keptApplicationIds).toEqual(['app-2']);
  });

  it('shows the application and its menu to the link rules, and asks before an outside link opens', async () => {
    enterWithoutNode();
    feed(['app-1']);
    surface.value = { state: 'bootstrapped', reason: null };
    const { wrapper, router } = await mountHost({ screen: 'app', app: 'app-1' });
    const host = useApplicationHostStore();
    expect(host.shownApplicationId).toBe('app-1');
    const links = useApplicationLinksStore();
    const confirm = vi.spyOn(links, 'confirm').mockReturnValue(true);
    links.pending = { applicationId: 'app-1', url: 'https://example.com/report', shownAt: 0 } as never;
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-application-link-title"]').text()).toBe('Open example.com in your browser?');
    await wrapper.get('[data-testid="mobile-application-link-open"]').trigger('click');
    expect(confirm).toHaveBeenCalledWith(false);
    await router.push({ path: '/mobile', query: { screen: 'applications' } });
    await flushPromises();
    expect(host.shownApplicationId).toBeNull();
  });

  it('autobyteus-39 (app chat voice): holds the microphone notice in its own bar, and draws "Applications" again when it goes', async () => {
    enterWithoutNode();
    const { router, wrapper } = await mountHost();
    feed(['app-1']);
    await router.push({ path: '/mobile', query: { screen: 'app', app: 'app-1' } });
    await flushPromises();
    const bar = wrapper.get('[data-testid="mobile-application-bar"]');
    const back = () => wrapper.get('[data-testid="mobile-application-back"] span');
    expect(back().classes()).not.toContain('sr-only');

    const voice = useVoiceInputStore();
    voice.recordingSource = 'application-chat';
    voice.isRecording = true;
    await flushPromises();
    expect(bar.get('[data-testid="application-microphone-notice"]').text()).toContain('Signal Desk');
    expect(bar.find('[data-testid="application-microphone-notice-cancel"]').exists()).toBe(true);
    expect(back().classes()).toContain('sr-only');
    expect(back().text()).toBe('Applications');

    voice.isRecording = false;
    await flushPromises();
    expect(wrapper.find('[data-testid="application-microphone-notice"]').exists()).toBe(false);
    expect(back().classes()).not.toContain('sr-only');
  });

  it('autobyteus-986: the page\'s computer viewer lies over the application and covers the page; its back and the page going each take one step', async () => {
    enterWithoutNode();
    feed(['app-1']);
    surface.value = { state: 'bootstrapped', reason: null };
    const { wrapper, router } = await mountHost({ screen: 'applications' });
    await router.push({ path: '/mobile', query: { screen: 'app', app: 'app-1' } });
    await flushPromises();
    const host = useApplicationHostStore();
    const reply = vi.fn();
    const open = async (viewId: string) => {
      wrapper.getComponent(KeptPageStub).vm.$emit('computer-viewer', {
        page: { applicationId: 'app-1', iframeLaunchId: host.getLaunchState('app-1').iframeLaunchId, pagePath: '/application-pages/app-1/pass' },
        request: { kind: 'open', viewId, computerId: 'pc', mode: 'control' },
        reply,
      });
      await flushPromises();
    };

    await open('view-1');
    const viewer = wrapper.getComponent(ViewerStub);
    expect(viewer.props()).toEqual({
      target: { kind: 'application-computer', streamUrl: 'ws://127.0.0.1:43123/ws/application-pages/app-1/pass/computers/pc/desktop' },
      title: 'Signal Desk',
      firstMode: 'control',
    });
    expect(host.isPageCovered).toBe(true);
    expect(wrapper.find('[data-testid="mobile-application-page-app-1"]').exists()).toBe(true);
    viewer.vm.$emit('stream-ended', { state: 'disconnected', messageKey: 'x' });
    expect(wrapper.emitted('check-session')).toBeUndefined();
    viewer.vm.$emit('stream-ended', { state: 'not-allowed', messageKey: 'x' });
    expect(wrapper.emitted('check-session')).toHaveLength(1);
    viewer.vm.$emit('back');
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ screen: 'app', app: 'app-1' });
    expect(wrapper.find('[data-testid="desktop-viewer"]').exists()).toBe(false);
    expect(host.isPageCovered).toBe(false);
    expect(reply.mock.calls).toEqual([[{ kind: 'closed', viewId: 'view-1' }]]);

    await open('view-2');
    feed([], ['app-1']);
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ screen: 'app', app: 'app-1' });
    expect(wrapper.find('[data-testid="desktop-viewer"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="mobile-application-state-title"]').text()).toBe('Signal Desk was stopped');
    expect(reply).toHaveBeenLastCalledWith({ kind: 'closed', viewId: 'view-2' });
  });
});
