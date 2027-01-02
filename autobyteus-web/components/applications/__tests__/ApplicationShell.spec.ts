import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const APP = 'bundle-app__pkg__brief-studio'

const mocks = vi.hoisted(() => ({
  route: { params: { id: '' }, path: '', query: {} as Record<string, string> },
  navigateTo: vi.fn(),
  enterApplication: vi.fn(),
  query: vi.fn(),
  application: null as Record<string, unknown> | null,
  activityRows: [] as unknown[],
}))

vi.mock('vue-router', () => ({ useRoute: () => mocks.route, useRouter: () => ({ push: mocks.navigateTo }) }))

vi.mock('~/composables/useApplicationEntry', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/composables/useApplicationEntry')>()),
  useApplicationEntry: () => ({ enterApplication: mocks.enterApplication }),
}))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: mocks.query }) }))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ bindingRevision: 1, waitForBoundBackendReady: async () => true }),
}))
vi.mock('~/composables/applications/useApplicationAgentActivity', async () => {
  const { computed } = await import('vue')
  return {
    useApplicationAgentActivity: () => ({
      rows: computed(() => mocks.activityRows),
      loaded: computed(() => true),
      error: computed(() => null),
    }),
  }
})

import { catalogAnswer, nodeRefusedApplication } from '~/test-support/applicationCatalogFixture'
import { GetApplicationById, ListApplications } from '~/graphql/queries/applicationQueries'
import { useApplicationStore } from '~/stores/applicationStore'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'

const SetupPanelStub = defineComponent({
  name: 'ApplicationLaunchSetupPanel',
  props: ['applicationId', 'presentation'],
  emits: ['setup-state-change'],
  setup: (props) => () => h('div', { 'data-testid': 'launch-setup-panel' }, `${props.applicationId}:${props.presentation}`),
})
const ActivityListStub = defineComponent({
  name: 'ApplicationAgentActivityList',
  props: ['applicationName', 'rows', 'loaded'],
  setup: (props) => () => h('div', { 'data-testid': 'activity-list' }, String(props.rows?.length ?? 0)),
})

// Imported after the Nuxt mocks apply (as the earlier shell spec did).
let ApplicationShell: typeof import('../ApplicationShell.vue')['default']
beforeAll(async () => { ApplicationShell = (await import('../ApplicationShell.vue')).default })

const mountShell = () => mount(ApplicationShell, {
  global: {
    stubs: {
      ApplicationLaunchSetupPanel: SetupPanelStub,
      ApplicationAgentActivityList: ActivityListStub,
      ApplicationIconTile: true,
      Icon: true,
    },
  },
})

const reportSetup = async (wrapper: ReturnType<typeof mountShell>, state: { phase: string; isLaunchReady: boolean; blockingReason: string | null }) => {
  wrapper.getComponent(SetupPanelStub).vm.$emit('setup-state-change', state)
  await flushPromises()
}

const feed = (state: 'STARTING' | 'RUNNING' | 'STOPPING', workingAgentCount = 0) =>
  useRunningApplicationsStore().applyMessage({
    type: 'RUNNING_APPLICATIONS',
    payload: { applications: [{ applicationId: APP, state, workingAgentCount, agentActivityRevision: 0 }], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId: 'node-1' },
  })

