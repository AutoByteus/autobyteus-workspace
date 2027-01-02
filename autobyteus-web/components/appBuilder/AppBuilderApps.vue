<template>
  <!-- The tab Apps on the main page: his apps, each with one line on where it stands. A row is dragged to the message field or clicked, as
       in the Agent Builder's list (BuilderList.vue); Open at its end goes into the app. -->
  <section class="flex h-full flex-col bg-white pt-3" data-test="app-builder-apps">
    <div v-if="built.apps.length > MANY" class="shrink-0 px-5 pb-2 pt-1">
      <div class="flex h-9 items-center gap-2 rounded-lg border border-gray-300 bg-white px-2.5 focus-within:border-blue-400">
        <Icon icon="heroicons:magnifying-glass" class="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
        <input v-model="query" type="search" class="w-full min-w-0 border-0 bg-transparent px-0 py-0 text-sm leading-5 text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-0" :placeholder="t('agentBuilder.list.search')" :aria-label="t('agentBuilder.list.search')" data-test="app-builder-search">
      </div>
    </div>
    <div class="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
      <ul :aria-label="t('appBuilder.apps.title')">
        <li v-for="app in items" :key="app.id" class="group/app relative flex items-center rounded-lg transition-colors" :class="app.id === chosen ? 'bg-blue-50' : 'hover:bg-gray-100'" :data-test="`app-builder-app-${app.id}`">
          <button
            type="button"
            draggable="true"
            :aria-pressed="app.id === chosen ? 'true' : 'false'"
            :title="[app.name, lineOf(app)].filter(Boolean).join(' · ')"
            class="flex min-w-0 flex-1 cursor-grab items-center gap-2.5 rounded-lg py-2 pl-2 pr-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 active:cursor-grabbing"
            @click="choose(app)"
            @dragstart="onDragStart($event, app)"
            @dragend="onDragEnd"
          >
            <ApplicationIconTile :application="app" size="list" :class="app.refused ? 'opacity-50' : ''" />
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium leading-5" :class="app.id === chosen ? 'text-blue-800' : app.refused ? 'text-gray-500' : 'text-gray-900'">{{ app.name }}</span>
              <span v-if="lineOf(app)" class="flex min-w-0 items-center gap-1.5 text-xs leading-4" :class="app.state === 'building' ? 'text-gray-700' : 'text-gray-500'" data-test="app-builder-state">
                <StatusDot v-if="app.state === 'building'" :status="AgentStatus.Running" />
                <span class="truncate">{{ lineOf(app) }}</span>
              </span>
            </span>
          </button>
          <button v-if="!app.refused" type="button" class="mr-1.5 shrink-0 rounded-md px-2 py-1 text-sm font-medium text-blue-700 hover:bg-white hover:text-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :aria-label="t('appBuilder.apps.openApp', { name: app.name })" data-test="app-builder-open" @click="openApplication(app.id)">{{ t('appBuilder.apps.open') }}</button>
        </li>
      </ul>
      <p v-if="!items.length && query.trim()" class="px-2 py-3 text-sm text-gray-600" role="status">{{ t('agentBuilder.list.none') }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { Icon } from '@iconify/vue'
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue'
import StatusDot from '~/components/workspace/common/StatusDot.vue'
import { START_SURFACE_SIDE } from '~/composables/layout/useStartSurfaceTools'
import { useApplicationOpening } from '~/composables/useApplicationOpening'
import { useLocalization } from '~/composables/useLocalization'
import { useBuiltAppsStore, type BuiltApp } from '~/stores/builtAppsStore'
import { useAppBuilderStore } from '~/stores/appBuilderStore'
import { AgentStatus } from '~/types/agent/AgentStatus'

/** Up to here he sees them all at a glance, and a search would only stand in the way. */
const MANY = 8
const { t } = useLocalization()
const store = useAppBuilderStore()
const built = useBuiltAppsStore()
const side = inject(START_SURFACE_SIDE, null)
const { openApplication } = useApplicationOpening()
const chosen = computed(() => store.subject?.id ?? null)
const query = ref('')
const items = computed(() => { const wanted = built.apps.length > MANY ? query.value.trim().toLowerCase() : ''; return built.apps.filter((app) => !wanted || app.name.toLowerCase().includes(wanted)) })
const lineOf = (app: BuiltApp) => (app.state ? t(`appBuilder.state.${app.state}`, { task: app.task ?? '' }) : '')
/** Over the page (narrow window) the list has done its work and makes way for the field. */
const choose = (app: BuiltApp) => { side?.closeDrawer(); store.put(app) }
const onDragEnd = () => { store.carrying = false; store.dragged = null }
/** What hangs on the pointer is the app as a small card, not the whole row. */
const onDragStart = (event: DragEvent, app: BuiltApp) => {
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'copy'
  event.dataTransfer.setData('text/plain', app.name)
  const row = event.currentTarget as HTMLElement
  const card = document.createElement('div')
  card.className = 'fixed left-0 top-0 -translate-y-[200%] flex items-center gap-2.5 rounded-lg border border-gray-300 bg-white py-1.5 pl-2 pr-4 text-sm font-medium text-gray-900 shadow-lg'
  card.append(row.firstElementChild!.cloneNode(true), app.name)
  document.body.append(card)
  event.dataTransfer.setDragImage(card, 18, 22)
  // Only after the browser took its picture of the card, else the drag ends at once.
  setTimeout(() => { card.remove(); if (store.dragged) store.carrying = true }, 0)
  store.dragged = app
}
</script>
