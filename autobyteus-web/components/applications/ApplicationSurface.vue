<template>
  <div
    v-if="application && iframeLaunchId"
    class="h-full w-full"
  >
    <!-- application-full-mode-exit-732: light canvas and overlays (the dark canvas flashed between the bar and a light page). -->
    <div class="relative h-full min-h-0 overflow-hidden bg-slate-50">
      <div
        v-if="launchDescriptor"
        class="h-full min-h-0 w-full transition-opacity duration-200"
        :class="isCanvasRevealed ? 'opacity-100' : 'pointer-events-none select-none opacity-0'"
        :aria-hidden="isCanvasRevealed ? 'false' : 'true'"
        data-testid="application-surface-canvas"
      >
        <ApplicationIframeHost
          ref="iframeHost"
          :key="iframeMountKey"
          :descriptor="launchDescriptor"
          :bootstrap-envelope="pendingBootstrapEnvelope"
          @bridge-error="handleBridgeError"
          @bootstrap-delivered="handleBootstrapDelivered"
          @ready="handleReady"
          @open-link="handleOpenLink"
          @voice-input="dictation.handle"
          @computer-viewer="handleComputerViewer"
        />
      </div>

      <!-- autobyteus-781: in the phone presentation the phone host draws the opening and failure states itself. -->
      <div
        v-if="presentation === 'window' && launchState === 'failed'"
        class="absolute inset-0 flex min-h-[20rem] flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center"
        data-testid="application-surface-failure-overlay"
      >
        <div class="rounded-full bg-red-50 p-3 text-red-600">
          <Icon icon="heroicons:exclamation-triangle-20-solid" class="h-6 w-6" />
        </div>
        <div class="space-y-2">
          <h3 class="text-base font-semibold text-slate-900">{{ $t('applications.components.applications.ApplicationIframeHost.initializationFailed') }}</h3>
          <p class="max-w-xl text-sm text-slate-500">
            {{ launchError || $t('applications.components.applications.ApplicationIframeHost.handshakeDidNotComplete') }}
          </p>
        </div>
        <button
          type="button"
          class="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          @click="retryLaunch"
        >
          {{ $t('applications.components.applications.ApplicationIframeHost.retryBootstrap') }}
        </button>
      </div>

      <div
        v-else-if="presentation === 'window' && (launchDescriptor || pageDescriptorLoading) && launchState !== 'bootstrapped'"
        class="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-50 px-6"
        data-testid="application-surface-loading-overlay"
      >
        <div class="flex flex-col items-center gap-3 text-slate-500">
          <div class="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600"></div>
          <p class="text-sm font-medium text-slate-700">{{ $t('applications.components.applications.ApplicationIframeHost.initializingApplication') }}</p>
        </div>
      </div>
    </div>
  </div>

  <div
    v-else
    class="flex h-full min-h-[20rem] items-center justify-center bg-slate-950 px-6 text-center text-slate-300"
  >
    <div class="max-w-lg rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-xl shadow-slate-950/30">
      <h2 class="text-lg font-semibold text-white">{{ $t('applications.components.applications.ApplicationSurface.applicationUnavailable') }}</h2>
      <p class="mt-2 text-sm leading-6 text-slate-300">
        {{ $t('applications.components.applications.ApplicationSurface.applicationUnavailableHelp') }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import {
  APPLICATION_IFRAME_READY_EVENT,
  createApplicationHostBootstrapEnvelope,
  type ApplicationComputerViewerRequest,
  type ApplicationComputerViewerUpdate,
  type ApplicationHostBootstrapEnvelope,
  type ApplicationPageDescriptor,
  type ApplicationIframeReadySignal,
} from '@autobyteus/application-sdk-contracts'
import ApplicationIframeHost from '~/components/applications/ApplicationIframeHost.vue'
import { useApplicationDictation, type ApplicationDictationPage } from '~/composables/applications/useApplicationDictation'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationLinksStore } from '~/stores/applicationLinksStore'
import type { ApplicationDetailRecord } from '~/stores/applicationStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import {
  areApplicationIframeDescriptorInputsEqual,
  buildApplicationIframeLaunchDescriptor,
  normalizeApplicationHostOrigin,
  type ApplicationIframeLaunchDescriptor,
  type ApplicationIframeLaunchDescriptorInputs,
} from '~/utils/application/applicationLaunchDescriptor'
import { buildApplicationHostTransport } from '~/utils/application/applicationHostTransport'
import { fetchApplicationJson } from '~/utils/application/applicationRestClient'

