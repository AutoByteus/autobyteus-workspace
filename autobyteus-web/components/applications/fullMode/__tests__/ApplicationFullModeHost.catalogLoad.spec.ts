import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { catalogAnswer, nodeApplication } from '~/test-support/applicationCatalogFixture'

const mocks = vi.hoisted(() => ({
  route: null as unknown as { path: string; query: Record<string, string>; fullPath: string },
  query: vi.fn(),
}))
vi.mock('vue-router', () => ({ useRoute: () => mocks.route, useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }))
vi.mock('~/services/runningApplications/runningApplicationsFeed', () => ({ getRunningApplicationsFeed: () => ({ retain: () => () => undefined }) }))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ bindingRevision: 0, lastReadyError: null, waitForBoundBackendReady: async () => true, getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: mocks.query }) }))
vi.mock('~/composables/applications/useApplicationAgentActivity', async () => {
  const { ref } = await import('vue')
  return { useApplicationAgentActivity: () => ({ rows: ref([]), loaded: ref(true), error: ref(null) }) }
})

import ApplicationFullModeHost from '../ApplicationFullModeHost.vue'
import RunningApplicationRows from '../../RunningApplicationRows.vue'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useApplicationStore } from '~/stores/applicationStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'

/**
 * autobyteus-1001 (DS-003, UC-004, UC-008; AC-005, AC-012): this host reads the application list for the whole window, once the node sent its first
 * running list, so a run, a computer or a definition can be named without a visit to Applications. It reads again when a
 * running or shown application is missing from the list, so an application installed in another window gets its row.
 */
describe('ApplicationFullModeHost reads the application list', () => {
  const BRIEF = nodeApplication({ id: 'brief', name: 'Brief Studio' })
  const GARDEN = nodeApplication({ id: 'garden', name: 'Garden Planner' })
  let installed: unknown[]
  let failingReads: number

  enableAutoUnmount(afterEach)
  beforeEach(() => {
    setActivePinia(createPinia())
    mocks.route = reactive({ path: '/chat', query: {}, fullPath: '/chat' })
    installed = [BRIEF]
    failingReads = 0
    mocks.query.mockReset().mockImplementation(async () => {
      if (failingReads > 0) { failingReads -= 1; throw new Error('socket hang up') }
      return catalogAnswer([...installed])
    })
  })

  const mountHost = () => mount(ApplicationFullModeHost, {
    global: { stubs: { ApplicationKeptPage: true, ApplicationLaunchSetupPanel: true, ApplicationAgentActivityList: true, ApplicationStopDialog: true, ApplicationLinkConfirm: true } },
  })
  const mountRows = () => mount(RunningApplicationRows, { global: { stubs: { ApplicationControlsMenu: true } } })
  const nodeRuns = async (...ids: string[]) => {
    useRunningApplicationsStore().applyMessage({
      type: 'RUNNING_APPLICATIONS',
      payload: { applications: ids.map((applicationId) => ({ applicationId, state: 'RUNNING' as const, workingAgentCount: 0, agentActivityRevision: 0 })), stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId: 'node-1' },
    })
    await flushPromises()
  }

  it('with nothing running, once the node sent its first running list', async () => {
    mountHost()
    await flushPromises()
    expect(mocks.query).not.toHaveBeenCalled()
    await nodeRuns()
    expect(mocks.query).toHaveBeenCalledTimes(1)
    expect(useApplicationStore().nameOf('brief', 'Old name')).toBe('Brief Studio')
  })

  it('again for an application installed and opened in another window, which then has its row', async () => {
    mountHost()
    const rows = mountRows()
    await nodeRuns()
    installed.push(GARDEN)
    await nodeRuns('garden')
    expect(rows.text()).toContain('Garden Planner')
    expect(mocks.query).toHaveBeenCalledTimes(2)
  })

  it('once for an application the list never holds, and not for one it holds', async () => {
    mountHost()
    await nodeRuns()
    await nodeRuns('brief')
    expect(mocks.query).toHaveBeenCalledTimes(1)
    await nodeRuns('brief', 'ghost')
    expect(mocks.query).toHaveBeenCalledTimes(2)
    await nodeRuns('ghost', 'brief')
    expect(mocks.query).toHaveBeenCalledTimes(2)
  })

  it('for a shown application, before the node sent its first running list', async () => {
    mountHost()
    await flushPromises()
    useApplicationHostStore().setShownApplication('brief')
    await flushPromises()
    expect(mocks.query).toHaveBeenCalledTimes(1)
  })

  it('again after a failed first read, when an application runs', async () => {
    failingReads = 1
    mountHost()
    const rows = mountRows()
    await nodeRuns()
    expect(useApplicationStore().hasFetched).toBe(false)
    await nodeRuns('brief')
    expect(rows.text()).toContain('Brief Studio')
  })

  it('again after the read for a running application failed, when a second one runs', async () => {
    failingReads = 1
    installed.push(GARDEN)
    mountHost()
    const rows = mountRows()
    await nodeRuns('brief')
    expect(rows.text()).not.toContain('Brief Studio')
    await nodeRuns('brief', 'garden')
    expect(rows.text()).toContain('Garden Planner')
    expect(rows.text()).toContain('Brief Studio')
  })

  it('beside the packages page emptying and reading it, without losing the list', async () => {
    mountHost()
    await nodeRuns('brief')
    const store = useApplicationStore()
    store.invalidateApplications()
    await store.fetchApplications(true)
    await flushPromises()
    expect(store.applications.map((entry) => entry.name)).toEqual(['Brief Studio'])
  })
})
