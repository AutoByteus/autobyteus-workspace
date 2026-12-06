import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h, nextTick, reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const APP = 'bundle-app__pkg__signal-desk'
const OTHER = 'bundle-app__pkg__notes'

const mocks = vi.hoisted(() => ({
  route: null as unknown as { path: string; query: Record<string, string>; fullPath: string },
  router: { push: vi.fn(), replace: vi.fn() },
  retain: vi.fn(),
  release: vi.fn(),
  fetchMock: vi.fn(),
}))

vi.mock('vue-router', () => ({ useRoute: () => mocks.route, useRouter: () => mocks.router }))
vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({ t: (key: string, params?: Record<string, unknown>) => (params?.name ? `${key}:${params.name}` : key) }),
}))
vi.mock('~/services/runningApplications/runningApplicationsFeed', () => ({
  getRunningApplicationsFeed: () => ({ retain: mocks.retain }),
}))
vi.mock('~/stores/applicationsCapabilityStore', () => ({
  useApplicationsCapabilityStore: () => ({ isEnabled: true, status: 'resolved', ensureResolved: vi.fn(async () => undefined) }),
}))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({
    bindingRevision: 0,
    lastReadyError: null,
    waitForBoundBackendReady: vi.fn(async () => true),
    getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }),
  }),
}))
vi.mock('~/stores/applicationStore', () => ({
  useApplicationStore: () => ({
    hasFetched: true,
    fetchApplications: vi.fn(async () => []),
    getCatalogEntryById: (id: string) => ({ id, name: id === APP ? 'Signal Desk' : 'Notes', iconAssetPath: null }),
  }),
}))
vi.mock('~/composables/applications/useApplicationAgentActivity', async () => {
  const { ref } = await import('vue')
  return { useApplicationAgentActivity: () => ({ rows: ref([]), loaded: ref(true), error: ref(null) }) }
})
vi.mock('~/utils/mobileFeatureGates', () => ({ isFeatureAvailableInRuntime: () => true }))

import ApplicationFullModeHost from '../ApplicationFullModeHost.vue'
import { useAppLayoutStore } from '~/stores/appLayoutStore'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'

const stub = (name: string, testId: string, emits: string[] = []) => defineComponent({
  name,
  props: ['application', 'applicationId', 'iframeLaunchId', 'workingCount', 'applicationName', 'rows', 'loaded', 'presentation'],
  emits,
  setup(props) {
    return () => h('div', { 'data-testid': testId, 'data-launch': props.iframeLaunchId ?? '' })
  },
})

const mountHost = () => mount(ApplicationFullModeHost, {
  global: {
    stubs: {
      ApplicationKeptPage: stub('ApplicationKeptPage', 'kept-page'),
      ApplicationFullModeBar: stub('ApplicationFullModeBar', 'bar', ['full-screen', 'configure', 'activity', 'reload', 'stop']),
      ApplicationFullScreenControl: stub('ApplicationFullScreenControl', 'full-screen-control', ['action']),
      ApplicationLaunchSetupPanel: stub('ApplicationLaunchSetupPanel', 'configure'),
      ApplicationAgentActivityList: stub('ApplicationAgentActivityList', 'activity'),
      ApplicationStopDialog: stub('ApplicationStopDialog', 'stop-dialog'),
    },
  },
})

const goTo = async (path: string, query: Record<string, string> = {}) => {
  mocks.route.path = path
  mocks.route.query = query
  mocks.route.fullPath = Object.keys(query).length ? `${path}?view=${query.view}` : path
  await flushPromises()
}

const feed = (applications: { applicationId: string; state: 'STARTING' | 'RUNNING' | 'STOPPING'; workingAgentCount: number }[], stopped: string[] = []) =>
  useRunningApplicationsStore().applyMessage({ type: 'RUNNING_APPLICATIONS', payload: { applications, stoppedApplicationIds: stopped } })