const APPLICATION_IFRAME_READY_TIMEOUT_MS = 10_000

export type ApplicationSurfaceLaunchState = Readonly<{
  state: 'waiting_for_ready' | 'bootstrapped' | 'failed'
  /** Why the launch failed (the node's answer or the handshake), when it did. */
  reason: string | null
}>

/** A current page's request about, or for, the host's viewer of one of its computers (autobyteus-986). */
export type ApplicationComputerViewerCall = Readonly<{
  /** The page that asks; `pagePath` holds its page pass, so it is never logged. */
  page: Readonly<{ applicationId: string; iframeLaunchId: string; pagePath: string }>
  request: ApplicationComputerViewerRequest
  /** Answers that page; does nothing once its frame is gone. */
  reply: (update: ApplicationComputerViewerUpdate) => void
}>

const props = withDefaults(defineProps<{
  application: ApplicationDetailRecord | null
  iframeLaunchId: string | null
  /**
   * `window`: a desktop or browser window, with its own opening and failure overlays. `phone` (autobyteus-781): the
   * phone's application host shows those states from `launch-state` and retries through `retry()`.
   */
  presentation?: 'window' | 'phone'
}>(), { presentation: 'window' })

const emit = defineEmits<{
  'launch-state': [ApplicationSurfaceLaunchState]
  'computer-viewer': [ApplicationComputerViewerCall]
}>()

const { t: $t } = useLocalization()
const windowNodeContextStore = useWindowNodeContextStore()

const launchDescriptor = shallowRef<ApplicationIframeLaunchDescriptor | null>(null)
const committedLaunchInputs = shallowRef<ApplicationIframeLaunchDescriptorInputs | null>(null)
const committedIframeLaunchId = ref<string | null>(null)
const pendingBootstrapEnvelope = shallowRef<ApplicationHostBootstrapEnvelope | null>(null)
const launchState = ref<'waiting_for_ready' | 'bootstrapped' | 'failed'>('waiting_for_ready')
const launchError = ref<string | null>(null)
const readyTimeoutHandle = ref<number | null>(null)
const iframeMountRevision = ref(0)
const pageDescriptorLoading = ref(false)
/** Each launch commit asks the node for the page descriptor; only the latest request's answer is used. */
let pageDescriptorRequest = 0

const iframeMountKey = computed(() => {
  if (!launchDescriptor.value) {
    return 'unmounted'
  }
  return `${launchDescriptor.value.iframeLaunchId}:${iframeMountRevision.value}`
})

const isCanvasRevealed = computed(() => launchState.value === 'bootstrapped')

const logApplicationSurface = (message: string): void => {
  console.info(`[ApplicationSurface] ${message}`)
}

const clearReadyTimeout = (): void => {
  if (readyTimeoutHandle.value !== null) {
    window.clearTimeout(readyTimeoutHandle.value)
    readyTimeoutHandle.value = null
  }
}

const resetLaunchState = (): void => {
  pageDescriptorRequest += 1
  pageDescriptorLoading.value = false
  clearReadyTimeout()
  launchDescriptor.value = null
  committedLaunchInputs.value = null
  committedIframeLaunchId.value = null
  pendingBootstrapEnvelope.value = null
  launchError.value = null
  launchState.value = 'waiting_for_ready'
}

