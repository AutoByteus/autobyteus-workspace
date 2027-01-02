import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { computed, ref } from 'vue';
import { flushPromises } from '@vue/test-utils';
import type { ApplicationComputerViewerRequest, ApplicationComputerViewerUpdate } from '@autobyteus/application-sdk-contracts';
import type { MobileApplicationStateId } from '../useMobileApplicationOpening';

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ rest: 'https://node.example:8443/rest' }) }),
}));

import { useMobileApplicationComputer } from '../useMobileApplicationComputer';
import { useMobileNavigation } from '../useMobileNavigation';
import { useApplicationHostStore } from '~/stores/applicationHostStore';
import { useApplicationLinksStore } from '~/stores/applicationLinksStore';
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore';
import { createMobileTestRouter, withSetup } from './mobileTestRouter';

const PAGE_PATH = '/application-pages/app-1/Xc1dummyPageToken0123456789abcdefghijklmnop';
const APP_QUERY = { screen: 'app', app: 'app-1' };
const VIEWER_QUERY = { ...APP_QUERY, computer: '1' };

const run = (running: string[]) => useRunningApplicationsStore().applyMessage({
  type: 'RUNNING_APPLICATIONS',
  payload: {
    applications: running.map((applicationId) => ({ applicationId, state: 'RUNNING' as const, workingAgentCount: 0, agentActivityRevision: 0 })),
    stoppedApplicationIds: [],
    installedApplicationsRevision: 0,
    nodeInstanceId: 'node-1',
  },
});

/** The application shown, with a ready page that runs on the node; the area shows the page itself. */
const setUp = async (query: Record<string, string> = APP_QUERY) => {
  const router = await createMobileTestRouter(query);
  const host = useApplicationHostStore();
  host.attach('app-1');
  host.setShownApplication('app-1');
  run(['app-1']);
  const currentId = ref<string | null>('app-1');
  const stateId = ref<MobileApplicationStateId>('open');
  const launch = computed(() => (currentId.value ? host.launches[currentId.value] ?? null : null));
  const { result } = withSetup(router, () => ({
    computer: useMobileApplicationComputer({ currentId, launch, stateId }),
    navigation: useMobileNavigation(),
  }));
  await flushPromises();
  const launchId = () => host.launches['app-1']?.iframeLaunchId as string;
  const replies: ApplicationComputerViewerUpdate[] = [];
  const ask = async (request: ApplicationComputerViewerRequest, page: { applicationId?: string; iframeLaunchId?: string } = {}) => {
    result.computer.handle({
      page: { applicationId: page.applicationId ?? 'app-1', iframeLaunchId: page.iframeLaunchId ?? launchId(), pagePath: PAGE_PATH },
      request,
      reply: (update) => replies.push(update),
    });
    await flushPromises();
  };
  const open = (viewId = 'view-1', mode: 'view' | 'control' = 'control', page = {}) =>
    ask({ kind: 'open', viewId, computerId: 'computer 1', mode }, page);
  const query_ = () => ({ ...router.currentRoute.value.query });
  const goBack = async () => {
    await new Promise<void>((resolve) => { const stop = router.afterEach(() => { stop(); resolve(); }); router.back(); });
    await flushPromises();
  };
  return { router, host, currentId, stateId, computer: result.computer, navigation: result.navigation, ask, open, replies, query: query_, goBack, launchId };
};

beforeEach(() => {
  setActivePinia(createPinia());
});

