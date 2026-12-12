<template>
  <div class="mx-1 rounded-b-lg border border-t-0 border-gray-200 bg-white px-3 text-xs text-gray-700" data-test="delegated-launches">
    <button
      v-if="launches.team"
      type="button"
      class="flex min-h-[44px] w-full items-center justify-between gap-2 text-left font-medium focus-visible:outline-blue-600"
      :aria-expanded="expanded"
      :aria-controls="listId"
      @click="expanded = !expanded"
    >
      {{ t('workspace.components.conversation.DelegatedLaunchList.team', { count: launches.entries.length }) }}
      <Icon :icon="expanded ? 'heroicons:chevron-up' : 'heroicons:chevron-down'" class="h-4 w-4" aria-hidden="true" />
    </button>
    <div v-show="!launches.team || expanded" :id="listId" class="[overflow-wrap:anywhere]">
      <ul class="divide-y divide-gray-100">
        <li v-for="row in launches.entries" :key="row.name" class="flex min-h-[44px] flex-col justify-center py-2 leading-5">
          <div>
            <span class="font-medium text-gray-900">{{ row.name }}</span>
            · {{ agentRuntimeName(row.runtime) }} · {{ row.model }}
            <span class="inline-block max-w-full text-gray-600">· {{ sourceLabel(row) }}</span>
          </div>
          <div v-if="row.reason" class="text-gray-600">{{ row.reason }}</div>
        </li>
      </ul>
      <p v-for="(note, index) in launches.notes" :key="index" class="pb-2 leading-5 text-gray-600">{{ note }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue';
import { Icon } from '@iconify/vue';
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts';
import { useLocalization } from '~/composables/useLocalization';
import type { DelegatedLaunch, DelegatedLaunches } from '~/utils/delegationToolResult';

const props = defineProps<{ launches: DelegatedLaunches }>();
const { t } = useLocalization();
const listId = useId();
const expanded = ref(props.launches.entries.length <= 3);
const sourceLabel = (row: DelegatedLaunch) => {
  if (row.chosenBy === 'delegator') return t('runSettings.delegated.source.delegator', { chooser: row.chooser! });
  const source = row.chosenBy === 'not_recorded' ? 'notRecorded' : row.chosenBy;
  return t('runSettings.delegated.source.' + source);
};
</script>