const failLaunch = (message: string): void => {
  clearReadyTimeout()
  pendingBootstrapEnvelope.value = null
  launchState.value = 'failed'
  launchError.value = message
  if (launchDescriptor.value) {
    console.warn(
      `[ApplicationSurface] launch failed applicationId=${launchDescriptor.value.applicationId} iframeLaunchId=${launchDescriptor.value.iframeLaunchId} message=${message}`,
    )
  }
}

const startWaitingForReady = (descriptor: ApplicationIframeLaunchDescriptor): void => {
  clearReadyTimeout()
  pendingBootstrapEnvelope.value = null
  launchError.value = null
  launchState.value = 'waiting_for_ready'
  // Never the entry URL: it holds the page token, and the desktop keeps console lines in its log.
  logApplicationSurface(
    `committed launch descriptor applicationId=${descriptor.applicationId} iframeLaunchId=${descriptor.iframeLaunchId}`,
  )
  readyTimeoutHandle.value = window.setTimeout(() => {
    failLaunch(
      $t('applications.components.applications.ApplicationIframeHost.readyTimeout', {
        eventName: APPLICATION_IFRAME_READY_EVENT,
        timeoutMs: APPLICATION_IFRAME_READY_TIMEOUT_MS,
      }),
    )
  }, APPLICATION_IFRAME_READY_TIMEOUT_MS)
}

const fetchPageDescriptor = (applicationId: string): Promise<ApplicationPageDescriptor> => fetchApplicationJson(
  windowNodeContextStore.getBoundEndpoints().rest,
  `/applications/${encodeURIComponent(applicationId)}/page`,
)

const buildLaunchInputs = (
  application: ApplicationDetailRecord,
  page: ApplicationPageDescriptor,
): ApplicationIframeLaunchDescriptorInputs => ({
  applicationId: application.id,
  pagePath: page.pagePath,
  entryAssetPath: page.entryAssetPath,
  restBaseUrl: windowNodeContextStore.getBoundEndpoints().rest,
  normalizedHostOrigin: normalizeApplicationHostOrigin(
    window.location.origin,
    window.location.protocol,
  ),
})

const commitLaunchDescriptor = async (forceRemount: boolean): Promise<void> => {
  const currentApplication = props.application
  const currentIframeLaunchId = props.iframeLaunchId?.trim() || ''
  if (!currentApplication || !currentIframeLaunchId) {
    resetLaunchState()
    return
  }

  const request = ++pageDescriptorRequest
  pageDescriptorLoading.value = true
  let page: ApplicationPageDescriptor
  try {
    page = await fetchPageDescriptor(currentApplication.id)
  } catch (error) {
    if (request !== pageDescriptorRequest) return
    pageDescriptorLoading.value = false
    const message = error instanceof Error ? error.message : String(error)
    console.warn(`[ApplicationSurface] page descriptor unavailable applicationId=${currentApplication.id} message=${message}`)
    failLaunch(message)
    return
  }
  if (request !== pageDescriptorRequest) return
  pageDescriptorLoading.value = false

  try {
    const nextInputs = buildLaunchInputs(currentApplication, page)
    const inputsChanged = !areApplicationIframeDescriptorInputsEqual(
      committedLaunchInputs.value,
      nextInputs,
    )
    const launchChanged = committedIframeLaunchId.value !== currentIframeLaunchId

    if (!forceRemount && !inputsChanged && !launchChanged && launchDescriptor.value) {
      return
    }

    iframeMountRevision.value += 1
    committedLaunchInputs.value = nextInputs
    committedIframeLaunchId.value = currentIframeLaunchId
    launchDescriptor.value = buildApplicationIframeLaunchDescriptor(
      nextInputs,
      currentIframeLaunchId,
    )
    startWaitingForReady(launchDescriptor.value)
  } catch (error) {
    failLaunch(error instanceof Error ? error.message : String(error))
  }
}

