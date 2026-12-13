import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { reactive } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';

const mocks = vi.hoisted(() => ({
  read: vi.fn(),
  store: null as unknown as { applications: unknown[]; unavailableApplications: unknown[]; hasFetched: boolean; fetchApplications: ReturnType<typeof vi.fn>; getCatalogEntryById: (id: string) => unknown },
}));

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ bindingRevision: 0, getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}));
vi.mock('~/stores/applicationStore', () => ({ useApplicationStore: () => mocks.store }));
vi.mock('~/composables/useLocalization', () => ({ useLocalization: () => ({ t: (key: string) => key }) }));
vi.mock('~/utils/application/applicationLaunchReadiness', () => ({ readApplicationLaunchReadiness: mocks.read }));
vi.mock('~/composables/useAvatarObjectUrl', () => ({ useAvatarObjectUrl: () => ({ src: { value: null }, onError: vi.fn() }) }));

import MobileApplicationsScreen from '../MobileApplicationsScreen.vue';
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore';

const APPS = [
  { id: 'atlas', packageId: 'p', name: 'Atlas Notebook', description: 'Notes that write themselves.', iconAssetPath: null },
  { id: 'signal', packageId: 'p', name: 'Signal Desk', description: 'Leads from the web.', iconAssetPath: null },
  { id: 'tide', packageId: 'p', name: 'Tide Planner', description: 'Plans the week.', iconAssetPath: null },
];

const mountScreen = (props: Partial<{ connected: boolean; inPane: boolean }> = {}) => mount(MobileApplicationsScreen, {
  props: { nodeName: 'Office Mac', connected: true, inPane: false, ...props },
});

beforeEach(() => {
  setActivePinia(createPinia());
  mocks.store = reactive({
    applications: [] as unknown[],
    unavailableApplications: [] as unknown[],
    hasFetched: false,
    fetchApplications: vi.fn(async () => { mocks.store.applications = APPS; mocks.store.hasFetched = true; return APPS; }),
    getCatalogEntryById: (id: string) => APPS.find((app) => app.id === id) ?? null,
  });
  mocks.read.mockReset().mockImplementation(async ({ applicationId }: { applicationId: string }) => ({
    isLaunchReady: applicationId !== 'tide', blockingReason: null, notice: null, requiredSecretMissing: false,
  }));
});

