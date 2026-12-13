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
  id: 'lead', packageId: 'lead', name: 'Lead Radar', installedVersion: '1.1.0', sourceKind: 'LISTING', removable: true,
  listingId: 'autobyteus/lead-radar', fileName: null, refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: null, ...fields,
});

/** autobyteus-816 (UC-003, REQ-005): the phone's Words: the label and what to do on the computer. */
describe('MobileUnavailableApplicationRow', () => {
  it('mutes the icon and name but keeps the reason and remedy legible (DEC-008)', () => {
    const wrapper = mount(MobileUnavailableApplicationRow, { props: { application: refused() } });
    const row = wrapper.get('[data-testid="mobile-unavailable-application-row-lead"]');
    expect(row.classes()).not.toContainEqual(expect.stringMatching(/^(opacity-|grayscale)/));
    expect(wrapper.getComponent(ApplicationIconTile).classes()).toEqual(expect.arrayContaining(['grayscale', 'opacity-60']));
    const name = wrapper.findAll('span').find((span) => span.text() === 'Lead Radar');
    expect(name?.classes()).toContain('text-slate-500');
    expect(wrapper.get('[data-testid="mobile-unavailable-application-reason"]').classes()).toContain('text-amber-800');
    expect(wrapper.get('[data-testid="mobile-unavailable-application-remedy"]').classes()).toContain('text-slate-500');
  });

  it.each([
    ['MADE_FOR_OLDER from the list', {}, 'Needs an update.', 'Update it in AutoByteus on your computer.'],
    ['MADE_FOR_OLDER from a file', { sourceKind: 'FILE' }, 'Needs an update.', 'Update it in AutoByteus on your computer.'],
    ['MADE_FOR_OLDER from a folder', { sourceKind: 'LOCAL_PATH' }, 'Needs an update.', 'Update it in AutoByteus on your computer.'],
    ['MADE_FOR_OLDER built in', { sourceKind: 'BUILT_IN', removable: false }, 'Needs an update.', 'Update AutoByteus on your computer.'],
    ['NEEDS_NEWER', { refusal: 'NEEDS_NEWER_AUTOBYTEUS' }, 'Needs a newer AutoByteus.', 'Update AutoByteus on your computer.'],
    ['INVALID', { refusal: 'INVALID' }, 'Its files have a problem.', 'See why in AutoByteus on your computer.'],
    ['INVALID built in', { refusal: 'INVALID', sourceKind: 'BUILT_IN', removable: false }, 'Its files have a problem.', 'Update AutoByteus on your computer.'],
  ])('%s', (_case, fields, reason, remedy) => {
    const wrapper = mount(MobileUnavailableApplicationRow, { props: { application: refused(fields as Partial<UnavailableApplication>) } });
    expect(wrapper.text()).toContain('Lead Radar');
    expect(wrapper.get('[data-testid="mobile-unavailable-application-reason"]').text()).toBe(reason);
    expect(wrapper.get('[data-testid="mobile-unavailable-application-remedy"]').text()).toBe(remedy);
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.find('img').exists()).toBe(false);
  });
});