const handleReady = (signal: ApplicationIframeReadySignal): void => {
  const currentApplication = props.application
  const descriptor = launchDescriptor.value
  if (!currentApplication || !descriptor) {
    return
  }
  if (launchState.value !== 'waiting_for_ready' || pendingBootstrapEnvelope.value) {
    return
  }
  if (signal.applicationId !== descriptor.applicationId) {
    return
  }
  if (signal.iframeLaunchId !== descriptor.iframeLaunchId) {
    return
  }

  logApplicationSurface(
    `accepted ready event applicationId=${signal.applicationId} iframeLaunchId=${signal.iframeLaunchId} origin=${signal.iframeOrigin}`,
  )

  pendingBootstrapEnvelope.value = createApplicationHostBootstrapEnvelope({
    host: {
      origin: descriptor.normalizedHostOrigin,
    },
    application: {
      applicationId: currentApplication.id,
      localApplicationId: currentApplication.technicalDetails.localApplicationId,
      packageId: currentApplication.packageId,
      name: currentApplication.manifestName,
    },
    iframeLaunchId: descriptor.iframeLaunchId,
    requestContext: {
      applicationId: currentApplication.id,
    },
    transport: buildApplicationHostTransport(
      windowNodeContextStore.getBoundEndpoints(),
      descriptor.pagePath,
    ),
  })
}

const handleBootstrapDelivered = (payload: {
  applicationId: string
  iframeLaunchId: string
}): void => {
  const descriptor = launchDescriptor.value
  if (!descriptor) {
    return
  }
  if (payload.applicationId !== descriptor.applicationId) {
    return
  }
  if (payload.iframeLaunchId !== descriptor.iframeLaunchId) {
    return
  }

  clearReadyTimeout()
  launchState.value = 'bootstrapped'
  launchError.value = null
  pendingBootstrapEnvelope.value = null
}

/** autobyteus-749 (DS-003): the page's link request goes to the window's opener, which applies the Link Opening Rules. */
const applicationLinks = useApplicationLinksStore()
const handleOpenLink = (url: string): void => {
  const descriptor = launchDescriptor.value
  if (!descriptor || launchState.value !== 'bootstrapped') return
  void applicationLinks.request({ applicationId: descriptor.applicationId, url })
}

/**
 * The page that AutoByteus acts for: bootstrapped and still the wanted launch (on Reload page the new launch ID arrives
 * here before the old frame goes). Dictation (autobyteus-39) and the computer viewer (autobyteus-986) count only for it.
 */
const currentPage = computed<(ApplicationDictationPage & { pagePath: string }) | null>(() => {
  const descriptor = launchDescriptor.value
  if (!descriptor || launchState.value !== 'bootstrapped') return null
  if (descriptor.iframeLaunchId !== props.iframeLaunchId?.trim()) return null
  return { applicationId: descriptor.applicationId, iframeLaunchId: descriptor.iframeLaunchId, pagePath: descriptor.pagePath }
})

/** autobyteus-39 (app chat voice): this page's dictation. */
const iframeHost = ref<InstanceType<typeof ApplicationIframeHost> | null>(null)
const dictation = useApplicationDictation({
  page: currentPage,
  post: (update) => iframeHost.value?.postVoiceInput(update),
})

/** autobyteus-986: handed up with the page's identity; whether a viewer opens is the phone's application host's. */
const handleComputerViewer = (request: ApplicationComputerViewerRequest, reply: (update: ApplicationComputerViewerUpdate) => void): void => {
  const page = currentPage.value
  if (page) emit('computer-viewer', { page, request, reply })
}

const handleBridgeError = (message: string): void => {
  failLaunch(message)
}

const retryLaunch = (): void => {
  void commitLaunchDescriptor(true)
}

watch(
  () => [
    props.application?.id ?? '',
    props.iframeLaunchId ?? '',
    windowNodeContextStore.bindingRevision,
  ] as const,
  () => {
    void commitLaunchDescriptor(false)
  },
  { immediate: true },
)

watch(
  () => [launchState.value, launchError.value] as const,
  ([state, reason]) => emit('launch-state', { state, reason }),
  { immediate: true },
)

onBeforeUnmount(() => {
  clearReadyTimeout()
})

defineExpose({ retry: retryLaunch })
</script>
