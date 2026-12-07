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
  APPLICATION_IFRAME_CHANNEL,
  APPLICATION_IFRAME_CONTRACT_VERSION,
  APPLICATION_IFRAME_OPEN_LINK_EVENT,
  APPLICATION_IFRAME_READY_EVENT,
  isApplicationIframeEnvelope,
  isApplicationOpenLinkEnvelope,
  isApplicationUiReadyEnvelope,
  type ApplicationHostBootstrapEnvelope,
  type ApplicationIframeReadySignal,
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
}>()

/** A sandboxed page has an opaque origin: its messages come from `"null"`, and the host posts to it with `"*"`. */
const OPAQUE_PAGE_ORIGIN = 'null'

const { t: $t } = useLocalization()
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
  if (payload.channel !== APPLICATION_IFRAME_CHANNEL) {
    return
  }
  if (payload.eventName === APPLICATION_IFRAME_OPEN_LINK_EVENT) {
    handleOpenLink(payload)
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

onMounted(() => {
  window.addEventListener('message', handleIframeMessage)
})

onBeforeUnmount(() => {
  window.removeEventListener('message', handleIframeMessage)
})
</script>
