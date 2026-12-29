import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import type {
  ApplicationHostBootstrapEnvelope,
  ApplicationIframeReadySignal,
} from '@autobyteus/application-sdk-contracts'
import ApplicationSurface from '../ApplicationSurface.vue'
import type { ApplicationDetailRecord } from '~/stores/applicationStore'
import type { ApplicationIframeLaunchDescriptor } from '~/utils/application/applicationLaunchDescriptor'

const hostHarness = vi.hoisted(() => ({
  props: {
    descriptor: null as ApplicationIframeLaunchDescriptor | null,
    bootstrapEnvelope: null as ApplicationHostBootstrapEnvelope | null,
  },
  bindingRevision: 0,
  fetchPage: vi.fn(),
  requestLink: vi.fn(),
  handleVoice: vi.fn(),
  postVoice: vi.fn(),
  dictation: null as null | {
    page: { readonly value: { applicationId: string; iframeLaunchId: string } | null }
    post: (update: unknown) => void
  },
}))

vi.mock('~/composables/applications/useApplicationDictation', () => ({
  useApplicationDictation: (options: NonNullable<(typeof hostHarness)['dictation']>) => {
    hostHarness.dictation = options
    return { handle: hostHarness.handleVoice }
  },
}))

vi.mock('~/stores/applicationLinksStore', () => ({
  useApplicationLinksStore: () => ({ request: hostHarness.requestLink }),
}))

const APPLICATION_ID = 'bundle-app__pkg__sample-app'
const PAGE_TOKEN = 'Xc1dummyPageToken0123456789abcdefghijklmnop'
const PAGE_PATH = `/application-pages/${APPLICATION_ID}/${PAGE_TOKEN}`
const PAGE_DESCRIPTOR = { pagePath: PAGE_PATH, entryAssetPath: `${PAGE_PATH}/assets/ui/index.html` }

vi.mock('~/utils/application/applicationRestClient', () => ({
  fetchApplicationJson: (restBaseUrl: string, path: string) => hostHarness.fetchPage(restBaseUrl, path),
}))

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({
    t: (key: string, params?: Record<string, string | number>) => {
      const translations: Record<string, string> = {
        'applications.components.applications.ApplicationSurface.applicationUnavailable': 'Application unavailable',
        'applications.components.applications.ApplicationSurface.applicationUnavailableHelp': 'Launch this application to bootstrap the bundled UI.',
        'applications.components.applications.ApplicationIframeHost.initializationFailed': 'Application initialization failed',
        'applications.components.applications.ApplicationIframeHost.handshakeDidNotComplete': 'The bundled application did not complete the required iframe handshake.',
        'applications.components.applications.ApplicationIframeHost.retryBootstrap': 'Retry bootstrap',
        'applications.components.applications.ApplicationIframeHost.initializingApplication': 'Initializing application…',
      }
      if (key === 'applications.components.applications.ApplicationIframeHost.readyTimeout') {
        return `The bundled application did not send a valid ${params?.eventName} message within ${params?.timeoutMs} ms.`
      }
      return translations[key] ?? key
    },
  }),
}))

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({
    getBoundEndpoints: () => ({
      graphqlHttp: 'http://127.0.0.1:43123/graphql',
      graphqlWs: 'ws://127.0.0.1:43123/graphql',
      rest: 'http://127.0.0.1:43123/rest',
    }),
    get bindingRevision() {
      return hostHarness.bindingRevision
    },
  }),
}))

const ApplicationIframeHostStub = defineComponent({
  name: 'ApplicationIframeHost',
  props: {
    descriptor: {
      type: Object,
      required: true,
    },
    bootstrapEnvelope: {
      type: Object,
      default: null,
    },
  },
  emits: ['ready', 'bootstrap-delivered', 'bridge-error', 'open-link', 'voice-input', 'computer-viewer'],
  setup(props, { expose }) {
    expose({ postVoiceInput: hostHarness.postVoice })
    return () => {
      hostHarness.props.descriptor = props.descriptor as ApplicationIframeLaunchDescriptor
      hostHarness.props.bootstrapEnvelope = props.bootstrapEnvelope as ApplicationHostBootstrapEnvelope | null
      return h('div', { 'data-testid': 'iframe-host' })
    }
  },
})

const buildApplication = (): ApplicationDetailRecord => ({
  id: 'bundle-app__pkg__sample-app',
  packageId: 'pkg',
  name: '示例应用',
  description: '示例说明',
  manifestName: 'Sample App',
  iconAssetPath: null,
  technicalDetails: {
    localApplicationId: 'sample-app',
    writable: true,
    bundleResources: [],
  },
})

const mountSurface = async (): Promise<VueWrapper> => {
  const wrapper = mountSurfaceNow()
  await flushPromises()
  return wrapper
}

