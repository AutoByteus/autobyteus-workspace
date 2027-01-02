import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import { nodeApplication, nodeApplicationDetail, nodeRefusedApplication, readApplicationCatalog } from '~/test-support/applicationCatalogFixture'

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

  it('waits for the newest list when a catalog change overtakes the initial read', async () => {
    const store = useApplicationStore()
    vi.spyOn(useWindowNodeContextStore(), 'waitForBoundBackendReady').mockResolvedValue(true)
    const earlier = createDeferred<unknown>()
    const newer = createDeferred<unknown>()
    apolloClientMock.query.mockReturnValueOnce(earlier.promise).mockReturnValueOnce(newer.promise)
    const first = store.fetchApplications()
    await vi.waitFor(() => expect(apolloClientMock.query).toHaveBeenCalledOnce())
    const clicked = store.fetchApplications()
    const changed = store.fetchApplications(true)
    earlier.resolve({ data: { listApplications: [] } })
    await nextTick()
    const installed = nodeApplication({ id: 'm', name: 'Maps', projectFolder: '/maps' })
    newer.resolve({ data: { listApplications: [installed] } })
    await Promise.all([first, changed])
    expect(await clicked).toMatchObject([{ id: 'm', localApplicationId: 'm', projectFolder: '/maps' }])
    expect(store.applications).toHaveLength(1)
    expect(apolloClientMock.query).toHaveBeenCalledTimes(2)
  })

  it('fetches and sorts application catalog records from the API, with no setting to read first (REQ-002)', async () => {
    apolloClientMock.query.mockImplementation(async ({ query }: { query: unknown }) => {
      if (query === ListApplications) {
        return {
          data: {
            listApplications: [
              nodeApplication({ id: 'b', name: 'Beta' }),
              nodeApplication({ id: 'a', name: 'Alpha' }),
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
    expect(store.getApplicationById('a')).toBeNull()
    expect(store.hasFetched).toBe(true)
    expect(store.loading).toBe(false)
  })

  it('reads the installed applications the node refused with the same query, sorted by name (autobyteus-816)', async () => {
    apolloClientMock.query.mockResolvedValue({
      data: {
        listApplications: [nodeApplication({ id: 'a', name: 'Alpha' })],
        listUnavailableApplications: [
          nodeRefusedApplication({ id: 'p', name: 'Proofline', fileName: 'p.tar.gz' }),
          nodeRefusedApplication({ id: 'l', name: 'Lead Radar', sourceKind: 'LISTING', installedVersion: '1.1.0', listingId: 'autobyteus/lead-radar' }),
        ],
      },
    })

    const store = useApplicationStore()
    await store.fetchApplications(true)

    expect(store.applications.map((entry) => entry.id)).toEqual(['a'])
    expect(store.unavailableApplications).toEqual([
      { id: 'l', localApplicationId: 'l', projectFolder: null, packageId: 'pkg-l', name: 'Lead Radar', installedVersion: '1.1.0', sourceKind: 'LISTING', removable: true, listingId: 'autobyteus/lead-radar', fileName: null, refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: null },
      { id: 'p', localApplicationId: 'p', projectFolder: null, packageId: 'pkg-p', name: 'Proofline', installedVersion: null, sourceKind: 'FILE', removable: true, listingId: null, fileName: 'p.tar.gz', refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: null },
    ])

    store.invalidateApplications()
    expect(store.unavailableApplications).toEqual([])
  })

  it('returns cached applications when already fetched and force is false', async () => {
    const store = useApplicationStore()
    await readApplicationCatalog(apolloClientMock.query, [nodeApplication({ id: 'app-1', name: 'App 1' })])

    const result = await store.fetchApplications()

    expect(result).toEqual(store.applications)
    expect(result.map((entry) => entry.id)).toEqual(['app-1'])
    expect(apolloClientMock.query).toHaveBeenCalledTimes(1)
  })

  it('does not put the old runnable app back if its detail read finishes after a refusal', async () => {
    const store = useApplicationStore()
    const old = nodeApplication({ id: 'shelf', name: 'Books' })
    await readApplicationCatalog(apolloClientMock.query, [old])
    const detail = createDeferred<unknown>()
    apolloClientMock.query.mockReturnValueOnce(detail.promise)
    const pending = store.fetchApplicationById(old.id, true)
    await vi.waitFor(() => expect(apolloClientMock.query).toHaveBeenCalledTimes(2))
    await readApplicationCatalog(apolloClientMock.query, [], [nodeRefusedApplication(old)])
    detail.resolve({ data: { application: old } })
    expect(await pending).toBeNull()
    expect(store.getApplicationById(old.id)).toBeNull()
    expect(store.applications).toEqual([])
    expect(store.unavailableApplications).toHaveLength(1)
  })

  it('fetches one application by id, keeps its detail record, and upserts the catalog summary', async () => {
    apolloClientMock.query.mockImplementation(async ({ query }: { query: unknown }) => {
      if (query === GetApplicationById) {
        return {
          data: {
            application: nodeApplicationDetail({ id: 'app-2', name: 'App 2' }),
          },
        }
      }

      throw new Error(`Unexpected query: ${String((query as { kind?: string })?.kind)}`)
    })

    const store = useApplicationStore()
    await readApplicationCatalog(apolloClientMock.query, [nodeApplication({ id: 'app-1', name: 'App 1' })])

    const result = await store.fetchApplicationById('app-2', true)

    expect(apolloClientMock.query).toHaveBeenCalledTimes(2)
    expect(result?.id).toBe('app-2')
    expect(result?.packageId).toBe('pkg-app-2')
    expect(result?.localApplicationId).toBe('app-2')
    expect(store.getApplicationById('app-2')).toEqual(result)
    expect(store.applications.map((entry) => entry.id)).toEqual(['app-1', 'app-2'])
    expect(store.applications.find((entry) => entry.id === 'app-2')).toMatchObject({
      id: 'app-2',
      packageId: 'pkg-app-2',
      name: 'App 2',
    })
  })

  it('clears stale catalog state when the bound node changes', async () => {
    const store = useApplicationStore()
    await readApplicationCatalog(apolloClientMock.query, [nodeApplication({ id: 'app-1', name: 'App 1' })])
    apolloClientMock.query.mockResolvedValueOnce({ data: { application: nodeApplicationDetail({ id: 'app-1', name: 'App 1' }) } })
    await store.fetchApplicationById('app-1')
    expect(store.applications).toHaveLength(1)
    expect(store.getApplicationById('app-1')?.name).toBe('App 1')

    const windowNodeContextStore = useWindowNodeContextStore()
    windowNodeContextStore.bindNodeContext('remote-node', 'http://127.0.0.1:3900')
    await nextTick()

    expect(store.applications).toEqual([])
    expect(store.getApplicationById('app-1')).toBeNull()
    expect(store.hasFetched).toBe(false)
  })

  it('discards a late catalog response after the bound node changes during fetch', async () => {
    const listApplicationsDeferred = createDeferred<{ data: { listApplications: Array<ReturnType<typeof nodeApplication>> } }>()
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
        listApplications: [nodeApplication({ id: 'stale-app', name: 'Stale App' })],
      },
    })

    await expect(pendingFetch).resolves.toEqual([])
    expect(store.applications).toEqual([])
    expect(store.getCatalogEntryById('stale-app')).toBeNull()
    expect(store.hasFetched).toBe(false)
    expect(store.loading).toBe(false)
    expect(store.error).toBeNull()
  })

  it('discards a late detail response after the bound node changes during fetch', async () => {
    const applicationDeferred = createDeferred<{ data: { application: ReturnType<typeof nodeApplicationDetail> } }>()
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
        application: nodeApplicationDetail({ id: 'stale-app', name: 'Stale App' }),
      },
    })

    await expect(pendingFetch).resolves.toBeNull()
    expect(store.applications).toEqual([])
    expect(store.getApplicationById('stale-app')).toBeNull()
    expect(store.hasFetched).toBe(false)
    expect(store.loading).toBe(false)
    expect(store.error).toBeNull()
  })

  describe('in AutoByteus\'s language (autobyteus-1001)', () => {
    const garden = { id: 'garden', name: 'Garden Planner', description: 'Plan the beds.', translations: { 'zh-CN': { name: '花园规划', description: '规划花圃。' } } }
    const brief = { id: 'brief', name: 'Brief Studio', description: 'Write briefs.' }
    const names = () => useApplicationStore().applications.map((entry) => entry.name)

    beforeEach(async () => { await localizationRuntime.setPreference('en') })
    afterEach(async () => { await localizationRuntime.setPreference('en') })

    it('switches every list and record at once, sorted by the shown name, with no new read (AC-003, AC-004)', async () => {
      const store = useApplicationStore()
      await readApplicationCatalog(apolloClientMock.query, [
        nodeApplication(garden), nodeApplication(brief),
        nodeApplication({ id: 'anchor', name: 'Anchor', translations: { 'zh-CN': { name: '走' } } }),
      ], [
        nodeRefusedApplication({ id: 'z', name: 'Alpha', translations: { 'zh-CN': { name: '走' } } }),
        nodeRefusedApplication({ id: 'a', name: 'Beta', translations: { 'zh-CN': { name: '安' } } }),
      ])
      apolloClientMock.query.mockResolvedValueOnce({ data: { application: nodeApplicationDetail(garden) } })
      await store.fetchApplicationById('garden')
      const reads = apolloClientMock.query.mock.calls.length

      expect(names()).toEqual(['Anchor', 'Brief Studio', 'Garden Planner'])
      expect(store.unavailableApplications.map((entry) => entry.name)).toEqual(['Alpha', 'Beta'])

      await localizationRuntime.setPreference('zh-CN')
      expect(names()).toEqual([...names()].sort((left, right) => left.localeCompare(right, 'zh-CN')))
      expect(names().indexOf('花园规划')).toBeLessThan(names().indexOf('走'))
      expect(store.applications.find((entry) => entry.id === 'garden')).toMatchObject({ name: '花园规划', description: '规划花圃。' })
      expect(store.applications.find((entry) => entry.id === 'brief')).toMatchObject({ name: 'Brief Studio', description: 'Write briefs.' })
      expect(store.unavailableApplications.map((entry) => entry.name)).toEqual(['安', '走'])
      expect(store.getCatalogEntryById('garden')?.name).toBe('花园规划')

      await localizationRuntime.setPreference('en')
      expect(names()).toEqual(['Anchor', 'Brief Studio', 'Garden Planner'])
      expect(store.getApplicationById('garden')).toMatchObject({ name: 'Garden Planner', description: 'Plan the beds.' })
      expect(apolloClientMock.query).toHaveBeenCalledTimes(reads)
    })

    it('keeps the manifest\'s own name on the detail record, and hands out no translations (AC-010)', async () => {
      await localizationRuntime.setPreference('zh-CN')
      const store = useApplicationStore()
      await readApplicationCatalog(apolloClientMock.query, [nodeApplication(garden)], [nodeRefusedApplication({ id: 'r', name: 'Radar' })])
      apolloClientMock.query.mockResolvedValueOnce({ data: { application: nodeApplicationDetail(garden) } })
      const detail = await store.fetchApplicationById('garden')
      expect(detail).toMatchObject({ name: '花园规划', manifestName: 'Garden Planner' })
      for (const shown of [detail, store.applications[0], store.unavailableApplications[0]]) expect(shown).not.toHaveProperty('translations')
    })

    it('names an application another record names: runnable, refused, or gone (AC-005, AC-007)', async () => {
      const store = useApplicationStore()
      expect(store.nameOf('garden', 'Garden Planner')).toBe('Garden Planner')
      await readApplicationCatalog(apolloClientMock.query, [nodeApplication(garden)], [
        nodeRefusedApplication({ id: 'radar', name: 'Radar', translations: { 'zh-CN': { name: '雷达' } } }),
      ])
      await localizationRuntime.setPreference('zh-CN')
      expect(store.nameOf('garden', 'Garden Planner')).toBe('花园规划')
      expect(store.nameOf('radar', 'Radar')).toBe('雷达')
      expect(store.nameOf('removed', 'Old Probe')).toBe('Old Probe')
      expect(store.nameOf(null, 'Old Probe')).toBe('Old Probe')
    })
  })
})
