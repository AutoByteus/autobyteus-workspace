import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import type { UnavailableApplication } from '~/stores/applicationStore';

vi.mock('~/composables/useLocalization', async () => {
  const { tApplicationsPage: t } = await import('~/test-support/applicationsPageTexts');
  return { useLocalization: () => ({ t }) };
});
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}));

import MobileUnavailableApplicationRow from '../MobileUnavailableApplicationRow.vue';
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue';

const refused = (fields: Partial<UnavailableApplication> = {}): UnavailableApplication => ({
  id: 'lead', localApplicationId: 'lead', projectFolder: null, packageId: 'lead', name: 'Lead Radar', installedVersion: '1.1.0', sourceKind: 'LISTING', removable: true,
  listingId: 'autobyteus/lead-radar', fileName: null, refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: null, ...fields,
});

/** autobyteus-816 (UC-003, REQ-005): the phone's Words: the desktop reason only. */
describe('MobileUnavailableApplicationRow', () => {
  it('mutes the icon and name but keeps the reason legible (DEC-008)', () => {
    const wrapper = mount(MobileUnavailableApplicationRow, { props: { application: refused() } });
    const row = wrapper.get('[data-testid="mobile-unavailable-application-row-lead"]');
    expect(row.classes()).not.toContainEqual(expect.stringMatching(/^(opacity-|grayscale)/));
    expect(wrapper.getComponent(ApplicationIconTile).classes()).toEqual(expect.arrayContaining(['grayscale', 'opacity-60']));
    const name = wrapper.findAll('span').find((span) => span.text() === 'Lead Radar');
    expect(name?.classes()).toContain('text-slate-600');
    expect(wrapper.get('[data-testid="mobile-unavailable-application-reason"]').classes()).toContain('text-amber-800');
  });

  it.each([
    ['MADE_FOR_OLDER_AUTOBYTEUS', 'Made for an older AutoByteus.'],
    ['NEEDS_NEWER_AUTOBYTEUS', 'Made for a newer AutoByteus.'],
    ['INVALID', 'Its files are damaged.'],
  ] as const)('shows only the reason for %s', (refusal, reason) => {
    const wrapper = mount(MobileUnavailableApplicationRow, { props: { application: refused({ refusal, detail: 'private' }) } });
    expect(wrapper.text()).toContain('Lead Radar');
    expect(wrapper.get('[data-testid="mobile-unavailable-application-reason"]').text()).toBe(reason);
    expect(wrapper.text()).not.toMatch(/private|computer|1.1.0/);
    expect(wrapper.find('button, a, img').exists()).toBe(false);
  });
});
