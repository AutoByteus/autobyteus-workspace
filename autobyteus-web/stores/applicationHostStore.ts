import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useApplicationsCapabilityStore } from '~/stores/applicationsCapabilityStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { createApplicationIframeLaunchId } from '~/utils/application/applicationLaunchDescriptor'

export type ApplicationHostLaunchStatus = 'idle' | 'preparing' | 'ready' | 'failed'

export type ApplicationHostLaunchState = {
  applicationId: string
  status: ApplicationHostLaunchStatus
  iframeLaunchId: string | null
  engineState: string | null
  startedAt: string | null
  lastFailure: string | null
  lastError: string | null
}

type EngineStatusResponse = {
  state?: string | null
  ready?: boolean | null
  startedAt?: string | null
  lastFailure?: string | null
}

const createIdleLaunchState = (applicationId: string): ApplicationHostLaunchState => ({
  applicationId,
  status: 'idle',
  iframeLaunchId: null,
  engineState: null,
  startedAt: null,
  lastFailure: null,
  lastError: null,
})

const readErrorMessage = async (response: Response): Promise<string> => {
  const payload = await response.json().catch(() => null) as { detail?: string; message?: string } | null
  return payload?.detail || payload?.message || `Request failed with status ${response.status}.`
}

/**
 * The window's entered applications (autobyteus-732, DS-001, DS-002, DS-003): one kept page per entered app (its launch
 * state), the app shown, the screen to return to, Full screen for this visit, and Enter, Stop and the page's reload. The
 * node owns whether an app runs (`runningApplicationsStore`); this store owns only this window's pages.
 */
