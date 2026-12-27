<template>
  <div ref="rootRef" class="relative min-w-0 max-w-[20rem]">
    <!-- CR-005: this wrapper carries the 20rem cap and shrinks in a flex row (min-w-0); the trigger is
         bounded by it at every width, so a long model name truncates instead of overlapping its neighbours. -->
    <button
      ref="triggerRef"
      type="button"
      data-test="chat-model-trigger"
      class="inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-1 text-[0.8125rem] leading-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
      :class="['hover:bg-gray-100', popover.open.value ? 'bg-gray-100' : '']"
      :aria-expanded="popover.open.value ? 'true' : 'false'"
      aria-haspopup="menu"
      :aria-label="runtimeKind ? $t('chat.model.triggerAria', { model: modelLabel, runtime: runtimeLabel }) : $t('chat.model.chooseModel')"
      :title="popover.open.value || !runtimeKind ? undefined : `${modelLabel} · ${runtimeLabel}`"
      @click="onToggle"
    >
      <span class="truncate whitespace-nowrap font-medium" :class="modelLabel ? 'text-gray-800' : 'text-amber-700'">{{ modelLabel || $t('chat.model.chooseModel') }}</span>
      <span class="truncate whitespace-nowrap text-gray-400 max-sm:hidden">{{ runtimeLabel }}</span>
      <Icon icon="heroicons:chevron-down" class="h-3.5 w-3.5 flex-shrink-0 text-gray-400" aria-hidden="true" />
    </button>

    <div v-if="popover.open.value && popover.narrow.value" class="fixed inset-0 z-40 bg-black/20" aria-hidden="true"></div>

    <div
      v-if="popover.open.value"
      ref="menuRef"
      role="menu"
      :aria-label="$t('chat.model.menuAria')"
      data-test="chat-model-menu"
      class="z-50 flex flex-col rounded-lg border border-gray-200 bg-white text-left shadow-lg"
      :class="popover.narrow.value
        ? 'fixed inset-x-2 bottom-2 max-h-[80vh]'
        : [align === 'left' ? 'absolute left-0' : 'absolute right-0', 'w-[19rem] max-w-[calc(100vw-1rem)]', popover.placement.value === 'above' ? 'bottom-full mb-1.5' : 'top-full mt-1.5']"
      :style="popover.narrow.value ? undefined : { maxHeight: `${popover.maxHeight.value}px`, ...inBoundary.style.value }"
      @keydown="onMenuKeydown"
    >
      <!-- A saved run keeps its runtime: search, the runtime as a locked label, and that runtime's models. -->
      <template v-if="runtimeLocked">
        <div class="flex items-center gap-2 border-b border-gray-100 px-3 py-2">
          <Icon icon="heroicons:magnifying-glass" class="h-3.5 w-3.5 flex-shrink-0 text-gray-400" aria-hidden="true" />
          <input
            ref="searchRef"
            v-model="query"
            data-test="chat-model-search"
            type="text"
            class="w-full border-0 bg-transparent p-0 text-[0.8125rem] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-0"
            :placeholder="$t('chat.model.search')"
            :aria-label="$t('chat.model.search')"
            @keydown.down.prevent="focusRow(0)"
          >
        </div>
        <div class="max-h-[22rem] min-h-0 overflow-y-auto p-1">
          <p
            class="flex items-center gap-1 px-2 pb-0.5 pt-1.5 text-[0.6875rem] font-medium text-gray-400"
            :title="$t('runSettings.model.lockedRuntimeTooltip')"
            data-test="chat-model-locked-runtime"
          >
            {{ runtimeLabel }}<Icon icon="heroicons:lock-closed" class="h-3 w-3" :aria-label="$t('runSettings.model.lockedRuntimeTooltip')" />
          </p>
          <template v-if="query.trim()">
            <p v-if="!lockedSearchResults.length" class="px-2 py-3 text-center text-[0.8125rem] text-gray-500" data-test="chat-model-search-empty">{{ $t('chat.model.noMatch', { query: query.trim() }) }}</p>
            <button
              v-for="model in lockedSearchResults"
              :key="`${model.runtimeKind}:${model.llmModelIdentifier}`"
              type="button"
              role="menuitemradio"
              data-row
              :aria-checked="isCurrent(model) ? 'true' : 'false'"
              :data-test="`chat-model-search-option-${model.llmModelIdentifier}`"
              :title="optionFullText(model)"
              :aria-label="optionFullText(model)"
              class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[0.8125rem] hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
              @click="choose(model)"
            >
              <ChatModelOptionLabel :option="model" />
              <span class="flex h-4 w-4 flex-shrink-0 items-center justify-center">
                <Icon v-if="isCurrent(model)" icon="heroicons:check" class="h-4 w-4 text-blue-600" aria-hidden="true" />
              </span>
            </button>
          </template>
          <ChatModelList
            v-else
            :runtime-kind="runtimeKind"
            :state="lockedState"
            :groups="lockedGroups"
            :current-model-identifier="llmModelIdentifier"
            :refreshing="lockedRefreshing"
            :refresh-failed="lockedRefreshFailed"
            @choose="choose"
            @retry="catalog.ensureCatalog(runtimeKind)"
            @refresh="refreshLockedModels"
          />
        </div>
      </template>
      <template v-else>
      <button
        v-if="drilledRuntime"
        type="button"
        data-row
        data-test="chat-model-drill-back"
        class="flex items-center gap-1.5 rounded-t-lg border-b border-gray-100 px-3 py-2 text-left text-[0.8125rem] font-medium text-gray-700 hover:bg-gray-50 focus:bg-gray-100 focus:outline-none"
        @click="closeSubmenu(true)"
      >
        <Icon icon="heroicons:chevron-left" class="h-3.5 w-3.5 text-gray-400" aria-hidden="true" /> {{ runtimeLabelFor(drilledRuntime) }}
      </button>

      <div v-else class="flex items-center gap-2 border-b border-gray-100 px-3 py-2">
        <Icon icon="heroicons:magnifying-glass" class="h-3.5 w-3.5 flex-shrink-0 text-gray-400" aria-hidden="true" />
        <input
          ref="searchRef"
          v-model="query"
          data-test="chat-model-search"
          type="text"
          class="w-full border-0 bg-transparent p-0 text-[0.8125rem] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-0"
          :placeholder="$t('chat.model.search')"
          :aria-label="$t('chat.model.search')"
          @keydown.down.prevent="focusRow(0)"
        >
      </div>

      <!-- The list scrolls in every form. The side submenu sits outside it, and the menu root has no overflow, so neither clips it. -->
      <div class="min-h-0 overflow-y-auto p-1" :class="query.trim() || drilledRuntime ? 'max-h-[22rem]' : ''" @scroll="onListScroll">
        <!-- Drill-in: one runtime's models -->
        <ChatModelList
          v-if="drilledRuntime"
          :runtime-kind="drilledRuntime"
          :state="catalog.catalogState(drilledRuntime)"
          :groups="catalog.modelGroups(drilledRuntime)"
          :current-model-identifier="drilledRuntime === runtimeKind ? llmModelIdentifier : null"
          :refreshing="catalog.catalogRefreshing(drilledRuntime)"
          :refresh-failed="catalog.catalogRefreshFailed(drilledRuntime)"
          @choose="choose"
          @retry="catalog.ensureCatalog(drilledRuntime)"
          @refresh="catalog.refreshModelList(drilledRuntime)"
        />

        <!-- Search -->
        <template v-else-if="query.trim()">
          <p v-if="!searchResults.length && !searchLoading" class="px-2 py-3 text-center text-[0.8125rem] text-gray-500" data-test="chat-model-search-empty">{{ $t('chat.model.noMatch', { query: query.trim() }) }}</p>
          <button
            v-for="model in searchResults"
            :key="`${model.runtimeKind}:${model.llmModelIdentifier}`"
            type="button"
            role="menuitemradio"
            data-row
            :aria-checked="isCurrent(model) ? 'true' : 'false'"
            :data-test="`chat-model-search-option-${model.llmModelIdentifier}`"
            :title="optionFullText(model)"
            :aria-label="optionFullText(model)"
            class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[0.8125rem] hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
            @click="choose(model)"
          >
            <ChatModelOptionLabel :option="model" />
            <span class="flex-shrink-0 whitespace-nowrap text-xs text-gray-400">{{ runtimeLabelFor(model.runtimeKind) }}</span>
            <span class="flex h-4 w-4 flex-shrink-0 items-center justify-center">
              <Icon v-if="isCurrent(model)" icon="heroicons:check" class="h-4 w-4 text-blue-600" aria-hidden="true" />
            </span>
          </button>
          <p v-if="searchLoading" class="flex items-center gap-2 px-2 py-1.5 text-xs text-gray-400">
            <span class="h-3 w-3 animate-spin rounded-full border-2 border-gray-200 border-t-gray-400 motion-reduce:animate-none" aria-hidden="true"></span>
            {{ $t('chat.model.searchingAll') }}
          </p>
        </template>

        <!-- Browse runtimes -->
        <template v-else>
          <!-- autobyteus-83: the suggested model first (the one picked when the failed-turn picker opened). -->
          <template v-if="suggested">
            <p class="px-2 pb-0.5 pt-1.5 text-[0.6875rem] font-medium text-gray-400">{{ $t('turnFailure.picker.suggested') }}</p>
            <button
              type="button"
              role="menuitemradio"
              data-row
              :aria-checked="isCurrent(suggested) ? 'true' : 'false'"
              data-test="chat-model-suggested"
              :title="optionFullText(suggested)"
              :aria-label="`${$t('turnFailure.picker.suggested')}: ${optionFullText(suggested)}`"
              class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[0.8125rem] hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
              @click="choose(suggested)"
            >
              <ChatModelOptionLabel :option="suggested" />
              <span class="flex-shrink-0 whitespace-nowrap text-xs text-gray-400">{{ runtimeLabelFor(suggested.runtimeKind) }}</span>
              <span class="flex h-4 w-4 flex-shrink-0 items-center justify-center">
                <Icon v-if="isCurrent(suggested)" icon="heroicons:check" class="h-4 w-4 text-blue-600" aria-hidden="true" />
              </span>
            </button>
          </template>
          <p class="px-2 pb-0.5 pt-1.5 text-[0.6875rem] font-medium text-gray-400">{{ $t('chat.model.runtimes') }}</p>
          <div
            v-for="runtime in catalog.runtimes.value"
            :key="runtime.runtimeKind"
            @mouseenter="!drillIn && (runtime.enabled ? openSubmenu(runtime.runtimeKind, false) : closeSubmenu(false))"
          >
            <button
              type="button"
              role="menuitem"
              data-row
              aria-haspopup="menu"
              :aria-expanded="submenuRuntime === runtime.runtimeKind ? 'true' : 'false'"
              :aria-disabled="runtime.enabled ? undefined : 'true'"
              :data-runtime="runtime.runtimeKind"
              :data-test="`chat-runtime-${runtime.runtimeKind}`"
              class="flex w-full gap-2 rounded-md px-2 py-1.5 text-left text-[0.8125rem] focus:outline-none"
              :class="[
                runtime.enabled ? 'items-center text-gray-900 hover:bg-gray-100 focus:bg-gray-100' : 'cursor-default items-start text-gray-400',
                submenuRuntime === runtime.runtimeKind ? 'bg-gray-100' : '',
              ]"
              :title="runtime.enabled ? undefined : (runtime.reason || undefined)"
              @click="runtime.enabled && openSubmenu(runtime.runtimeKind, true)"
            >
              <span class="min-w-0 flex-1">
                <span class="block truncate">{{ runtime.label }}</span>
                <span v-if="!runtime.enabled && runtime.reason" class="line-clamp-2 whitespace-normal text-xs text-gray-400" data-test="chat-runtime-reason">{{ runtime.reason }}</span>
              </span>
              <span v-if="runtime.runtimeKind === runtimeKind" class="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-blue-600" :class="runtime.enabled ? '' : 'mt-[0.4375rem]'" :aria-label="$t('chat.model.currentRuntime')"></span>
              <template v-if="runtime.enabled">
                <span v-if="catalog.catalogState(runtime.runtimeKind) === 'ready'" class="flex-shrink-0 text-xs tabular-nums text-gray-400">{{ catalog.modelCount(runtime.runtimeKind) }}</span>
                <Icon icon="heroicons:chevron-right" class="h-3.5 w-3.5 flex-shrink-0 text-gray-400" aria-hidden="true" />
              </template>
              <span v-else class="mt-0.5 flex-shrink-0 text-xs text-gray-400" data-test="chat-runtime-unavailable">{{ $t('chat.model.unavailable') }}</span>
            </button>
          </div>
        </template>
      </div>

      <!-- Desktop side submenu: beside the menu, level with its runtime row. -->
      <div
        v-if="submenuRuntime && !drillIn && !query.trim()"
        :key="submenuRuntime"
        role="menu"
        :aria-label="$t('chat.model.runtimeModelsAria', { runtime: runtimeLabelFor(submenuRuntime) })"
        :data-submenu-runtime="submenuRuntime"
        class="absolute z-50 w-[17rem] rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
        :class="flyoutSide === 'left' ? 'right-full mr-0.5' : 'left-full ml-0.5'"
        :style="{ bottom: `${flyoutBottom}px` }"
        data-test="chat-model-submenu"
        @mouseenter="clearHoverTimer"
        @keydown.left.stop.prevent="closeSubmenu(true)"
      >
        <div class="overflow-y-auto" :style="{ maxHeight: `${flyoutListMaxHeight}px` }">
          <ChatModelList
            :runtime-kind="submenuRuntime"
            :state="catalog.catalogState(submenuRuntime)"
            :groups="catalog.modelGroups(submenuRuntime)"
            :current-model-identifier="submenuRuntime === runtimeKind ? llmModelIdentifier : null"
            :refreshing="catalog.catalogRefreshing(submenuRuntime)"
            :refresh-failed="catalog.catalogRefreshFailed(submenuRuntime)"
            @choose="choose"
            @retry="catalog.ensureCatalog(submenuRuntime)"
            @refresh="catalog.refreshModelList(submenuRuntime)"
          />
        </div>
      </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import ChatModelList from '~/components/chat/ChatModelList.vue'
