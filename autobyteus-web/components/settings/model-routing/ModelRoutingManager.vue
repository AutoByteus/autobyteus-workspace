<template>
  <div class="flex w-full max-w-5xl flex-col gap-6 px-5 py-6 sm:px-8" data-testid="settings-model-routing-panel">
    <header>
      <div class="flex items-start justify-between gap-4">
        <h2 class="text-2xl font-semibold leading-tight text-gray-900">{{ t('settings.modelRouting.title') }}</h2>
        <button
          type="button"
          role="switch"
          class="relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
          :class="enabled ? 'bg-blue-600' : 'bg-slate-300'"
          :aria-checked="enabled"
          :aria-label="t('settings.modelRouting.switchLabel')"
          :disabled="!status || saving || !configured"
          :aria-describedby="status && !configured ? 'model-routing-not-configured' : undefined"
          data-testid="model-routing-switch"
          @click="setEnabled(!enabled)"
        >
          <span aria-hidden="true" class="inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform" :class="enabled ? 'translate-x-5' : 'translate-x-0.5'" />
        </button>
      </div>
      <p class="mt-1 max-w-2xl text-sm text-gray-500">{{ t('settings.modelRouting.description') }}</p>
      <p v-if="status && !configured" id="model-routing-not-configured" class="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-amber-800" role="status" data-testid="model-routing-not-configured">
        <span class="inline-block h-2 w-2 flex-shrink-0 rounded-full bg-amber-500" aria-hidden="true"></span>
        <span>{{ t('settings.modelRouting.notConfigured') }}</span>
        <button v-if="activeTab !== 'setup'" type="button" class="font-medium text-blue-700 hover:text-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="model-routing-not-configured-setup" @click="select('setup')">{{ t('settings.modelRouting.status.goToSetup') }}</button>
      </p>
      <div v-if="status" class="mt-4 flex items-start justify-between gap-4 rounded-lg border border-slate-200 px-4 py-3" data-testid="model-routing-auto-approve-row">
        <div class="min-w-0">
          <p id="model-routing-auto-approve-label" class="text-sm font-semibold text-gray-900">{{ t('settings.modelRouting.autoApprove.label') }}</p>
          <p id="model-routing-auto-approve-description" class="mt-0.5 max-w-2xl text-sm text-gray-500">{{ t('settings.modelRouting.autoApprove.description') }}</p>
        </div>
        <button
          type="button"
          role="switch"
          class="relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
          :class="autoApprove ? 'bg-blue-600' : 'bg-slate-300'"
          :aria-checked="autoApprove"
          :aria-label="t('settings.modelRouting.autoApprove.switchLabel')"
          aria-describedby="model-routing-auto-approve-description"
          :disabled="!status || saving || !enabled"
          data-testid="model-routing-auto-approve"
          @click="setAutoApprove(!autoApprove)"
        >
          <span aria-hidden="true" class="inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform" :class="autoApprove ? 'translate-x-5' : 'translate-x-0.5'" />
        </button>
      </div>
      <div v-if="status?.routerLaunch" class="mt-3 flex items-center justify-between gap-4 rounded-lg border border-slate-200 px-4 py-3">
        <div>
          <label for="model-routing-time-limit" class="block text-sm font-semibold text-gray-900">{{ t('settings.modelRouting.timeLimit.label') }}</label>
        </div>
        <select
          id="model-routing-time-limit"
          data-testid="model-routing-time-limit"
          class="w-20 shrink-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
          :value="status.timeLimitMinutes"
          :disabled="saving"
          @change="setTimeLimit"
        >
          <option v-for="minute in 30" :key="minute" :value="minute">{{ minute }}</option>
        </select>
      </div>
      <ModelRoutingStatusStrip @see="see" :status="status" :node-name="nodeName" :own-node="ownNode" :setup-link="activeTab !== 'setup'" @show-setup="select('setup')" />
      <p v-if="error" class="mt-2 text-sm text-red-600" role="alert" data-testid="model-routing-error">{{ error }}</p>
    </header>

    <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-slate-100">
      <div class="flex gap-7 overflow-x-auto" role="tablist" :aria-label="t('settings.modelRouting.tabs.label')">
        <button
          v-for="tab in TABS"
          :id="`model-routing-tab-${tab}`"
          :key="tab"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab"
          :aria-controls="`model-routing-panel-${tab}`"
          :tabindex="activeTab === tab ? 0 : -1"
          class="whitespace-nowrap border-b-2 bg-transparent px-0 pb-[11px] pt-[3px] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          :class="activeTab === tab ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-600 hover:text-slate-900'"
          :data-testid="`model-routing-tab-${tab}`"
          @click="select(tab)"
          @keydown.right.prevent="move(1)"
          @keydown.left.prevent="move(-1)"
        >
          {{ t(`settings.modelRouting.tabs.${tab}`) }}
        </button>
      </div>
      <div v-if="activeTab === 'decisions' && hasDecisions" class="grid w-full grid-cols-2 gap-2 pb-1.5 sm:w-auto" data-testid="model-routing-tab-control">
        <select v-model="kind" class="min-w-0 rounded-md border border-gray-300 bg-white p-2 text-sm" :aria-label="t('settings.modelRouting.decisions.filterKind')">
          <option v-for="k in ['', 'start', 'usage_limit']" :key="k" :value="k">{{ t(`settings.modelRouting.decisions.kindFilter.${k || 'all'}`) }}</option>
        </select>
        <select v-model="outcome" class="min-w-0 rounded-md border border-gray-300 bg-white p-2 text-sm" :aria-label="t('settings.modelRouting.decisions.filterOutcome')">
          <option value="">{{ t('settings.modelRouting.decisions.outcomeFilter.all') }}</option>
          <option v-for="o in ['answered', 'failed', 'cancelled']" :key="o" :value="o">{{ t(`settings.modelRouting.decisions.outcome.${o}`) }}</option>
        </select>
      </div>
    </div>

    <div :id="`model-routing-panel-${activeTab}`" role="tabpanel" :aria-labelledby="`model-routing-tab-${activeTab}`" class="flex flex-col gap-5">
      <ModelRoutingSetup v-if="activeTab === 'setup'" :status="status" :saving="saving" :pending="pendingLaunch" @choose-launch="setLaunch" @open-agent="openAgent" />
      <ModelRoutingDecisions v-else-if="activeTab === 'decisions'" :kind="kind" :outcome="outcome" @clear="clearFilters" :status="status" :focus="focus" @show-setup="select('setup')" @loaded="hasDecisions = $event" />
      <AgentRuntimesNowSection v-else />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getApolloClient } from '~/utils/apolloClient'