describe('ApplicationFullModeHost (autobyteus-732, DS-002)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mocks.route = reactive({ path: '/applications', query: {}, fullPath: '/applications' })
    mocks.router.push.mockReset()
    mocks.router.replace.mockReset()
    mocks.retain.mockReset().mockReturnValue(mocks.release)
    mocks.fetchMock.mockReset().mockResolvedValue({ ok: true, json: async () => ({ state: 'ready', ready: true, lastFailure: null }) })
    vi.stubGlobal('fetch', mocks.fetchMock)
  })

  it('keeps the node running list open while Applications are on', () => {
    mountHost()
    expect(mocks.retain).toHaveBeenCalledTimes(1)
  })

  it('keeps an entered page mounted while the user is elsewhere, hidden and inert, and shows it again as left', async () => {
    const wrapper = mountHost()
    const host = useApplicationHostStore()
    host.enter(APP, '/agents')
    await goTo(`/applications/${APP}`, { view: 'app' })
    await vi.waitFor(() => expect(host.getLaunchState(APP).status).toBe('ready'))
    await nextTick()

    const page = wrapper.get(`[data-testid="application-kept-page-${APP}"]`)
    const launchId = page.get('[data-testid="kept-page"]').attributes('data-launch')
    expect(page.classes()).not.toContain('invisible')
    expect(wrapper.find('[data-testid="bar"]').exists()).toBe(true)

    await goTo('/agents')
    const hidden = wrapper.get(`[data-testid="application-kept-page-${APP}"]`)
    expect(hidden.classes()).toContain('invisible')
    expect(hidden.attributes('inert')).toBeDefined()
    expect(wrapper.get('[data-testid="application-full-mode"]').classes()).toContain('invisible')

    await goTo(`/applications/${APP}`, { view: 'app' })
    expect(wrapper.get(`[data-testid="application-kept-page-${APP}"]`).classes()).not.toContain('invisible')
    expect(wrapper.get('[data-testid="kept-page"]').attributes('data-launch')).toBe(launchId)
    expect(mocks.fetchMock).toHaveBeenCalledTimes(1)
  })

  it('a route alone never enters: it waits for the node list, then attaches to a running app or opens its page', async () => {
    const wrapper = mountHost()
    await goTo(`/applications/${APP}`, { view: 'app' })
    expect(wrapper.get('[data-testid="application-full-mode-progress"]').attributes('data-status')).toBe('starting')
    expect(mocks.router.replace).not.toHaveBeenCalled()

    feed([{ applicationId: APP, state: 'RUNNING', workingAgentCount: 1 }])
    await flushPromises()
    expect(useApplicationHostStore().getLaunchState(APP).status).toBe('ready')

    await goTo(`/applications/${OTHER}`, { view: 'app' })
    expect(mocks.router.replace).toHaveBeenCalledWith(`/applications/${OTHER}`)
    expect(mocks.fetchMock).not.toHaveBeenCalled()
  })

  it('returns to the screen used before entering when the shown page is closed by Stop (here or in another window)', async () => {
    mountHost()
    const host = useApplicationHostStore()
    host.enter(APP, '/workspace')
    await goTo(`/applications/${APP}`, { view: 'app' })
    await vi.waitFor(() => expect(host.getLaunchState(APP).status).toBe('ready'))

    feed([], [APP])
    await flushPromises()

    expect(host.keptApplicationIds).toEqual([])
    expect(mocks.router.push).toHaveBeenCalledWith('/workspace')
  })

  it('Full screen hides the bar and the navigation for this visit; the floating control offers the way back', async () => {
    const wrapper = mountHost()
    const host = useApplicationHostStore()
    host.enter(APP, '/agents')
    await goTo(`/applications/${APP}`, { view: 'app' })
    await vi.waitFor(() => expect(host.getLaunchState(APP).status).toBe('ready'))

    wrapper.getComponent({ name: 'ApplicationFullModeBar' }).vm.$emit('full-screen', true)
    await nextTick()
    expect(useAppLayoutStore().hostShellPresentation).toBe('application_full_screen')
    expect(wrapper.find('[data-testid="bar"]').exists()).toBe(false)

    wrapper.getComponent({ name: 'ApplicationFullScreenControl' }).vm.$emit('action', 'back')
    expect(mocks.router.push).toHaveBeenCalledWith('/agents')
    await goTo('/agents')
    expect(host.fullScreen).toBe(false)
    expect(useAppLayoutStore().hostShellPresentation).toBe('standard')
  })

  it('shows "couldn\'t start" for a failed start, and Try again enters again', async () => {
    mocks.fetchMock.mockReset().mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({ detail: 'exit code 1' }) })
    const wrapper = mountHost()
    const host = useApplicationHostStore()
    host.enter(APP, '/applications')
    await goTo(`/applications/${APP}`, { view: 'app' })
    await vi.waitFor(() => expect(host.getLaunchState(APP).status).toBe('failed'))
    await nextTick()

    expect(wrapper.get('[data-testid="application-full-mode-failed"]').text()).toContain('exit code 1')
    mocks.fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ state: 'ready', ready: true, lastFailure: null }) })
    await wrapper.get('[data-testid="application-full-mode-try-again"]').trigger('click')
    await vi.waitFor(() => expect(host.getLaunchState(APP).status).toBe('ready'))
  })

  it('opens Agent activity and Configure in a side panel over the app; Esc closes it', async () => {
    const wrapper = mountHost()
    const host = useApplicationHostStore()
    host.attach(APP)
    feed([{ applicationId: APP, state: 'RUNNING', workingAgentCount: 2 }])
    await goTo(`/applications/${APP}`, { view: 'app' })

    wrapper.getComponent({ name: 'ApplicationFullModeBar' }).vm.$emit('activity')
    await nextTick()
    const panel = wrapper.get('[data-testid="application-activity-panel"]')
    expect(panel.attributes('role')).toBe('dialog')
    expect(panel.text()).toContain('applications.agentActivity.panelTitle:Signal Desk')

    await panel.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[data-testid="application-activity-panel"]').exists()).toBe(false)

    wrapper.getComponent({ name: 'ApplicationFullModeBar' }).vm.$emit('configure')
    await nextTick()
    expect(wrapper.find('[data-testid="application-configure-panel"]').exists()).toBe(true)

    wrapper.getComponent({ name: 'ApplicationFullModeBar' }).vm.$emit('stop')
    expect(host.stopRequestApplicationId).toBe(APP)
  })
})
