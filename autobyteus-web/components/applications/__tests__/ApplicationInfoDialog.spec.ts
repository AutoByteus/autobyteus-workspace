import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ApplicationInfoDialog from '../ApplicationInfoDialog.vue'
import type { ApplicationListingItem } from '~/types/applicationListing'

vi.mock('~/composables/useLocalization', async () => {
  const { tApplicationsPage: t } = await import('~/test-support/applicationsPageTexts')
  return { useLocalization: () => ({ t }) }
})

const listed = (fields: Partial<ApplicationListingItem> = {}): ApplicationListingItem => ({
  listingId: 'todo', name: 'Todo', description: null, publisher: 'AutoByteus', version: '1.2.0', icon: null, translations: null,
  minimumAutoByteus: null, madeForOlderAutoByteus: false, needsNewerAutoByteus: false, installedPackageId: 'pkg', installedVersion: '1.2.0', updateAvailable: false, busy: false, ...fields,
})
const render = (listingItem: ApplicationListingItem | null) => mount(ApplicationInfoDialog, {
  props: { application: { id: 'a', localApplicationId: 'a', projectFolder: null, packageId: 'pkg', name: 'Todo' }, initials: 'TO', listingItem },
  global: { stubs: { Teleport: true } },
})

/** autobyteus-774 (DEC-009/DEC-010): Info shows the Version and Publisher of an application from the list, nothing else. */
describe('ApplicationInfoDialog', () => {
  it('shows the installed version and the publisher', () => {
    const wrapper = render(listed())
    expect(wrapper.get('[data-testid="application-info-dialog"]').attributes('aria-labelledby')).toBe('application-info-title')
    expect(wrapper.get('[data-testid="application-info-version"]').text()).toBe('Version1.2.0')
    expect(wrapper.get('[data-testid="application-info-publisher"]').text()).toBe('PublisherAutoByteus')
  })

  it('adds the newer version when an update is available', () => {
    expect(render(listed({ version: '1.3.0', updateAvailable: true })).get('[data-testid="application-info-version"]').text()).toContain('1.3.0 available')
  })

  it('closes with Escape or a click outside', async () => {
    const wrapper = render(listed())
    await wrapper.get('[data-testid="application-info-dialog"]').trigger('keydown', { key: 'Escape' })
    await wrapper.get('[data-testid="application-info-overlay"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(2)
  })
})