import { isOwnNodeWindow } from '~/utils/ownNodeWindow'
import { useNodeStore } from '~/stores/nodeStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { ModelRoutingStatusQuery } from '~/graphql/queries/modelRoutingQueries'
import { OpenModelRouterAgent, SetModelRouterLaunch, SetModelRoutingAutoApprove, SetModelRoutingEnabled, SetModelRoutingTimeLimit } from '~/graphql/mutations/modelRoutingMutations'
import type { ModelRouterLaunch, ModelRoutingStatus } from '~/types/modelRouting'
import { buildAgentRunChatRoute } from '~/services/workspace/workspaceNavigationService'
import AgentRuntimesNowSection from './AgentRuntimesNowSection.vue'
import ModelRoutingStatusStrip from './ModelRoutingStatusStrip.vue'
import ModelRoutingSetup from './ModelRoutingSetup.vue'
import ModelRoutingDecisions from './ModelRoutingDecisions.vue'

const TABS = ['setup', 'decisions', 'runtimes'] as const
type Tab = typeof TABS[number]

const { t } = useLocalization()
const route = useRoute()
const router = useRouter()
const node = useWindowNodeContextStore()
const nodeStore = useNodeStore()

const ownNode = computed(() => isOwnNodeWindow(node))
const nodeName = computed(() => nodeStore.getEntryById(node.entryId)?.name || t('settings.components.settings.NodeManager.currentNodeUnknown'))

/** The node's Model Routing status (the switch, the router's launch, and why it is not active). */
const status = shallowRef<ModelRoutingStatus | null>(null)
const enabled = computed(() => status.value?.enabled ?? false)
/**
 * On but the router's runtime and model are not set (autobyteus-771): Model Routing does nothing yet, and its switch waits
 * until they are chosen. A switch turned off stays usable (turning it on then asks for the router).
 */
