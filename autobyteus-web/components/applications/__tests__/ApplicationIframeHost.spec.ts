import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import {
  createApplicationComputerViewerRequestEnvelope,
  createApplicationComputerViewerUpdateEnvelope,
  createApplicationHostBootstrapEnvelope,
  createApplicationLanguageEnvelope,
  createApplicationOpenLinkEnvelope,
  createApplicationUiReadyEnvelope,
  createApplicationVoiceInputRequestEnvelope,
  createApplicationVoiceInputUpdateEnvelope,
} from '@autobyteus/application-sdk-contracts'
import ApplicationIframeHost from '../ApplicationIframeHost.vue'
import type { ApplicationIframeLaunchDescriptor } from '~/utils/application/applicationLaunchDescriptor'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'

const PAGE_TOKEN = 'Xc1dummyPageToken0123456789abcdefghijklmnop'
/** A sandboxed application page has an opaque origin. */
const PAGE_ORIGIN = 'null'
const NODE_ORIGIN = 'http://127.0.0.1:43123'

describe('ApplicationIframeHost', () => {
  const descriptor: ApplicationIframeLaunchDescriptor = {
    applicationId: 'bundle-app__pkg__sample-app',
    pagePath: `/application-pages/bundle-app__pkg__sample-app/${PAGE_TOKEN}`,
    entryHtmlUrl: `http://127.0.0.1:43123/rest/application-pages/bundle-app__pkg__sample-app/${PAGE_TOKEN}/assets/ui/index.html`,
    normalizedHostOrigin: 'file://',
    contractVersion: '4',
    iframeLaunchId: 'bundle-app__pkg__sample-app::iframe-launch-1',
  }

  const buildBootstrap = () => createApplicationHostBootstrapEnvelope({
    host: {
      origin: descriptor.normalizedHostOrigin,
    },
    application: {
      applicationId: descriptor.applicationId,
      localApplicationId: 'sample-app',
      packageId: 'pkg',
      name: 'Sample App',
    },
    iframeLaunchId: descriptor.iframeLaunchId,
    requestContext: {
      applicationId: descriptor.applicationId,
    },
    transport: {
      backendBaseUrl: `http://127.0.0.1:43123/rest/application-pages/bundle-app__pkg__sample-app/${PAGE_TOKEN}/backend`,
      backendNotificationsUrl: `ws://127.0.0.1:43123/ws/application-pages/bundle-app__pkg__sample-app/${PAGE_TOKEN}/backend/notifications`,
      backendWebSocketBaseUrl: `ws://127.0.0.1:43123/ws/application-pages/bundle-app__pkg__sample-app/${PAGE_TOKEN}/backend/routes`,
      agentCommunicationWebSocketBaseUrl: `ws://127.0.0.1:43123/ws/application-pages/bundle-app__pkg__sample-app/${PAGE_TOKEN}/agent-communication`,
    },
  })

  const messageFor = (language: string) => createApplicationLanguageEnvelope({
    applicationId: descriptor.applicationId,
    iframeLaunchId: descriptor.iframeLaunchId,
    language,
  })

  beforeEach(async () => {
    await localizationRuntime.setPreference('en')
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('loads the page sandboxed, accepts ready only from its opaque-origin window and posts bootstrap only when instructed', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined)
    const wrapper = mount(ApplicationIframeHost, {
      props: {
        descriptor,
        bootstrapEnvelope: null,
      },
    })

    const iframe = wrapper.get('iframe')
    expect(iframe.attributes('sandbox')).toBe('allow-scripts allow-forms allow-modals')
    expect(iframe.attributes('allow')).toBe('clipboard-write')
    expect(iframe.attributes('src')).toContain(descriptor.entryHtmlUrl)
    expect(iframe.attributes('src')).toContain('autobyteusContractVersion=4')
    expect(iframe.attributes('src')).toContain('autobyteusApplicationId=bundle-app__pkg__sample-app')
    expect(iframe.attributes('src')).toContain('autobyteusIframeLaunchId=bundle-app__pkg__sample-app%3A%3Aiframe-launch-1')
    expect(iframe.attributes('src')).toContain('autobyteusHostOrigin=file%3A%2F%2F')

    const contentWindowMock = {
      postMessage: vi.fn(),
    }
    Object.defineProperty(iframe.element, 'contentWindow', {
      value: contentWindowMock,
      configurable: true,
    })

    await iframe.trigger('load')
    // The src holds the page token; the host logs the application and the launch only.
    expect(info.mock.calls.flat().join(' ')).toContain('iframe loaded')
    expect(info.mock.calls.flat().join(' ')).not.toContain(PAGE_TOKEN)

    const nodeOriginReady = new MessageEvent('message', {
      data: createApplicationUiReadyEnvelope({ applicationId: descriptor.applicationId, iframeLaunchId: descriptor.iframeLaunchId }),
      origin: NODE_ORIGIN,
    })
    Object.defineProperty(nodeOriginReady, 'source', { value: contentWindowMock, configurable: true })
    window.dispatchEvent(nodeOriginReady)
    await nextTick()
    expect(wrapper.emitted('ready')).toBeUndefined()

    const wrongIframeLaunchEvent = createApplicationUiReadyEnvelope({
      applicationId: descriptor.applicationId,
      iframeLaunchId: 'stale-iframe-launch',
    })
    const wrongIframeLaunchMessage = new MessageEvent('message', {
      data: wrongIframeLaunchEvent,
      origin: PAGE_ORIGIN,
    })
    Object.defineProperty(wrongIframeLaunchMessage, 'source', {
      value: contentWindowMock,
      configurable: true,
    })
    window.dispatchEvent(wrongIframeLaunchMessage)
    await nextTick()

    expect(wrapper.emitted('ready')).toBeUndefined()
    expect(contentWindowMock.postMessage).not.toHaveBeenCalled()

    const readyEvent = createApplicationUiReadyEnvelope({
      applicationId: descriptor.applicationId,
      iframeLaunchId: descriptor.iframeLaunchId,
    })
    const readyMessage = new MessageEvent('message', {
      data: readyEvent,
      origin: PAGE_ORIGIN,
    })
    Object.defineProperty(readyMessage, 'source', {
      value: contentWindowMock,
      configurable: true,
    })
    window.dispatchEvent(readyMessage)
    await nextTick()

    expect(wrapper.emitted('ready')).toEqual([[
      {
        applicationId: descriptor.applicationId,
        iframeLaunchId: descriptor.iframeLaunchId,
        iframeOrigin: PAGE_ORIGIN,
      },
    ]])
    expect(contentWindowMock.postMessage).not.toHaveBeenCalled()

    const bootstrapEnvelope = buildBootstrap()

    await wrapper.setProps({
      bootstrapEnvelope,
    })
    await nextTick()

    expect(contentWindowMock.postMessage.mock.calls).toEqual([
      [messageFor('en'), '*'],
      [bootstrapEnvelope, '*'],
    ])
    expect(wrapper.emitted('bootstrapDelivered')).toEqual([[
      {
        applicationId: descriptor.applicationId,
        iframeLaunchId: descriptor.iframeLaunchId,
      },
    ]])

    wrapper.unmount()
  })

  it('sends the latest language at startup and only changes afterwards, until the frame is unmounted', async () => {
    const wrapper = mount(ApplicationIframeHost, { props: { descriptor, bootstrapEnvelope: null } })
    const frame = { postMessage: vi.fn() }
    Object.defineProperty(wrapper.get('iframe').element, 'contentWindow', { value: frame, configurable: true })

    await localizationRuntime.setPreference('zh-CN')
    expect(frame.postMessage).not.toHaveBeenCalled()
    const bootstrapEnvelope = buildBootstrap()
    await wrapper.setProps({ bootstrapEnvelope })
    await wrapper.setProps({ bootstrapEnvelope: null })
    expect(frame.postMessage.mock.calls).toEqual([
      [messageFor('zh-CN'), '*'],
      [bootstrapEnvelope, '*'],
    ])

    frame.postMessage.mockClear()
    await localizationRuntime.setPreference('en')
    await localizationRuntime.setPreference('en')
    await localizationRuntime.setPreference('zh-CN')
    expect(frame.postMessage.mock.calls).toEqual([
      [messageFor('en'), '*'],
      [messageFor('zh-CN'), '*'],
    ])
    expect(wrapper.emitted('bootstrapDelivered')).toHaveLength(1)

    wrapper.unmount()
    await localizationRuntime.setPreference('en')
    expect(frame.postMessage).toHaveBeenCalledTimes(2)
  })

  it('emits a bridge error when the bootstrap payload cannot be cloned into postMessage', async () => {
    const wrapper = mount(ApplicationIframeHost, {
      props: {
        descriptor,
        bootstrapEnvelope: null,
      },
    })

    const iframe = wrapper.get('iframe')
    const contentWindowMock = {
      postMessage: vi.fn().mockImplementationOnce(() => undefined).mockImplementationOnce(() => {
        throw new Error("Failed to execute 'postMessage' on 'Window': #<Object> could not be cloned.")
      }),
    }
    Object.defineProperty(iframe.element, 'contentWindow', {
      value: contentWindowMock,
      configurable: true,
    })

    await wrapper.setProps({
      bootstrapEnvelope: buildBootstrap(),
    })
    await nextTick()

    expect(wrapper.emitted('bootstrapDelivered')).toBeUndefined()
    await localizationRuntime.setPreference('zh-CN')
    expect(contentWindowMock.postMessage).toHaveBeenCalledTimes(2)
    expect(wrapper.emitted('bridgeError')).toEqual([[
      "Failed to execute 'postMessage' on 'Window': #<Object> could not be cloned.",
    ]])

    wrapper.unmount()
  })

  it('autobyteus-749 (event L): passes a link request on only from its own page, for its own app and launch, and never logs the link', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined)
    const wrapper = mount(ApplicationIframeHost, { props: { descriptor, bootstrapEnvelope: null } })
    const iframe = wrapper.get('iframe')
    const contentWindowMock = { postMessage: vi.fn() }
    Object.defineProperty(iframe.element, 'contentWindow', { value: contentWindowMock, configurable: true })
    const url = 'https://www.reddit.com/r/startups/?secret=abc'
    const send = async (data: unknown, origin = PAGE_ORIGIN, source: unknown = contentWindowMock) => {
      const message = new MessageEvent('message', { data, origin })
      Object.defineProperty(message, 'source', { value: source, configurable: true })
      window.dispatchEvent(message)
      await nextTick()
    }
    const valid = { applicationId: descriptor.applicationId, iframeLaunchId: descriptor.iframeLaunchId, url }

    await send(createApplicationOpenLinkEnvelope(valid), NODE_ORIGIN)
    await send(createApplicationOpenLinkEnvelope(valid), PAGE_ORIGIN, { postMessage: vi.fn() })
    await send(createApplicationOpenLinkEnvelope({ ...valid, applicationId: 'bundle-app__pkg__other' }))
    await send(createApplicationOpenLinkEnvelope({ ...valid, iframeLaunchId: 'stale-iframe-launch' }))
    await send({ ...createApplicationOpenLinkEnvelope(valid), payload: { ...valid, extra: true } })
    await send({ ...createApplicationOpenLinkEnvelope(valid), payload: { ...valid, url: 42 } })
    expect(wrapper.emitted('openLink')).toBeUndefined()

    // The host passes it on whatever the page's ready state; the surface asks the opener only once it is bootstrapped.
    await send(createApplicationOpenLinkEnvelope(valid))
    expect(wrapper.emitted('openLink')).toEqual([[url]])
    expect(wrapper.emitted('ready')).toBeUndefined()
    expect(info.mock.calls.flat().join(' ')).toContain('received open-link event')
    expect(info.mock.calls.flat().join(' ')).not.toContain('reddit')
    wrapper.unmount()
  })

  it('autobyteus-39 (app chat voice): takes voice requests only from this frame\'s page, posts updates to that window, and logs no words', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined)
    const wrapper = mount(ApplicationIframeHost, { props: { descriptor, bootstrapEnvelope: null } })
    const contentWindowMock = { postMessage: vi.fn() }
    Object.defineProperty(wrapper.get('iframe').element, 'contentWindow', { value: contentWindowMock, configurable: true })
    const send = async (data: unknown, origin: string = PAGE_ORIGIN, source: unknown = contentWindowMock) => {
      const event = new MessageEvent('message', { data, origin })
      Object.defineProperty(event, 'source', { value: source, configurable: true })
      window.dispatchEvent(event)
      await nextTick()
    }
    const ids = { applicationId: descriptor.applicationId, iframeLaunchId: descriptor.iframeLaunchId }
    const start = createApplicationVoiceInputRequestEnvelope({ ...ids, request: { kind: 'start', dictationId: 'd1' } })

    await send(start, NODE_ORIGIN)
    await send(start, PAGE_ORIGIN, window)
    await send({ ...start, contractVersion: '5' })
    await send(createApplicationVoiceInputRequestEnvelope({ ...ids, applicationId: 'bundle-app__pkg__other', request: { kind: 'watch' } }))
    await send(createApplicationVoiceInputRequestEnvelope({ ...ids, iframeLaunchId: 'earlier-launch', request: { kind: 'watch' } }))
    await send({ ...start, payload: { ...ids, request: { kind: 'start', dictationId: 'd1', deviceId: 'mic' } } })
    expect(wrapper.emitted('voiceInput')).toBeUndefined()

    await send(start)
    expect(wrapper.emitted('voiceInput')).toEqual([[{ kind: 'start', dictationId: 'd1' }]])

    const update = { kind: 'ended' as const, dictationId: 'd1', text: 'private words' }
    ;(wrapper.vm as unknown as { postVoiceInput: (value: typeof update) => void }).postVoiceInput(update)
    expect(contentWindowMock.postMessage).toHaveBeenCalledWith(createApplicationVoiceInputUpdateEnvelope({ ...ids, update }), '*')
    expect(info.mock.calls.flat().join(' ')).toContain('received voice-input request kind=start')
    expect(info.mock.calls.flat().join(' ')).not.toContain('private words')
    wrapper.unmount()
  })

  it('autobyteus-986: takes computer-viewer requests only from this frame\'s page, and its reply reaches that launch only', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined)
    const wrapper = mount(ApplicationIframeHost, { props: { descriptor, bootstrapEnvelope: null } })
    const contentWindowMock = { postMessage: vi.fn() }
    Object.defineProperty(wrapper.get('iframe').element, 'contentWindow', { value: contentWindowMock, configurable: true })
    const send = async (data: unknown, origin: string = PAGE_ORIGIN, source: unknown = contentWindowMock) => {
      const event = new MessageEvent('message', { data, origin })
      Object.defineProperty(event, 'source', { value: source, configurable: true })
      window.dispatchEvent(event)
      await nextTick()
    }
    const ids = { applicationId: descriptor.applicationId, iframeLaunchId: descriptor.iframeLaunchId }
    const request = { kind: 'open' as const, viewId: 'view-1', computerId: 'private-computer', mode: 'control' as const }
    const open = createApplicationComputerViewerRequestEnvelope({ ...ids, request })

    await send(open, NODE_ORIGIN)
    await send(open, PAGE_ORIGIN, window)
    await send({ ...open, contractVersion: '5' })
    await send(createApplicationComputerViewerRequestEnvelope({ ...ids, applicationId: 'bundle-app__pkg__other', request }))
    await send(createApplicationComputerViewerRequestEnvelope({ ...ids, iframeLaunchId: 'earlier-launch', request }))
    await send({ ...open, payload: { ...ids, request: { ...request, address: 'ws://elsewhere' } } })
    expect(wrapper.emitted('computerViewer')).toBeUndefined()

    await send(open)
    const [passed, reply] = wrapper.emitted('computerViewer')![0] as [unknown, (update: unknown) => void]
    expect(passed).toEqual(request)
    reply({ kind: 'closed', viewId: 'view-1' })
    expect(contentWindowMock.postMessage).toHaveBeenCalledWith(
      createApplicationComputerViewerUpdateEnvelope({ ...ids, update: { kind: 'closed', viewId: 'view-1' } }), '*')
    expect(info.mock.calls.flat().join(' ')).toContain('received computer-viewer request kind=open')
    expect(info.mock.calls.flat().join(' ')).not.toContain('private-computer')

    // Reload page: the earlier launch's reply reaches nobody.
    contentWindowMock.postMessage.mockClear()
    await wrapper.setProps({ descriptor: { ...descriptor, iframeLaunchId: `${descriptor.applicationId}::iframe-launch-2` } })
    reply({ kind: 'available' })
    expect(contentWindowMock.postMessage).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