const mountSurfaceNow = (): VueWrapper => mount(ApplicationSurface, {
  props: {
    application: buildApplication(),
    iframeLaunchId: 'bundle-app__pkg__sample-app::iframe-launch-1',
  },
  global: {
    stubs: {
      ApplicationIframeHost: ApplicationIframeHostStub,
    },
  },
})

describe('ApplicationSurface', () => {
  beforeEach(() => {
    hostHarness.props.descriptor = null
    hostHarness.props.bootstrapEnvelope = null
    hostHarness.bindingRevision = 0
    window.history.pushState({}, '', '/')
    vi.clearAllMocks()
    hostHarness.fetchPage.mockResolvedValue(PAGE_DESCRIPTOR)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps the iframe canvas hidden behind an opaque host reveal gate until bootstrap delivery succeeds', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined)
    const wrapper = await mountSurface()

    expect(hostHarness.fetchPage).toHaveBeenCalledWith('http://127.0.0.1:43123/rest', `/applications/${APPLICATION_ID}/page`)
    expect(hostHarness.props.descriptor?.entryHtmlUrl).toBe(`http://127.0.0.1:43123/rest${PAGE_PATH}/assets/ui/index.html`)

    expect(hostHarness.props.descriptor?.applicationId).toBe('bundle-app__pkg__sample-app')
    expect(hostHarness.props.descriptor?.iframeLaunchId).toBe('bundle-app__pkg__sample-app::iframe-launch-1')
    expect(hostHarness.props.bootstrapEnvelope).toBeNull()

    const canvas = wrapper.get('[data-testid="application-surface-canvas"]')
    const loadingOverlay = wrapper.get('[data-testid="application-surface-loading-overlay"]')
    expect(canvas.classes()).toContain('opacity-0')
    expect(canvas.attributes('aria-hidden')).toBe('true')
    expect(loadingOverlay.classes()).toContain('bg-slate-50')
    expect(wrapper.text()).toContain('Initializing application')

    const descriptor = hostHarness.props.descriptor!
    await wrapper.getComponent(ApplicationIframeHostStub).vm.$emit('ready', {
      applicationId: descriptor.applicationId,
      iframeLaunchId: descriptor.iframeLaunchId,
      iframeOrigin: 'null',
    } satisfies ApplicationIframeReadySignal)
    await nextTick()

    expect(hostHarness.props.bootstrapEnvelope?.payload.application).toEqual({
      applicationId: descriptor.applicationId,
      localApplicationId: 'sample-app',
      packageId: 'pkg',
      name: 'Sample App',
    })
    expect(hostHarness.props.bootstrapEnvelope?.payload.requestContext).toEqual({
      applicationId: descriptor.applicationId,
    })
    expect(hostHarness.props.bootstrapEnvelope?.payload.iframeLaunchId).toBe(descriptor.iframeLaunchId)
    expect(hostHarness.props.bootstrapEnvelope?.payload).not.toHaveProperty('session')
    expect(hostHarness.props.bootstrapEnvelope?.payload).not.toHaveProperty('runtime')
    const transport = hostHarness.props.bootstrapEnvelope!.payload.transport
    expect(Object.keys(transport)).toEqual([
      'backendBaseUrl',
      'backendNotificationsUrl',
      'backendWebSocketBaseUrl',
      'agentCommunicationWebSocketBaseUrl',
    ])
    expect(transport).toEqual({
      backendBaseUrl: `http://127.0.0.1:43123/rest${PAGE_PATH}/backend`,
      backendNotificationsUrl: `ws://127.0.0.1:43123/ws${PAGE_PATH}/backend/notifications`,
      backendWebSocketBaseUrl: `ws://127.0.0.1:43123/ws${PAGE_PATH}/backend/routes`,
      agentCommunicationWebSocketBaseUrl: `ws://127.0.0.1:43123/ws${PAGE_PATH}/agent-communication`,
    })

    await wrapper.getComponent(ApplicationIframeHostStub).vm.$emit('bootstrap-delivered', {
      applicationId: descriptor.applicationId,
      iframeLaunchId: descriptor.iframeLaunchId,
    })
    await nextTick()

    expect(hostHarness.props.bootstrapEnvelope).toBeNull()
    expect(wrapper.find('[data-testid="application-surface-loading-overlay"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="application-surface-canvas"]').classes()).toContain('opacity-100')
    expect(wrapper.get('[data-testid="application-surface-canvas"]').attributes('aria-hidden')).toBe('false')

    // Once bootstrapped, a later ready (for example from a document the page navigated to) gets no bootstrap.
    await wrapper.getComponent(ApplicationIframeHostStub).vm.$emit('ready', {
      applicationId: descriptor.applicationId,
      iframeLaunchId: descriptor.iframeLaunchId,
      iframeOrigin: 'null',
    } satisfies ApplicationIframeReadySignal)
    await nextTick()
    expect(hostHarness.props.bootstrapEnvelope).toBeNull()

    // The entry URL and the transport hold the page token: never logged.
    expect(info.mock.calls.flat().join(' ')).not.toContain(PAGE_TOKEN)

    wrapper.unmount()
  })

  it('autobyteus-749: a link request from a bootstrapped page goes to the window\'s opener; before that it is dropped', async () => {
    const wrapper = await mountSurface()
    const host = wrapper.getComponent(ApplicationIframeHostStub)
    const descriptor = hostHarness.props.descriptor!
    await host.vm.$emit('open-link', 'https://example.com/early')
    expect(hostHarness.requestLink).not.toHaveBeenCalled()

    await host.vm.$emit('ready', { applicationId: descriptor.applicationId, iframeLaunchId: descriptor.iframeLaunchId, iframeOrigin: 'null' })
    await nextTick()
    await host.vm.$emit('bootstrap-delivered', { applicationId: descriptor.applicationId, iframeLaunchId: descriptor.iframeLaunchId })
    await nextTick()
    await host.vm.$emit('open-link', 'https://example.com/post')
    expect(hostHarness.requestLink).toHaveBeenCalledTimes(1)
    expect(hostHarness.requestLink).toHaveBeenCalledWith({ applicationId: APPLICATION_ID, url: 'https://example.com/post' })
    wrapper.unmount()
  })

  it('autobyteus-39 (app chat voice): passes the page\'s voice requests to its dictation and posts the updates to its frame; the page counts only while bootstrapped and still the wanted launch', async () => {
    const wrapper = await mountSurface()
    const host = wrapper.getComponent(ApplicationIframeHostStub)
    const { applicationId, iframeLaunchId } = hostHarness.props.descriptor!
    expect(hostHarness.dictation!.page.value).toBeNull()

    await host.vm.$emit('ready', { applicationId, iframeLaunchId, iframeOrigin: 'null' })
    await host.vm.$emit('bootstrap-delivered', { applicationId, iframeLaunchId })
    expect(hostHarness.dictation!.page.value).toEqual({ applicationId, iframeLaunchId, pagePath: PAGE_PATH })

    await host.vm.$emit('voice-input', { kind: 'watch' })
    expect(hostHarness.handleVoice).toHaveBeenCalledWith({ kind: 'watch' })
    hostHarness.dictation!.post({ kind: 'status', available: true, busy: false })
    expect(hostHarness.postVoice).toHaveBeenCalledWith({ kind: 'status', available: true, busy: false })

    // Reload page while the node does not answer: the new launch ID is here, the old frame still shows its page.
    hostHarness.fetchPage.mockReturnValue(new Promise(() => undefined))
    await wrapper.setProps({ iframeLaunchId: 'bundle-app__pkg__sample-app::iframe-launch-2' })
    expect(hostHarness.props.descriptor!.iframeLaunchId).toBe(iframeLaunchId)
    expect(hostHarness.dictation!.page.value).toBeNull()
  })

  it('autobyteus-986: hands a computer-viewer request up with the page\'s identity, only while bootstrapped and still the wanted launch', async () => {
    const wrapper = await mountSurface()
    const host = wrapper.getComponent(ApplicationIframeHostStub)
    const { applicationId, iframeLaunchId } = hostHarness.props.descriptor!
    const request = { kind: 'watch' as const }
    const reply = vi.fn()
    await host.vm.$emit('computer-viewer', request, reply)
    expect(wrapper.emitted('computer-viewer')).toBeUndefined()

    await host.vm.$emit('ready', { applicationId, iframeLaunchId, iframeOrigin: 'null' })
    await host.vm.$emit('bootstrap-delivered', { applicationId, iframeLaunchId })
    await host.vm.$emit('computer-viewer', request, reply)
    expect(wrapper.emitted('computer-viewer')).toEqual([[
      { page: { applicationId, iframeLaunchId, pagePath: PAGE_PATH }, request, reply },
    ]])

    await wrapper.setProps({ iframeLaunchId: `${applicationId}::iframe-launch-9` })
    await host.vm.$emit('computer-viewer', request, reply)
    expect(wrapper.emitted('computer-viewer')).toHaveLength(1)
    wrapper.unmount()
  })

  it('autobyteus-781 in the phone presentation mounts the page, draws no overlays, reports each launch state and retries on request', async () => {
    window.history.pushState({}, '', '/mobile/')
    const wrapper = mount(ApplicationSurface, {
      props: { application: buildApplication(), iframeLaunchId: 'bundle-app__pkg__sample-app::iframe-launch-1', presentation: 'phone' },
      global: { stubs: { ApplicationIframeHost: ApplicationIframeHostStub } },
    })
    await flushPromises()

    expect(wrapper.findComponent(ApplicationIframeHostStub).exists()).toBe(true)
    expect(wrapper.find('[data-testid="application-surface-loading-overlay"]').exists()).toBe(false)
    expect(wrapper.emitted('launch-state')?.at(-1)).toEqual([{ state: 'waiting_for_ready', reason: null }])

    await wrapper.getComponent(ApplicationIframeHostStub).vm.$emit('bridge-error', 'Bootstrap bridge failed')
    await nextTick()
    expect(wrapper.find('[data-testid="application-surface-failure-overlay"]').exists()).toBe(false)
    expect(wrapper.emitted('launch-state')?.at(-1)).toEqual([{ state: 'failed', reason: 'Bootstrap bridge failed' }])

    ;(wrapper.vm as unknown as { retry: () => void }).retry()
    await flushPromises()
    expect(hostHarness.fetchPage).toHaveBeenCalledTimes(2)
    expect(wrapper.emitted('launch-state')?.at(-1)).toEqual([{ state: 'waiting_for_ready', reason: null }])

    const descriptor = hostHarness.props.descriptor!
    const host = wrapper.getComponent(ApplicationIframeHostStub)
    await host.vm.$emit('ready', { applicationId: descriptor.applicationId, iframeLaunchId: descriptor.iframeLaunchId, iframeOrigin: 'null' })
    await nextTick()
    await host.vm.$emit('bootstrap-delivered', { applicationId: descriptor.applicationId, iframeLaunchId: descriptor.iframeLaunchId })
    await nextTick()
    expect(wrapper.emitted('launch-state')?.at(-1)).toEqual([{ state: 'bootstrapped', reason: null }])
    wrapper.unmount()
  })

  it('ignores stale ready signals that do not match the active launch descriptor', async () => {
    const wrapper = await mountSurface()

    await wrapper.getComponent(ApplicationIframeHostStub).vm.$emit('ready', {
      applicationId: 'bundle-app__pkg__sample-app',
      iframeLaunchId: 'stale-iframe-launch',
      iframeOrigin: 'null',
    } satisfies ApplicationIframeReadySignal)
    await nextTick()

    expect(hostHarness.props.bootstrapEnvelope).toBeNull()
    expect(wrapper.text()).toContain('Initializing application')

    wrapper.unmount()
  })

  it('keeps bootstrap failures inside the transition state and allows retry without revealing the canvas', async () => {
    const wrapper = await mountSurface()

    await wrapper.getComponent(ApplicationIframeHostStub).vm.$emit('bridge-error', 'Bootstrap bridge failed')
    await nextTick()

    expect(wrapper.find('[data-testid="application-surface-loading-overlay"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="application-surface-failure-overlay"]').classes()).toContain('bg-slate-50')
    expect(wrapper.text()).toContain('Bootstrap bridge failed')
    expect(wrapper.get('[data-testid="application-surface-canvas"]').classes()).toContain('opacity-0')

    await wrapper.get('button').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="application-surface-failure-overlay"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="application-surface-loading-overlay"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="application-surface-canvas"]').classes()).toContain('opacity-0')

    wrapper.unmount()
  })

  it('shows the failure state when the node has no page for the application, and fetches again on retry', async () => {
    hostHarness.fetchPage.mockRejectedValueOnce(new Error("Application 'bundle-app__pkg__sample-app' was not found."))
    const wrapper = await mountSurface()

    expect(hostHarness.props.descriptor).toBeNull()
    expect(wrapper.get('[data-testid="application-surface-failure-overlay"]').text()).toContain('was not found')

    await wrapper.get('button').trigger('click')
    await flushPromises()

    expect(hostHarness.fetchPage).toHaveBeenCalledTimes(2)
    expect(hostHarness.props.descriptor?.pagePath).toBe(PAGE_PATH)
    expect(wrapper.find('[data-testid="application-surface-failure-overlay"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('shows the loading state while the page descriptor is fetched', async () => {
    let resolvePage!: (value: typeof PAGE_DESCRIPTOR) => void
    hostHarness.fetchPage.mockReturnValueOnce(new Promise((resolve) => { resolvePage = resolve }))
    const wrapper = mountSurfaceNow()
    await nextTick()

    expect(wrapper.text()).toContain('Initializing application')
    expect(hostHarness.props.descriptor).toBeNull()

    resolvePage(PAGE_DESCRIPTOR)
    await flushPromises()
    expect(hostHarness.props.descriptor?.pagePath).toBe(PAGE_PATH)

    wrapper.unmount()
  })
})