import ChatModelOptionLabel from '~/components/chat/ChatModelOptionLabel.vue'
import { chatModelOptionFullText as optionFullText } from '~/components/chat/chatModelOptionText'
import { useAnchoredPopover } from '~/composables/popover/useAnchoredPopover'
import { injectLockedModelOptionsRefresh } from '~/composables/useLockedModelOptionsRefresh'
import { useMenuInBoundary } from '~/composables/popover/useMenuInBoundary'
import {
  matchesModelQuery,
  useChatModelCatalog,
  type ChatCatalogState,
  type ChatModelCatalog,
  type ChatModelGroup,
  type ChatModelOption,
} from '~/composables/chat/useChatModelCatalog'
import type { ChatModelSelection } from '~/stores/chatDraftStore'
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'

const props = withDefaults(defineProps<{
  runtimeKind: string
  llmModelIdentifier: string
  modelLabel: string
  /** Run-settings rows open menus where they fit and align them to the chip. */
  placement?: 'above' | 'auto'
  align?: 'left' | 'right'
  /** A saved run keeps its runtime: the menu lists only that runtime's models. */
  runtimeLocked?: boolean
  /** With `runtimeLocked`: the models this run may switch to (otherwise the runtime's catalog). */
  lockedModels?: readonly ChatModelOption[] | null
  lockedModelsState?: ChatCatalogState
  /** Open a runtime's models in place instead of a side flyout (used by the run settings card). */
  drillIn?: boolean
  /** autobyteus-83: another source of runtimes and models in place of the chat's own (the failed-turn picker lists what can run now). */
  catalog?: ChatModelCatalog | null
  /** autobyteus-83: a model listed first under "Suggested" (the failed-turn picker's suggestion). */
  suggested?: ChatModelOption | null
}>(), {
  placement: 'above',
  align: 'right',
  runtimeLocked: false,
  lockedModels: null,
  lockedModelsState: 'ready',
  drillIn: false,
  catalog: null,
  suggested: null,
})
const emit = defineEmits<{
  (event: 'select', value: ChatModelSelection): void
}>()