const configured = computed(() => status.value?.reasonCode !== 'ROUTER_NOT_SET')
const autoApprove = computed(() => status.value?.autoApprove ?? false)
const saving = ref(false)
const error = ref('')
const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause))

const readStatus = async (): Promise<void> => {
  try {
    if (!await node.waitForBoundBackendReady()) return
    const { data } = await getApolloClient().query({ query: ModelRoutingStatusQuery, fetchPolicy: 'network-only', context: { queryDeduplication: false } })
    status.value = data.modelRoutingStatus as ModelRoutingStatus
  } catch (cause) {
    error.value = messageOf(cause)
  }
}

const mutate = async (run: () => Promise<ModelRoutingStatus>): Promise<void> => {
  saving.value = true
  error.value = ''
  try { status.value = await run() } catch (cause) { error.value = messageOf(cause) } finally { saving.value = false }
}
const setEnabled = (next: boolean): Promise<void> => mutate(async () =>
  (await getApolloClient().mutate({ mutation: SetModelRoutingEnabled, variables: { enabled: next } })).data.setModelRoutingEnabled)
const setAutoApprove = (next: boolean): Promise<void> => mutate(async () =>
  (await getApolloClient().mutate({ mutation: SetModelRoutingAutoApprove, variables: { enabled: next } })).data.setModelRoutingAutoApprove)
const setTimeLimit = async (event: Event): Promise<void> => {
  const select = event.target as HTMLSelectElement
  const minutes = Number(select.value)
  await mutate(async () =>
    (await getApolloClient().mutate({ mutation: SetModelRoutingTimeLimit, variables: { minutes } })).data.setModelRoutingTimeLimit)
  select.value = String(status.value?.timeLimitMinutes)
}
const pendingLaunch = shallowRef<ModelRouterLaunch | null>(null)
const setLaunch = async (launch: ModelRouterLaunch): Promise<void> => {
  pendingLaunch.value = launch
  await mutate(async () =>
    (await getApolloClient().mutate({ mutation: SetModelRouterLaunch, variables: { ...launch } })).data.setModelRouterLaunch)
  pendingLaunch.value = null
}

/** "Talk to the router" opens the router's run by its ID, whether internal agents are shown or not. */
const openAgent = async (): Promise<void> => {
  saving.value = true
  error.value = ''
  try {
    const runId = (await getApolloClient().mutate({ mutation: OpenModelRouterAgent })).data.openModelRouterAgent as string
    await router.push(buildAgentRunChatRoute(runId))
  } catch (cause) {
    error.value = messageOf(cause)
  } finally {
    saving.value = false
  }
}

const load = (): void => { status.value = null; void readStatus() }
onMounted(load)
watch(() => node.bindingRevision, load)

const hasDecisions = ref(false)
const kind = ref('')
const outcome = ref('')
const focus = shallowRef<{ id: string } | null>(null)
const clearFilters = () => { kind.value = ''; outcome.value = '' }
const see = (id: string) => {
  clearFilters()
  focus.value = { id }
  select('decisions')
}

const queryTab = (): Tab | null => {
  const value = String(route.query.tab ?? '')
  return (TABS as readonly string[]).includes(value) ? value as Tab : null
}
const activeTab = ref<Tab>(queryTab() ?? 'setup')
// Once the status is known: Decisions while Model Routing is on and set, else Configuration (unless the URL names a tab).
watch(status, (value, previous) => {
  if (!previous && value && !queryTab()) activeTab.value = value.enabled && value.routerLaunch ? 'decisions' : 'setup'
})
watch(() => route.query.tab, () => { const next = queryTab(); if (next) activeTab.value = next })

const select = (tab: Tab): void => {
  activeTab.value = tab
  void router.replace({ query: { ...route.query, section: 'model-routing', tab } })
}
const move = (delta: number): void => {
  const next = TABS[(TABS.indexOf(activeTab.value) + delta + TABS.length) % TABS.length]
  select(next)
  void Promise.resolve().then(() => document.getElementById(`model-routing-tab-${next}`)?.focus())
}
</script>
