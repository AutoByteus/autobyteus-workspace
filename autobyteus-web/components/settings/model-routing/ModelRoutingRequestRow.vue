<template>
  <li :class="{ 'rounded-xl bg-blue-50/60 ring-1 ring-blue-200': focused }" :data-request-id="row.requestId">
    <component :is="canOpen ? 'button' : 'div'" :id="'routing-request-' + row.requestId"
      class="flex w-full items-start gap-2 rounded-xl px-2 py-3 text-left" :class="{ 'hover:bg-slate-50': canOpen }"
      :aria-expanded="canOpen ? expanded : undefined" :tabindex="canOpen ? undefined : -1" @click="canOpen && emit('toggle')">
      <Icon :icon="icon.name" class="mt-0.5 size-4 shrink-0" :class="icon.color" aria-hidden="true" />
      <span class="sr-only">{{ t('settings.modelRouting.decisions.outcome.' + row.outcome) }}</span>
      <span class="min-w-0 flex-1 break-words">
        <span class="font-medium text-gray-900">{{ who }}{{ row.agents.length > 1 ? ' (' + row.agents.length + ')' : '' }}</span>
        <span class="text-gray-300"> · </span>
        <span v-if="row.subject.kind === 'usage_limit'" class="text-gray-600">{{ t('settings.modelRouting.row.limit', { model: label(row.subject.from) }) }}</span>
        <span v-else class="inline-block max-w-[11rem] truncate align-bottom text-gray-400 sm:max-w-[20rem]" :title="row.subject.taskTitle">{{ row.subject.taskKey || row.subject.taskTitle }}</span>
        <span v-if="row.outcome === 'answered'" class="text-gray-800"> →
          <span class="inline-block"><span v-for="runtime in runtimes" :key="runtime" class="mr-1 inline-block size-2.5 rounded-[3px]" :style="{ backgroundColor: runtimeColor(runtime) }" /></span>{{ models }}
        </span>
        <template v-else>
          <span class="text-gray-300"> · </span>
          <span v-if="failure" class="text-amber-800">{{ t('settings.modelRouting.row.routerFailedInline', { reason: failure.short }) }}</span>
          <span v-else class="text-gray-500">{{ t('settings.modelRouting.cancelInline.' + row.outcomeReason?.code) }}</span>
        </template>
      </span>
      <time class="shrink-0 text-gray-400" :datetime="row.endedAt" :title="new Date(row.endedAt).toLocaleString(locale)">{{ decisionTime(row.endedAt, locale, t) }}</time>
      <Icon v-if="canOpen" icon="heroicons:chevron-right-20-solid" class="mt-0.5 size-4 shrink-0 text-gray-400 transition-transform" :class="{ 'rotate-90': expanded }" aria-hidden="true" />
    </component>
    <div v-if="canOpen && expanded" class="space-y-1 break-words pb-3 pl-8 pr-2 text-sm text-gray-800">
      <p v-if="row.subject.kind === 'start'" class="text-gray-500">{{ row.subject.taskTitle }}</p>
      <div v-for="choice in row.choices" :key="choice.agent">
        {{ row.agents.length === 1 ? t('settings.modelRouting.row.picked') : agentName(choice.agent) + ':' }}
        <span class="mr-1 inline-block size-2.5 rounded-[3px]" :style="{ backgroundColor: runtimeColor(choice.runtimeKind) }" />
        <strong class="font-medium">{{ label(choice) }}</strong>
        <span class="ml-1 text-gray-400">{{ names.runtimeName(choice.runtimeKind) }}</span>
        <span v-if="choice.llmConfig" class="text-gray-500">{{ settings(choice.llmConfig) }}</span>
        <p class="text-gray-500">{{ choice.reason }}</p>
      </div>
      <p v-if="failure?.extra" class="text-gray-600">{{ failure.extra }}</p>
      <div class="flex flex-wrap gap-x-4">
        <RouterLink v-if="row.routerRunId" :to="buildAgentRunChatRoute(row.routerRunId)" class="font-medium text-blue-700">{{ t('settings.modelRouting.decisions.openRouterConversation') }} ↗</RouterLink>
        <span v-if="row.outcome === 'answered'" class="text-gray-500">{{ t('settings.modelRouting.row.answeredIn', { duration: duration(row, t) }) }}</span>
      </div>
    </div>
  </li>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { RouterLink } from 'vue-router'
import type { RouterRequest } from '~/types/modelRouting'
import { buildAgentRunChatRoute } from '~/services/workspace/workspaceNavigationService'
import { isThinkingParamKey } from '~/utils/llmThinkingConfigAdapter'
import { useModelRoutingNames } from './modelRoutingNames'
import { agentName, decisionTime, duration, failureWords, runtimeColor } from './modelRoutingPresentation'

const props = defineProps<{ row: RouterRequest; expanded: boolean; focused: boolean }>()
const emit = defineEmits<{ toggle: [] }>()
const { t, resolvedLocale } = useLocalization()
const locale = computed(() => resolvedLocale.value || 'en')
const who = computed(() => props.row.subject.kind === 'start' ? props.row.subject.target : agentName(props.row.agents[0].agent))
const icon = computed(() => ({
  answered: { name: 'heroicons:check-circle-solid', color: 'text-green-600' },
  failed: { name: 'heroicons:exclamation-triangle-solid', color: 'text-amber-500' },
  cancelled: { name: 'heroicons:minus-circle-solid', color: 'text-gray-400' },
})[props.row.outcome])
const runtimes = computed(() => [...new Set(props.row.choices.map(choice => choice.runtimeKind))])
const names = useModelRoutingNames(() => props.row.subject.kind === 'usage_limit'
  ? [...runtimes.value, props.row.subject.from.runtimeKind] : runtimes.value)
const label = (launch: { runtimeKind: string; llmModelIdentifier: string }) => names.modelLabel(launch.runtimeKind, launch.llmModelIdentifier)
const models = computed(() => [...new Set(props.row.choices.map(label))].join(', '))
const failure = computed(() => props.row.outcome === 'failed' && props.row.outcomeReason
  ? failureWords(props.row.outcomeReason, t, locale.value) : null)
const canOpen = computed(() => Boolean(props.row.choices.length || failure.value?.extra || props.row.routerRunId))
const settings = (config: Readonly<Record<string, unknown>>) => Object.entries(config).map(([key, value]) => {
  if (!isThinkingParamKey(key)) return ' · ' + key.replaceAll('_', ' ') + ': ' + String(value)
  const level = ['low', 'medium', 'high', 'xhigh', 'max'].includes(String(value))
    ? t('settings.modelRouting.detail.level.' + value) : String(value)
  return ' · ' + t('settings.modelRouting.detail.thinking', { level })
}).join('')
</script>
