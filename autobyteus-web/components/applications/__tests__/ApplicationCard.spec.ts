import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ApplicationCard from '../ApplicationCard.vue'
import type { ApplicationPackageListItem } from '~/stores/applicationPackagesStore'
import type { ApplicationListingItem } from '~/types/applicationListing'
import { tApplicationsPage } from '~/test-support/applicationsPageTexts'

vi.mock('~/composables/useLocalization', async () => {
  const { tApplicationsPage: t } = await import('~/test-support/applicationsPageTexts')
  return { useLocalization: () => ({ t, resolvedLocale: 'en' }) }
})
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}))
vi.mock('~/stores/runningApplicationsStore', () => ({
  useRunningApplicationsStore: () => ({ isRunning: () => false, stateOf: () => null }),
}))
vi.mock('~/stores/applicationHostStore', () => ({ useApplicationHostStore: () => ({ stopPending: false, requestStop: vi.fn() }) }))
vi.mock('~/composables/useApplicationEntry', () => ({ useApplicationEntry: () => ({ enterApplication: vi.fn() }) }))

const application = { localApplicationId: 'brief-studio', projectFolder: null, id: 'bundle-app__pkg__brief-studio', packageId: 'pkg', name: 'Brief Studio', description: 'Create and review briefs.', iconAssetPath: null }
const pkg = (sourceKind: ApplicationPackageListItem['sourceKind'], fields: Partial<ApplicationPackageListItem> = {}): ApplicationPackageListItem => ({
  packageId: 'pkg', displayName: 'briefs', sourceKind, isRemovable: true, ...fields,
})
const listed = (fields: Partial<ApplicationListingItem> = {}): ApplicationListingItem => ({
  listingId: 'brief-studio', name: 'Brief Studio', description: null, publisher: 'AutoByteus', version: '1.2.0', icon: null, translations: null,
  minimumAutoByteus: null, madeForOlderAutoByteus: false, needsNewerAutoByteus: false, installedPackageId: 'pkg', installedVersion: '1.2.0', updateAvailable: false, busy: false, ...fields,
})
const render = (props: Record<string, unknown> = {}) => mount(ApplicationCard, {
  props: { application, ...props },
  global: { mocks: { $t: tApplicationsPage }, stubs: { Teleport: true, ApplicationRunningChip: true, ApplicationInfoDialog: true } },
})
const has = (wrapper: ReturnType<typeof render>, id: string) => wrapper.find(`[data-testid="${id}"]`).exists()

