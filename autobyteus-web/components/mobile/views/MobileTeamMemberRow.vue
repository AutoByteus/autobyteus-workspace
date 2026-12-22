<template>
  <!-- One member in Team settings (autobyteus-896). A tap opens the member in place, under its row, with the phone's runtime and
       model rows; another tap closes it. It only shows what it is given and reports a change: the view owns the draft, and the
       saved-run settings decide whether the member may be changed. -->
  <li>
    <!-- 8 px wider than the list on each side, so the pressed colour and the focus ring do not cut through the dot. -->
    <button
      type="button"
      class="-mx-2 flex min-h-[3.25rem] w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-2 text-left active:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span class="h-2.5 w-2.5 shrink-0 rounded-full" :class="row.badge.dotClass"><span class="sr-only">{{ t(row.badge.labelKey, row.badge.labelParams) }}</span></span>
      <span class="block min-w-0 flex-1">
        <span class="block truncate text-[0.9375rem] font-medium">{{ row.name }}</span>
        <span class="block break-words text-sm text-slate-500">
          <span v-if="row.customized">{{ t('runSettings.members.customizedLabel') }} · </span>
          <span :class="{ 'font-medium text-blue-700': row.preview }">{{ settingSummary(row.selection) }}</span>
        </span>
      </span>
      <Icon icon="heroicons:chevron-down" class="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 motion-reduce:transition-none" :class="{ 'rotate-180': open }" aria-hidden="true" />
    </button>
    <!-- Indented to the member's name. -->
    <div v-if="open" class="pb-3 pl-[1.375rem]">
      <MobileRuntimeModelRows
        :id-prefix="`mobile-member-${row.id}`"
        :runtime-kind="row.selection.runtimeKind"
        :llm-model-identifier="row.selection.llmModelIdentifier"
        :seed-model-identifier="row.savedModelIdentifier"
        :llm-config="row.selection.llmConfig"
        :disabled="!row.editable"
        @update:runtime-kind="emit('change', { runtimeKind: $event })"
        @update:llm-model-identifier="emit('change', { llmModelIdentifier: $event })"
        @update:llm-config="emit('change', { llmConfig: $event })"
      />
      <p v-if="row.lock?.endsWith('_running')" role="status" class="mt-2 flex items-center gap-2 text-sm text-slate-500">
        <Icon icon="heroicons:lock-closed" class="h-4 w-4 shrink-0" aria-hidden="true" />{{ t('runSettings.team.locked', { name: row.name }) }}
      </p>
    </div>
  </li>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Icon } from '@iconify/vue';
import MobileRuntimeModelRows from '~/components/mobile/newRun/MobileRuntimeModelRows.vue';
import { useRunSettingsPresentation } from '~/components/run-settings/useRunSettingsPresentation';
import { useLocalization } from '~/composables/useLocalization';
import type { ExistingAgentRunSelection } from '~/types/agent/ExistingRunModelConfigDraft';
import type { AgentActivityPresentation } from '~/utils/agentActivityPresentation';
import type { TeamLock } from '~/utils/runSettings/teamScopeEditable';

defineProps<{
  row: {
    /** The member's agent run. */
    id: string;
    name: string;
    badge: Pick<AgentActivityPresentation, 'dotClass' | 'labelKey' | 'labelParams'>;
    /** The draft's choice for this member, and the model the member has saved. */
    selection: ExistingAgentRunSelection;
    savedModelIdentifier: string;
    /** The member differs from the Team's settings. */
    customized: boolean;
    /** The member has an unsaved change. */
    preview: boolean;
    lock: TeamLock | null;
    editable: boolean;
  };
}>();
const emit = defineEmits<{ (event: 'change', patch: Partial<ExistingAgentRunSelection>): void }>();

const { t } = useLocalization();
const { settingSummary } = useRunSettingsPresentation();
const open = ref(false);
</script>
