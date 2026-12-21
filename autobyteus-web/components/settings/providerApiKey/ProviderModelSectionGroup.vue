<template>
  <div>
    <h4 class="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">{{ title }}</h4>
    <ul class="grid grid-cols-1 gap-x-6 gap-y-2 xl:grid-cols-2">
      <li
        v-for="model in models"
        :key="`${prefix}-${model.modelIdentifier}`"
        class="break-all text-sm text-gray-700"
      >{{ getDisplayedModelLabel(model) }}</li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { DEFAULT_AGENT_RUNTIME_KIND } from '~/types/agent/AgentRunConfig'
import { getModelSelectionOptionLabel } from '~/utils/modelSelectionLabel'

interface ModelInfo {
  modelIdentifier: string
  name?: string | null
  providerType?: string | null
}

defineProps<{
  title: string
  prefix: string
  models: ModelInfo[]
}>()

const getDisplayedModelLabel = (model: ModelInfo): string =>
  getModelSelectionOptionLabel(model, DEFAULT_AGENT_RUNTIME_KIND)
</script>
