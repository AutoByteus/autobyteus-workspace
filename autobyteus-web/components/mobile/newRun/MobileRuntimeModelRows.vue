<template>
  <!-- The Runtime and Model rows of New run (VIS-015, 018), and the chosen model's settings. -->
  <div data-testid="mobile-run-runtime-model">
    <MobileChoiceSheet
      :model-value="normalizedStoredRuntimeKind"
      label="Runtime"
      :items="runtimeItems"
      :disabled="disabled"
      test-id="mobile-run-runtime-select"
      item-noun="runtimes"
      @update:model-value="updateRuntimeKind"
    />
    <MobileChoiceSheet
      :model-value="llmModelIdentifier"
      label="Model"
      :placeholder="isLoadingModels ? 'Loading…' : 'Choose'"
      :items="modelItems"
      :disabled="disabled || !modelItems.length"
      :selected-label="selectedModelLabel"
      test-id="mobile-run-model-select"
      item-noun="models"
      @update:model-value="updateModel"
      @open="refreshModelsOnOpen"
    >
      <template #footer>
        <ModelListRefreshControl touch :refreshing="modelListRefreshing" :failed="modelListRefreshFailed" @refresh="refreshModels" />
      </template>
    </MobileChoiceSheet>
    <p v-if="modelLoadError" class="py-2 text-sm text-red-700" role="alert">Couldn’t load the models.
      <button type="button" class="ml-1 h-11 min-w-[2.75rem] px-1 font-semibold underline" @click="retry">Retry</button>
    </p>
    <!-- autobyteus-789 (DC-P06): the model's settings as the phone's rows, over the desktop's edit rules. -->
    <MobileModelSettingRows
      v-if="modelConfigSchema"
      :key="llmModelIdentifier"
      :schema="modelConfigSchema"
      :model-config="llmConfig"
      :disabled="disabled"
      :apply-defaults="true"
      id-prefix="mobile-run"
      @update:config="(config: Record<string, unknown> | null) => $emit('update:llmConfig', config)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, toRef, watch } from 'vue';
import MobileChoiceSheet from '~/components/mobile/newRun/MobileChoiceSheet.vue';
import ModelListRefreshControl from '~/components/common/ModelListRefreshControl.vue';
import MobileModelSettingRows from '~/components/mobile/newRun/MobileModelSettingRows.vue';
import { useRuntimeCurrentModelDescriptor } from '~/composables/useRuntimeCurrentModelDescriptor';
import { normalizeScopedRuntimeKind, resolveEffectiveScopedRuntimeKind, useRuntimeScopedModelSelection } from '~/composables/useRuntimeScopedModelSelection';

const props = defineProps<{
  runtimeKind: string;
  llmModelIdentifier: string;
  seedModelIdentifier?: string | null;
  llmConfig?: Record<string, unknown> | null;
  disabled?: boolean;
}>();
const emit = defineEmits<{
  (event: 'update:runtimeKind', value: string): void;
  (event: 'update:llmModelIdentifier', value: string): void;
  (event: 'update:llmConfig', value: Record<string, unknown> | null): void;
}>();

const {
  effectiveRuntimeKind, ensureModelsForRuntime, groupedModelOptions, hasModelIdentifier, isLoadingModels,
  modelLoadError, modelListRefreshFailed, modelListRefreshing, modelConfigSchemaByIdentifier, normalizedStoredRuntimeKind,
  refreshModels, refreshModelsOnOpen, reloadModelsForRuntime, runtimeOptions,
} = useRuntimeScopedModelSelection({ runtimeKind: toRef(props, 'runtimeKind') });
const currentSeed = useRuntimeCurrentModelDescriptor(effectiveRuntimeKind, computed(() => props.seedModelIdentifier ?? null));

const runtimeItems = computed(() => runtimeOptions.value.filter((option) => option.enabled).map((option) => ({ id: option.value, label: option.label })));
const modelItems = computed(() => groupedModelOptions.value.flatMap((group) => group.items.map((item) => ({
  id: item.id, label: item.name, detail: item.description || undefined, group: group.label,
}))));
const selectedModelLabel = computed(() => {
  if (!props.llmModelIdentifier) return '';
  const item = modelItems.value.find((entry) => entry.id === props.llmModelIdentifier);
  if (item) return item.label;
  return props.llmModelIdentifier === props.seedModelIdentifier
    ? currentSeed.selectedDisplay.value || props.llmModelIdentifier
    : props.llmModelIdentifier;
});
const modelConfigSchema = computed(() => (props.llmModelIdentifier ? modelConfigSchemaByIdentifier(props.llmModelIdentifier) : null));

// A runtime's models load when it is chosen; a model the new runtime does not offer is cleared.
watch(() => props.runtimeKind, async (runtimeKind, previous) => {
  const normalized = normalizeScopedRuntimeKind(runtimeKind, false);
  if ((runtimeKind ?? '') !== normalized) { emit('update:runtimeKind', normalized); return; }
  try { await ensureModelsForRuntime(resolveEffectiveScopedRuntimeKind(effectiveRuntimeKind.value)); } catch { return; }
  if (typeof previous !== 'undefined' && props.llmModelIdentifier && !hasModelIdentifier(props.llmModelIdentifier)
    && props.llmModelIdentifier !== props.seedModelIdentifier) {
    emit('update:llmModelIdentifier', '');
    emit('update:llmConfig', null);
  }
}, { immediate: true });

function updateRuntimeKind(value: string): void {
  if (value === normalizedStoredRuntimeKind.value) return;
  emit('update:runtimeKind', value);
  emit('update:llmModelIdentifier', '');
  emit('update:llmConfig', null);
}
function updateModel(value: string): void {
  if (value === props.llmModelIdentifier) return;
  emit('update:llmModelIdentifier', value);
  emit('update:llmConfig', null);
}
function retry(): void { void reloadModelsForRuntime(resolveEffectiveScopedRuntimeKind(effectiveRuntimeKind.value)); }
</script>
