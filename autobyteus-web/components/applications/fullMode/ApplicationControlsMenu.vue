<template>
  <!-- autobyteus-749 (DS-001): AutoByteus's controls menu for the application on screen (it was 732's bar menu). One
       menu, two places: `row`, the ⋯ in the application's navigation row; `strip`, its strip tile, where the menu also
       names the application. The menu is placed in the body beside its trigger, so the navigation never clips it. -->
  <div class="relative shrink-0">
    <slot name="trigger" :open="menuOpen" :toggle="toggle" :set-ref="setTrigger" :aria="triggerAria">
      <button
        :ref="setTrigger"
        type="button"
        :data-testid="`application-controls-menu-button-${variant}`"
        data-full-screen-return
        class="inline-flex h-6 w-6 items-center justify-center rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        :class="menuOpen ? 'bg-gray-200 text-gray-800' : 'text-gray-500 hover:bg-gray-200 hover:text-gray-800'"
        v-bind="triggerAria"
        @click.stop="toggle"
      >
        <Icon icon="heroicons:ellipsis-horizontal" class="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
    </slot>

    <Teleport to="body">
      <div
        v-if="menuOpen && controls.items.value.length"
        ref="menuRef"
        role="menu"
        :aria-label="t('applications.fullMode.controlsTitle', { name: application.name })"
        :data-testid="`application-controls-menu-${variant}`"
        class="fixed z-[70] rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
        :class="variant === 'strip' ? 'w-60' : 'w-56'"
        :style="menuStyle"
        @keydown.esc.stop.prevent="close(true)"
        @keydown.down.prevent="moveFocus(1)"
        @keydown.up.prevent="moveFocus(-1)"
        @keydown.tab="close(false)"
      >
        <template v-if="variant === 'strip'">
          <div class="flex items-center gap-2 px-3 pb-2 pt-2">
            <ApplicationIconTile :application="application" size="bar" />
            <span class="min-w-0 truncate text-sm font-semibold text-gray-900">{{ application.name }}</span>
          </div>
          <div class="my-1 h-px bg-gray-100" role="separator"></div>
        </template>

        <!-- Only what the state allows (spec "Menu Items By State"); dividers follow the items shown. -->
        <template v-for="action in controls.items.value" :key="action">
          <div v-if="action === 'stop'" class="my-1 h-px bg-gray-100" role="separator"></div>
          <button
            type="button"
            role="menuitem"
            :data-testid="`application-controls-${action}`"
            :class="action === 'stop' ? stopClasses : itemClasses"
            @click="choose(action)"
          >
            <Icon :icon="ICONS[action]" class="h-4 w-4" :class="action === 'stop' ? '' : 'text-gray-400'" aria-hidden="true" />
            <span class="whitespace-nowrap">{{ t(LABELS[action]) }}</span>
            <span
              v-if="action === 'activity' && controls.workingCount.value"
              class="ml-auto shrink-0 whitespace-nowrap pl-3 text-xs font-medium text-emerald-700"
              data-testid="application-controls-working"
            >{{ t('applications.fullMode.workingShort', { count: controls.workingCount.value }) }}</span>
          </button>
          <div v-if="action === 'fullScreen'" class="my-1 h-px bg-gray-100" role="separator"></div>
        </template>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, toRef, watch, type ComponentPublicInstance } from 'vue'
import { Icon } from '@iconify/vue'
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue'
import { useApplicationControls, type ApplicationControlAction } from '~/composables/useApplicationControls'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import type { ApplicationCatalogEntry } from '~/stores/applicationStore'

const props = defineProps<{ application: ApplicationCatalogEntry; variant: 'row' | 'strip' }>()
const emit = defineEmits<{ (e: 'open-change', open: boolean): void }>()

const ICONS: Record<ApplicationControlAction, string> = {
  fullScreen: 'heroicons:arrows-pointing-out',
  activity: 'heroicons:queue-list',
  configure: 'heroicons:adjustments-horizontal',
  reload: 'heroicons:arrow-path',
  stop: 'heroicons:stop-circle',
}
const LABELS: Record<ApplicationControlAction, string> = {
  fullScreen: 'applications.fullMode.fullScreen',
  activity: 'applications.agentActivity.title',
  configure: 'applications.fullMode.configure',
  reload: 'applications.fullMode.reloadPage',
  stop: 'applications.fullMode.stopApplication',
}

const { t } = useLocalization()
const host = useApplicationHostStore()
const controls = useApplicationControls(toRef(() => props.application.id))

const menuOpen = ref(false)
const menuRef = ref<HTMLElement | null>(null)
const triggerEl = ref<HTMLElement | null>(null)
const setTrigger = (el: Element | ComponentPublicInstance | null): void => { triggerEl.value = el as HTMLElement | null }
const menuStyle = ref<Record<string, string>>({})
const itemClasses = 'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-100 focus:bg-gray-100 focus:outline-none'
const stopClasses = 'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-50 focus:bg-red-50 focus:outline-none'

const triggerAria = computed(() => ({
  title: t('applications.fullMode.controlsTitle', { name: props.application.name }),
  'aria-label': t('applications.fullMode.controlsTitle', { name: props.application.name }),
  'aria-haspopup': 'menu' as const,
  'aria-expanded': menuOpen.value,
}))

/** Below the ⋯, right edges aligned (row); to the right of the tile, tops aligned (strip). */
const place = (): void => {
  const rect = triggerEl.value?.getBoundingClientRect()
  if (!rect) return
  menuStyle.value = props.variant === 'strip'
    ? { left: `${rect.right + 8}px`, top: `${Math.max(8, rect.top)}px` }
    : { right: `${Math.max(8, window.innerWidth - rect.right)}px`, top: `${rect.bottom + 4}px` }
}

const items = (): HTMLElement[] => Array.from(menuRef.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
const moveFocus = (step: number): void => {
  const list = items()
  const index = list.indexOf(document.activeElement as HTMLElement)
  list[(index + step + list.length) % list.length]?.focus()
}
const close = (restoreFocus = false): void => {
  menuOpen.value = false
  if (restoreFocus) triggerEl.value?.focus()
}
const toggle = (): void => {
  if (!menuOpen.value) place()
  menuOpen.value = !menuOpen.value
}
const choose = (action: ApplicationControlAction): void => {
  close()
  controls.run(action)
}

const onDocumentPointer = (event: PointerEvent): void => {
  const target = event.target as Node
  if (!menuRef.value?.contains(target) && !triggerEl.value?.contains(target)) close()
}
const onWindowBlur = (): void => close()
const onResize = (): void => close()
const listen = (on: boolean): void => {
  const method = on ? 'addEventListener' : 'removeEventListener'
  document[method]('pointerdown', onDocumentPointer as EventListener)
  window[method]('resize', onResize)
  window[method]('blur', onWindowBlur)
}
watch(menuOpen, (open) => {
  emit('open-change', open)
  host.setControlsMenuOpen(open)
  listen(open)
  if (open) void nextTick(() => items()[0]?.focus())
})
// Nothing to offer (stopping): the menu closes.
watch(() => controls.items.value.length, (count) => { if (!count) close() })
onBeforeUnmount(() => {
  listen(false)
  if (menuOpen.value) host.setControlsMenuOpen(false)
})
defineExpose({ close })
</script>
