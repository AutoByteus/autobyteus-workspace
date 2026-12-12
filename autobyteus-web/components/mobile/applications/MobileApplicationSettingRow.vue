<template>
  <!-- autobyteus-781 (UIS-005, DEC-017), autobyteus-789 (DC-P01..P04, REQ-013..017): one of the application's settings in
       Configure, for every application. Every kind is the same row (MobileSettingRowShell) with the field's description
       under it and the node's refusal there: text and number open a sheet with a field, a choice the choice sheet, a
       multi-choice the check-box sheet; on/off is a switch; a key shows only its state, with a lock (DEC-017). -->
  <MobileTextSheet
    v-if="draft.kind === 'text' || draft.kind === 'number'"
    :model-value="draft.value"
    :kind="draft.kind"
    :label="field.label"
    :help="help"
    :error="error"
    :min="field.kind === 'number' ? field.min ?? null : null"
    :max="field.kind === 'number' ? field.max ?? null : null"
    :max-length="field.kind === 'text' ? field.maxLength : undefined"
    :disabled="disabled"
    :test-id="testId"
    @update:model-value="emit('update:draft', { kind: draft.kind, value: $event })"
  />
  <MobileChoiceSheet
    v-else-if="draft.kind === 'choice' && field.kind === 'choice'"
    :model-value="draft.value"
    :label="field.label"
    :items="field.options.map((option) => ({ id: option.value, label: option.label }))"
    :help="help"
    :error="error"
    :disabled="disabled"
    :test-id="testId"
    @update:model-value="emit('update:draft', { kind: 'choice', value: $event })"
  />
  <MobileMultiChoiceSheet
    v-else-if="draft.kind === 'multiChoice' && field.kind === 'multiChoice'"
    :model-value="draft.value"
    :label="field.label"
    :options="field.options"
    :help="help"
    :error="error"
    :disabled="disabled"
    :test-id="testId"
    @update:model-value="emit('update:draft', { kind: 'multiChoice', value: $event })"
  />
  <MobileSettingRowShell
    v-else-if="draft.kind === 'boolean'"
    kind="switch"
    :label="field.label"
    :checked="draft.value === true"
    :help="help"
    :error="error"
    :disabled="disabled"
    :test-id="testId"
    @toggle="emit('update:draft', { kind: 'boolean', value: $event })"
  />
  <MobileSettingRowShell
    v-else
    kind="static"
    :label="field.label"
    :value="keyState"
    :value-tone="keyState === 'Saved' ? 'text-slate-600' : 'font-medium text-amber-700'"
    :help="help"
    :error="error"
    :test-id="testId"
  >
    <template #trailing>
      <Icon icon="heroicons:lock-closed-20-solid" class="h-5 w-5 flex-shrink-0 text-slate-300" role="img" aria-label="Changed on your computer" />
    </template>
  </MobileSettingRowShell>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed } from 'vue';
import type { ApplicationConfigurationFieldDeclaration, ApplicationConfigurationFieldState } from '@autobyteus/application-sdk-contracts';
import MobileSettingRowShell from '~/components/mobile/MobileSettingRowShell.vue';
import MobileChoiceSheet from '~/components/mobile/newRun/MobileChoiceSheet.vue';
import MobileMultiChoiceSheet from '~/components/mobile/newRun/MobileMultiChoiceSheet.vue';
import MobileTextSheet from '~/components/mobile/newRun/MobileTextSheet.vue';
import type { ApplicationConfigurationDraft } from '~/composables/useApplicationConfiguration';

const props = withDefaults(defineProps<{
  field: ApplicationConfigurationFieldDeclaration;
  state: ApplicationConfigurationFieldState | null;
  draft: ApplicationConfigurationDraft;
  disabled: boolean;
  /** The node's reason when Save refused this setting. */
  error?: string;
}>(), { error: '' });
const emit = defineEmits<{ (event: 'update:draft', value: ApplicationConfigurationDraft): void }>();

const testId = computed(() => `mobile-application-setting-${props.field.key}`);
const help = computed(() => props.field.description ?? '');

/** The desktop's words for a key: shown only (DEC-017). */
const keyState = computed(() => {
  const state = props.state?.kind === 'SECRET' ? props.state.secretState : 'NOT_SET';
  if (state === 'UNAVAILABLE') return 'Can’t be saved right now';
  return state === 'SET' ? 'Saved' : 'Not set';
});
</script>
