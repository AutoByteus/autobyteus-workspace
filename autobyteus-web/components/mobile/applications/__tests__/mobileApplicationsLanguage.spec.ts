import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { catalogAnswer, nodeApplication, nodeRefusedApplication } from '~/test-support/applicationCatalogFixture';

const query = vi.hoisted(() => vi.fn());
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ bindingRevision: 0, waitForBoundBackendReady: async () => true, getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}));
vi.mock('~/utils/application/applicationLaunchReadiness', () => ({
  readApplicationLaunchReadiness: async () => ({ isLaunchReady: true, blockingReason: null, notice: null, requiredSecretMissing: false }),
}));
vi.mock('~/composables/useAvatarObjectUrl', () => ({ useAvatarObjectUrl: () => ({ src: { value: null }, onError: vi.fn() }) }));

vi.mock('~/services/runningApplications/runningApplicationsFeed', () => ({ getRunningApplicationsFeed: () => ({ retain: () => vi.fn() }) }));

import MobileApplicationHost from '../MobileApplicationHost.vue';
import MobileApplicationsScreen from '../MobileApplicationsScreen.vue';
import { createMobileTestRouter } from '~/composables/mobile/__tests__/mobileTestRouter';
import { useApplicationHostStore } from '~/stores/applicationHostStore';
import { useApplicationStore } from '~/stores/applicationStore';

beforeEach(async () => { setActivePinia(createPinia()); await localizationRuntime.setPreference('zh-CN'); });
afterEach(async () => { await localizationRuntime.setPreference('en'); });

// autobyteus-1001 (AC-008): the phone reads the same store, so its list and an application's header are in the phone app's
// language too.
it('lists the phone\'s applications, runnable and refused, by their translated texts', async () => {
  query.mockResolvedValue(catalogAnswer([
    nodeApplication({ id: 'garden', name: 'Garden Planner', description: 'Plan the beds.', translations: { 'zh-CN': { name: '花园规划', description: '规划花圃。' } } }),
    nodeApplication({ id: 'plain', name: 'Plain Probe', description: 'Only English.' }),
  ], [nodeRefusedApplication({ id: 'radar', name: 'Radar Probe', translations: { 'zh-CN': { name: '雷达探针' } } })]));
  const wrapper = mount(MobileApplicationsScreen, { props: { nodeName: 'Office Mac', connected: true, inPane: false } });
  await flushPromises();
  for (const shown of ['花园规划', '规划花圃。', '雷达探针', 'Plain Probe', 'Only English.']) expect(wrapper.text(), shown).toContain(shown);
  for (const english of ['Garden Planner', 'Plan the beds.', 'Radar Probe']) expect(wrapper.html(), english).not.toContain(english);
  wrapper.unmount();
});

it('names an application being opened in its header and busy line by its translated name', async () => {
  query.mockResolvedValue(catalogAnswer([
    nodeApplication({ id: 'garden', name: 'Garden Planner', translations: { 'zh-CN': { name: '花园规划' } } }),
  ]));
  await useApplicationStore().fetchApplications();
  const host = useApplicationHostStore();
  vi.spyOn(host, 'enter').mockImplementation((id: string) => { host.attach(id); });
  const page = defineComponent({ name: 'ApplicationKeptPage', setup: () => () => h('div') });
  const router = await createMobileTestRouter({ screen: 'app', app: 'garden' });
  const wrapper = mount(MobileApplicationHost, {
    props: { nodeName: 'Office Mac', connected: true },
    global: { plugins: [router], stubs: { ApplicationKeptPage: page } },
  });
  await flushPromises();
  expect(wrapper.get('[data-testid="mobile-application-title"]').text()).toBe('花园规划');
  expect(wrapper.get('[data-testid="mobile-application-busy"]').text()).toContain('花园规划');
  expect(wrapper.html()).not.toContain('Garden Planner');
  wrapper.unmount();
});
