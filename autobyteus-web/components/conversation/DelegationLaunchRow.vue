<template>
  <div class="min-w-0" role="group" :aria-label="need.name" data-testid="delegation-launch-row" :data-address="need.address">
    <p class="text-sm font-semibold text-gray-900 dark:text-gray-100">{{ need.name }}</p>
    <p class="mt-0.5 break-words text-xs text-gray-600 dark:text-gray-300" data-testid="delegation-launch-why">{{ whyText }}</p>
    <p v-if="suggestionText" class="mt-0.5 flex items-start gap-1 break-words text-xs text-gray-600 dark:text-gray-300" data-testid="delegation-launch-suggestion">
      <Icon icon="heroicons:sparkles-20-solid" class="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
      <span>{{ suggestionText }}</span>
    </p>
    <!-- Settings controls use a light surface, as in the failed turn's picker. -->
    <fieldset class="mt-2 min-w-0 dark:rounded-lg dark:bg-white dark:px-3 dark:text-gray-800" :disabled="disabled">
      <template v-if="mobile">
        <MobileChoiceSheet
          :model-value="modelValue?.runtimeKind ?? ''" :label="t('delegationCard.runtime')"
          :items="runtimeItems" :disabled="disabled" test-id="delegation-runtime"
          @update:model-value="choose($event, '')"
        />
        <MobileChoiceSheet
          :model-value="modelValue?.llmModelIdentifier ?? ''" :label="t('runSettings.row.model')"
          :items="modelItems" :disabled="disabled || !modelItems.length" test-id="delegation-model"
          @update:model-value="choose(modelValue?.runtimeKind ?? '', $event)"
        />
        <MobileModelSettingRows
          v-if="modelValue?.llmModelIdentifier" :key="modelValue.runtimeKind + ':' + modelValue.llmModelIdentifier"
          :schema="schema" :model-config="applyModelConfigSchemaDefaults(schema, modelValue.llmConfig)"
          :disabled="disabled" id-prefix="delegation" @update:config="editSettings"
        />
      </template>
      <RunSettingsCard
        v-else
        :values="{ runtimeKind: modelValue?.runtimeKind ?? '', llmModelIdentifier: modelValue?.llmModelIdentifier ?? '', llmConfig: modelValue?.llmConfig ?? null, workspace: null, autoExecuteTools: false }"
        :fields="Object.keys(schema).length ? ['model', 'thinking'] : ['model']"
        :peer-schema="schema"
        :catalog="catalog"
        :suggested="suggestedOption"
        @change="change"
      />
    </fieldset>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Icon } from '@iconify/vue';
import RunSettingsCard from '~/components/run-settings/RunSettingsCard.vue';
import MobileChoiceSheet from '~/components/mobile/newRun/MobileChoiceSheet.vue';
import MobileModelSettingRows from '~/components/mobile/newRun/MobileModelSettingRows.vue';
import { applyModelConfigSchemaDefaults, type UiModelConfigSchema } from '~/utils/llmConfigSchema';
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime';
import type { ChatModelOption } from '~/composables/chat/useChatModelCatalog';
import type { RunMemberSettingChange } from '~/types/runSettings/RunSettings';
import { useLocalization } from '~/composables/useLocalization';
import { nodeReadingCatalog } from '~/services/runContinuation/nodeReadingCatalog';
import type { ChosenRemoteLaunch, RemoteLaunchNeed } from '~/services/delegationCard/pendingRemoteStarts';

const props = defineProps<{
  need: RemoteLaunchNeed;
  /** The other node's name. */
  node: string;
  /** What the other node can run now. */
  options: readonly ChatModelOption[];
  modelValue: ChosenRemoteLaunch | null;
  disabled: boolean;
  schema: UiModelConfigSchema;
}>();
const emit = defineEmits<{ (event: 'update:modelValue', value: ChosenRemoteLaunch | null): void }>();
const { t } = useLocalization();
const mobile = isMobileRemoteAccessRuntime();

const catalog = computed(() => nodeReadingCatalog([...props.options]));
const runtimeItems = computed(() => catalog.value.runtimes.value.map(({ runtimeKind, label }) => ({ id: runtimeKind, label })));
const modelItems = computed(() => props.options.filter(option => option.runtimeKind === props.modelValue?.runtimeKind)
  .map(option => ({ id: option.llmModelIdentifier, label: option.label, group: option.providerName })));
const suggestedOption = computed(() => {
  const suggestion = props.need.suggestion;
  return suggestion ? props.options.find((option) => option.runtimeKind === suggestion.runtimeKind
    && option.llmModelIdentifier === suggestion.llmModelIdentifier) ?? null : null;
});

const WHY_KEYS: Record<string, 'delegationCard.why.noUsableDefault' | 'delegationCard.why.routerFailed' | 'delegationCard.why.autoApproveOff'> = {
  no_usable_default: 'delegationCard.why.noUsableDefault',
  router_failed: 'delegationCard.why.routerFailed',
  auto_approve_off: 'delegationCard.why.autoApproveOff',
};
const whyText = computed(() => {
  const key = WHY_KEYS[props.need.why];
  const text = key ? t(key, { node: props.node }) : '';
  return [text, props.need.detail].filter(Boolean).join(' ');
});

const suggestionText = computed(() => {
  const suggestion = props.need.suggestion;
  if (!suggestion) return '';
  if (suggestion.proposedBy === 'model_router') {
    return suggestion.reason
      ? t('delegationCard.suggestion.routerReason', { node: props.node, reason: suggestion.reason })
      : t('delegationCard.suggestion.router', { node: props.node });
  }
  return t('delegationCard.suggestion.history', { node: props.node });
});

/** The suggestion's settings go with it when the person keeps its model; another model starts with its defaults. */
const choose = (runtimeKind: string, llmModelIdentifier: string) => {
  if (!runtimeKind || !llmModelIdentifier) {
    emit('update:modelValue', runtimeKind ? { address: props.need.address, runtimeKind, llmModelIdentifier: '', llmConfig: null } : null);
    return;
  }
  const suggestion = props.need.suggestion;
  const kept = suggestion && suggestion.runtimeKind === runtimeKind && suggestion.llmModelIdentifier === llmModelIdentifier;
  emit('update:modelValue', { address: props.need.address, runtimeKind, llmModelIdentifier, llmConfig: kept ? suggestion.llmConfig : null });
};
const editSettings = (llmConfig: Record<string, unknown> | null) => {
  if (props.modelValue) emit('update:modelValue', { ...props.modelValue, llmConfig });
};
const change = (event: RunMemberSettingChange) => {
  if (event.field === 'thinking') editSettings(event.llmConfig);
  if (event.field === 'model') choose(event.choice.runtimeKind, event.choice.llmModelIdentifier);
};
</script>
