import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'

const { navigateToMock } = vi.hoisted(() => ({ navigateToMock: vi.fn() }))
mockNuxtImport('navigateTo', () => navigateToMock)

import ApplicationListingCard from '../ApplicationListingCard.vue'
import { useApplicationListingStore } from '~/stores/applicationListingStore'
import { useApplicationStore } from '~/stores/applicationStore'
import type { ApplicationListingItem } from '~/types/applicationListing'

/** One card of the application listing in each state of the node's answer (REQ-001, REQ-006, REQ-008, REQ-009, REQ-014). */
const ID = 'acme/todo'
const item = (overrides: Partial<ApplicationListingItem> = {}): ApplicationListingItem => ({
  listingId: ID, name: 'Todo', description: 'Keep your tasks.', publisher: 'Acme', version: '1.1.0',
  icon: 'data:image/png;base64,AAAA', translations: { 'zh-CN': { name: '待办', description: '管理任务。' } },
  needsNewerAutoByteus: false, installedPackageId: null, installedVersion: null, updateAvailable: false, busy: false, ...overrides,
})
const installedItem = (overrides: Partial<ApplicationListingItem> = {}) =>
  item({ installedPackageId: 'application-listing:acme/todo', installedVersion: '1.0.0', ...overrides })
const PACKAGE_ID = 'application-listing:acme/todo'
/** What the Applications catalog holds once the installed package's application is loaded. */
const catalogHolds = (applicationId: string, packageId = PACKAGE_ID): void => {
  useApplicationStore().applications = [{ id: applicationId, packageId, name: 'Todo', description: null, iconAssetPath: null, executionResourceSlots: [] }]
}
const render = (value: ApplicationListingItem, canInstall = true) => mount(ApplicationListingCard, { props: { item: value, canInstall } })
const text = (wrapper: ReturnType<typeof render>, id: string) => wrapper.get(`[data-testid="${id}-${ID}"]`).text()
const has = (wrapper: ReturnType<typeof render>, id: string) => wrapper.find(`[data-testid="${id}-${ID}"]`).exists()

