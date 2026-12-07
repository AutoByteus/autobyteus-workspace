<template>
  <!-- autobyteus-732, founder round 4: in Full screen the application is the whole window; AutoByteus is
       one floating button in the top-right corner (the product's earlier host-controls button, same look and place). It
       opens a menu: Exit full screen, Back to AutoByteus, the application's agent activity and the usual actions. -->
  <div class="pointer-events-none absolute right-5 top-5 z-20 md:right-6 md:top-6" data-testid="application-full-screen-control">
    <button
      ref="trigger"
      type="button"
      data-testid="application-full-screen-trigger"
      class="pointer-events-auto relative inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-md shadow-slate-900/10 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 focus-visible:ring-offset-2"
      :class="menuOpen ? 'border-slate-300 bg-slate-50 text-slate-900' : ''"
      :title="t('applications.fullMode.controlsTitle', { name: application.name })"
      :aria-label="t('applications.fullMode.controlsTitle', { name: application.name })"
      aria-haspopup="menu"
      :aria-expanded="menuOpen"
      @click="menuOpen = !menuOpen"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">
        <path d="M4 7h4" /><path d="M14 7h6" /><circle cx="11" cy="7" r="2" />
        <path d="M4 12h9" /><path d="M19 12h1" /><circle cx="16" cy="12" r="2" />
        <path d="M4 17h2" /><path d="M12 17h8" /><circle cx="9" cy="17" r="2" />
      </svg>
      <!-- Agents working: a small green dot on the button, so the state shows without opening it. -->
      <span
        v-if="workingCount"
        class="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white"
        aria-hidden="true"
      ></span>
    </button>

    <div
      v-if="menuOpen"
      ref="menuRef"
      role="menu"
      data-testid="application-full-screen-menu"
      class="pointer-events-auto absolute right-0 top-14 w-64 rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
      @keydown.esc.stop="close(true)"
      @keydown.down.prevent="moveFocus(1)"
      @keydown.up.prevent="moveFocus(-1)"
    >
      <div class="flex items-center gap-2 px-3 pb-2 pt-2.5">
        <ApplicationIconTile :application="application" size="bar" />
        <span class="min-w-0 truncate text-sm font-semibold text-slate-900">{{ application.name }}</span>
      </div>
      <button
        v-if="workingCount"
        type="button"
        role="menuitem"
        :class="itemClasses"
        @click="choose('activity')"
      >
        <span class="flex h-4 w-4 items-center justify-center" aria-hidden="true"><span class="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none"></span></span>
        {{ workingLabel }}
      </button>
      <div class="my-1 h-px bg-slate-100" role="separator"></div>
      <button type="button" role="menuitem" data-testid="application-full-screen-exit" :class="itemClasses" @click="choose('exitFullScreen')">
        <Icon icon="heroicons:arrows-pointing-in" class="h-4 w-4 text-slate-400" aria-hidden="true" />
        {{ t('applications.fullMode.exitFullScreen') }}
      </button>
      <button type="button" role="menuitem" data-testid="application-full-screen-back" :class="itemClasses" @click="choose('back')">
        <Icon icon="heroicons:arrow-left" class="h-4 w-4 text-slate-400" aria-hidden="true" />
        {{ t('applications.fullMode.backToAutoByteus') }}
      </button>
      <div class="my-1 h-px bg-slate-100" role="separator"></div>
      <button v-if="!workingCount" type="button" role="menuitem" :class="itemClasses" @click="choose('activity')">
        <Icon icon="heroicons:queue-list" class="h-4 w-4 text-slate-400" aria-hidden="true" />
        {{ t('applications.agentActivity.title') }}
      </button>
      <button type="button" role="menuitem" :class="itemClasses" @click="choose('configure')">
        <Icon icon="heroicons:adjustments-horizontal" class="h-4 w-4 text-slate-400" aria-hidden="true" />
        {{ t('applications.fullMode.configure') }}
      </button>
      <button type="button" role="menuitem" :class="itemClasses" @click="choose('reload')">
        <Icon icon="heroicons:arrow-path" class="h-4 w-4 text-slate-400" aria-hidden="true" />
        {{ t('applications.fullMode.reloadPage') }}
      </button>
      <div class="my-1 h-px bg-slate-100" role="separator"></div>
      <button
        type="button"
        role="menuitem"
        data-testid="application-full-screen-stop"
        class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-50 focus:bg-red-50 focus:outline-none"
        @click="choose('stop')"
      >
        <Icon icon="heroicons:stop-circle" class="h-4 w-4" aria-hidden="true" />
        {{ t('applications.fullMode.stopApplication') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue'
import { useLocalization } from '~/composables/useLocalization'
import type { ApplicationCatalogEntry } from '~/stores/applicationStore'

type Action = 'activity' | 'exitFullScreen' | 'back' | 'configure' | 'reload' | 'stop'
const props = defineProps<{ application: ApplicationCatalogEntry; workingCount: number }>()
const emit = defineEmits<{ (e: 'action', action: Action): void }>()

const { t } = useLocalization()
const workingLabel = computed(() => (props.workingCount === 1
  ? t('applications.agentActivity.workingOne')
  : t('applications.agentActivity.workingMany', { count: props.workingCount })))

const menuOpen = ref(false)
const menuRef = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const itemClasses = 'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-100 focus:bg-slate-100 focus:outline-none'

const items = (): HTMLElement[] => Array.from(menuRef.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
const moveFocus = (step: number): void => {
  const list = items()
  const index = list.indexOf(document.activeElement as HTMLElement)
  list[(index + step + list.length) % list.length]?.focus()
}
const close = (restoreFocus = false): void => {
  menuOpen.value = false
  if (restoreFocus) trigger.value?.focus()
}
const choose = (action: Action): void => {
  close()
  emit('action', action)
}

const onDocumentPointer = (event: PointerEvent): void => {
  const target = event.target as Node
  if (!menuRef.value?.contains(target) && !trigger.value?.contains(target)) close()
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