const SUBMENU_HOVER_INTENT_MS = 90
const FLYOUT_LIST_MAX_PX = 320
/** The side submenu is bottom-aligned with its runtime row and hangs this far below it. */
const FLYOUT_ROW_OVERHANG_PX = 5
const FLYOUT_VIEWPORT_MARGIN_PX = 12
/** The submenu's own vertical padding and border around its list. */
const FLYOUT_CHROME_PX = 10
const catalog = props.catalog ?? useChatModelCatalog()
const rootRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)
const popover = useAnchoredPopover(rootRef, triggerRef, 360, { placement: props.placement })
const inBoundary = useMenuInBoundary(menuRef, computed(() => popover.open.value), computed(() => !popover.narrow.value))
const query = ref('')
const submenuRuntime = ref<string | null>(null)
const flyoutSide = ref<'left' | 'right'>('right')
const flyoutListMaxHeight = ref(FLYOUT_LIST_MAX_PX)
/** The side submenu's `bottom`, measured from its runtime row when it opens. */
const flyoutBottom = ref(0)
// Drill in below 640px or when the caller requests it.
const drillIn = computed(() => popover.narrow.value || props.drillIn)
const drilledRuntime = computed(() => (drillIn.value ? submenuRuntime.value : null))

const lockedGroups = computed<ChatModelGroup[]>(() => {
  if (!props.lockedModels) return catalog.modelGroups(props.runtimeKind)
  const groups = new Map<string, ChatModelOption[]>()
  for (const model of props.lockedModels) groups.set(model.providerName, [...(groups.get(model.providerName) ?? []), model])
  return [...groups.entries()].map(([providerName, models]) => ({ providerName, models }))
})
const lockedState = computed<ChatCatalogState>(() => (props.lockedModels ? props.lockedModelsState : catalog.catalogState(props.runtimeKind)))
// A saved run's menu lists the options its editor read; the editor re-reads them. Without one the runtime's catalog is the list.
const lockedOptionsRefresh = injectLockedModelOptionsRefresh()
const optionsBacked = computed(() => props.runtimeLocked && props.lockedModels !== null && lockedOptionsRefresh !== null)
const lockedRefreshing = computed(() => optionsBacked.value ? lockedOptionsRefresh!.refreshing.value : catalog.catalogRefreshing(props.runtimeKind))
const lockedRefreshFailed = computed(() => optionsBacked.value ? lockedOptionsRefresh!.failed.value : catalog.catalogRefreshFailed(props.runtimeKind))
const refreshLockedModels = () => {
  if (optionsBacked.value) void lockedOptionsRefresh!.refresh()
  else catalog.refreshModelList(props.runtimeKind)
}
const lockedSearchResults = computed<ChatModelOption[]>(() => {
  const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return lockedGroups.value.flatMap((group) => group.models).filter((model) => matchesModelQuery(model, terms))
})

