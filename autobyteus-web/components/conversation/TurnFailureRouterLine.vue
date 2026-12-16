<template>
  <div aria-live="polite">
    <div v-if="asking || failure || suggestion" class="mt-2 flex items-start gap-1.5 text-sm" data-testid="turn-failure-router">
      <Icon :icon="asking ? 'heroicons:arrow-path' : failure ? 'heroicons:exclamation-triangle-solid' : 'heroicons:sparkles-solid'"
        class="mt-0.5 size-4 shrink-0" :class="[failure ? 'text-amber-500' : 'text-gray-500', { 'animate-spin motion-reduce:animate-none': asking }]" aria-hidden="true" />
      <div class="min-w-0 text-gray-800 dark:text-gray-100">
        <p v-if="asking">{{ t('turnFailure.router.asking') }}</p>
        <template v-else-if="failure">
          <p class="truncate font-medium text-amber-800 dark:text-amber-400" :title="failure.short">{{ t('turnFailure.router.failed', { reason: failure.short }) }}</p>
          <p v-if="failure.extra" :title="failure.extra" class="truncate text-xs text-gray-600 dark:text-gray-300">{{ failure.extra }}</p>
        </template>
        <template v-else-if="suggestion">
          <p class="break-words">{{ t('turnFailure.router.suggests') }}
            <span class="mr-1 inline-block size-2.5 rounded-[3px]" :style="{ backgroundColor: runtimeColor(suggestion.runtimeKind) }" />
            <strong class="font-medium">{{ names.modelLabel(suggestion.runtimeKind, suggestion.llmModelIdentifier) }}</strong>
          </p>
          <p v-if="reading?.reason" class="break-words text-xs text-gray-600 dark:text-gray-300">{{ reading.reason }}</p>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import type { SwitchProposalReading } from '~/services/runContinuation/switchProposalReading'
import { failureWords, runtimeColor } from '~/components/settings/model-routing/modelRoutingPresentation'
import { useModelRoutingNames } from '~/components/settings/model-routing/modelRoutingNames'

const props = defineProps<{ reading?: SwitchProposalReading }>()
const { t, resolvedLocale } = useLocalization()
const asking = computed(() => props.reading?.status === 'asking')
const failure = computed(() => props.reading?.routerFailure ? failureWords(props.reading.routerFailure, t, resolvedLocale.value || 'en') : null)
const suggestion = computed(() => props.reading?.proposedBy === 'model_router' ? props.reading.proposal : null)
const names = useModelRoutingNames(() => suggestion.value ? [suggestion.value.runtimeKind] : [])
</script>
