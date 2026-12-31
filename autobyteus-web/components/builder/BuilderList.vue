<template>
  <!-- The tab Builder on the main page: everything he can evaluate or improve (autobyteus-927), agents and teams apart. A row is dragged to the
       message field or clicked; both do the same. The one in the field is marked, another one takes its place. -->
  <section class="flex h-full flex-col bg-white pt-4" data-test="builder-list">
    <div class="flex shrink-0 items-center gap-2 px-5 pb-2">
      <!-- The app's switch between two lists (VaultChoiceTabs.vue). -->
      <div class="inline-flex h-9 shrink-0 gap-0.5 rounded-lg bg-gray-100 p-0.5" role="tablist" :aria-label="t('agentBuilder.list.title')" @keydown.left.prevent="step" @keydown.right.prevent="step">
        <button
          v-for="tab in tabs"
          :id="`builder-tab-${tab.name}`"
          :key="tab.name"
          type="button"
          role="tab"
          :aria-selected="tab.name === shown ? 'true' : 'false'"
          aria-controls="builder-list-panel"
          :tabindex="tab.name === shown ? 0 : -1"
          class="whitespace-nowrap rounded-md px-2.5 text-sm font-medium leading-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          :class="tab.name === shown ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'"
          :data-test="`builder-tab-${tab.name}`"
          @click="shown = tab.name"
        >{{ tab.label }}</button>
      </div>
      <div class="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-gray-300 bg-white px-2.5 focus-within:border-blue-400">
        <Icon icon="heroicons:magnifying-glass" class="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
        <input v-model="query" type="search" class="w-full min-w-0 border-0 bg-transparent px-0 py-0 text-sm leading-5 text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-0" :placeholder="t('agentBuilder.list.search')" :aria-label="t('agentBuilder.list.search')" data-test="builder-list-search">
      </div>
    </div>
    <div id="builder-list-panel" ref="panelRef" class="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-1" role="tabpanel" :aria-labelledby="`builder-tab-${shown}`" @scroll.passive="tip = null">
      <ul>
        <li v-for="subject in items" :key="`${subject.kind}:${subject.id}`">
          <button
            type="button"
            draggable="true"
            :aria-pressed="isChosen(subject) ? 'true' : 'false'"
            class="flex w-full cursor-grab items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 active:cursor-grabbing"
            :class="isChosen(subject) ? 'bg-blue-50' : 'hover:bg-gray-100'"
            :data-test="`builder-subject-${subject.id}`"
            @mouseenter="showTip($event, subject)"
            @mouseleave="hideTip"
            @focus="showTip($event, subject)"
            @blur="hideTip"
            @click="hideTip(); choose(subject)"
            @dragstart="onDragStart($event, subject)"
            @dragend="onDragEnd"
          >
            <BuilderAvatar :target="subject" size="header" />
            <span class="min-w-0 flex-1">
              <span data-cut class="block truncate text-sm font-medium leading-5" :class="isChosen(subject) ? 'text-blue-800' : 'text-gray-900'">{{ subject.name }}</span>
              <span v-if="subject.description" data-cut class="block truncate text-xs leading-4 text-gray-500">{{ subject.description }}</span>
            </span>
          </button>
        </li>
      </ul>
      <div v-if="!items.length && query.trim()" class="px-2 py-3 text-sm text-gray-600" role="status">
        <p v-if="!found(other).length">{{ t('agentBuilder.list.none') }}</p>
        <button v-if="found(other).length" type="button" class="rounded font-medium text-blue-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-test="builder-list-other" @click="shown = other">{{ t('agentBuilder.list.other', { count: found(other).length, tab: label(other) }) }}</button>
      </div>
    </div>
    <!-- The whole text of a row that is cut off, beside the list, so that it hides no other name. -->
    <Teleport to="body">
      <div v-if="tip" class="pointer-events-none fixed z-[70] max-w-[18rem] -translate-y-1/2 rounded-md bg-gray-900 px-3 py-2 text-xs leading-[1.125rem] text-white shadow-lg" :style="{ top: `${tip.top}px`, right: `${tip.right}px` }" role="tooltip" data-test="builder-tip">
        <p class="font-medium">{{ tip.subject.name }}</p>
        <p class="text-gray-200">{{ tip.subject.description }}</p>
      </div>
    </Teleport>
  </section>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import BuilderAvatar from './BuilderAvatar.vue'
