import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { ApplicationListing, ApplicationListingItem } from '~/types/applicationListing'

const { queryMock, mutateMock, packagesStore, windowNode } = vi.hoisted(() => ({
  queryMock: vi.fn(),
  mutateMock: vi.fn(),
  packagesStore: { removeApplicationPackage: vi.fn(), refreshDependentCatalogs: vi.fn() },
  windowNode: { bindingRevision: 1 },
}))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: queryMock, mutate: mutateMock }) }))
vi.mock('~/stores/applicationPackagesStore', () => ({ useApplicationPackagesStore: () => packagesStore }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))

import { APPLICATION_LISTING_POLL_INTERVAL_MS, useApplicationListingStore } from '../../applicationListingStore'

const item = (overrides: Partial<ApplicationListingItem> = {}): ApplicationListingItem => ({
  listingId: 'acme/todo', name: 'Todo', description: 'Tasks.', publisher: 'Acme', version: '1.1.0', icon: null, translations: null,
  minimumAutoByteus: null, madeForOlderAutoByteus: false, needsNewerAutoByteus: false, installedPackageId: null, installedVersion: null, updateAvailable: false, busy: false, ...overrides,
})
const listing = (items: ApplicationListingItem[], status: ApplicationListing['status'] = 'VERIFIED'): ApplicationListing => ({ status, items })
const refused = { graphQLErrors: [{ extensions: { code: 'NODE_ROUTE_NOT_PERMITTED' } }], message: 'refused' }

