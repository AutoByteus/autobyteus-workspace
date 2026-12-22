<template>
  <div
    role="status"
    :class="placement === 'bar' ? 'flex min-w-0 flex-1 justify-end' : 'flex max-w-full justify-center'"
    data-testid="application-microphone-notice-slot"
  >
    <div
      v-if="shown"
      class="pointer-events-auto flex min-w-0 max-w-full items-center gap-2 rounded-full pl-3 pr-1 font-medium"
      :class="placement === 'bar'
        ? 'ml-1 bg-red-50 text-[0.8125rem] text-red-700'
        : 'bg-gray-900/90 py-1 text-sm text-white shadow-lg'"
      data-testid="application-microphone-notice"
    >
      <span class="h-2 w-2 flex-shrink-0 animate-pulse rounded-full bg-red-500 motion-reduce:animate-none" aria-hidden="true"></span>
      <!-- A narrow window wraps the application's name; the phone's bar has a fixed height and shortens it. -->
      <span class="min-w-0" :class="placement === 'bar' ? 'truncate' : 'break-words'" data-testid="application-microphone-notice-text">
        {{ t('applications.microphoneNotice.on', { name: applicationName }) }}
      </span>
      <button
        type="button"
        class="flex-shrink-0 rounded-full px-3 font-semibold focus:outline-none focus-visible:ring-2"
        :class="placement === 'bar'
          ? 'h-10 active:bg-red-100 focus-visible:ring-red-500'
          : 'py-1 hover:bg-white/15 focus-visible:ring-white'"
        data-testid="application-microphone-notice-cancel"
        @click="cancel"
      >
        {{ t('applications.microphoneNotice.cancel') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
// autobyteus-39 (app chat voice): AutoByteus's own word that an application's page has the microphone on, with Cancel.
// It stands outside the page, so the application cannot hide or cover it.
import { computed, watch } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useVoiceInputStore } from '~/stores/voiceInputStore'

defineProps<{
  applicationName: string
  /** `over-page`: a pill over the page (a wide window). `bar`: inside the phone's own application bar. */
  placement: 'over-page' | 'bar'
}>()

const emit = defineEmits<{
  /** Whether the notice is showing, for a bar that must make room for it. */
  shownChange: [shown: boolean]
}>()

const { t } = useLocalization()
const voice = useVoiceInputStore()

/** While an application's dictation has the microphone; a transcription that only runs on needs no notice. */
const shown = computed(() => voice.recordingSource === 'application-chat' && (voice.isStarting || voice.isRecording))
watch(shown, (value) => emit('shownChange', value), { immediate: true })

const cancel = (): void => { void voice.cancelOperationForSource('application-chat') }
</script>
