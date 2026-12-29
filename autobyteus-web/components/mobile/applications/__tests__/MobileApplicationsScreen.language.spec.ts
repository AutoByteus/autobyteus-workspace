import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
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

import MobileApplicationsScreen from '../MobileApplicationsScreen.vue';

beforeEach(async () => { setActivePinia(createPinia()); await localizationRuntime.setPreference('zh-CN'); });
afterEach(async () => { await localizationRuntime.setPreference('en'); });

// autobyteus-1001 (AC-008): the phone reads the same store, so its list is in the phone app's language too.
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
