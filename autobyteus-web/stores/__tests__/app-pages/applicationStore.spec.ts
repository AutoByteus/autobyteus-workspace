import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

const { apolloClientMock } = vi.hoisted(() => ({
  apolloClientMock: {
    query: vi.fn(),
  },
}))

vi.mock('~/utils/apolloClient', () => ({
  getApolloClient: vi.fn(() => apolloClientMock),
}))

vi.mock('~/graphql/queries/applicationQueries', () => ({
  ListApplications: { kind: 'ListApplications' },
  GetApplicationById: { kind: 'GetApplicationById' },
}))

import { GetApplicationById, ListApplications } from '~/graphql/queries/applicationQueries'
import { useApplicationStore } from '../../applicationStore'
import { useWindowNodeContextStore } from '../../windowNodeContextStore'

const createDeferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (error?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const buildCatalogQueryRecord = (
  id: string,
  name: string,
) => ({
  id,
  packageId: `pkg-${id}`,
  name,
  description: `${name} description`,
  iconAssetPath: null,
})

const buildDetailQueryRecord = (
  id: string,
  name: string,
  resourceLocalId = `${id}-team`,
) => ({
  ...buildCatalogQueryRecord(id, name),
  localApplicationId: id,
  packageId: 'pkg',
  writable: true,
  bundleResources: [
    {
      kind: 'AGENT_TEAM',
      localId: resourceLocalId,
      definitionId: resourceLocalId,
    },
  ],
})

describe('applicationStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
      }),
    )
  })

  it('fetches and sorts application catalog records from the API, with no setting to read first (REQ-002)', async () => {
    apolloClientMock.query.mockImplementation(async ({ query }: { query: unknown }) => {
      if (query === ListApplications) {
        return {
          data: {
            listApplications: [
              buildCatalogQueryRecord('b', 'Beta'),
              buildCatalogQueryRecord('a', 'Alpha'),
            ],
          },
        }
      }

      throw new Error(`Unexpected query: ${String((query as { kind?: string })?.kind)}`)
    })

    const store = useApplicationStore()
    const result = await store.fetchApplications()

    expect(apolloClientMock.query).toHaveBeenCalledTimes(1)
    expect(result.map((entry) => entry.id)).toEqual(['a', 'b'])
    expect(store.applications.map((entry) => entry.id)).toEqual(['a', 'b'])
    expect(store.applications.map((entry) => entry.packageId)).toEqual(['pkg-a', 'pkg-b'])
    expect(store.applicationDetails).toEqual({})
    expect(store.hasFetched).toBe(true)
    expect(store.loading).toBe(false)
  })

  it('reads the installed applications the node refused with the same query, sorted by name (autobyteus-816)', async () => {
    const refused = (applicationId: string, name: string) => ({
      __typename: 'UnavailableApplication', applicationId, packageId: `pkg-${applicationId}`, name, installedVersion: null,
      sourceKind: 'FILE', removable: true, listingId: null, fileName: `${applicationId}.tar.gz`, refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: null,
    })
    apolloClientMock.query.mockResolvedValue({
      data: {
        listApplications: [buildCatalogQueryRecord('a', 'Alpha')],
        listUnavailableApplications: [refused('p', 'Proofline'), { ...refused('l', 'Lead Radar'), sourceKind: 'LISTING', installedVersion: '1.1.0', listingId: 'autobyteus/lead-radar', fileName: null }],
      },
    })

    const store = useApplicationStore()
    await store.fetchApplications(true)

    expect(store.applications.map((entry) => entry.id)).toEqual(['a'])
    expect(store.unavailableApplications).toEqual([
      { id: 'l', packageId: 'pkg-l', name: 'Lead Radar', installedVersion: '1.1.0', sourceKind: 'LISTING', removable: true, listingId: 'autobyteus/lead-radar', fileName: null, refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: null },
      { id: 'p', packageId: 'pkg-p', name: 'Proofline', installedVersion: null, sourceKind: 'FILE', removable: true, listingId: null, fileName: 'p.tar.gz', refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: null },
    ])

    store.invalidateApplications()
    expect(store.unavailableApplications).toEqual([])
  })

  it('finds the application a package holds, and answers null while the catalog does not hold it (REQ-001: an installed card opens it)', () => {
    const store = useApplicationStore()
    store.applications = [
      { id: 'application:pkg-a:a', packageId: 'pkg-a', name: 'Alpha', description: null, iconAssetPath: null },
      { id: 'application:pkg-b:b', packageId: 'pkg-b', name: 'Beta', description: null, iconAssetPath: null },
    ]

    expect(store.applicationIdOfPackage('pkg-b')).toBe('application:pkg-b:b')
    expect(store.applicationIdOfPackage('pkg-c')).toBeNull()
    store.applications = []
    expect(store.applicationIdOfPackage('pkg-b')).toBeNull()
  })

  it('returns cached applications when already fetched and force is false', async () => {
    const store = useApplicationStore()
    store.applications = [
      {
        id: 'app-1',
        packageId: 'pkg',
        name: 'App 1',
        description: 'App 1 description',
        iconAssetPath: null,
      },
    ]
    store.hasFetched = true

    const result = await store.fetchApplications()

    expect(result).toEqual(store.applications)
    expect(apolloClientMock.query).not.toHaveBeenCalled()
  })

  it('fetches one application by id, stores nested technical details, and upserts the catalog summary', async () => {
    apolloClientMock.query.mockImplementation(async ({ query }: { query: unknown }) => {
      if (query === GetApplicationById) {
        return {
          data: {
            application: buildDetailQueryRecord('app-2', 'App 2', 'team-2'),
          },
        }
      }

      throw new Error(`Unexpected query: ${String((query as { kind?: string })?.kind)}`)
    })

    const store = useApplicationStore()
    store.applications = [
      {
        id: 'app-1',
        packageId: 'pkg',
        name: 'App 1',
        description: 'App 1 description',
        iconAssetPath: null,
      },
    ]

    const result = await store.fetchApplicationById('app-2', true)

    expect(apolloClientMock.query).toHaveBeenCalledTimes(1)
    expect(result?.id).toBe('app-2')
    expect(result?.packageId).toBe('pkg')
    expect(result?.technicalDetails.localApplicationId).toBe('app-2')
    expect(store.getApplicationById('app-2')?.technicalDetails.bundleResources).toEqual([
      {
        kind: 'AGENT_TEAM',
        localId: 'team-2',
        definitionId: 'team-2',
      },
    ])
    expect(store.applications.map((entry) => entry.id)).toEqual(['app-1', 'app-2'])
    expect(store.applications.find((entry) => entry.id === 'app-2')).toMatchObject({
      id: 'app-2',
      packageId: 'pkg',
      name: 'App 2',
    })
  })

  it('clears stale catalog state when the bound node changes', async () => {
    const store = useApplicationStore()
    store.applications = [{
      id: 'app-1',
      packageId: 'pkg',
      name: 'App 1',
      description: null,
      iconAssetPath: null,
    }]
    store.applicationDetails = {
      'app-1': {
        id: 'app-1',
        packageId: 'pkg',
        name: 'App 1',
        description: null,
        iconAssetPath: null,
        technicalDetails: {
          localApplicationId: 'app-1',
          writable: true,
          bundleResources: [],
        },
      },
    }
    store.hasFetched = true

    const windowNodeContextStore = useWindowNodeContextStore()
    windowNodeContextStore.bindNodeContext('remote-node', 'http://127.0.0.1:3900')
    await nextTick()

    expect(store.applications).toEqual([])
    expect(store.applicationDetails).toEqual({})
    expect(store.hasFetched).toBe(false)
  })

  it('discards a late catalog response after the bound node changes during fetch', async () => {
    const listApplicationsDeferred = createDeferred<{ data: { listApplications: Array<ReturnType<typeof buildCatalogQueryRecord>> } }>()
    apolloClientMock.query.mockImplementation(async ({ query }: { query: unknown }) => {
      if (query === ListApplications) {
        return listApplicationsDeferred.promise
      }

      throw new Error(`Unexpected query: ${String((query as { kind?: string })?.kind)}`)
    })

    const store = useApplicationStore()
    const pendingFetch = store.fetchApplications(true)
    await vi.waitFor(() => {
      expect(apolloClientMock.query).toHaveBeenCalledTimes(1)
    })

    const windowNodeContextStore = useWindowNodeContextStore()
    windowNodeContextStore.bindNodeContext('remote-node', 'http://127.0.0.1:3900')
    await nextTick()

    listApplicationsDeferred.resolve({
      data: {
        listApplications: [buildCatalogQueryRecord('stale-app', 'Stale App')],
      },
    })

    await expect(pendingFetch).resolves.toEqual([])
    expect(store.applications).toEqual([])
    expect(store.applicationDetails).toEqual({})
    expect(store.hasFetched).toBe(false)
    expect(store.loading).toBe(false)
    expect(store.error).toBeNull()
  })

  it('discards a late detail response after the bound node changes during fetch', async () => {
    const applicationDeferred = createDeferred<{ data: { application: ReturnType<typeof buildDetailQueryRecord> } }>()
    apolloClientMock.query.mockImplementation(async ({ query }: { query: unknown }) => {
      if (query === GetApplicationById) {
        return applicationDeferred.promise
      }

      throw new Error(`Unexpected query: ${String((query as { kind?: string })?.kind)}`)
    })

    const store = useApplicationStore()
    const pendingFetch = store.fetchApplicationById('stale-app', true)
    await vi.waitFor(() => {
      expect(apolloClientMock.query).toHaveBeenCalledTimes(1)
    })

    const windowNodeContextStore = useWindowNodeContextStore()
    windowNodeContextStore.bindNodeContext('remote-node', 'http://127.0.0.1:3900')
    await nextTick()

    applicationDeferred.resolve({
      data: {
        application: buildDetailQueryRecord('stale-app', 'Stale App', 'team-stale'),
      },
    })

    await expect(pendingFetch).resolves.toBeNull()
    expect(store.applications).toEqual([])
    expect(store.getApplicationById('stale-app')).toBeNull()
    expect(store.hasFetched).toBe(false)
    expect(store.loading).toBe(false)
    expect(store.error).toBeNull()
  })
})
