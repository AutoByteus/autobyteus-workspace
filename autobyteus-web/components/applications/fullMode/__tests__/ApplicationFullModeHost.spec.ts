import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
import { useApplicationLinksStore } from '~/stores/applicationLinksStore'
import { installFullScreenDouble, type FullScreenDouble } from '~/utils/application/__tests__/fullScreenDouble'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useVoiceInputStore } from '~/stores/voiceInputStore'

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

const feed = (applications: { applicationId: string; state: 'STARTING' | 'RUNNING' | 'STOPPING'; workingAgentCount: number; agentActivityRevision: number }[], stopped: string[] = []) =>
  useRunningApplicationsStore().applyMessage({ type: 'RUNNING_APPLICATIONS', payload: { applications, stoppedApplicationIds: stopped, nodeInstanceId: 'node-1' } })

describe('ApplicationFullModeHost (autobyteus-732, DS-002)', () => {
  let fullScreenDouble: FullScreenDouble
  afterEach(() => fullScreenDouble.restore())

  beforeEach(() => {
    fullScreenDouble = installFullScreenDouble()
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
    // autobyteus-749 (VIS-001): nothing of AutoByteus above the page: the full-mode area holds only the page area.
    expect(wrapper.get('[data-testid="application-full-mode"]').element.children).toHaveLength(1)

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

    feed([{ applicationId: APP, state: 'RUNNING', workingAgentCount: 1, agentActivityRevision: 0 }])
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

  it('749 DS-002: Full screen is the screen\'s own; Esc ends it, returns the navigation and focuses the visible controls', async () => {
    const wrapper = mountHost()
    const host = useApplicationHostStore()
    host.enter(APP, '/agents')
    await goTo(`/applications/${APP}`, { view: 'app' })
    await vi.waitFor(() => expect(host.getLaunchState(APP).status).toBe('ready'))
    const hiddenTrigger = document.createElement('button')
    hiddenTrigger.setAttribute('data-full-screen-return', '')
    const visibleTrigger = document.createElement('button')
    visibleTrigger.setAttribute('data-full-screen-return', '')
    visibleTrigger.getClientRects = () => [{}] as unknown as DOMRectList
    hiddenTrigger.getClientRects = () => [] as unknown as DOMRectList
    document.body.append(hiddenTrigger, visibleTrigger)

    await host.enterFullScreen()
    await nextTick()
    expect(useAppLayoutStore().hostShellPresentation).toBe('application_full_screen')

    fullScreenDouble.pressEsc()
    await flushPromises()
    expect(host.fullScreen).toBe(false)
    expect(useAppLayoutStore().hostShellPresentation).toBe('standard')
    expect(document.activeElement).toBe(visibleTrigger)
    hiddenTrigger.remove()
    visibleTrigger.remove()
    wrapper.unmount()
  })

  it('749 A-02: the Esc that ends Full screen with a link box open cancels the box', async () => {
    mountHost()
    const host = useApplicationHostStore()
    const links = useApplicationLinksStore()
    host.enter(APP, '/agents')
    await goTo(`/applications/${APP}`, { view: 'app' })
    await vi.waitFor(() => expect(host.getLaunchState(APP).status).toBe('ready'))
    await host.enterFullScreen()
    await nextTick()
    const cancel = vi.spyOn(links, 'cancel')
    links.pending = { applicationId: APP, url: 'https://example.com/', shownAt: 0 }

    fullScreenDouble.pressEsc()
    await flushPromises()
    expect(cancel).toHaveBeenCalledTimes(1)
  })

  it('leaving the app ends Full screen and closes its side panel', async () => {
    mountHost()
    const host = useApplicationHostStore()
    host.enter(APP, '/agents')
    await goTo(`/applications/${APP}`, { view: 'app' })
    await vi.waitFor(() => expect(host.getLaunchState(APP).status).toBe('ready'))
    await host.enterFullScreen()
    host.openSidePanel('activity')
    await goTo('/agents')
    expect(host.fullScreen).toBe(false)
    expect(fullScreenDouble.element()).toBeNull()
    expect(host.sidePanel).toBeNull()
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
    // 749 (VIS-019): the card points to the likely fix: Configure opens the side panel, then Try again.
    expect(wrapper.get('[data-testid="application-full-mode-failed-body"]').text()).toBe('applications.fullMode.failedBody')
    await wrapper.get('[data-testid="application-full-mode-failed-configure"]').trigger('click')
    expect(host.sidePanel).toBe('configure')
    host.closeSidePanel()
    mocks.fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ state: 'ready', ready: true, lastFailure: null }) })
    await wrapper.get('[data-testid="application-full-mode-try-again"]').trigger('click')
    await vi.waitFor(() => expect(host.getLaunchState(APP).status).toBe('ready'))
  })

  it('opens Agent activity and Configure in a side panel over the app; Esc closes it', async () => {
    const wrapper = mountHost()
    const host = useApplicationHostStore()
    host.attach(APP)
    feed([{ applicationId: APP, state: 'RUNNING', workingAgentCount: 2, agentActivityRevision: 0 }])
    await goTo(`/applications/${APP}`, { view: 'app' })

    host.openSidePanel('activity')
    await nextTick()
    const panel = wrapper.get('[data-testid="application-activity-panel"]')
    expect(panel.attributes('role')).toBe('dialog')
    expect(panel.text()).toContain('applications.agentActivity.panelTitle:Signal Desk')

    await panel.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[data-testid="application-activity-panel"]').exists()).toBe(false)

    host.openSidePanel('configure')
    await nextTick()
    expect(wrapper.find('[data-testid="application-configure-panel"]').exists()).toBe(true)
  })

  it('autobyteus-39 (app chat voice): names the shown application over its page while it has the microphone, inside the page area', async () => {
    const wrapper = mountHost()
    const host = useApplicationHostStore()
    host.attach(APP)
    feed([{ applicationId: APP, state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 0 }])
    await goTo(`/applications/${APP}`, { view: 'app' })
    const notice = () => wrapper.find('[data-testid="application-microphone-notice"]')
    expect(notice().exists()).toBe(false)

    const voice = useVoiceInputStore()
    voice.recordingSource = 'application-chat'
    voice.isRecording = true
    await nextTick()
    expect(notice().text()).toContain('applications.microphoneNotice.on:Signal Desk')
    expect(notice().attributes('data-testid')).toBe('application-microphone-notice')
    // Still nothing above the page: the notice lies over it, in the page area.
    expect(wrapper.get('[data-testid="application-full-mode"]').element.children).toHaveLength(1)

    voice.isRecording = false
    await nextTick()
    expect(notice().exists()).toBe(false)
  })
})