describe('MobileApplicationsScreen', () => {
  it('lists the installed applications: icon, name, the running mark or "Not set up", and the description', async () => {
    useRunningApplicationsStore().applyMessage({ type: 'RUNNING_APPLICATIONS', payload: { applications: [{ applicationId: 'atlas', state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 0 }], stoppedApplicationIds: [], nodeInstanceId: 'n-1' } });
    const wrapper = mountScreen();
    expect(wrapper.find('[data-testid="mobile-applications-loading"]').attributes('aria-label')).toBe('Loading applications');
    await flushPromises();
    expect(mocks.store.fetchApplications).toHaveBeenCalledWith(true);
    // Only the applications the node does not run are read, each once, on this opening.
    expect(mocks.read.mock.calls.map(([input]) => input.applicationId)).toEqual(['signal', 'tide']);
    expect(mocks.read).toHaveBeenCalledWith(expect.objectContaining({ appName: 'Signal Desk', nodeName: 'Office Mac' }));
    const rows = wrapper.findAll('[data-testid^="mobile-application-row-"]');
    expect(rows.map((row) => row.attributes('aria-label'))).toEqual(['Atlas Notebook, applications.fullMode.running', 'Signal Desk', 'Tide Planner, Not set up']);
    expect(rows[0]!.find('[data-testid="application-running-chip"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="mobile-application-not-set-up-tide"]').text()).toBe('Not set up');
    expect(rows[1]!.text()).toContain('Leads from the web.');
    await rows[2]!.trigger('click');
    expect(wrapper.emitted('open')).toEqual([['tide']]);
    expect(wrapper.find('[data-testid="mobile-screen-back"]').exists()).toBe(true);
  });

  it('says when none is installed, and hides ← in the iPad\'s right pane', async () => {
    mocks.store.fetchApplications = vi.fn(async () => { mocks.store.hasFetched = true; return []; });
    const wrapper = mountScreen({ inPane: true });
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-applications-empty"]').text()).toContain('No applications on Office Mac');
    expect(wrapper.get('[data-testid="mobile-applications-empty"]').text()).toContain('Install them from AutoByteus on your computer.');
    expect(wrapper.find('[data-testid="mobile-screen-back"]').exists()).toBe(false);
  });

  it('the node not reachable: the banner with Check, "Couldn\'t load applications." and Retry', async () => {
    mocks.store.fetchApplications = vi.fn(async () => { throw new Error('offline'); });
    const wrapper = mountScreen({ connected: false });
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-applications-offline-banner"]').text()).toContain('Can’t reach Office Mac.');
    await wrapper.get('[data-testid="mobile-applications-offline-check"]').trigger('click');
    expect(wrapper.emitted('open-connection')).toHaveLength(1);
    expect(wrapper.get('[data-testid="mobile-applications-error"]').text()).toContain('Couldn’t load applications.');
    mocks.store.fetchApplications = vi.fn(async () => { mocks.store.applications = APPS; mocks.store.hasFetched = true; return APPS; });
    await wrapper.get('[data-testid="mobile-applications-retry"]').trigger('click');
    await flushPromises();
    expect(wrapper.findAll('[data-testid^="mobile-application-row-"]')).toHaveLength(3);
  });
  // autobyteus-816 (UC-003, AC-005): an installed application the node refused is a row, never "No applications".
  const REFUSED = [
    { id: 'lead', packageId: 'lead', name: 'Lead Radar', installedVersion: '1.1.0', sourceKind: 'LISTING', removable: true, listingId: 'autobyteus/lead-radar', fileName: null, refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: null },
    { id: 'proof', packageId: 'proof', name: 'Proofline', installedVersion: '0.2.2', sourceKind: 'LISTING', removable: true, listingId: 'autobyteus/proofline', fileName: null, refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: null },
  ];

  it('lists the refused applications after the runnable ones, as rows that open nothing; their readiness is not read', async () => {
    mocks.store.fetchApplications = vi.fn(async () => { mocks.store.applications = APPS.slice(0, 1); mocks.store.unavailableApplications = REFUSED; mocks.store.hasFetched = true; return APPS.slice(0, 1); });
    const wrapper = mountScreen();
    await flushPromises();
    expect(wrapper.find('[data-testid="mobile-applications-empty"]').exists()).toBe(false);
    const rows = wrapper.findAll('li > [data-testid]');
    expect(rows.map((row) => row.attributes('data-testid'))).toEqual(['mobile-application-row-atlas', 'mobile-unavailable-application-row-lead', 'mobile-unavailable-application-row-proof']);
    const lead = wrapper.get('[data-testid="mobile-unavailable-application-row-lead"]');
    expect(lead.element.tagName).toBe('DIV');
    expect(lead.find('button').exists()).toBe(false);
    expect(lead.get('[data-testid="mobile-unavailable-application-reason"]').text()).toBe('applicationsPage.unavailable.needsUpdate');
    expect(lead.get('[data-testid="mobile-unavailable-application-remedy"]').text()).toBe('applicationsPage.unavailable.phone.updateOnComputer');
    await lead.trigger('click');
    expect(wrapper.emitted('open')).toBeUndefined();
    expect(mocks.read.mock.calls.map(([input]) => input.applicationId)).toEqual(['atlas']);
  });

  it('shows only refused applications when none runs, and no empty state', async () => {
    mocks.store.fetchApplications = vi.fn(async () => { mocks.store.unavailableApplications = REFUSED; mocks.store.hasFetched = true; return []; });
    const wrapper = mountScreen();
    await flushPromises();
    expect(wrapper.find('[data-testid="mobile-applications-empty"]').exists()).toBe(false);
    expect(wrapper.findAll('[data-testid^="mobile-unavailable-application-row-"]')).toHaveLength(2);
  });
});
