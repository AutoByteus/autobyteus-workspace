<template>
  <!-- autobyteus-789 (DC-P06, UC-017): the chosen model's settings on the phone (Configure, New run, Run settings) as the
       phone's rows, over the desktop's edit rules (useModelConfigEditing). Thinking is a switch with its read-only reason
       as help; every other setting is a row: a choice opens the choice sheet with the setting's description as its note
       ("Default" added when the schema has no default), a number or text opens the text sheet, on/off is a switch. -->
  <div v-if="hasSchema" data-testid="mobile-model-settings">
    <MobileSettingRowShell
      v-if="thinkingControlState.supported"
      kind="switch"
      label="Thinking"
      :checked="thinkingControlState.enabled"
      :disabled="thinkingToggleDisabled"
      :help="thinkingReadOnlyReason ?? ''"
      :error="thinkingValidationError ?? ''"
      :test-id="`${idPrefix}-model-setting-thinking`"
      @toggle="setThinking"
    />
    <template v-for="(param, key) in otherSchema" :key="key">
      <MobileChoiceSheet
        v-if="param.enum"
        :model-value="choiceValue(String(key), param)"
        :label="labelOf(String(key), param)"
        :items="choiceItems(param)"
        :sheet-note="param.description ?? ''"
        :error="validationErrors[String(key)] ?? ''"
        :disabled="disabled"
        :test-id="`${idPrefix}-model-setting-${key}`"
        @update:model-value="pick(String(key), param, $event)"
      />
      <MobileSettingRowShell
        v-else-if="param.type === 'boolean'"
        kind="switch"
        :label="labelOf(String(key), param)"
        :checked="config[String(key)] === true"
        :error="validationErrors[String(key)] ?? ''"
        :disabled="disabled"
        :test-id="`${idPrefix}-model-setting-${key}`"
        @toggle="update(String(key), $event)"
      />
      <MobileTextSheet
        v-else
        :kind="param.type === 'integer' ? 'number' : param.type === 'number' ? 'decimal' : 'text'"
        :model-value="config[String(key)] === undefined || config[String(key)] === null ? '' : String(config[String(key)])"
        :label="labelOf(String(key), param)"
        :help="param.description ?? ''"
        :min="param.minimum ?? null"
        :max="param.maximum ?? null"
        :error="validationErrors[String(key)] ?? ''"
        :disabled="disabled"
        :test-id="`${idPrefix}-model-setting-${key}`"
        @update:model-value="typed(String(key), param, $event)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import MobileSettingRowShell from '~/components/mobile/MobileSettingRowShell.vue';
import MobileChoiceSheet from '~/components/mobile/newRun/MobileChoiceSheet.vue';
import MobileTextSheet from '~/components/mobile/newRun/MobileTextSheet.vue';
import { useModelConfigEditing } from '~/composables/useModelConfigEditing';
import { getValidSchemaDefault, resolveEffectiveConfigValue, type UiModelConfigSchema } from '~/utils/llmConfigSchema';

type Param = UiModelConfigSchema[string];
const DEFAULT_OPTION = '__default__';

const props = withDefaults(defineProps<{
  schema: UiModelConfigSchema;
  modelConfig: Record<string, unknown> | null | undefined;
  disabled?: boolean;
  applyDefaults?: boolean;
  validationErrors?: Readonly<Record<string, string>>;
  idPrefix?: string;
}>(), { disabled: false, applyDefaults: false, validationErrors: undefined, idPrefix: 'mobile-run' });
const emit = defineEmits<{ (event: 'update:config', value: Record<string, unknown> | null): void }>();

const {
  presentedModelConfig, hasSchema, thinkingControlState, thinkingValidationError, thinkingReadOnlyReason,
  thinkingToggleDisabled, otherSchema, validationErrors, setThinking, editOther,
} = useModelConfigEditing(props, (config) => emit('update:config', config));

const config = computed<Record<string, unknown>>(() => presentedModelConfig.value ?? {});
/** The desktop's label: the schema title, else the key in words ("reasoning_effort" → "Reasoning Effort"). */
const labelOf = (key: string, param: Param): string => param.title
  ?? key.split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
const choiceItems = (param: Param) => [
  ...(getValidSchemaDefault(param) === undefined ? [{ id: DEFAULT_OPTION, label: 'Default' }] : []),
  ...(param.enum ?? []).map((option) => ({ id: String(option), label: String(option) })),
];
const choiceValue = (key: string, param: Param): string => {
  const value = resolveEffectiveConfigValue(param, config.value[key]);
  return value === undefined ? DEFAULT_OPTION : String(value);
};

/** As the desktop's advanced settings: a value replaces the key, `undefined` removes it, an empty config is `null`. */
function update(key: string, value: unknown): void {
  const next = { ...config.value };
  if (value === undefined) delete next[key];
  else next[key] = value;
  editOther(Object.keys(next).length ? next : null);
}
function pick(key: string, param: Param, id: string): void {
  update(key, id === DEFAULT_OPTION ? undefined : (param.enum ?? []).find((option) => String(option) === id) ?? id);
}
function typed(key: string, param: Param, text: string): void {
  if (param.type !== 'integer' && param.type !== 'number') { update(key, text); return; }
  const parsed = Number(text);
  update(key, text === '' || Number.isNaN(parsed) ? undefined : parsed);
}
</script>
