<template>
  <div v-if="hasPresentation" class="mt-4">
    <!-- Thinking Toggle Row -->
    <template v-if="thinkingControlState.supported">
      <div
        v-if="showMissingHistoricalConfig"
        class="flex items-center justify-between gap-4 rounded-md border border-dashed border-gray-200 bg-gray-50 px-3 py-2"
        data-testid="missing-historical-config-basic"
      >
        <div>
          <label :class="compact ? 'block text-sm text-gray-900' : 'block text-base text-gray-900'">{{ thinkingLabel }}</label>
          <p v-if="thinkingDescription" :class="compact ? 'text-[0.625rem] text-gray-500' : 'text-xs text-gray-500'">{{ thinkingDescription }}</p>
        </div>
        <span class="text-sm text-gray-500">{{ $t('workspace.components.workspace.config.ModelConfigSection.not_recorded_for_this_historical_run') }}</span>
      </div>
      <ModelConfigBasic
        v-else
        v-model:enabled="thinkingEnabled"
        :disabled="thinkingToggleDisabled"
        :label="thinkingLabel"
        :description="thinkingDescription"
        :read-only-reason="thinkingReadOnlyReason"
        :compact="compact"
      />
      <p v-if="thinkingValidationError" role="alert" class="mt-1 text-xs text-red-700">
        {{ thinkingValidationError }}
      </p>
    </template>

    <!-- Advanced Expand Button -->
    <div v-if="usesAdvancedDisclosure" class="mt-4 text-left">
      <button
        type="button"
        data-testid="advanced-params-toggle"
        @click="showAdvancedParams = !showAdvancedParams"
        :class="advancedToggleClass"
        :aria-expanded="showAdvancedParams"
      >
        <span>{{ $t('workspace.components.workspace.config.ModelConfigSection.advanced') }}</span>
        <Icon
          icon="heroicons:chevron-down-20-solid"
          class="h-4 w-4 text-gray-600 transition-transform duration-200"
          :class="showAdvancedParams ? 'rotate-180' : ''"
        />
      </button>
    </div>

    <!-- Schema-driven advanced parameters. Non-thinking schemas render directly. -->
    <div
      v-if="hasAdvancedSchema"
      v-show="!usesAdvancedDisclosure || showAdvancedParams"
      data-testid="advanced-params-container"
      :class="advancedContainerClass"
    >
      <ModelConfigAdvanced
        :schema="advancedSchema"
        :config="presentedModelConfig"
        :disabled="disabled"
        :compact="compact"
        :id-prefix="idPrefix"
        :missing-historical-config="showMissingHistoricalConfig"
        :missing-historical-config-label="$t('workspace.components.workspace.config.ModelConfigSection.not_recorded_for_this_historical_run')"
        :control-variant="controlVariant"
        :validation-errors="validationErrors"
        @update:config="onAdvancedConfig"
      />
    </div>
    <HistoricalModelConfigFallback
      v-if="historicalResiduals.length"
      :entries="historicalResiduals"
      :title="historicalModelConfigTitle"
      :unavailable-message="historicalValueUnavailableMessage"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Icon } from '@iconify/vue';
import type { UiModelConfigSchema } from '~/utils/llmConfigSchema';
import { useModelConfigEditing } from '~/composables/useModelConfigEditing';
import ModelConfigBasic from './ModelConfigBasic.vue';
import ModelConfigAdvanced from './ModelConfigAdvanced.vue';
import HistoricalModelConfigFallback from './HistoricalModelConfigFallback.vue';

const props = defineProps<{
  schema: UiModelConfigSchema | null;
  modelConfig: Record<string, unknown> | null | undefined;
  disabled?: boolean;
  readOnly?: boolean;
  applyDefaults?: boolean;
  trackAutomaticChanges?: boolean;
  compact?: boolean;
  idPrefix?: string;
  thinkingLabel?: string;
  thinkingDescription?: string;
  advancedInitiallyExpanded?: boolean;
  missingHistoricalConfig?: boolean;
  controlVariant?: 'default' | 'quiet';
  historical?: boolean;
  historicalValueUnavailableMessage?: string;
  historicalModelConfigTitle?: string;
  validationErrors?: Readonly<Record<string, string>>;
  preserveInvalidDraft?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:config', value: Record<string, unknown> | null, automatic?: boolean): void;
}>();

// The edit rules are `useModelConfigEditing` (autobyteus-789, shared with the phone's rows); this is the desktop's drawing.
const {
  presentedModelConfig,
  historicalResiduals,
  hasSchema,
  thinkingControlState,
  thinkingValidationError,
  thinkingReadOnlyReason,
  thinkingToggleDisabled,
  otherSchema: advancedSchema,
  validationErrors,
  setThinking,
  editOther: onAdvancedConfig,
} = useModelConfigEditing(props, (config, automatic) => {
  if (props.trackAutomaticChanges) emit('update:config', config, automatic);
  else emit('update:config', config);
});

const showAdvancedParams = ref(false);

const controlVariant = computed(() => props.controlVariant ?? 'default');
const advancedToggleClass = computed(() => [
  'inline-flex items-center gap-1.5 rounded-md px-1 py-1 text-sm font-medium text-gray-700 transition-colors hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2',
  controlVariant.value === 'quiet' ? 'hover:bg-slate-50' : '',
]);
const advancedContainerClass = computed(() => [
  usesAdvancedDisclosure.value ? 'mt-2' : '',
  controlVariant.value === 'quiet' && usesAdvancedDisclosure.value
    ? 'border-l border-slate-200 pl-3'
    : '',
]);

const historicalValueUnavailableMessage = computed(() =>
  props.historicalValueUnavailableMessage ?? 'Saved value is unavailable in current options.',
);
const historicalModelConfigTitle = computed(() =>
  props.historicalModelConfigTitle ?? 'Saved model configuration',
);
const hasPresentation = computed(() => hasSchema.value || historicalResiduals.value.length > 0);

const hasAdvancedSchema = computed(() => Object.keys(advancedSchema.value).length > 0);
const usesAdvancedDisclosure = computed(() => hasAdvancedSchema.value);
const shouldDefaultAdvancedOpen = computed(() =>
  props.advancedInitiallyExpanded === true ||
  (
    hasAdvancedSchema.value &&
    props.compact !== true &&
    !showMissingHistoricalConfig.value &&
    thinkingControlState.value.supported &&
    thinkingControlState.value.enabled
  ),
);

const thinkingLabel = computed(() => props.thinkingLabel ?? 'Thinking');
// Simpler default description
const thinkingDescription = computed(() => props.thinkingDescription ?? '');
const showMissingHistoricalConfig = computed(() =>
  props.readOnly === true &&
  props.missingHistoricalConfig === true &&
  props.modelConfig == null,
);

const thinkingEnabled = computed({
  get() {
    return thinkingControlState.value.enabled;
  },
  set(value: boolean) {
    setThinking(value);
    if (value) {
      showAdvancedParams.value = true;
    }
  },
});

watch(
  () => [
    props.schema,
    props.compact,
    props.readOnly,
    props.missingHistoricalConfig,
  ],
  () => {
    showAdvancedParams.value = shouldDefaultAdvancedOpen.value;
  },
  { immediate: true },
);

watch(
  () => props.advancedInitiallyExpanded,
  (advancedInitiallyExpanded) => {
    if (advancedInitiallyExpanded) {
      showAdvancedParams.value = true;
    }
  },
);
</script>