/** autobyteus-774 (REQ-001..REQ-004): the installed card also holds what Settings → Applications did, for an owner window. */
describe('ApplicationCard', () => {
  it('keeps the card business-first and opens the application\'s page', async () => {
    const wrapper = render()
    expect(wrapper.text()).toContain('Brief Studio')
    expect(wrapper.text()).toContain('Create and review briefs.')
    expect(wrapper.text()).not.toContain('pkg')
    await wrapper.get('button[aria-label]').trigger('click')
    expect(wrapper.emitted('open')).toEqual([[application.id]])
  })

  it('shows a window that is not the owner no source, update or list note', () => {
    const wrapper = render({ owner: false, pkg: pkg('LOCAL_PATH'), listingItem: listed({ updateAvailable: true, version: '1.3.0' }) })
    for (const id of ['application-card-source', 'application-card-update', 'application-card-not-listed']) {
      expect(has(wrapper, id)).toBe(false)
    }
  })

  it('says where a folder or file install came from; a list application shows its version', () => {
    expect(render({ owner: true, pkg: pkg('LOCAL_PATH', { sourceSummary: '/apps/briefs' }) }).get('[data-testid="application-card-source"]').text()).toBe('From a folder')
    expect(render({ owner: true, pkg: pkg('FILE') }).get('[data-testid="application-card-source"]').text()).toBe('From a file')
    expect(render({ owner: true, pkg: pkg('LISTING'), listingItem: listed() }).get('[data-testid="application-card-source"]').text()).toBe('1.2.0')
  })

  it('offers Update to the listed version and emits the listing', async () => {
    const wrapper = render({ owner: true, pkg: pkg('LISTING'), listingItem: listed({ version: '1.3.0', updateAvailable: true }) })
    const update = wrapper.get('[data-testid="application-card-update"]')
    expect(update.attributes('aria-label')).toBe('Update to 1.3.0')
    await update.trigger('click')
    expect(wrapper.emitted('update')).toEqual([['brief-studio']])
  })

  it('does not tell the owner to update the host for an older listing', () => {
    const wrapper = render({ owner: true, listingItem: listed({ version: '2.0.0', madeForOlderAutoByteus: true }) })
    expect(has(wrapper, 'application-card-update-needs-newer')).toBe(false)
    expect(has(wrapper, 'application-card-update')).toBe(false)
  })

  it('keeps the working card menu dots visible on white', () => {
    const menu = render({ owner: true, pkg: pkg('LOCAL_PATH') }).get('[data-testid="application-card-menu-button"]')
    expect(menu.classes()).toEqual(expect.arrayContaining(['text-slate-500', 'hover:bg-slate-100']))
  })

  it('opens the ⋯ with Reload and Remove… for a folder, and emits them', async () => {
    const wrapper = render({ owner: true, pkg: pkg('LOCAL_PATH'), together: ['Brief Studio', 'Brief Review'] })
    await wrapper.get('[data-testid="application-card-menu-button"]').trigger('click')
    expect(wrapper.get('[data-testid="application-card-menu-together"]').text()).toContain('come from one folder')
    expect(has(wrapper, 'application-card-info')).toBe(false)
    await wrapper.get('[data-testid="application-card-reload"]').trigger('click')
    expect(wrapper.emitted('reload')).toEqual([['pkg']])
    await wrapper.get('[data-testid="application-card-menu-button"]').trigger('click')
    await wrapper.get('[data-testid="application-card-remove"]').trigger('click')
    expect(wrapper.emitted('remove')).toEqual([[application]])
  })

  it('offers Settings first even to a non-owner and for built-in applications', async () => {
    const card = render({ owner: false })
    await card.get('[data-testid="application-card-menu-button"]').trigger('click')
    const items = card.findAll('[role="menuitem"]')
    expect(items.map(item => item.text())).toEqual(['Settings'])
    await items[0]!.trigger('click')
    expect(card.emitted('settings')).toEqual([[application.id]])
    expect(has(render({ owner: true, pkg: pkg('BUILT_IN', { isRemovable: false }) }), 'application-card-menu-button')).toBe(true)
  })

  it('shows the busy state and disables the card while the node works on it', () => {
    const wrapper = render({ owner: true, pkg: pkg('LOCAL_PATH'), packagePending: 'reload' })
    expect(wrapper.get('[data-testid="application-card-busy"]').text()).toBe('Reloading…')
    expect(wrapper.get('button[aria-label]').attributes('disabled')).toBeDefined()
    expect(render({ owner: true, listingItem: listed({ busy: true }) }).get('[data-testid="application-card-busy"]').text()).toBe('Working…')
  })

  it('shows the node\'s reason after a failed update, and that the installed version still works', () => {
    const wrapper = render({ owner: true, listingItem: listed(), failure: 'The download failed.', failedUpdate: true })
    expect(wrapper.get('[data-testid="application-card-failed"]').text()).toContain('The download failed.')
    expect(wrapper.get('[data-testid="application-card-still-installed"]').text()).toBe('Version 1.2.0 is still installed.')
  })

  it('says an update needs a newer AutoByteus, and an application no longer listed only on a verified list', () => {
    expect(render({ owner: true, listingItem: listed({ version: '2.0.0', needsNewerAutoByteus: true }) }).get('[data-testid="application-card-update-needs-newer"]').text())
      .toBe('Version 2.0.0 needs a newer AutoByteus.')
    expect(has(render({ owner: true, listingItem: listed({ version: null }), listVerified: true }), 'application-card-not-listed')).toBe(true)
    expect(has(render({ owner: true, listingItem: listed({ version: null }), listVerified: false }), 'application-card-not-listed')).toBe(false)
  })

  it('after an install here, marks the card and makes Open its button', async () => {
    const wrapper = render({ owner: true, mark: 'installed' })
    expect(wrapper.get('[data-testid="application-card-mark"]').text()).toBe('Installed')
    await wrapper.get('[data-testid="application-card-open-button"]').trigger('click')
    expect(wrapper.emitted('open')).toEqual([[application.id]])
  })
})