describe('applicationListingStore (the Applications page, the signed listing)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setActivePinia(createPinia())
    for (const mock of [queryMock, mutateMock, packagesStore.removeApplicationPackage, packagesStore.refreshDependentCatalogs]) mock.mockReset()
    packagesStore.refreshDependentCatalogs.mockResolvedValue(undefined)
    windowNode.bindingRevision = 1
  })
  afterEach(() => {
    useApplicationListingStore().close()
    vi.useRealTimers()
  })

  it('opens with a fresh fetch and reads again every second only while an application is busy', async () => {
    queryMock.mockResolvedValueOnce({ data: { applicationListing: listing([item({ busy: true })]) } })
    const store = useApplicationListingStore()
    await store.open()
    expect(queryMock).toHaveBeenLastCalledWith(expect.objectContaining({ variables: { refresh: true } }))
    expect(store.isBusy).toBe(true)

    queryMock.mockResolvedValueOnce({ data: { applicationListing: listing([item({ installedPackageId: 'p', installedVersion: '1.1.0' })]) } })
    await vi.advanceTimersByTimeAsync(APPLICATION_LISTING_POLL_INTERVAL_MS)
    expect(queryMock).toHaveBeenLastCalledWith(expect.objectContaining({ variables: { refresh: false } }))
    await vi.advanceTimersByTimeAsync(APPLICATION_LISTING_POLL_INTERVAL_MS * 3)
    expect(queryMock).toHaveBeenCalledTimes(2)
  })

  it('allows Install and Update only from a listing the node just verified (REQ-008)', async () => {
    const store = useApplicationListingStore()
    queryMock.mockResolvedValueOnce({ data: { applicationListing: listing([item()], 'UNREACHABLE') } })
    await store.open()
    expect(store.canInstall).toBe(false)
    queryMock.mockResolvedValueOnce({ data: { applicationListing: listing([item()], 'UNVERIFIED') } })
    await store.read(true)
    expect(store.canInstall).toBe(false)
    queryMock.mockResolvedValueOnce({ data: { applicationListing: listing([item()]) } })
    await store.read(true)
    expect(store.canInstall).toBe(true)
  })

  it('Install shows the card pending while the node works, takes the listing it answers, and refreshes the catalogs', async () => {
    const store = useApplicationListingStore()
    let finish!: (value: unknown) => void
    mutateMock.mockReturnValueOnce(new Promise((resolve) => { finish = resolve }))
    const installing = store.install('acme/todo')
    expect(store.pending['acme/todo']).toBe('install')
    finish({ data: { installListedApplication: listing([item({ installedPackageId: 'application-listing:acme/todo', installedVersion: '1.1.0' })]) } })
    await installing
    expect(store.pending).toEqual({})
    expect(store.items[0].installedVersion).toBe('1.1.0')
    expect(mutateMock).toHaveBeenCalledWith(expect.objectContaining({ variables: { listingId: 'acme/todo' } }))
    expect(packagesStore.refreshDependentCatalogs).toHaveBeenCalledOnce()
  })

  it('Reinstall is serialized, updates the listing and never calls Remove', async () => {
    const store = useApplicationListingStore()
    const result = listing([item({ installedPackageId: 'p', installedVersion: '1.1.0' })])
    mutateMock.mockResolvedValueOnce({ data: { reinstallListedApplication: result } })
    const pending = store.reinstall('acme/todo')
    expect(store.pending['acme/todo']).toBe('reinstall')
    await store.reinstall('acme/todo')
    await pending
    expect(mutateMock).toHaveBeenCalledOnce()
    expect(mutateMock.mock.calls[0][0].mutation.definitions[0].name.value).toBe('ReinstallListedApplication')
    expect(store.pending).toEqual({})
    expect(store.listing).toEqual(result)
    expect(packagesStore.removeApplicationPackage).not.toHaveBeenCalled()
    expect(packagesStore.refreshDependentCatalogs).toHaveBeenCalledOnce()
    mutateMock.mockRejectedValueOnce(new Error('Use Update.'))
    queryMock.mockResolvedValueOnce({ data: { applicationListing: result } })
    await store.reinstall('acme/todo')
    expect(store.failures['acme/todo']).toBe('Use Update.')
    expect(store.pending).toEqual({})
  })

  it('a second action on a card that is pending is not sent', async () => {
    const store = useApplicationListingStore()
    mutateMock.mockReturnValueOnce(new Promise(() => undefined))
    void store.install('acme/todo')
    await store.update('acme/todo')
    await store.install('acme/todo')
    expect(mutateMock).toHaveBeenCalledTimes(1)
  })

  it('a failed Install or Update keeps the node\'s reason beside the card and reads the listing again without a fetch', async () => {
    const store = useApplicationListingStore()
    mutateMock.mockRejectedValueOnce(new Error('The application listing cannot be reached.'))
    queryMock.mockResolvedValueOnce({ data: { applicationListing: listing([item()], 'UNREACHABLE') } })
    await store.install('acme/todo')
    expect(store.failures['acme/todo']).toBe('The application listing cannot be reached.')
    expect(queryMock).toHaveBeenLastCalledWith(expect.objectContaining({ variables: { refresh: false } }))
    expect(store.listing?.status).toBe('UNREACHABLE')
    expect(store.pending).toEqual({})
    expect(packagesStore.refreshDependentCatalogs).not.toHaveBeenCalled()

    mutateMock.mockResolvedValueOnce({ data: { updateListedApplication: listing([item({ installedPackageId: 'p', installedVersion: '1.1.0' })]) } })
    await store.update('acme/todo')
    expect(store.failures).toEqual({})
  })

  it('Remove of an installed listing application is the package Remove, then the card reads its new state', async () => {
    const store = useApplicationListingStore()
    packagesStore.removeApplicationPackage.mockResolvedValueOnce(undefined)
    queryMock.mockResolvedValueOnce({ data: { applicationListing: listing([item()]) } })
    await store.remove(item({ installedPackageId: 'application-listing:acme/todo', installedVersion: '1.0.0' }))
    expect(packagesStore.removeApplicationPackage).toHaveBeenCalledWith('application-listing:acme/todo')
    expect(store.items[0].installedPackageId).toBeNull()
    await store.remove(item())
    expect(packagesStore.removeApplicationPackage).toHaveBeenCalledOnce()
  })

  it('a refusal for lack of the owner credential is notOwner, not an error or a card failure', async () => {
    const store = useApplicationListingStore()
    queryMock.mockRejectedValueOnce(refused)
    await store.open()
    expect(store.notOwner).toBe(true)
    expect(store.error).toBeNull()
    mutateMock.mockRejectedValueOnce(refused)
    queryMock.mockRejectedValueOnce(refused)
    await store.install('acme/todo')
    expect(store.failures).toEqual({})
    queryMock.mockResolvedValueOnce({ data: { applicationListing: listing([]) } })
    await store.read(true)
    expect(store.notOwner).toBe(false)
  })

  it('reading a listing that fails otherwise shows the error; a new node binding starts from nothing', async () => {
    const store = useApplicationListingStore()
    queryMock.mockRejectedValueOnce(new Error('Network error'))
    await store.open()
    expect(store.error).toBe('Network error')
    queryMock.mockResolvedValueOnce({ data: { applicationListing: listing([item()]) } })
    await store.read(true)
    expect(store.error).toBeNull()
    windowNode.bindingRevision = 2
    queryMock.mockResolvedValueOnce({ data: { applicationListing: listing([]) } })
    await store.open()
    expect(store.items).toEqual([])
  })
})