// autobyteus-986 DS-002, DS-003, DS-006.
describe('useMobileApplicationComputer', () => {
  it('tells a watching page that there is a viewer, and opens nothing', async () => {
    const phone = await setUp();
    await phone.ask({ kind: 'watch' });
    expect(phone.replies).toEqual([{ kind: 'available' }]);
    expect(phone.computer.view.value).toBeNull();
    expect(phone.query()).toEqual(APP_QUERY);
  });

  it('opens the viewer of the page\'s computer in the asked mode, on its own entry, at the address the page pass gives', async () => {
    const phone = await setUp();
    await phone.open('view-1', 'control');
    expect(phone.query()).toEqual(VIEWER_QUERY);
    expect(phone.computer.view.value).toMatchObject({
      viewId: 'view-1',
      applicationId: 'app-1',
      mode: 'control',
      target: {
        kind: 'application-computer',
        streamUrl: `wss://node.example:8443/ws${PAGE_PATH}/computers/computer%201/desktop`,
      },
    });
    expect(phone.replies).toEqual([]);
  });

  it('ends the view when its entry is gone by Back, and tells the page once', async () => {
    const phone = await setUp();
    await phone.open('view-1', 'view');
    await phone.goBack();
    expect(phone.query()).toEqual(APP_QUERY);
    expect(phone.computer.view.value).toBeNull();
    expect(phone.replies).toEqual([{ kind: 'closed', viewId: 'view-1' }]);
  });

  it('closes on the page\'s close for that view and launch only', async () => {
    const phone = await setUp();
    await phone.open();
    await phone.ask({ kind: 'close', viewId: 'view-9' });
    await phone.ask({ kind: 'close', viewId: 'view-1' }, { iframeLaunchId: 'earlier-launch' });
    expect(phone.query()).toEqual(VIEWER_QUERY);
    expect(phone.computer.view.value?.viewId).toBe('view-1');

    await phone.ask({ kind: 'close', viewId: 'view-1' });
    expect(phone.query()).toEqual(APP_QUERY);
    expect(phone.computer.view.value).toBeNull();
    expect(phone.replies).toEqual([{ kind: 'closed', viewId: 'view-1' }]);
  });

  it('holds one view: a second request is closed at once and the first stays', async () => {
    const phone = await setUp();
    await phone.open('view-1');
    await phone.open('view-2');
    expect(phone.replies).toEqual([{ kind: 'closed', viewId: 'view-2' }]);
    expect(phone.computer.view.value?.viewId).toBe('view-1');
    expect(phone.query()).toEqual(VIEWER_QUERY);
  });

  type Phone = Awaited<ReturnType<typeof setUp>>;
  it.each<[string, (phone: Phone) => void]>([
    ['something covers the page', (phone) => phone.host.setControlsMenuOpen(true)],
    ['a link question is open', () => { useApplicationLinksStore().pending = { applicationId: 'app-1', url: 'https://example.com/' } as never; }],
    ['the application is not the one shown', (phone) => phone.host.setShownApplication(null)],
    ['the node does not run it', () => run([])],
    ['the area shows a state, not the page', (phone) => { phone.stateId.value = 'stopped'; }],
    ['another application is current', (phone) => { phone.currentId.value = 'app-2'; }],
  ])('refuses to open while %s: the page hears closed and no entry is added', async (_name, arrange) => {
    const phone = await setUp();
    const launchId = phone.launchId();
    arrange(phone);
    await phone.open('view-1', 'control', { iframeLaunchId: launchId });
    expect(phone.replies).toEqual([{ kind: 'closed', viewId: 'view-1' }]);
    expect(phone.computer.view.value).toBeNull();
    expect(phone.query()).toEqual(APP_QUERY);
  });

  it('refuses a page of an earlier launch', async () => {
    const phone = await setUp();
    await phone.open('view-1', 'control', { iframeLaunchId: 'earlier-launch' });
    expect(phone.replies).toEqual([{ kind: 'closed', viewId: 'view-1' }]);
    expect(phone.query()).toEqual(APP_QUERY);
  });

  it.each<[string, (phone: Phone) => void]>([
    ['reloaded', (phone) => phone.host.reloadPage('app-1')],
    ['replaced by a state', (phone) => { phone.stateId.value = 'restarted'; }],
    ['left for another application', (phone) => { phone.currentId.value = 'app-2'; }],
  ])('ends the view when its page is %s, one step back', async (_name, happen) => {
    const phone = await setUp();
    await phone.open();
    happen(phone);
    await flushPromises();
    expect(phone.query()).toEqual(APP_QUERY);
    expect(phone.computer.view.value).toBeNull();
    expect(phone.replies).toEqual([{ kind: 'closed', viewId: 'view-1' }]);
  });

  it('a reload with the viewer\'s entry but no view goes to the application itself', async () => {
    const phone = await setUp(VIEWER_QUERY);
    expect(phone.query()).toEqual(APP_QUERY);
    expect(phone.computer.view.value).toBeNull();
    expect(phone.replies).toEqual([]);
  });

  it('the browser\'s Forward to an ended view walks back again', async () => {
    const phone = await setUp();
    await phone.open();
    await phone.goBack();
    phone.router.forward();
    await vi.waitFor(() => expect(phone.query()).toEqual(APP_QUERY));
    await flushPromises();
    expect(phone.computer.view.value).toBeNull();
    expect(phone.replies).toEqual([{ kind: 'closed', viewId: 'view-1' }]);
  });
});
