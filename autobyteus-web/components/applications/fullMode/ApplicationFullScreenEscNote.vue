<template>
  <!-- autobyteus-749 (VIS-020): the desktop window shows no "Press Esc to exit full screen" note of its own (a browser
       does), so AutoByteus shows the same note for 3 s each time Full screen starts. It is the only AutoByteus element in
       Full screen, takes no clicks, and is announced (role="status"). Not shown in a browser. -->
  <Transition
    enter-active-class="transition-opacity duration-200 motion-reduce:transition-none"
    leave-active-class="transition-opacity duration-300 motion-reduce:transition-none"
    enter-from-class="opacity-0"
    leave-to-class="opacity-0"
  >
    <div
      v-if="shown"
      data-testid="application-full-screen-esc-note"
      role="status"
      class="pointer-events-none absolute left-1/2 top-6 z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-gray-900/85 px-4 py-2 text-sm text-white shadow-lg"
    >
      {{ t('applications.fullMode.escNoteBefore') }}<kbd class="mx-1.5 rounded border border-white/40 px-1.5 py-px font-sans text-xs font-medium">Esc</kbd>{{ t('applications.fullMode.escNoteAfter') }}
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useLocalization } from '~/composables/useLocalization'

/** `active`: Full screen is on for the shown application. */
const props = defineProps<{ active: boolean }>()

const ESC_NOTE_MS = 3_000

const { t } = useLocalization()
const isDesktopApp = typeof window !== 'undefined' && Boolean(window.electronAPI)
const shown = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

watch(() => props.active, (active) => {
  clearTimeout(timer)
  shown.value = active && isDesktopApp
  if (shown.value) timer = setTimeout(() => { shown.value = false }, ESC_NOTE_MS)
}, { immediate: true })
onBeforeUnmount(() => clearTimeout(timer))
</script>
