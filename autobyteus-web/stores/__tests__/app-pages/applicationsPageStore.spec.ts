import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useApplicationsPageStore } from '../../applicationsPageStore'
import type { ApplicationListingItem } from '~/types/applicationListing'

const { listing, packages, catalog, access, windowNode } = vi.hoisted(() => ({
  listing: {
    notOwner: false, items: [] as ApplicationListingItem[], failures: {} as Record<string, string>,
    open: vi.fn(), close: vi.fn(), read: vi.fn(), install: vi.fn(), update: vi.fn(), reinstall: vi.fn(), remove: vi.fn(),
  },
  packages: {
    notOwner: false, error: '', applicationPackages: [] as { packageId: string; displayName: string; sourceKind: string }[],
    fetchApplicationPackages: vi.fn(), reloadApplicationPackage: vi.fn(), removeApplicationPackage: vi.fn(),
  },
  catalog: {
    applications: [] as { id: string; packageId: string; name: string }[],
    unavailableApplications: [] as { id: string; packageId: string; name: string }[],
    fetchApplications: vi.fn(),
  },
  access: { state: null as string | null, initialize: vi.fn(), stateOf: vi.fn() },
  windowNode: { isEmbeddedWindow: false, entryId: 'node-1', bindingRevision: 1 },
}))

vi.mock('~/stores/applicationListingStore', () => ({ useApplicationListingStore: () => listing }))
vi.mock('~/stores/applicationPackagesStore', () => ({ useApplicationPackagesStore: () => packages }))
vi.mock('~/stores/applicationStore', () => ({ useApplicationStore: () => catalog }))
vi.mock('~/stores/nodeAccessStore', () => ({ useNodeAccessStore: () => access }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))
vi.mock('~/localization/runtime/localizationRuntime', () => ({ localizationRuntime: { translate: (key: string) => `t:${key}`, resolvedLocale: { value: 'en' } } }))

const listed = (fields: Partial<ApplicationListingItem> = {}): ApplicationListingItem => ({
  listingId: 'todo', name: 'Todo', description: null, publisher: null, version: '1.0.0', icon: null, translations: null,
  minimumAutoByteus: null, madeForOlderAutoByteus: false, needsNewerAutoByteus: false, installedPackageId: null, installedVersion: null, updateAvailable: false, busy: false, ...fields,
})
const app = (name: string, packageId = 'pkg') => ({ id: `bundle-app__${packageId}__${name}`, packageId, name })

