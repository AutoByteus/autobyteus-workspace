import { computed, watch } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import {
  projectHistoricalModelConfigFields,
  type HistoricalModelConfigControlField,
  type HistoricalModelConfigResidualField,
} from '~/utils/historicalModelConfigFields';
import { applyModelConfigSchemaDefaults, sanitizeModelConfigAgainstSchema, type UiModelConfigSchema } from '~/utils/llmConfigSchema';
import {
  applyThinkingDependentEdit,
  applyThinkingToggle,
  getThinkingControlState,
  getThinkingToggleOwnedParamKeys,
} from '~/utils/llmThinkingConfigAdapter';

type ModelConfig = Record<string, unknown> | null;

/** What a model-settings presentation is given (its props). */
export type ModelConfigEditingInput = Readonly<{
  schema: UiModelConfigSchema | null;
  modelConfig: Record<string, unknown> | null | undefined;
  disabled?: boolean;
  readOnly?: boolean;
  applyDefaults?: boolean;
  historical?: boolean;
  preserveInvalidDraft?: boolean;
  validationErrors?: Readonly<Record<string, string>>;
}>;

const configsEqual = (left: Record<string, unknown> | null | undefined, right: Record<string, unknown> | null | undefined) =>
  JSON.stringify(left ?? null) === JSON.stringify(right ?? null);

/**
 * The model-setting edit rules, once, for the desktop's `ModelConfigSection` and the phone's `MobileModelSettingRows`
 * (autobyteus-789 AR-006): the Thinking control (state, toggle, read-only reason, its validation error), the other
 * settings (the schema without the toggle-owned keys) and their edits (a thinking-dependent value turns Thinking on),
 * defaults and sanitizing written as automatic changes, and a historical run's projection. `write` receives every
 * change (`automatic`: a default or sanitize write, not the user's); nothing is written when `readOnly`.
 */
export function useModelConfigEditing(
  input: ModelConfigEditingInput,
  write: (config: ModelConfig, automatic: boolean) => void,
) {
  const { t } = useLocalization();
  const emitConfig = (config: ModelConfig, automatic = false): void => {
    if (input.readOnly) return;
    write(config ?? null, automatic);
  };

  const historicalFields = computed(() => (input.historical ? projectHistoricalModelConfigFields(input.modelConfig, input.schema) : []));
  const presentedSchema = computed<UiModelConfigSchema | null>(() => {
    if (!input.historical) return input.schema;
    const entries = historicalFields.value
      .filter((field): field is HistoricalModelConfigControlField => field.kind === 'current_control')
      .map((field) => [field.key, field.schema]);
    return entries.length ? Object.fromEntries(entries) : null;
  });
  const presentedModelConfig = computed<ModelConfig>(() => {
    if (!input.historical) return input.modelConfig ?? null;
    const entries = historicalFields.value
      .filter((field): field is HistoricalModelConfigControlField => field.kind === 'current_control' && field.hasExplicitStoredValue)
      .map((field) => [field.key, field.storedValue]);
    return entries.length ? Object.fromEntries(entries) : null;
  });
  const historicalResiduals = computed<readonly HistoricalModelConfigResidualField[]>(() =>
    historicalFields.value.filter((field): field is HistoricalModelConfigResidualField => field.kind === 'historical_residual'));
  const hasSchema = computed(() => !!presentedSchema.value && Object.keys(presentedSchema.value).length > 0);

  const thinkingControlState = computed(() => getThinkingControlState(presentedSchema.value, presentedModelConfig.value));
  const validationErrors = computed(() => input.validationErrors ?? {});
  const thinkingValidationError = computed(() => getThinkingToggleOwnedParamKeys(presentedSchema.value)
    .map((key) => validationErrors.value[key])
    .find((message): message is string => Boolean(message)) ?? null);
  const thinkingReadOnlyReason = computed(() => {
    if (!thinkingControlState.value.enabled || thinkingControlState.value.canDisable) return undefined;
    return thinkingControlState.value.toggleOwnedKeys.length === 0
      ? t('workspace.runModelConfig.thinkingAdvancedOnly')
      : t('workspace.components.workspace.config.ModelConfigSection.thinking_configuration_not_available_for_this_model');
  });
  const thinkingToggleDisabled = computed(() => {
    if (input.disabled) return true;
    return thinkingControlState.value.enabled ? !thinkingControlState.value.canDisable : !thinkingControlState.value.canEnable;
  });
  /** The settings other than the Thinking toggle's own. */
  const otherSchema = computed<UiModelConfigSchema>(() => {
    const toggleOwnedKeys = new Set(getThinkingToggleOwnedParamKeys(presentedSchema.value));
    return Object.fromEntries(Object.entries(presentedSchema.value ?? {}).filter(([key]) => !toggleOwnedKeys.has(key)));
  });

  /** Turns Thinking on or off by the adapter's rules; writes only a real change. */
  const setThinking = (enabled: boolean): void => {
    const updated = applyThinkingToggle(input.schema ?? null, enabled, input.modelConfig ?? null);
    if (!configsEqual(updated ?? null, input.modelConfig ?? null)) emitConfig(updated ?? null);
  };
  /** A user's edit of the other settings: a thinking-dependent value chosen while Thinking is off turns it on. */
  const editOther = (next: ModelConfig): void => {
    emitConfig(applyThinkingDependentEdit(presentedSchema.value, presentedModelConfig.value, next));
  };

  // Automatic writes (sanitize first, then defaults) go straight through and never turn Thinking on.
  const sanitizeIfNeeded = (): boolean => {
    if (input.historical || input.readOnly || input.preserveInvalidDraft || !hasSchema.value) return false;
    const sanitized = sanitizeModelConfigAgainstSchema(input.schema ?? null, input.modelConfig ?? null);
    if (configsEqual(sanitized, input.modelConfig ?? null)) return false;
    emitConfig(sanitized, true);
    return true;
  };
  const applyDefaultsIfNeeded = (): void => {
    if (input.historical || input.readOnly || !hasSchema.value || !input.applyDefaults) return;
    const next = applyModelConfigSchemaDefaults(input.schema ?? null, input.modelConfig ?? null);
    if (!configsEqual(next, input.modelConfig ?? null)) emitConfig(next, true);
  };
  watch(
    () => [input.schema, input.modelConfig, input.applyDefaults],
    () => { if (!sanitizeIfNeeded()) applyDefaultsIfNeeded(); },
    { immediate: true },
  );

  return {
    presentedSchema,
    presentedModelConfig,
    historicalResiduals,
    hasSchema,
    thinkingControlState,
    thinkingValidationError,
    thinkingReadOnlyReason,
    thinkingToggleDisabled,
    otherSchema,
    validationErrors,
    setThinking,
    editOther,
  };
}