export const useApplicationHostStore = defineStore('applicationHost', () => {
  /** The kept pages: an entry per entered app, oldest first, until Stop, a binding change or Applications going off. */
  const launches = ref<Record<string, ApplicationHostLaunchState>>({})
  /** The app this window shows (route `/applications/:id?view=app`), or null. */
  const shownApplicationId = ref<string | null>(null)
  /** The AutoByteus screen used before entering: "Back to AutoByteus" and Stop return there. */
  const returnRoute = ref('/applications')
  /** Full screen lasts one visit: it ends when the shown app changes or the user leaves. */
  const fullScreen = ref(false)
  /** The app whose Stop confirmation is open, whether its stop is under way, and the last stop failure. */
  const stopRequestApplicationId = ref<string | null>(null)
  const stopPending = ref(false)
  const stopFailure = ref<string | null>(null)
  const launchGenerations = ref<Record<string, number>>({})
  const activeLaunchRequestTokens = ref<Record<string, number>>({})
  let watcherRegistered = false
  let nextLaunchRequestToken = 0
  const windowNodeContextStore = useWindowNodeContextStore()

  const getLaunchState = computed(
    () => (applicationId: string): ApplicationHostLaunchState => (
      launches.value[applicationId] ?? createIdleLaunchState(applicationId)
    ),
  )

  const hasBindingRevisionChanged = (bindingRevisionAtStart: number): boolean => (
    windowNodeContextStore.bindingRevision !== bindingRevisionAtStart
  )

  const setLaunchState = (nextState: ApplicationHostLaunchState): ApplicationHostLaunchState => {
    launches.value = {
      ...launches.value,
      [nextState.applicationId]: nextState,
    }
    return nextState
  }

  const resetLaunches = (): void => {
    launches.value = {}
    launchGenerations.value = {}
    activeLaunchRequestTokens.value = {}
  }

  const registerLaunchRequest = (applicationId: string): number => {
    const requestToken = nextLaunchRequestToken + 1
    nextLaunchRequestToken = requestToken
    activeLaunchRequestTokens.value = {
      ...activeLaunchRequestTokens.value,
      [applicationId]: requestToken,
    }
    return requestToken
  }

  const isActiveLaunchRequest = (applicationId: string, requestToken: number): boolean => (
    activeLaunchRequestTokens.value[applicationId] === requestToken
  )

  const clearLaunchState = (applicationId: string): void => {
    const normalizedApplicationId = applicationId.trim()
    if (!normalizedApplicationId) {
      return
    }

    if (Object.prototype.hasOwnProperty.call(launches.value, normalizedApplicationId)) {
      const nextLaunches = { ...launches.value }
      delete nextLaunches[normalizedApplicationId]
      launches.value = nextLaunches
    }

    if (Object.prototype.hasOwnProperty.call(activeLaunchRequestTokens.value, normalizedApplicationId)) {
      const nextActiveRequestTokens = { ...activeLaunchRequestTokens.value }
      delete nextActiveRequestTokens[normalizedApplicationId]
      activeLaunchRequestTokens.value = nextActiveRequestTokens
    }
  }

  const ensureBackendReady = async (): Promise<void> => {
    const isReady = await windowNodeContextStore.waitForBoundBackendReady()
    if (!isReady) {
      throw new Error(windowNodeContextStore.lastReadyError || 'Bound backend is not ready')
    }
  }

  const requestEnsureReady = async (applicationId: string): Promise<EngineStatusResponse> => {
    const restBaseUrl = windowNodeContextStore.getBoundEndpoints().rest.replace(/\/+$/, '')
    const response = await globalThis.fetch(
      `${restBaseUrl}/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`,
      {
        method: 'POST',
        headers: {
          accept: 'application/json',
        },
      },
    )

    if (!response.ok) {
      throw new Error(await readErrorMessage(response))
    }

    return await response.json() as EngineStatusResponse
  }

  const startLaunch = async (applicationId: string): Promise<ApplicationHostLaunchState> => {
    const normalizedApplicationId = applicationId.trim()
    if (!normalizedApplicationId) {
      throw new Error('applicationId is required.')
    }

    const launchRequestToken = registerLaunchRequest(normalizedApplicationId)
    const bindingRevisionAtStart = windowNodeContextStore.bindingRevision
    const applicationsCapabilityStore = useApplicationsCapabilityStore()
    await applicationsCapabilityStore.ensureResolved()

    if (hasBindingRevisionChanged(bindingRevisionAtStart)) {
      throw new Error('Application host launch was interrupted by a backend rebinding.')
    }

    if (!applicationsCapabilityStore.isEnabled) {
      throw new Error('Applications are disabled in the current runtime configuration.')
    }

    if (!isActiveLaunchRequest(normalizedApplicationId, launchRequestToken)) {
      return getLaunchState.value(normalizedApplicationId)
    }

    setLaunchState({
      ...createIdleLaunchState(normalizedApplicationId),
      status: 'preparing',
    })

    try {
      await ensureBackendReady()

      if (hasBindingRevisionChanged(bindingRevisionAtStart) || !isActiveLaunchRequest(normalizedApplicationId, launchRequestToken)) {
        throw new Error('Application host launch was interrupted by a backend rebinding.')
      }

      const engineStatus = await requestEnsureReady(normalizedApplicationId)

      if (hasBindingRevisionChanged(bindingRevisionAtStart) || !isActiveLaunchRequest(normalizedApplicationId, launchRequestToken)) {
        throw new Error('Application host launch was interrupted by a backend rebinding.')
      }

      const nextGeneration = (launchGenerations.value[normalizedApplicationId] ?? 0) + 1
      launchGenerations.value = {
        ...launchGenerations.value,
        [normalizedApplicationId]: nextGeneration,
      }

      if (!isActiveLaunchRequest(normalizedApplicationId, launchRequestToken)) {
        return getLaunchState.value(normalizedApplicationId)
      }

      return setLaunchState({
        applicationId: normalizedApplicationId,
        status: 'ready',
        iframeLaunchId: createApplicationIframeLaunchId(normalizedApplicationId, nextGeneration),
        engineState: typeof engineStatus.state === 'string' ? engineStatus.state : null,
        startedAt: typeof engineStatus.startedAt === 'string' ? engineStatus.startedAt : null,
        lastFailure: typeof engineStatus.lastFailure === 'string' ? engineStatus.lastFailure : null,
        lastError: null,
      })
    } catch (cause) {
      if (!isActiveLaunchRequest(normalizedApplicationId, launchRequestToken)) {
        return getLaunchState.value(normalizedApplicationId)
      }

      const message = cause instanceof Error ? cause.message : String(cause)
      setLaunchState({
        applicationId: normalizedApplicationId,
        status: 'failed',
        iframeLaunchId: null,
        engineState: null,
        startedAt: null,
        lastFailure: null,
        lastError: message,
      })
      throw cause
    }
  }

  const keptApplicationIds = computed(() => Object.keys(launches.value))

  const newPage = (applicationId: string, base: Partial<ApplicationHostLaunchState> = {}): ApplicationHostLaunchState => {
    registerLaunchRequest(applicationId)
    const nextGeneration = (launchGenerations.value[applicationId] ?? 0) + 1
    launchGenerations.value = { ...launchGenerations.value, [applicationId]: nextGeneration }
    return setLaunchState({
      ...createIdleLaunchState(applicationId),
      ...base,
      status: 'ready',
      iframeLaunchId: createApplicationIframeLaunchId(applicationId, nextGeneration),
      lastError: null,
    })
  }

  /**
   * Enter (card, page, running row, Try again): the kept page is shown as it was left; without one (or after a failed
   * start) the app is started through `ensure-ready`, which also clears "stopped by the user" on the node.
   */
  const enter = (applicationId: string, returnTo: string): void => {
    returnRoute.value = returnTo
    fullScreen.value = false
    const status = launches.value[applicationId]?.status
    if (status !== 'ready' && status !== 'preparing') {
      void startLaunch(applicationId).catch(() => undefined)
    }
  }

  /** A window that lands on the app's route while the node runs it opens a new page there, without Enter (SR-004). */
  const attach = (applicationId: string): void => {
    if (!launches.value[applicationId]) newPage(applicationId)
  }

  /** Reload page: a new page (new launch ID) for the same running backend. */
  const reloadPage = (applicationId: string): void => {
    newPage(applicationId, launches.value[applicationId] ?? {})
  }

  /** Closes the kept page of an app the user stopped; never one whose Enter is under way (Enter cleared the stop). */
  const closePage = (applicationId: string): void => {
    if (launches.value[applicationId]?.status === 'preparing') return
    clearLaunchState(applicationId)
  }

  const setShownApplication = (applicationId: string | null): void => {
    if (shownApplicationId.value !== applicationId) fullScreen.value = false
    shownApplicationId.value = applicationId
  }

  const setFullScreen = (on: boolean): void => {
    fullScreen.value = on && shownApplicationId.value !== null
  }

  const requestStop = (applicationId: string): void => {
    stopFailure.value = null
    stopRequestApplicationId.value = applicationId
  }

  const cancelStop = (): void => {
    if (stopPending.value) return
    stopRequestApplicationId.value = null
    stopFailure.value = null
  }

  const requestStopApplication = async (applicationId: string): Promise<EngineStatusResponse> => {
    await ensureBackendReady()
    const restBaseUrl = windowNodeContextStore.getBoundEndpoints().rest.replace(/\/+$/, '')
    const response = await globalThis.fetch(
      `${restBaseUrl}/applications/${encodeURIComponent(applicationId)}/backend/stop`,
      { method: 'POST', headers: { accept: 'application/json' } },
    )
    if (!response.ok) {
      throw new Error(await readErrorMessage(response))
    }
    return await response.json() as EngineStatusResponse
  }

  /**
   * Stop (the only thing that ends an app, REQ-007): the node ends its runs and backend and holds it stopped. The page
   * closes here at once and in other windows through the feed. Answers the stopped app's ID, or null when it could not
   * stop (the dialog stays open with the failure and Try again).
   */
  const confirmStop = async (): Promise<string | null> => {
    const applicationId = stopRequestApplicationId.value
    if (!applicationId || stopPending.value) return null
    stopPending.value = true
    stopFailure.value = null
    try {
      const status = await requestStopApplication(applicationId)
      if (typeof status.lastFailure === 'string' && status.lastFailure) {
        stopFailure.value = status.lastFailure
        return null
      }
      closePage(applicationId)
      stopRequestApplicationId.value = null
      return applicationId
    } catch (cause) {
      stopFailure.value = cause instanceof Error ? cause.message : String(cause)
      return null
    } finally {
      stopPending.value = false
    }
  }

  const registerWatchers = (): void => {
    if (watcherRegistered) {
      return
    }

    const applicationsCapabilityStore = useApplicationsCapabilityStore()

    watch(
      () => windowNodeContextStore.bindingRevision,
      () => {
        resetLaunches()
      },
      { flush: 'sync' },
    )

    watch(
      () => [applicationsCapabilityStore.status, applicationsCapabilityStore.isEnabled] as const,
      ([statusValue, isEnabledValue]) => {
        if (statusValue !== 'resolved' || !isEnabledValue) {
          resetLaunches()
        }
      },
      { immediate: true, flush: 'sync' },
    )

    watcherRegistered = true
  }

  registerWatchers()

  return {
    launches,
    keptApplicationIds,
    shownApplicationId,
    returnRoute,
    fullScreen,
    stopRequestApplicationId,
    stopPending,
    stopFailure,
    getLaunchState,
    startLaunch,
    clearLaunchState,
    resetLaunches,
    enter,
    attach,
    reloadPage,
    closePage,
    setShownApplication,
    setFullScreen,
    requestStop,
    cancelStop,
    confirmStop,
  }
})
