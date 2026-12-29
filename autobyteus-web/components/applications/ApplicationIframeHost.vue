<template>
  <iframe
    ref="iframeRef"
    :src="iframeSrc"
    sandbox="allow-scripts allow-forms allow-modals"
    allow="clipboard-write"
    class="h-full min-h-[28rem] w-full bg-white"
    :title="$t('applications.components.applications.ApplicationIframeHost.iframeTitle')"
    @load="handleIframeLoad"
  />
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  APPLICATION_IFRAME_COMPUTER_VIEWER_REQUEST_EVENT,
  APPLICATION_IFRAME_CONTRACT_VERSION,
  APPLICATION_IFRAME_OPEN_LINK_EVENT,
  APPLICATION_IFRAME_READY_EVENT,
  APPLICATION_IFRAME_VOICE_INPUT_REQUEST_EVENT,
  createApplicationComputerViewerUpdateEnvelope,
  createApplicationLanguageEnvelope,
  createApplicationVoiceInputUpdateEnvelope,
  isApplicationComputerViewerRequestEnvelope,
  isApplicationIframeEnvelope,
  isApplicationOpenLinkEnvelope,
  isApplicationUiReadyEnvelope,
  isApplicationVoiceInputRequestEnvelope,
  type ApplicationComputerViewerRequest,
  type ApplicationComputerViewerUpdate,
  type ApplicationHostBootstrapEnvelope,
  type ApplicationIframeReadySignal,
  type ApplicationVoiceInputRequest,
  type ApplicationVoiceInputUpdate,
} from '@autobyteus/application-sdk-contracts'
import { useLocalization } from '~/composables/useLocalization'
import {
  buildApplicationIframeSrc,
  type ApplicationIframeLaunchDescriptor,
} from '~/utils/application/applicationLaunchDescriptor'

const props = defineProps<{
  descriptor: ApplicationIframeLaunchDescriptor
  bootstrapEnvelope: ApplicationHostBootstrapEnvelope | null
}>()

const emit = defineEmits<{
  ready: [signal: ApplicationIframeReadySignal]
  bootstrapDelivered: [{ applicationId: string; iframeLaunchId: string }]
  bridgeError: [message: string]
  /** autobyteus-749 (event L): this page asks to open an outside link; the opener decides. */
  openLink: [url: string]
  /** autobyteus-39 (app chat voice): this page asks to dictate; `useApplicationDictation` decides. */
  voiceInput: [request: ApplicationVoiceInputRequest]
  /**
   * autobyteus-986: this page asks about, or for, the host's viewer of one of its computers. `reply` answers this
   * frame's launch only, and does nothing once it is gone. Only the phone's application host answers.
   */
  computerViewer: [request: ApplicationComputerViewerRequest, reply: (update: ApplicationComputerViewerUpdate) => void]
}>()

/** A sandboxed page has an opaque origin: its messages come from `"null"`, and the host posts to it with `"*"`. */
const OPAQUE_PAGE_ORIGIN = 'null'

const { t: $t, resolvedLocale } = useLocalization()
const iframeRef = ref<HTMLIFrameElement | null>(null)
const deliveredBootstrapKey = ref<string | null>(null)

const logIframeHost = (message: string): void => {
  console.info(`[ApplicationIframeHost] ${message}`)
}

const iframeSrc = computed(() => buildApplicationIframeSrc(props.descriptor))

const emitBridgeError = (message: string): void => {
  console.warn(
    `[ApplicationIframeHost] bridge error applicationId=${props.descriptor.applicationId} iframeLaunchId=${props.descriptor.iframeLaunchId} message=${message}`,
  )
  emit('bridgeError', message)
}

/** Tells this frame's page the language AutoByteus is shown in (autobyteus-1003). */
const postLanguage = (frame: Window): void => {
  frame.postMessage(createApplicationLanguageEnvelope({
    applicationId: props.descriptor.applicationId,
    iframeLaunchId: props.descriptor.iframeLaunchId,
    language: resolvedLocale.value,
  }), '*')
}

const postBootstrapEnvelope = (envelope: ApplicationHostBootstrapEnvelope): void => {
  const bootstrapKey = `${envelope.payload.application.applicationId}::${envelope.payload.iframeLaunchId}`
  if (deliveredBootstrapKey.value === bootstrapKey) {
    return
  }

  const contentWindow = iframeRef.value?.contentWindow
  if (!contentWindow) {
    emitBridgeError($t('applications.components.applications.ApplicationIframeHost.iframeWindowUnavailable'))
    return
  }

  try {
    // First the language, so the page knows it when it draws its first screen.
    postLanguage(contentWindow)
    // The bootstrap carries no secret beyond the page's own URLs, and only this iframe's window receives it.
    contentWindow.postMessage(envelope, '*')
  } catch (error) {
    emitBridgeError(error instanceof Error ? error.message : String(error))
    return
  }

  deliveredBootstrapKey.value = bootstrapKey
  logIframeHost(
    `posted bootstrap payload applicationId=${envelope.payload.application.applicationId} iframeLaunchId=${envelope.payload.iframeLaunchId}`,
  )
  emit('bootstrapDelivered', {
    applicationId: envelope.payload.application.applicationId,
    iframeLaunchId: envelope.payload.iframeLaunchId,
  })
}