describe('ApplicationShell: the application page (autobyteus-732, DEC-012)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    Object.assign(mocks.route, { params: { id: APP }, path: `/applications/${APP}`, query: {} })
    mocks.navigateTo.mockReset()
    mocks.enterApplication.mockReset()
    mocks.query.mockReset().mockImplementation(async ({ query }) => {
      if (query === GetApplicationById) return { data: { application: mocks.application } }
      if (query === ListApplications) return catalogAnswer(mocks.application ? [mocks.application] : [])
      throw new Error('Unexpected query')
    })
    mocks.activityRows = []
    mocks.application = {
      id: APP,
      packageId: 'pkg',
      name: 'Brief Studio',
      description: 'Business-first brief workflow',
      iconAssetPath: null,
    }
  })

  it('shows only what users need: the app, Enter, its settings; no technical details and no automatic start', async () => {
    const wrapper = mountShell()
    await flushPromises()

    expect(mocks.query).toHaveBeenCalledWith(expect.objectContaining({ query: GetApplicationById, variables: { id: APP } }))
    const header = wrapper.get('[data-testid="application-page-header"]')
    expect(header.text()).toContain('Brief Studio')
    expect(header.text()).toContain('Business-first brief workflow')
    expect(wrapper.get('[data-testid="launch-setup-panel"]').text()).toBe(`${APP}:page`)
    expect(wrapper.find('[data-testid="application-page-stop"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="application-page-activity"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('technical')
    expect(useApplicationHostStore().keptApplicationIds).toEqual([])
  })

  it('Enter waits for a ready setup and says why in plain words; nothing while the setup loads', async () => {
    const wrapper = mountShell()
    await flushPromises()
    const enter = wrapper.get('[data-testid="application-page-enter"]')
    expect(enter.attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-testid="application-page-entry-reason"]').exists()).toBe(false)

    await reportSetup(wrapper, { phase: 'blocked', isLaunchReady: false, blockingReason: 'Choose a team first.' })
    expect(wrapper.get('[data-testid="application-page-entry-reason"]').text()).toBe('Choose a team first.')
    await enter.trigger('click')
    expect(mocks.enterApplication).not.toHaveBeenCalled()

    await reportSetup(wrapper, { phase: 'ready', isLaunchReady: true, blockingReason: null })
    expect(enter.attributes('disabled')).toBeUndefined()
    await enter.trigger('click')
    expect(mocks.enterApplication).toHaveBeenCalledWith(APP)
  })

  it('a running app is entered as it is, shows its running mark and offers Stop, which asks first', async () => {
    feed('RUNNING', 2)
    const wrapper = mountShell()
    await flushPromises()

    expect(wrapper.get('[data-testid="application-running-chip"]').attributes('data-status')).toBe('RUNNING')
    const enter = wrapper.get('[data-testid="application-page-enter"]')
    expect(enter.attributes('disabled')).toBeUndefined()
    await enter.trigger('click')
    expect(mocks.enterApplication).toHaveBeenCalledWith(APP)

    await wrapper.get('[data-testid="application-page-stop"]').trigger('click')
    expect(useApplicationHostStore().stopRequestApplicationId).toBe(APP)
  })

  it('Stop reads "Stopping…" and is off while the node stops the app', async () => {
    feed('STOPPING')
    const wrapper = mountShell()
    await flushPromises()
    const stop = wrapper.get('[data-testid="application-page-stop"]')
    // The template's $t is the test setup's: the key's last word, humanized.
    expect(stop.text()).toBe('Stopping')
    expect(stop.attributes('disabled')).toBeDefined()
  })

  it('lists the agents the app started, only when there are any', async () => {
    mocks.activityRows = [{ runId: 'run-1' }]
    const wrapper = mountShell()
    await flushPromises()
    expect(wrapper.get('[data-testid="application-page-activity"]').text()).toContain('Title')
    expect(wrapper.get('[data-testid="activity-list"]').text()).toBe('1')
  })

  it('renders nothing while its application is in front (the layout draws the entered app)', async () => {
    mocks.route.query = { view: 'app' }
    const wrapper = mountShell()
    await flushPromises()
    expect(wrapper.find('[data-testid="application-setup-phase"]').exists()).toBe(false)
  })

  it.each(['Unknown writer', null])('names the refused app with the card reason and only the detail the node sent (%s)', async (detail) => {
    mocks.application = null
    const refused = nodeRefusedApplication({ id: APP, name: 'Reading Room', refusal: 'INVALID', detail })
    mocks.query.mockImplementation(async ({ query }) => query === ListApplications ? catalogAnswer([], [refused]) : { data: { application: null } })
    const wrapper = mountShell()
    await flushPromises()
    expect(wrapper.text()).toContain('Reading Room')
    expect(wrapper.text()).toContain('Its files are damaged.')
    expect(wrapper.text().includes('Unknown writer')).toBe(Boolean(detail))
    expect(wrapper.text()).not.toContain('Application not found')
    expect(wrapper.find('[data-testid="launch-setup-panel"]').exists()).toBe(false)
  })

  it('follows refusal and repair on the open page, reading fresh details for the repaired app', async () => {
    const store = useApplicationStore()
    const wrapper = mountShell()
    await flushPromises()
    expect(wrapper.text()).toContain('Brief Studio')
    mocks.query.mockResolvedValueOnce(catalogAnswer([], [nodeRefusedApplication({ id: APP, name: 'Brief Two' })]))
    await store.fetchApplications(true)
    await flushPromises()
    expect(wrapper.text()).toContain('Brief Two')
    expect(wrapper.text()).toContain('Made for an older AutoByteus.')
    expect(wrapper.find('[data-testid="application-page-enter"]').exists()).toBe(false)

    mocks.application = { ...mocks.application, name: 'Brief Three' }
    await store.fetchApplications(true)
    await flushPromises()
    expect(mocks.query).toHaveBeenLastCalledWith(expect.objectContaining({ query: GetApplicationById }))
    expect(wrapper.get('[data-testid="application-page-header"]').text()).toContain('Brief Three')
    expect(wrapper.text()).not.toContain('Brief Two')
  })

  it('Back returns to Applications; a load failure and a missing app are said plainly', async () => {
    const wrapper = mountShell()
    await flushPromises()
    await wrapper.get('button').trigger('click')
    expect(mocks.navigateTo).toHaveBeenCalledWith('/applications')

    useApplicationStore().invalidateApplications()
    mocks.query.mockRejectedValueOnce(new Error('node unreachable'))
    mocks.application = null
    const failed = mountShell()
    await flushPromises()
    expect(failed.text()).toContain('Unable to load application')
    expect(failed.text()).toContain('node unreachable')

    const missing = mountShell()
    await flushPromises()
    expect(missing.text()).toContain('Application not found')
  })
})
