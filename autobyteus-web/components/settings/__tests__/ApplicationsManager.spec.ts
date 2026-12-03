import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

/** Settings → Applications for each state of the node and of the listing (REQ-001, REQ-008, REQ-010; AC-001, AC-006, AC-011). */
const { windowNode, access, entry } = vi.hoisted(() => ({
  windowNode: { isEmbeddedWindow: true, entryId: 'embedded-local', bindingRevision: 1, nodeBaseUrl: 'http://127.0.0.1:29695' },
  access: { state: 'connected' as string | null },
  entry: { name: 'Embedded Node', baseUrl: 'http://127.0.0.1:29695' },
}))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ getEntryById: () => entry }) }))
vi.mock('~/stores/nodeAccessStore', () => ({ useNodeAccessStore: () => ({ initialize: vi.fn(async () => undefined), stateOf: () => access.state }) }))

import ApplicationsManager from '../ApplicationsManager.vue'
import { useApplicationListingStore } from '~/stores/applicationListingStore'
import { useApplicationStore } from '~/stores/applicationStore'
import { useApplicationPackagesStore } from '~/stores/applicationPackagesStore'
import { useApplicationsCapabilityStore } from '~/stores/applicationsCapabilityStore'
import type { ApplicationListing, ApplicationListingItem } from '~/types/applicationListing'

const item = (overrides: Partial<ApplicationListingItem> = {}): ApplicationListingItem => ({
  listingId: 'acme/todo', name: 'Todo', description: 'Keep your tasks.', publisher: 'Acme', version: '1.1.0', icon: null, translations: null,
  needsNewerAutoByteus: false, installedPackageId: null, installedVersion: null, updateAvailable: false, busy: false, ...overrides,
})
const setup = (options: { enabled?: boolean; listing?: ApplicationListing | null } = {}) => {
  const capability = useApplicationsCapabilityStore()
  const listing = useApplicationListingStore()
  const packages = useApplicationPackagesStore()
  const catalog = useApplicationStore()
  capability.status = 'resolved'
  capability.capability = { enabled: options.enabled ?? true, scope: 'BOUND_NODE', settingKey: 'ENABLE_APPLICATIONS', source: 'SERVER_SETTING' }
  vi.spyOn(capability, 'ensureResolved').mockResolvedValue(capability.capability)
  const open = vi.spyOn(listing, 'open').mockImplementation(async () => { listing.listing = options.listing ?? null })
  const fetchPackages = vi.spyOn(packages, 'fetchApplicationPackages').mockResolvedValue()
  const fetchCatalog = vi.spyOn(catalog, 'fetchApplications').mockResolvedValue([])
  return { capability, listing, packages, catalog, open, fetchPackages, fetchCatalog }
}
const render = () => mount(ApplicationsManager, { global: { stubs: { NuxtLink: { template: '<a><slot /></a>' } } } })
const by = (wrapper: ReturnType<typeof render>, id: string) => wrapper.find(`[data-testid="${id}"]`)