const runtimeLabelFor = (runtimeKind: string) => agentRuntimeName(runtimeKind)
/** No runtime chosen yet (e.g. the Model Router before it is set): no runtime name, only "Choose a model". */
const runtimeLabel = computed(() => (props.runtimeKind ? runtimeLabelFor(props.runtimeKind) : ''))
const isCurrent = (model: ChatModelOption) =>
  model.runtimeKind === props.runtimeKind && model.llmModelIdentifier === props.llmModelIdentifier

// A runtime's list is re-read once per opening of the menu: opening the chosen runtime's models in the same opening shows what
// that read gives (a Claude read starts the CLI, so it is not repeated for every hover or click).
const refreshedThisOpening = new Set<string>()
const refreshOnOpening = (runtimeKind: string) => {
  if (refreshedThisOpening.has(runtimeKind)) return
  refreshedThisOpening.add(runtimeKind)
  catalog.refreshCatalog(runtimeKind)
}

const onToggle = async () => {
  if (!popover.open.value) {
    query.value = ''
    submenuRuntime.value = null
    refreshedThisOpening.clear()
    void catalog.ensureAvailability()
    if (optionsBacked.value) void lockedOptionsRefresh!.refresh()
    else if (props.runtimeKind) refreshOnOpening(props.runtimeKind)
  }
  await popover.toggle()
  if (popover.open.value) {
    await nextTick()
    searchRef.value?.focus()
  }
}

