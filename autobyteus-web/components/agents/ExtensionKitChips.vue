<template>
  <dl class="space-y-2 text-sm">
    <div v-for="group in groups" :key="group.kind" class="flex gap-3" :data-test="`extension-kit-${group.kind}s`">
      <dt class="w-14 flex-shrink-0 pt-0.5 text-gray-500">{{ group.label }}</dt>
      <dd class="flex min-w-0 flex-wrap gap-1.5">
        <span v-for="name in group.names" :key="name" class="break-all rounded-full bg-indigo-100 px-2.5 py-0.5 text-[13px] text-indigo-800">{{ name }}</span>
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import type { ExtensionKitNames } from '~/utils/extensionKit'

/** The names of the tools and skills an extension gives an agent. */
const props = defineProps<{ kit: ExtensionKitNames }>()
const { t } = useLocalization()

const groups = computed(() => ([['tool', props.kit.agentTools], ['skill', props.kit.agentSkills]] as const)
  .filter(([, names]) => names.length > 0)
  .map(([kind, names]) => ({ kind, names, label: t(`extensions.agent.${kind}.${names.length === 1 ? 'one' : 'other'}`) })))
</script>
