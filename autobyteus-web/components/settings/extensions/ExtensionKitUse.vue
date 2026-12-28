<template>
  <dl class="mt-3 max-w-2xl rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-800" :data-testid="`extension-kit-${item.id}`">
    <div class="flex flex-wrap gap-x-1">
      <dt class="font-semibold">{{ t('extensions.card.givesAgents') }}</dt>
      <dd :data-testid="`extension-gives-${item.id}`">{{ gives }}</dd>
    </div>
    <div class="flex flex-wrap gap-x-1">
      <dt class="font-semibold">{{ t('extensions.card.usedBy') }}</dt>
      <dd :data-testid="`extension-used-by-${item.id}`">{{ usedBy || t('extensions.card.usedByNone') }}</dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import type { ExtensionItem } from '~/types/extensions'
import { extensionKitCounts } from '~/utils/extensionKit'

/** What an installed extension gives agents ("6 tools and 1 skill") and which agents it is ticked for. */
const props = defineProps<{ item: ExtensionItem }>()
const { t } = useLocalization()
const agentDefinitionStore = useAgentDefinitionStore()

onMounted(() => {
  if (!agentDefinitionStore.agentDefinitions.length) void agentDefinitionStore.fetchAllAgentDefinitions().catch(() => undefined)
})

const gives = computed(() => extensionKitCounts(t, props.item)
  .reduce((text, part) => (text ? t('extensions.kit.and', { first: text, second: part }) : part), ''))
const usedBy = computed(() => agentDefinitionStore.agentDefinitions
  .filter((definition) => definition.extensionIds?.includes(props.item.id))
  .map((definition) => definition.name)
  .join(t('extensions.kit.separator')))
</script>
