<template>
  <!-- autobyteus-732 (DEC-003, REQ-001): the AutoByteus bar above the application beside the navigation:
       one line, never over the application's page, no back button (the navigation is the way out). Full screen (founder
       round 4) has no bar; ApplicationFullScreenControl is its one button. -->
  <header
    data-testid="application-full-mode-bar"
    class="relative z-20 flex h-10 shrink-0 items-center gap-2 border-b border-gray-200 bg-white px-2"
  >

    <div class="flex min-w-0 flex-1 items-center gap-2 px-1">
      <ApplicationIconTile :application="application" size="bar" />
      <span data-testid="application-full-mode-name" class="truncate text-sm font-semibold text-gray-900">{{ application.name }}</span>
    </div>

    <!-- DEC-013: how much the application has working; opens Agent activity. -->
    <button
      v-if="workingCount"
      type="button"
      data-testid="application-full-mode-working"
      class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      :title="t('applications.agentActivity.title')"
      @click="emit('activity')"
    >
      <span class="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none" aria-hidden="true"></span>
      <span class="hidden sm:inline">{{ workingLabel }}</span>
      <span class="sm:hidden" :aria-label="workingLabel">{{ workingCount }}</span>
    </button>

    <button
      type="button"
      data-testid="application-full-screen-toggle"
      class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      :title="t('applications.fullMode.fullScreen')"
      :aria-label="t('applications.fullMode.fullScreen')"
      @click="emit('full-screen', true)"
    >
      <Icon icon="heroicons:arrows-pointing-out" class="h-[18px] w-[18px]" aria-hidden="true" />
    </button>

    <div class="relative shrink-0">
      <button
        ref="menuButton"
        type="button"
        data-testid="application-full-mode-menu-button"
        class="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        :class="menuOpen ? 'bg-gray-100 text-gray-800' : ''"
        :title="t('applications.fullMode.menu')"
        :aria-label="t('applications.fullMode.menuAria', { name: application.name })"
        aria-haspopup="menu"
        :aria-expanded="menuOpen"
        @click="toggleMenu"
      >
        <Icon icon="heroicons:ellipsis-horizontal" class="h-5 w-5" aria-hidden="true" />
      </button>

      <div
        v-if="menuOpen"
        ref="menuRef"
        role="menu"
        data-testid="application-full-mode-menu"
        class="absolute right-0 top-9 z-40 w-52 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
        @keydown.esc.stop="closeMenu(true)"
        @keydown.down.prevent="moveFocus(1)"
        @keydown.up.prevent="moveFocus(-1)"
      >
        <button type="button" role="menuitem" data-testid="application-full-mode-activity" :class="itemClasses" @click="choose('activity')">
          <Icon icon="heroicons:queue-list" class="h-4 w-4 text-gray-400" aria-hidden="true" />
          {{ t('applications.agentActivity.title') }}
        </button>
        <button type="button" role="menuitem" :class="itemClasses" @click="choose('configure')">
          <Icon icon="heroicons:adjustments-horizontal" class="h-4 w-4 text-gray-400" aria-hidden="true" />
          {{ t('applications.fullMode.configure') }}
        </button>
        <button type="button" role="menuitem" :class="itemClasses" @click="choose('reload')">
          <Icon icon="heroicons:arrow-path" class="h-4 w-4 text-gray-400" aria-hidden="true" />
          {{ t('applications.fullMode.reloadPage') }}
        </button>
        <div class="my-1 h-px bg-gray-100" role="separator"></div>
        <button
          type="button"
          role="menuitem"
          data-testid="application-full-mode-stop"
          class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-50 focus:bg-red-50 focus:outline-none"
          @click="choose('stop')"
        >
          <Icon icon="heroicons:stop-circle" class="h-4 w-4" aria-hidden="true" />
          {{ t('applications.fullMode.stopApplication') }}
        </button>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue'
import { useLocalization } from '~/composables/useLocalization'
import type { ApplicationCatalogEntry } from '~/stores/applicationStore'

const props = defineProps<{ application: ApplicationCatalogEntry; workingCount: number }>()
const emit = defineEmits<{
  (e: 'full-screen', on: boolean): void
  (e: 'configure'): void
  (e: 'activity'): void
  (e: 'reload'): void
  (e: 'stop'): void
}>()

const { t } = useLocalization()
const workingLabel = computed(() => (props.workingCount === 1
  ? t('applications.agentActivity.workingOne')
  : t('applications.agentActivity.workingMany', { count: props.workingCount })))
const menuOpen = ref(false)
const menuRef = ref<HTMLElement | null>(null)
const menuButton = ref<HTMLButtonElement | null>(null)
const itemClasses = 'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-100 focus:bg-gray-100 focus:outline-none'

const items = (): HTMLElement[] => Array.from(menuRef.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
const moveFocus = (step: number): void => {
  const list = items()
  const index = list.indexOf(document.activeElement as HTMLElement)
  list[(index + step + list.length) % list.length]?.focus()
}
const closeMenu = (restoreFocus = false): void => {
  menuOpen.value = false
  if (restoreFocus) menuButton.value?.focus()
}
const toggleMenu = (): void => { menuOpen.value = !menuOpen.value }
const choose = (action: 'activity' | 'configure' | 'reload' | 'stop'): void => {
  closeMenu()
  if (action === 'activity') emit('activity')
  else if (action === 'configure') emit('configure')
  else if (action === 'reload') emit('reload')
  else emit('stop')
}

const onDocumentPointer = (event: PointerEvent): void => {
  const target = event.target as Node
  if (!menuRef.value?.contains(target) && !menuButton.value?.contains(target)) closeMenu()
}
watch(menuOpen, (open) => {
  if (open) {
    document.addEventListener('pointerdown', onDocumentPointer)
    void nextTick(() => items()[0]?.focus())
  } else {
    document.removeEventListener('pointerdown', onDocumentPointer)
  }
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDocumentPointer))
</script>