let hoverTimer: ReturnType<typeof setTimeout> | null = null
const clearHoverTimer = () => {
  if (hoverTimer) clearTimeout(hoverTimer)
  hoverTimer = null
}
const openSubmenu = (runtimeKind: string, immediate: boolean) => {
  clearHoverTimer()
  const apply = async () => {
    const menu = menuRef.value
    if (menu) {
      const rect = menu.getBoundingClientRect()
      // A menu inside a scrolling panel flips before the panel edge.
      let boundaryRight = window.innerWidth
      for (let node = menu.parentElement; node; node = node.parentElement) {
        const style = getComputedStyle(node)
        if (style.overflowY !== 'visible' || style.overflowX !== 'visible') {
          boundaryRight = Math.min(boundaryRight, node.getBoundingClientRect().right)
          break
        }
      }
      flyoutSide.value = rect.right + 290 > boundaryRight ? 'left' : 'right'
      const row = menu.querySelector<HTMLElement>(`[data-runtime="${runtimeKind}"]`)
      // The submenu grows upward from its row, so its list is limited by the space above that row.
      const rowBottom = row?.getBoundingClientRect().bottom ?? rect.bottom
      const spaceAbove = rowBottom + FLYOUT_ROW_OVERHANG_PX - FLYOUT_VIEWPORT_MARGIN_PX - FLYOUT_CHROME_PX
      flyoutListMaxHeight.value = Math.max(0, Math.min(FLYOUT_LIST_MAX_PX, Math.floor(spaceAbove)))
      // An absolute box is placed from inside the menu's border.
      flyoutBottom.value = rect.bottom - menu.clientTop - rowBottom - FLYOUT_ROW_OVERHANG_PX
    }
    submenuRuntime.value = runtimeKind
    refreshOnOpening(runtimeKind)
    if (immediate) {
      await nextTick()
      focusFirstInSubmenu()
    }
  }
  if (immediate || submenuRuntime.value === null) void apply()
  else hoverTimer = setTimeout(apply, SUBMENU_HOVER_INTENT_MS)
}
const closeSubmenu = (refocus: boolean) => {
  clearHoverTimer()
  const previous = submenuRuntime.value
  submenuRuntime.value = null
  if (refocus && previous) {
    void nextTick(() => menuRef.value?.querySelector<HTMLElement>(`[data-runtime="${previous}"]`)?.focus())
  }
}