describe('ApplicationListingCard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    navigateToMock.mockReset()
  })

  it('Not installed: icon, name, version, publisher, description and Install, which waits for a verified listing (AC-001)', async () => {
    const store = useApplicationListingStore()
    const install = vi.spyOn(store, 'install').mockResolvedValue()
    const wrapper = render(item())
    expect(wrapper.get(`[data-testid="application-icon-${ID}"]`).attributes('src')).toBe('data:image/png;base64,AAAA')
    expect(wrapper.get('h3').text()).toBe('Todo')
    expect(text(wrapper, 'application-version')).toBe('1.1.0')
    expect(text(wrapper, 'application-publisher')).toBe('by Acme')
    expect(wrapper.text()).toContain('Keep your tasks.')
    expect(text(wrapper, 'application-state')).toBe('Not installed')
    expect(has(wrapper, 'application-remove')).toBe(false)
    await wrapper.get(`[data-testid="application-install-${ID}"]`).trigger('click')
    expect(install).toHaveBeenCalledWith(ID)
    expect(render(item(), false).get(`[data-testid="application-install-${ID}"]`).attributes('disabled')).toBeDefined()
  })

  it('without an icon it shows the first letter of the name', () => {
    const wrapper = render(item({ icon: null }))
    expect(has(wrapper, 'application-icon')).toBe(false)
    expect(text(wrapper, 'application-icon-fallback')).toBe('T')
  })

  it('Installed: the installed version, no Install, a Remove that asks the section for its confirmation', async () => {
    const wrapper = render(installedItem({ version: '1.0.0' }))
    expect(text(wrapper, 'application-state')).toBe('Installed')
    expect(text(wrapper, 'application-version')).toBe('1.0.0')
    expect(has(wrapper, 'application-install')).toBe(false)
    expect(has(wrapper, 'application-update')).toBe(false)
    await wrapper.get(`[data-testid="application-remove-${ID}"]`).trigger('click')
    expect(wrapper.emitted('remove')![0][0]).toMatchObject({ listingId: ID, installedPackageId: 'application-listing:acme/todo' })
  })

  it('Update available: the badge, the installed version and Update to the listed version (AC-004)', async () => {
    const store = useApplicationListingStore()
    const update = vi.spyOn(store, 'update').mockResolvedValue()
    const wrapper = render(installedItem({ updateAvailable: true }))
    expect(text(wrapper, 'application-version')).toBe('1.0.0')
    expect(text(wrapper, 'application-update-badge')).toBe('1.1.0 available')
    expect(text(wrapper, 'application-update')).toBe('Update to 1.1.0')
    await wrapper.get(`[data-testid="application-update-${ID}"]`).trigger('click')
    await wrapper.get(`[data-testid="application-update-narrow-${ID}"]`).trigger('click')
    expect(update).toHaveBeenCalledTimes(2)
    expect(update).toHaveBeenCalledWith(ID)
    expect(render(installedItem({ updateAvailable: true }), false).get(`[data-testid="application-update-${ID}"]`).attributes('disabled')).toBeDefined()
  })

  it('Needs a newer AutoByteus: says so, offers no Install, and an installed one offers no Update (AC-007)', () => {
    const wrapper = render(item({ needsNewerAutoByteus: true }))
    expect(text(wrapper, 'application-state')).toBe('Needs a newer AutoByteus')
    expect(text(wrapper, 'application-needs-newer')).toContain('Todo needs a newer AutoByteus')
    expect(has(wrapper, 'application-install')).toBe(false)
    const installed = render(installedItem({ needsNewerAutoByteus: true, version: '2.0.0' }))
    expect(text(installed, 'application-state')).toBe('Installed')
    expect(text(installed, 'application-update-needs-newer')).toContain('Version 2.0.0 needs a newer AutoByteus')
    expect(has(installed, 'application-update')).toBe(false)
  })

  it('Busy, here or in another window: the state says what runs and every action waits (AC-013)', () => {
    const store = useApplicationListingStore()
    store.pending[ID] = 'update'
    const updating = render(installedItem({ updateAvailable: true }))
    expect(text(updating, 'application-state')).toBe('Updating…')
    expect(text(updating, 'application-progress')).toBe('Updating…')
    expect(updating.get(`[data-testid="application-update-${ID}"]`).attributes('disabled')).toBeDefined()
    expect(updating.get(`[data-testid="application-remove-${ID}"]`).attributes('disabled')).toBeDefined()
    delete store.pending[ID]

    const elsewhere = render(item({ busy: true }))
    expect(text(elsewhere, 'application-state')).toBe('Working…')
    expect(elsewhere.get(`[data-testid="application-install-${ID}"]`).attributes('disabled')).toBeDefined()
  })

  it('Failed: the node\'s reason, and an update that failed says the previous version still works (REQ-006)', () => {
    const store = useApplicationListingStore()
    store.failures[ID] = 'The download of Todo does not match its published SHA-256. Nothing was installed.'
    const failedInstall = render(item())
    expect(text(failedInstall, 'application-state')).toBe('Failed')
    expect(text(failedInstall, 'application-failed')).toContain('does not match its published SHA-256')
    expect(has(failedInstall, 'application-still-installed')).toBe(false)
    expect(failedInstall.get(`[data-testid="application-install-${ID}"]`).attributes('disabled')).toBeUndefined()

    const failedUpdate = render(installedItem({ updateAvailable: true }))
    expect(text(failedUpdate, 'application-still-installed')).toBe('Version 1.0.0 is still installed and works as before.')
    expect(has(failedUpdate, 'application-update')).toBe(true)
  })

  it('An installed application the listing no longer holds says so and can be removed', () => {
    const wrapper = render(installedItem({ version: null, description: null, publisher: null, icon: null }))
    expect(text(wrapper, 'application-not-listed')).toContain('No longer in the list')
    expect(has(wrapper, 'application-publisher')).toBe(false)
    expect(has(wrapper, 'application-remove')).toBe(true)
    expect(has(wrapper, 'application-install')).toBe(false)
  })

  it('Installed: Open goes to the installed application\'s page, found by the package it came from (REQ-001, SCN-001)', async () => {
    catalogHolds('application:acme/todo:todo')
    const wrapper = render(installedItem())
    const open = wrapper.get(`[data-testid="application-open-${ID}"]`)
    expect(open.text()).toBe('Open')
    expect(open.attributes('disabled')).toBeUndefined()
    await open.trigger('click')
    expect(navigateToMock).toHaveBeenCalledExactlyOnceWith('/applications/application%3Aacme%2Ftodo%3Atodo')
  })

  it('Not installed: no Open', () => {
    catalogHolds('application:acme/todo:todo')
    expect(has(render(item()), 'application-open')).toBe(false)
  })

  it('Installed, with an update available: Open stays beside Update', async () => {
    catalogHolds('app-1')
    const wrapper = render(installedItem({ updateAvailable: true }))
    expect(has(wrapper, 'application-update')).toBe(true)
    await wrapper.get(`[data-testid="application-open-${ID}"]`).trigger('click')
    expect(navigateToMock).toHaveBeenCalledExactlyOnceWith('/applications/app-1')
  })

  it('Installed but no longer in the listing, or the listing unreachable: Open still opens it (AC-006)', async () => {
    catalogHolds('app-1')
    const wrapper = render(installedItem({ version: null, description: null, publisher: null, icon: null }))
    await wrapper.get(`[data-testid="application-open-${ID}"]`).trigger('click')
    expect(navigateToMock).toHaveBeenCalledExactlyOnceWith('/applications/app-1')
  })

  it('Open waits while the catalog does not hold the application, or holds another package\'s', async () => {
    const empty = render(installedItem())
    expect(empty.get(`[data-testid="application-open-${ID}"]`).attributes('disabled')).toBeDefined()
    await empty.get(`[data-testid="application-open-${ID}"]`).trigger('click')

    catalogHolds('app-2', 'application-listing:acme/other')
    const other = render(installedItem())
    expect(other.get(`[data-testid="application-open-${ID}"]`).attributes('disabled')).toBeDefined()
    expect(navigateToMock).not.toHaveBeenCalled()

    useApplicationStore().applications = []
    catalogHolds('app-1')
    await flushPromises()
    expect(empty.get(`[data-testid="application-open-${ID}"]`).attributes('disabled')).toBeUndefined()
  })

  it('Open waits while this window or another one works on the application (AC-013)', () => {
    catalogHolds('app-1')
    const store = useApplicationListingStore()
    store.pending[ID] = 'update'
    expect(render(installedItem({ updateAvailable: true })).get(`[data-testid="application-open-${ID}"]`).attributes('disabled')).toBeDefined()
    delete store.pending[ID]
    expect(render(installedItem({ busy: true })).get(`[data-testid="application-open-${ID}"]`).attributes('disabled')).toBeDefined()
    expect(render(installedItem()).get(`[data-testid="application-open-${ID}"]`).attributes('disabled')).toBeUndefined()
  })
})