describe('ApplicationsManager', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    Object.assign(windowNode, { isEmbeddedWindow: true, entryId: 'embedded-local', bindingRevision: 1 })
    Object.assign(entry, { name: 'Embedded Node' })
    access.state = 'connected'
  })

  it('Applications off: says so and links to the switch; no listing is read (AC-011)', async () => {
    const { open, fetchPackages, fetchCatalog } = setup({ enabled: false })
    const wrapper = render()
    await flushPromises()
    expect(by(wrapper, 'applications-off-note').text()).toContain('Applications is off on this node')
    await by(wrapper, 'applications-off-link').trigger('click')
    expect(wrapper.emitted('openServerSettings')).toHaveLength(1)
    expect(open).not.toHaveBeenCalled()
    expect(fetchPackages).not.toHaveBeenCalled()
    expect(fetchCatalog).not.toHaveBeenCalled()
    expect(by(wrapper, 'application-self-install').exists()).toBe(false)
  })

  it('while the switch is being read, shows loading and not the off note', () => {
    const { capability } = setup()
    capability.status = 'loading'
    const wrapper = render()
    expect(by(wrapper, 'applications-loading').exists()).toBe(true)
    expect(by(wrapper, 'applications-off-note').exists()).toBe(false)
  })

  it('a verified listing: a card per entry and "Install it yourself" below (AC-001)', async () => {
    const { open, fetchPackages, fetchCatalog } = setup({ listing: { status: 'VERIFIED', items: [item(), item({ listingId: 'acme/notes', name: 'Notes' })] } })
    const wrapper = render()
    await flushPromises()
    expect(open).toHaveBeenCalledOnce()
    expect(fetchPackages).toHaveBeenCalledOnce()
    expect(fetchCatalog).toHaveBeenCalledExactlyOnceWith(true) // an install in another window shows in the cards' Open
    expect(wrapper.findAll('section[data-testid^="application-card-"]').map((card) => card.get('h3').text())).toEqual(['Todo', 'Notes'])
    expect(by(wrapper, 'application-self-install').exists()).toBe(true)
    expect(by(wrapper, 'applications-listing-unverified').exists()).toBe(false)
    expect(by(wrapper, 'applications-listing-offline').exists()).toBe(false)
  })

  it('an empty verified listing says there is nothing to offer yet, and still offers the folder and the file', async () => {
    setup({ listing: { status: 'VERIFIED', items: [] } })
    const wrapper = render()
    await flushPromises()
    expect(by(wrapper, 'applications-listing-empty').text()).toBe('AutoByteus has no applications to offer yet.')
    expect(by(wrapper, 'application-self-install').exists()).toBe(true)
  })

  it('an unreachable listing says so, keeps the installed applications with Remove, and no Install; folder and file stay (AC-006)', async () => {
    const { catalog } = setup({ listing: { status: 'UNREACHABLE', items: [item({ installedPackageId: 'application-listing:acme/todo', installedVersion: '1.0.0', version: null })] } })
    catalog.applications = [{ id: 'app-1', packageId: 'application-listing:acme/todo', name: 'Todo', description: null, iconAssetPath: null, executionResourceSlots: [] }]
    const wrapper = render()
    await flushPromises()
    expect(by(wrapper, 'applications-listing-offline').text()).toContain('cannot be reached')
    expect(by(wrapper, 'application-remove-acme/todo').exists()).toBe(true)
    expect(by(wrapper, 'application-open-acme/todo').attributes('disabled')).toBeUndefined() // installed applications open as before
    expect(by(wrapper, 'application-install-acme/todo').exists()).toBe(false)
    expect(by(wrapper, 'application-self-install').exists()).toBe(true)
  })

  it('an unverified listing warns and the cards allow no Install (AC-006)', async () => {
    setup({ listing: { status: 'UNVERIFIED', items: [item()] } })
    const wrapper = render()
    await flushPromises()
    expect(by(wrapper, 'applications-listing-unverified').attributes('role')).toBe('alert')
    expect(by(wrapper, 'applications-listing-unverified').text()).toContain('could not be verified')
    expect(by(wrapper, 'application-install-acme/todo').attributes('disabled')).toBeDefined()
  })

  it('Try again reads the listing with a fresh fetch', async () => {
    const { listing } = setup({ listing: { status: 'UNREACHABLE', items: [] } })
    const read = vi.spyOn(listing, 'read').mockResolvedValue()
    const wrapper = render()
    await flushPromises()
    await by(wrapper, 'applications-listing-retry').trigger('click')
    expect(read).toHaveBeenCalledWith(true)
  })

  it('a node this desktop does not control: only the note with the link, and no request (REQ-010)', async () => {
    Object.assign(windowNode, { isEmbeddedWindow: false, entryId: 'docker-1' })
    access.state = 'needs_connecting'
    const { open, fetchPackages } = setup()
    const wrapper = render()
    await flushPromises()
    expect(by(wrapper, 'applications-owner-note').text()).toContain('does not control Embedded Node yet')
    expect(open).not.toHaveBeenCalled()
    expect(fetchPackages).not.toHaveBeenCalled()
  })

  it('a node that refuses the owner action shows the same note instead of an error', async () => {
    const { listing } = setup({ listing: { status: 'VERIFIED', items: [] } })
    const wrapper = render()
    await flushPromises()
    listing.notOwner = true
    await flushPromises()
    expect(by(wrapper, 'applications-owner-note').exists()).toBe(true)
    expect(by(wrapper, 'application-self-install').exists()).toBe(false)
  })

  it('a node that refuses the file install shows the same note: the package store\'s notOwner is read too', async () => {
    const { packages } = setup({ listing: { status: 'VERIFIED', items: [] } })
    const wrapper = render()
    await flushPromises()
    expect(by(wrapper, 'applications-owner-note').exists()).toBe(false)
    packages.notOwner = true
    await flushPromises()
    expect(by(wrapper, 'applications-owner-note').exists()).toBe(true)
    expect(by(wrapper, 'application-self-install').exists()).toBe(false)
  })

  it('Remove of a card asks first, says what it takes and keeps, and removes only after the owner confirms (AC-005)', async () => {
    const installed = item({ installedPackageId: 'application-listing:acme/todo', installedVersion: '1.1.0' })
    const { listing } = setup({ listing: { status: 'VERIFIED', items: [installed] } })
    const remove = vi.spyOn(listing, 'remove').mockResolvedValue()
    const wrapper = render()
    await flushPromises()
    await by(wrapper, 'application-remove-acme/todo').trigger('click')
    const dialog = document.querySelector('[data-testid="application-remove-dialog"]')!
    expect(dialog.textContent).toContain('Remove Todo?')
    expect(dialog.textContent).toContain('Its data is kept')
    expect(remove).not.toHaveBeenCalled()
    ;(document.querySelector('[data-testid="application-remove-confirm"]') as HTMLButtonElement).click()
    await flushPromises()
    expect(remove).toHaveBeenCalledWith(expect.objectContaining({ listingId: 'acme/todo' }))
    expect(document.querySelector('[data-testid="application-remove-dialog"]')).toBeNull()
  })

  it('Cancel in the Remove confirmation removes nothing; a row of a folder or file install is removed the same way', async () => {
    const { packages, listing } = setup({ listing: { status: 'VERIFIED', items: [] } })
    packages.applicationPackages = [{
      packageId: 'application-file:todo', displayName: 'todo', sourceKind: 'FILE', sourceSummary: null, fileName: 'todo-1.0.0.tar.gz',
      applicationCount: 1, isPlatformOwned: false, isRemovable: true,
    }]
    const removePackage = vi.spyOn(packages, 'removeApplicationPackage').mockResolvedValue()
    const read = vi.spyOn(listing, 'read').mockResolvedValue()
    const wrapper = render()
    await flushPromises()
    await by(wrapper, 'application-row-remove-application-file:todo').trigger('click')
    ;(document.querySelector('[data-testid="application-remove-overlay"]') as HTMLElement).click()
    await flushPromises()
    expect(removePackage).not.toHaveBeenCalled()
    await by(wrapper, 'application-row-remove-application-file:todo').trigger('click')
    ;(document.querySelector('[data-testid="application-remove-confirm"]') as HTMLButtonElement).click()
    await flushPromises()
    expect(removePackage).toHaveBeenCalledWith('application-file:todo')
    expect(read).toHaveBeenCalledWith(false)
  })
})
