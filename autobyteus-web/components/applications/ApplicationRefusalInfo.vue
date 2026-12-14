<template>
  <button
    ref="whyTrigger"
    type="button"
    data-testid="application-unavailable-why"
    class="relative z-10 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    :class="whyOpen ? 'bg-slate-200 text-slate-700' : ''"
    :aria-label="$t('applicationsPage.unavailable.why')"
    :aria-expanded="whyOpen"
    :aria-controls="whyOpen ? whyId : undefined"
    :aria-describedby="whyOpen ? whyId : undefined"
    @click.stop="togglePinned"
    @mouseenter="hoverOn"
    @mouseleave="hoverOff"
    @focus="onFocus"
    @blur="focused = false"
    @keydown.esc.stop.prevent="closeWhy"
  >
    <Icon icon="heroicons:information-circle" class="h-4 w-4" aria-hidden="true" />
  </button>
  <Teleport to="body">
    <div
      v-if="whyOpen"
      :id="whyId"
      ref="whyPopover"
      role="tooltip"
      data-testid="application-unavailable-why-popover"
      class="fixed z-[70] max-h-[calc(100vh-1rem)] w-64 overflow-y-auto rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left shadow-lg"
      :style="whyStyle"
      @mouseenter="hoverOn"
      @mouseleave="hoverOff"
    >
      <p v-for="sentence in sentences" :key="sentence" class="text-sm leading-5 text-slate-700">{{ sentence }}</p>
      <!-- owner windows only: the node's message (the former Details) -->
      <p v-if="detail" lang="en" class="mt-2 break-words border-t border-slate-100 pt-2 font-mono text-xs leading-5 text-slate-500" data-testid="application-unavailable-why-detail">{{ detail }}</p>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'

defineProps<{ sentences: string[]; detail: string | null }>()
const { t: $t } = useLocalization()
const whyId = useId()
const whyTrigger = ref<HTMLButtonElement | null>(null)
const whyPopover = ref<HTMLDivElement | null>(null)
const whyStyle = ref<Record<string, string>>({})
const pinned = ref(false)
const hovered = ref(false)
const focused = ref(false)
const whyOpen = computed(() => pinned.value || hovered.value || focused.value)
let hoverTimer: number | undefined

const hoverOn = () => { window.clearTimeout(hoverTimer); hovered.value = true }
// Allow the pointer to cross the gap between the icon and the teleported message.
const hoverOff = () => { hoverTimer = window.setTimeout(() => { hovered.value = false }, 120) }
const onFocus = () => { focused.value = Boolean(whyTrigger.value?.matches(':focus-visible')) }
const closeWhy = () => {
  pinned.value = false
  hovered.value = false
  focused.value = false
}
const togglePinned = () => {
  if (pinned.value) closeWhy()
  else pinned.value = true
}
const onOutside = (event: Event) => {
  const target = event.target
  if (!(target instanceof Node)) return closeWhy()
  if (!whyPopover.value?.contains(target) && !whyTrigger.value?.contains(target)) closeWhy()
}
const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') closeWhy() }

watch(whyOpen, (open, _, cleanup) => {
  if (!open || !whyTrigger.value || !whyPopover.value) return
  const box = whyTrigger.value.getBoundingClientRect()
  const { offsetWidth, offsetHeight } = whyPopover.value
  const left = Math.max(8, Math.min(box.left - 12, window.innerWidth - offsetWidth - 8))
  const below = box.bottom + 6
  const top = below + offsetHeight <= window.innerHeight - 8 ? below : Math.max(8, box.top - offsetHeight - 6)
  whyStyle.value = { left: `${Math.round(left)}px`, top: `${Math.round(top)}px` }
  document.addEventListener('pointerdown', onOutside)
  document.addEventListener('keydown', onEscape)
  window.addEventListener('scroll', onOutside, true)
  window.addEventListener('resize', closeWhy)
  cleanup(() => {
    document.removeEventListener('pointerdown', onOutside)
    document.removeEventListener('keydown', onEscape)
    window.removeEventListener('scroll', onOutside, true)
    window.removeEventListener('resize', closeWhy)
  })
}, { flush: 'post' })
onBeforeUnmount(() => window.clearTimeout(hoverTimer))
</script>