const handleIframeMessage = (event: MessageEvent): void => {
  const contentWindow = iframeRef.value?.contentWindow
  if (!contentWindow || event.source !== contentWindow) {
    return
  }
  if (event.origin !== OPAQUE_PAGE_ORIGIN) {
    return
  }

  const payload = event.data
  if (!isApplicationIframeEnvelope(payload)) {
    return
  }
  if (payload.eventName === APPLICATION_IFRAME_OPEN_LINK_EVENT) {
    handleOpenLink(payload)
    return
  }
  if (payload.eventName === APPLICATION_IFRAME_VOICE_INPUT_REQUEST_EVENT) {
    handleVoiceInput(payload)
    return
  }
  if (payload.eventName === APPLICATION_IFRAME_COMPUTER_VIEWER_REQUEST_EVENT) {
    handleComputerViewer(payload)
    return
  }
  if (payload.eventName !== APPLICATION_IFRAME_READY_EVENT) {
    return
  }
  if (payload.contractVersion !== APPLICATION_IFRAME_CONTRACT_VERSION) {
    emitBridgeError(
      $t('applications.components.applications.ApplicationIframeHost.unsupportedContractVersion', {
        actual: payload.contractVersion,
        expected: APPLICATION_IFRAME_CONTRACT_VERSION,
      }),
    )
    return
  }
  if (!isApplicationUiReadyEnvelope(payload)) {
    return
  }
  if (payload.payload.applicationId !== props.descriptor.applicationId) {
    return
  }
  if (payload.payload.iframeLaunchId !== props.descriptor.iframeLaunchId) {
    return
  }

  logIframeHost(
    `received ready event applicationId=${payload.payload.applicationId} iframeLaunchId=${payload.payload.iframeLaunchId} origin=${event.origin}`,
  )
  emit('ready', {
    applicationId: payload.payload.applicationId,
    iframeLaunchId: payload.payload.iframeLaunchId,
    iframeOrigin: event.origin,
  })
}

/** Event L, with the ready event's checks (this iframe's window and opaque origin, checked above; contract and IDs). */
const handleOpenLink = (payload: unknown): void => {
  if (!isApplicationOpenLinkEnvelope(payload)) return
  if (payload.payload.applicationId !== props.descriptor.applicationId) return
  if (payload.payload.iframeLaunchId !== props.descriptor.iframeLaunchId) return
  // Never the link itself: the desktop keeps console lines in its log.
  logIframeHost(`received open-link event applicationId=${payload.payload.applicationId} iframeLaunchId=${payload.payload.iframeLaunchId}`)
  emit('openLink', payload.payload.url)
}

/** A voice-input request, with the same checks as the open-link event. */
const handleVoiceInput = (payload: unknown): void => {
  if (!isApplicationVoiceInputRequestEnvelope(payload)) return
  if (payload.payload.applicationId !== props.descriptor.applicationId) return
  if (payload.payload.iframeLaunchId !== props.descriptor.iframeLaunchId) return
  logIframeHost(`received voice-input request kind=${payload.payload.request.kind} applicationId=${payload.payload.applicationId} iframeLaunchId=${payload.payload.iframeLaunchId}`)
  emit('voiceInput', payload.payload.request)
}

/** A computer-viewer request (autobyteus-986), with the same checks as the open-link event. */
const handleComputerViewer = (payload: unknown): void => {
  if (!isApplicationComputerViewerRequestEnvelope(payload)) return
  const { applicationId, iframeLaunchId } = props.descriptor
  if (payload.payload.applicationId !== applicationId) return
  if (payload.payload.iframeLaunchId !== iframeLaunchId) return
  logIframeHost(`received computer-viewer request kind=${payload.payload.request.kind} applicationId=${applicationId} iframeLaunchId=${iframeLaunchId}`)
  const frame = iframeRef.value?.contentWindow
  emit('computerViewer', payload.payload.request, (update) => {
    if (!frame || iframeRef.value?.contentWindow !== frame || props.descriptor.iframeLaunchId !== iframeLaunchId) return
    frame.postMessage(createApplicationComputerViewerUpdateEnvelope({ applicationId, iframeLaunchId, update }), '*')
  })
}

/** Tells this frame's page about dictation. The words go to this window only and are never logged. */
const postVoiceInput = (update: ApplicationVoiceInputUpdate): void => {
  iframeRef.value?.contentWindow?.postMessage(createApplicationVoiceInputUpdateEnvelope({
    applicationId: props.descriptor.applicationId,
    iframeLaunchId: props.descriptor.iframeLaunchId,
    update,
  }), '*')
}

defineExpose({ postVoiceInput })

// The src holds the page token: log the application and the launch only (the desktop keeps console lines in its log).
const handleIframeLoad = (): void => {
  logIframeHost(
    `iframe loaded applicationId=${props.descriptor.applicationId} iframeLaunchId=${props.descriptor.iframeLaunchId}`,
  )
}

watch(
  () => `${props.descriptor.applicationId}:${props.descriptor.iframeLaunchId}`,
  () => {
    deliveredBootstrapKey.value = null
  },
)

watch(
  () => props.bootstrapEnvelope,
  (envelope) => {
    if (!envelope) {
      return
    }
    if (envelope.payload.application.applicationId !== props.descriptor.applicationId) {
      return
    }
    if (envelope.payload.iframeLaunchId !== props.descriptor.iframeLaunchId) {
      return
    }

    postBootstrapEnvelope(envelope)
  },
  { immediate: true },
)

// A kept page is still mounted while the user is in Settings.
watch(resolvedLocale, () => {
  const frame = iframeRef.value?.contentWindow
  if (deliveredBootstrapKey.value && frame) postLanguage(frame)
})

onMounted(() => {
  window.addEventListener('message', handleIframeMessage)
})

onBeforeUnmount(() => {
  window.removeEventListener('message', handleIframeMessage)
})
</script>