/** autobyteus-774 (REQ-001..REQ-005): the Applications page store, for the node's owner window and for another window. */
describe('applicationsPageStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    Object.assign(listing, { notOwner: false, items: [], failures: {} })
    Object.assign(packages, { notOwner: false, error: '', applicationPackages: [] })
    catalog.applications = []
    catalog.unavailableApplications = []
    access.state = null
    access.stateOf.mockImplementation(() => access.state)
    windowNode.isEmbeddedWindow = false
    for (const fn of [listing.open, listing.read, listing.install, listing.update, listing.reinstall, listing.remove, packages.fetchApplicationPackages,
      packages.reloadApplicationPackage, packages.removeApplicationPackage, catalog.fetchApplications, access.initialize]) fn.mockResolvedValue(undefined)
  })

  it('reinstalls a listing through the listing lifecycle and reads the refreshed catalogs', async () => {
    await useApplicationsPageStore().reinstall('acme/probe')
    expect(listing.reinstall).toHaveBeenCalledWith('acme/probe')
    expect(listing.remove).not.toHaveBeenCalled()
    expect(catalog.fetchApplications).toHaveBeenCalledWith(true)
    expect(packages.fetchApplicationPackages).toHaveBeenCalledOnce()
  })

  it('joins the opening catalog read, but not a read for another node', async () => {
    const store = useApplicationsPageStore()
    let finish!: () => void
    catalog.fetchApplications.mockReturnValueOnce(new Promise<void>((resolve) => { finish = resolve }))
    await store.open()
    const focus = store.readInstalled()
    expect(catalog.fetchApplications).toHaveBeenCalledOnce()
    windowNode.bindingRevision++
    await store.readInstalled()
    expect(catalog.fetchApplications).toHaveBeenCalledTimes(2)
    finish()
    await focus
  })

  it('joins installed reads without downloading the public list and respects a non-owner', async () => {
    const store = useApplicationsPageStore()
    await Promise.all([store.readInstalled(), store.readInstalled()])
    expect(catalog.fetchApplications).toHaveBeenCalledExactlyOnceWith(true)
    expect(packages.fetchApplicationPackages).toHaveBeenCalledOnce()
    expect(listing.read).not.toHaveBeenCalled()
    packages.notOwner = true
    // A new store observes the new access in this non-reactive fixture.
    setActivePinia(createPinia())
    await useApplicationsPageStore().readInstalled()
    expect(catalog.fetchApplications).toHaveBeenCalledTimes(2)
    expect(packages.fetchApplicationPackages).toHaveBeenCalledOnce()
  })

  describe('owner window', () => {
    it('opens with the installed applications, the list and the installs', async () => {
      const store = useApplicationsPageStore()
      await store.open()
      expect(store.isOwner).toBe(true)
      expect(catalog.fetchApplications).toHaveBeenCalledWith(true)
      expect(listing.open).toHaveBeenCalledOnce()
      expect(packages.fetchApplicationPackages).toHaveBeenCalledOnce()
      await store.refresh()
      expect(listing.read).toHaveBeenCalledWith(true)
    })

    it('marks a card Installed after an install from the list, and not after a failed one', async () => {
      const store = useApplicationsPageStore()
      listing.items = [listed({ installedPackageId: 'pkg-todo' })]
      await store.install('todo')
      expect(store.marks).toEqual({ 'pkg-todo': 'installed' })
      store.marks = {}
      listing.failures = { todo: 'The download failed.' }
      await store.install('todo')
      expect(store.marks).toEqual({})
    })

    it('reloads a folder install: Reloaded after it, the node\'s reason after a failure', async () => {
      const store = useApplicationsPageStore()
      let seen: string | undefined
      packages.reloadApplicationPackage.mockImplementation(async () => { seen = store.pending.pkg })
      await store.reload('pkg')
      expect(seen).toBe('reload')
      expect(store.pending).toEqual({})
      expect(store.marks.pkg).toBe('reloaded')

      packages.reloadApplicationPackage.mockRejectedValue(new Error('x'))
      packages.error = 'The folder has no application.'
      await store.reload('pkg')
      expect(store.failures.pkg).toBe('The folder has no application.')
    })

    it('asks to remove the right thing: a list application, a file, a folder, or a folder of several', () => {
      const store = useApplicationsPageStore()
      catalog.applications = [app('Todo'), app('Brief Review', 'briefs'), app('Brief Studio', 'briefs')]
      store.askRemove(app('Todo') as never, null, listed())
      expect(store.removing).toMatchObject({ name: 'Todo', kind: 'listing' })
      store.askRemove(app('Todo') as never, { sourceKind: 'FILE', displayName: 'todo' } as never, null)
      expect(store.removing?.kind).toBe('file')
      store.askRemove(app('Todo') as never, { sourceKind: 'LOCAL_PATH', displayName: 'todo' } as never, null)
      expect(store.removing?.kind).toBe('folder')
      store.askRemove(app('Brief Studio', 'briefs') as never, { sourceKind: 'LOCAL_PATH', displayName: 'briefs' } as never, null)
      expect(store.removing).toMatchObject({ name: 'briefs', kind: 'folderMany', applications: ['Brief Review', 'Brief Studio'] })
    })

    it('removes an application the node refused like any other, naming every application of its install (autobyteus-816, AR-003)', async () => {
      const store = useApplicationsPageStore()
      const refused = { ...app('Lead Radar', 'lead'), refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', removable: true }
      catalog.applications = [app('Brief Studio', 'briefs')]
      catalog.unavailableApplications = [refused, app('Brief Review', 'briefs')]

      const item = listed({ listingId: 'autobyteus/lead-radar', installedPackageId: 'lead' })
      store.askRemove(refused, null, item)
      expect(store.removing).toEqual({ name: 'Lead Radar', kind: 'listing', applications: ['Lead Radar'], packageId: 'lead', listingItem: item })
      await store.confirmRemove()
      expect(listing.remove).toHaveBeenCalledWith(item)

      // A folder holding a runnable and a refused application: Remove… names both, as a folder of several.
      store.askRemove(app('Brief Review', 'briefs'), { sourceKind: 'LOCAL_PATH', displayName: 'briefs' } as never, null)
      expect(store.removing).toMatchObject({ name: 'briefs', kind: 'folderMany', applications: ['Brief Review', 'Brief Studio'], packageId: 'briefs' })
    })

    it('removes a list application through the list, a folder install through the installs', async () => {
      const store = useApplicationsPageStore()
      const item = listed({ installedPackageId: 'pkg' })
      store.askRemove(app('Todo') as never, null, item)
      await store.confirmRemove()
      expect(listing.remove).toHaveBeenCalledWith(item)
      expect(packages.removeApplicationPackage).not.toHaveBeenCalled()

      store.askRemove(app('Todo') as never, { sourceKind: 'LOCAL_PATH', displayName: 'todo' } as never, null)
      await store.confirmRemove()
      expect(store.removing).toBeNull()
      expect(packages.removeApplicationPackage).toHaveBeenCalledWith('pkg')
      expect(listing.read).toHaveBeenCalledWith(false)
      expect(catalog.fetchApplications).toHaveBeenCalledTimes(2)
    })

    it('keeps the node\'s reason when a remove fails', async () => {
      const store = useApplicationsPageStore()
      packages.removeApplicationPackage.mockRejectedValue(new Error('x'))
      packages.error = 'The application is running.'
      store.askRemove(app('Todo') as never, { sourceKind: 'FILE', displayName: 'todo' } as never, null)
      await store.confirmRemove()
      expect(store.failures.pkg).toBe('The application is running.')
      expect(store.pending).toEqual({})
    })

    it('says a failed reload or remove in the window\'s language when the node gave no reason (an owner refusal; CR-002)', async () => {
      const store = useApplicationsPageStore()
      packages.reloadApplicationPackage.mockRejectedValue(new Error('x'))
      await store.reload('pkg')
      expect(store.failures.pkg).toBe('t:applicationsPage.card.reloadFailed')

      packages.removeApplicationPackage.mockRejectedValue(new Error('x'))
      store.askRemove(app('Todo') as never, { sourceKind: 'FILE', displayName: 'todo' } as never, null)
      await store.confirmRemove()
      expect(store.failures.pkg).toBe('t:applicationsPage.card.removeFailed')
    })

    it('marks the new installs after a file or folder install, and the replaced one by its package', async () => {
      const store = useApplicationsPageStore()
      // A file install's display name is its folder ('file-probe'), not the application's name ('File Probe').
      packages.applicationPackages = [
        { packageId: 'old', displayName: 'File Probe', sourceKind: 'FILE' },
        { packageId: 'new', displayName: 'new', sourceKind: 'FILE' },
        { packageId: 'application-file:file-probe', displayName: 'file-probe', sourceKind: 'FILE' },
      ]
      await store.markNewInstalls(new Set(['old', 'application-file:file-probe']), 'replaced', 'application-file:file-probe')
      expect(store.marks).toEqual({ new: 'replaced', 'application-file:file-probe': 'replaced' })
    })
  })

  describe('a window that is not the owner', () => {
    it('shows the installed applications only when the desktop must connect to the node first', async () => {
      access.state = 'needs_connecting'
      const store = useApplicationsPageStore()
      await store.open()
      expect(store.isOwner).toBe(false)
      expect(catalog.fetchApplications).toHaveBeenCalledWith(true)
      expect(listing.open).not.toHaveBeenCalled()
      expect(packages.fetchApplicationPackages).not.toHaveBeenCalled()
      await store.refresh()
      expect(listing.read).not.toHaveBeenCalled()
    })

    it('is not the owner after the node refuses the owner\'s requests', () => {
      const store = useApplicationsPageStore()
      listing.notOwner = true
      expect(store.isOwner).toBe(false)
      listing.notOwner = false
      packages.notOwner = true
      expect(store.isOwner).toBe(false)
    })

    it('an embedded window does not wait for the desktop connection', async () => {
      access.state = 'needs_connecting'
      windowNode.isEmbeddedWindow = true
      const store = useApplicationsPageStore()
      await store.open()
      expect(store.isOwner).toBe(true)
      expect(listing.open).toHaveBeenCalledOnce()
    })
  })
})