// Scrolled, the row is no longer where the side submenu is. In drill-in form the list holds the open runtime itself.
const onListScroll = () => {
  if (!drillIn.value) closeSubmenu(false)
}

const choose = (model: ChatModelOption) => {
  emit('select', { runtimeKind: model.runtimeKind, llmModelIdentifier: model.llmModelIdentifier })
  popover.close(true)
}

// Search across enabled runtimes.
const searchRuntimeKinds = computed(() => catalog.enabledRuntimeKinds.value)
watch(query, (value) => {
  if (value.trim()) searchRuntimeKinds.value.forEach((runtimeKind) => catalog.ensureCatalog(runtimeKind))
})
const searchLoading = computed(() => catalog.isSearching(searchRuntimeKinds.value))
const searchResults = computed<ChatModelOption[]>(() => catalog.search(query.value, searchRuntimeKinds.value))

// Keyboard: arrows move within the current level; Right opens a runtime; Left returns.
const SUBMENU_SELECTOR = '[data-test="chat-model-submenu"]'
const rows = () => Array.from(menuRef.value?.querySelectorAll<HTMLElement>('[data-row]:not([aria-disabled="true"])') ?? [])
  .filter((element) => !element.closest(SUBMENU_SELECTOR))
const focusRow = (index: number) => rows()[index]?.focus()
const focusFirstInSubmenu = () => {
  const scope = menuRef.value?.querySelector<HTMLElement>(SUBMENU_SELECTOR) ?? menuRef.value
  scope?.querySelector<HTMLElement>('[role="menuitemradio"], [data-row]')?.focus()
}
const onMenuKeydown = (event: KeyboardEvent) => {
  const active = document.activeElement as HTMLElement | null
  if (event.key === 'ArrowRight' && active?.dataset.runtime && active.getAttribute('aria-disabled') !== 'true') {
    event.preventDefault()
    openSubmenu(active.dataset.runtime, true)
    return
  }
  if (event.key === 'ArrowLeft' && drilledRuntime.value) {
    event.preventDefault()
    closeSubmenu(true)
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const submenu = active?.closest<HTMLElement>(SUBMENU_SELECTOR)
  const scope = submenu ? Array.from(submenu.querySelectorAll<HTMLElement>('[data-row]')) : rows()
  const index = scope.indexOf(active as HTMLElement)
  if (index === -1) return
  event.preventDefault()
  const next = event.key === 'ArrowDown' ? Math.min(scope.length - 1, index + 1) : index - 1
  if (next < 0 && !submenu) searchRef.value?.focus()
  else scope[Math.max(0, next)]?.focus()
}

onBeforeUnmount(clearHoverTimer)
</script>