import { START_SURFACE_SIDE } from '~/composables/layout/useStartSurfaceTools'
import { useLocalization } from '~/composables/useLocalization'
import { useAgentBuilderStore } from '~/stores/agentBuilderStore'
import type { BuilderSubject } from '~/utils/builder/builderOrder'

const { t } = useLocalization()
const store = useAgentBuilderStore()
const side = inject(START_SURFACE_SIDE, null)
const isChosen = (subject: BuilderSubject) => subject.id === store.subject?.id && subject.kind === store.subject?.kind
/** Over the page (narrow window) the list has done its work and makes way for the field. */
const choose = (subject: BuilderSubject) => { side?.closeDrawer(); store.put(subject) }
type Kind = BuilderSubject['kind']
/** The list he used last. */
const LIST_KEY = 'autobyteus.agentBuilder.list'
const shown = ref<Kind>((() => { try { return localStorage.getItem(LIST_KEY) === 'team' ? 'team' as const : 'agent' as const } catch { return 'agent' as const } })())
watch(shown, (kind) => { try { localStorage.setItem(LIST_KEY, kind) } catch { /* not kept */ } })
const query = ref('')
const other = computed<Kind>(() => (shown.value === 'agent' ? 'team' : 'agent'))
const panelRef = ref<HTMLElement | null>(null)
const label = (kind: Kind) => t(kind === 'team' ? 'agentBuilder.list.teams' : 'agentBuilder.list.agents')
const found = (kind: Kind) => {
  const wanted = query.value.trim().toLowerCase()
  return store.subjects.filter((entry) => entry.kind === kind && (!wanted || `${entry.name} ${entry.description ?? ''}`.toLowerCase().includes(wanted)))
}
const tabs = computed<{ name: Kind; label: string }[]>(() => [{ name: 'agent', label: label('agent') }, { name: 'team', label: label('team') }])
const items = computed(() => found(shown.value))
const step = () => { shown.value = other.value; document.getElementById(`builder-tab-${shown.value}`)?.focus() }
watch(() => [shown.value, query.value], () => { hideTip(); panelRef.value?.scrollTo({ top: 0 }) })
const onDragEnd = () => { store.carrying = false; store.dragged = null }

const tip = ref<{ subject: BuilderSubject; top: number; right: number } | null>(null)
let wait: ReturnType<typeof setTimeout> | undefined
const hideTip = () => { clearTimeout(wait); tip.value = null }
const showTip = (event: Event, subject: BuilderSubject) => {
  hideTip()
  const row = event.currentTarget as HTMLElement
  wait = setTimeout(() => {
    if (!row.isConnected || ![...row.querySelectorAll<HTMLElement>('[data-cut]')].some((text) => text.scrollWidth > text.clientWidth)) return
    const box = row.getBoundingClientRect()
    tip.value = { subject, top: box.top + box.height / 2, right: window.innerWidth - box.left + 14 }
  }, 350)
}
onBeforeUnmount(hideTip)
/** What hangs on the pointer is the agent as a small card, not the whole row. */
const onDragStart = (event: DragEvent, subject: BuilderSubject) => {
  hideTip()
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'copy'
  event.dataTransfer.setData('text/plain', subject.name)
  const row = event.currentTarget as HTMLElement
  const card = document.createElement('div')
  card.className = 'fixed left-0 top-0 -translate-y-[200%] flex items-center gap-2.5 rounded-lg border border-gray-300 bg-white py-1.5 pl-2 pr-4 text-sm font-medium text-gray-900 shadow-lg'
  card.append(row.firstElementChild!.cloneNode(true), subject.name)
  document.body.append(card)
  event.dataTransfer.setDragImage(card, 18, 22)
  // Only after the browser took its picture of the card, else the drag ends at once.
  setTimeout(() => { card.remove(); if (store.dragged) store.carrying = true }, 0)
  store.dragged = subject
}
</script>
