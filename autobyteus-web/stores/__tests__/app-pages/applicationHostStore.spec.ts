import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { installFullScreenDouble, type FullScreenDouble } from '~/utils/application/__tests__/fullScreenDouble'

const {
  windowNodeContextStoreMock,
  fetchMock,
  mobileSessionMock,
} = vi.hoisted(() => ({
  mobileSessionMock: { activeCredential: null as string | null },
  windowNodeContextStoreMock: {
    bindingRevision: 0,
    lastReadyError: null,
    waitForBoundBackendReady: vi.fn(),
    getBoundEndpoints: vi.fn(),
  },
  fetchMock: vi.fn(),
}))

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => windowNodeContextStoreMock,
}))
vi.mock('~/stores/mobileNodeSessionStore', () => ({
  useMobileNodeSessionStore: () => mobileSessionMock,
}))

import { useApplicationHostStore } from '../../applicationHostStore'
import { useAppLayoutStore } from '../../appLayoutStore'

const createDeferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (error?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const okJson = (payload: unknown) => ({
  ok: true,
  json: vi.fn(async () => payload),
}) as unknown as Response

describe('applicationHostStore', () => {
  let fullScreenDouble: FullScreenDouble
  afterEach(() => fullScreenDouble.restore())

  beforeEach(() => {
    fullScreenDouble = installFullScreenDouble()
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.stubGlobal('fetch', fetchMock)

    windowNodeContextStoreMock.bindingRevision = 0
    windowNodeContextStoreMock.lastReadyError = null
    windowNodeContextStoreMock.waitForBoundBackendReady.mockResolvedValue(true)
    windowNodeContextStoreMock.getBoundEndpoints.mockReturnValue({
      rest: 'http://127.0.0.1:43123/rest',
    })

    fetchMock.mockReset()
    mobileSessionMock.activeCredential = null
  })

  it('says the page is covered while a controls menu, the side panel, the Stop question or the narrow navigation is open', () => {
    const store = useApplicationHostStore()
    const appLayout = useAppLayoutStore()
    store.setShownApplication('bundle-app__pkg__brief-studio')
    expect(store.isPageCovered).toBe(false)

    const covers: [() => void, () => void][] = [
      [() => store.setControlsMenuOpen(true), () => store.setControlsMenuOpen(false)],
      [() => store.openSidePanel('activity'), () => store.closeSidePanel()],
      [() => store.openSidePanel('configure'), () => store.closeSidePanel()],
      [() => store.requestStop('bundle-app__pkg__brief-studio'), () => store.cancelStop()],
      [() => appLayout.openMobileMenu(), () => appLayout.closeMobileMenu()],
    ]
    for (const [open, close] of covers) {
      open()
      expect(store.isPageCovered).toBe(true)
      close()
      expect(store.isPageCovered).toBe(false)
    }
  })

  it('drops a stale in-flight launch result after clearLaunchState invalidates the route visit', async () => {
    const ensureReadyResponse = createDeferred<Response>()
    fetchMock.mockReturnValue(ensureReadyResponse.promise)

    const store = useApplicationHostStore()
    const pendingLaunch = store.startLaunch('bundle-app__pkg__brief-studio')

    await vi.waitFor(() => {
      expect(store.getLaunchState('bundle-app__pkg__brief-studio').status).toBe('preparing')
    })

    store.clearLaunchState('bundle-app__pkg__brief-studio')

    expect(store.getLaunchState('bundle-app__pkg__brief-studio').status).toBe('idle')

    ensureReadyResponse.resolve(okJson({
      state: 'ready',
      startedAt: '2026-04-22T10:00:00.000Z',
      lastFailure: null,
    }))

    await expect(pendingLaunch).resolves.toMatchObject({
      status: 'idle',
      iframeLaunchId: null,
    })

    expect(store.getLaunchState('bundle-app__pkg__brief-studio').status).toBe('idle')
    expect(store.getLaunchState('bundle-app__pkg__brief-studio').iframeLaunchId).toBeNull()
  })

  it('creates a fresh iframeLaunchId after clearLaunchState and later route re-entry', async () => {
    fetchMock
      .mockResolvedValueOnce(okJson({
        state: 'ready',
        startedAt: '2026-04-22T10:00:00.000Z',
        lastFailure: null,
      }))
      .mockResolvedValueOnce(okJson({
        state: 'ready',
        startedAt: '2026-04-22T10:05:00.000Z',
        lastFailure: null,
      }))

    const store = useApplicationHostStore()

    const firstLaunch = await store.startLaunch('bundle-app__pkg__brief-studio')
    expect(firstLaunch.iframeLaunchId).toBe('bundle-app__pkg__brief-studio::iframe-launch-1')

    store.clearLaunchState('bundle-app__pkg__brief-studio')
    expect(store.getLaunchState('bundle-app__pkg__brief-studio').status).toBe('idle')

    const secondLaunch = await store.startLaunch('bundle-app__pkg__brief-studio')

    expect(secondLaunch.iframeLaunchId).toBe('bundle-app__pkg__brief-studio::iframe-launch-2')
    expect(secondLaunch.iframeLaunchId).not.toBe(firstLaunch.iframeLaunchId)
  })

  describe('entered applications (autobyteus-732)', () => {
    const APP = 'bundle-app__pkg__brief-studio'
    const ready = { state: 'ready', ready: true, startedAt: '2026-12-05T09:00:00.000Z', lastFailure: null }

    it('Enter starts a page once, remembers the screen to return to and ends Full screen; Enter again starts nothing', async () => {
      fetchMock.mockResolvedValue(okJson(ready))
      const store = useApplicationHostStore()
      store.setShownApplication(APP)
      await store.enterFullScreen()
      expect(store.fullScreen).toBe(true)

      store.enter(APP, '/agents')
      await vi.waitFor(() => expect(store.getLaunchState(APP).status).toBe('ready'))
      store.enter(APP, '/workspace')

      expect(fetchMock).toHaveBeenCalledTimes(1)
      expect(String(fetchMock.mock.calls[0]?.[0])).toContain(`/applications/${APP}/backend/ensure-ready`)
      expect(store.returnRoute).toBe('/workspace')
      expect(store.fullScreen).toBe(false)
      expect(fullScreenDouble.element()).toBeNull()
      expect(store.keptApplicationIds).toEqual([APP])
    })

    it('autobyteus-781 a paired phone enters with its credential; a desktop window sends none', async () => {
      fetchMock.mockResolvedValue(okJson(ready))
      const store = useApplicationHostStore()
      store.enter(APP, '/agents')
      await vi.waitFor(() => expect(store.getLaunchState(APP).status).toBe('ready'))
      expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('authorization')).toBeNull()

      store.closePage(APP)
      mobileSessionMock.activeCredential = 'mra_test-credential'
      store.enter(APP, '/agents')
      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
      expect(new Headers(fetchMock.mock.calls[1]?.[1]?.headers).get('authorization')).toBe('Bearer mra_test-credential')
    })

    it('Full screen (749) is the screen\'s own full screen, only while an app is shown, and lasts one visit', async () => {
      const store = useApplicationHostStore()
      await expect(store.enterFullScreen()).resolves.toBe(false)
      expect(fullScreenDouble.element()).toBeNull()

      store.setShownApplication(APP)
      await expect(store.enterFullScreen()).resolves.toBe(true)
      expect(fullScreenDouble.element()).toBe(document.documentElement)
      store.openSidePanel('activity')

      store.setShownApplication(null)
      expect(store.fullScreen).toBe(false)
      expect(fullScreenDouble.element()).toBeNull()
      expect(store.sidePanel).toBeNull()
    })

    it('Esc (the screen ending full screen) ends Full screen; another element\'s full screen is not Full screen', async () => {
      const store = useApplicationHostStore()
      store.setShownApplication(APP)
      await store.enterFullScreen()
      fullScreenDouble.pressEsc()
      expect(store.fullScreen).toBe(false)

      fullScreenDouble.enterElement(document.createElement('video'))
      expect(store.fullScreen).toBe(false)
    })

    it('when the screen refuses full screen, nothing changes', async () => {
      const store = useApplicationHostStore()
      store.setShownApplication(APP)
      fullScreenDouble.refuse()
      await expect(store.enterFullScreen()).resolves.toBe(false)
      expect(store.fullScreen).toBe(false)
    })

    it('Stop of the shown app ends Full screen', async () => {
      const store = useApplicationHostStore()
      store.attach(APP)
      store.setShownApplication(APP)
      await store.enterFullScreen()
      fetchMock.mockResolvedValueOnce(okJson({ state: 'stopped', ready: false, lastFailure: null }))
      store.requestStop(APP)
      await expect(store.confirmStop()).resolves.toBe(APP)
      expect(store.fullScreen).toBe(false)
      expect(fullScreenDouble.element()).toBeNull()
    })

    it('attaches a new page without ensure-ready, and Reload page opens a new page for the same backend', () => {
      const store = useApplicationHostStore()
      store.attach(APP)
      const first = store.getLaunchState(APP).iframeLaunchId
      store.attach(APP)
      expect(store.getLaunchState(APP).iframeLaunchId).toBe(first)

      store.reloadPage(APP)
      expect(store.getLaunchState(APP).status).toBe('ready')
      expect(store.getLaunchState(APP).iframeLaunchId).not.toBe(first)
      expect(fetchMock).not.toHaveBeenCalled()
    })

    it('closes a kept page, but never one whose Enter is under way', async () => {
      const pending = createDeferred<Response>()
      fetchMock.mockReturnValueOnce(pending.promise)
      const store = useApplicationHostStore()
      store.enter(APP, '/applications')
      await vi.waitFor(() => expect(store.getLaunchState(APP).status).toBe('preparing'))

      store.closePage(APP)
      expect(store.getLaunchState(APP).status).toBe('preparing')

      pending.resolve(okJson(ready))
      await vi.waitFor(() => expect(store.getLaunchState(APP).status).toBe('ready'))
      store.closePage(APP)
      expect(store.keptApplicationIds).toEqual([])
    })

    it('Stop posts to the node, closes the page and answers the stopped app', async () => {
      const store = useApplicationHostStore()
      store.attach(APP)
      fetchMock.mockResolvedValueOnce(okJson({ state: 'stopped', ready: false, lastFailure: null }))
      store.requestStop(APP)

      await expect(store.confirmStop()).resolves.toBe(APP)

      expect(String(fetchMock.mock.calls[0]?.[0])).toContain(`/applications/${APP}/backend/stop`)
      expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: 'POST' })
      expect(store.keptApplicationIds).toEqual([])
      expect(store.stopRequestApplicationId).toBeNull()
      expect(store.stopPending).toBe(false)
    })

    it('keeps the Stop dialog open with the failure when the app could not stop', async () => {
      const store = useApplicationHostStore()
      store.attach(APP)
      fetchMock.mockResolvedValueOnce(okJson({ state: 'failed', ready: false, lastFailure: 'worker did not exit' }))
      store.requestStop(APP)

      await expect(store.confirmStop()).resolves.toBeNull()

      expect(store.stopRequestApplicationId).toBe(APP)
      expect(store.stopFailure).toBe('worker did not exit')
      store.cancelStop()
      expect(store.stopRequestApplicationId).toBeNull()
      expect(store.stopFailure).toBeNull()
    })
  })
})
