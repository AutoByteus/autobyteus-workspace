<template>
  <!-- autobyteus-781 (UIS-005, VIS-017, VIS-019): one of the application's settings in Configure, an h-14 row with the
       label on the left and the value on the right. A key shows only its state, with a lock (DEC-017); every other setting
       is edited here. -->
  <div class="flex min-h-[3.5rem] items-center gap-3 border-b border-slate-100" :data-testid="`mobile-application-setting-${field.key}`">
    <label :for="inputId" class="w-24 flex-shrink-0 text-[0.9375rem] leading-5 text-slate-500">{{ field.label }}</label>
    <template v-if="field.kind === 'secret'">
      <span :id="inputId" class="min-w-0 flex-1 text-right text-[0.9375rem] leading-5" :class="keyState === 'Saved' ? 'text-slate-600' : 'font-medium text-amber-700'" :data-testid="`mobile-application-key-state-${field.key}`">{{ keyState }}</span>
      <Icon icon="heroicons:lock-closed-20-solid" class="h-4 w-4 flex-shrink-0 text-slate-300" role="img" aria-label="Changed on your computer" />
    </template>
    <input
      v-else-if="draft.kind === 'text'"
      :id="inputId"
      :value="draft.value"
      type="text"
      :class="INPUT"
      placeholder="Enter"
      :disabled="disabled"
      @input="emit('update:draft', { kind: 'text', value: valueOf($event) })"
    >
    <input
      v-else-if="draft.kind === 'number'"
      :id="inputId"
      :value="draft.value"
      type="text"
      inputmode="numeric"
      :class="INPUT"
      placeholder="Enter"
      :disabled="disabled"
      @input="onNumberInput"
    >
    <span v-else-if="draft.kind === 'boolean'" class="flex min-w-0 flex-1 justify-end">
      <input :id="inputId" :checked="draft.value === true" type="checkbox" class="h-6 w-6 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500" :disabled="disabled" @change="emit('update:draft', { kind: 'boolean', value: ($event.target as HTMLInputElement).checked })">
    </span>
    <select v-else-if="draft.kind === 'choice' && field.kind === 'choice'" :id="inputId" :value="draft.value" :class="INPUT" :disabled="disabled" @change="emit('update:draft', { kind: 'choice', value: valueOf($event) })">
      <option value="">Choose</option>
      <option v-for="option in field.options" :key="option.value" :value="option.value">{{ option.label }}</option>
    </select>
    <select v-else-if="draft.kind === 'multiChoice' && field.kind === 'multiChoice'" :id="inputId" multiple :class="INPUT" :disabled="disabled" @change="onMultiChoice">
      <option v-for="option in field.options" :key="option.value" :value="option.value" :selected="draft.value.includes(option.value)">{{ option.label }}</option>
    </select>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed } from 'vue';
import type { ApplicationConfigurationFieldDeclaration, ApplicationConfigurationFieldState } from '@autobyteus/application-sdk-contracts';
import type { ApplicationConfigurationDraft } from '~/composables/useApplicationConfiguration';

const props = defineProps<{
  field: ApplicationConfigurationFieldDeclaration;
  state: ApplicationConfigurationFieldState | null;
  draft: ApplicationConfigurationDraft;
  disabled: boolean;
}>();
const emit = defineEmits<{ (event: 'update:draft', value: ApplicationConfigurationDraft): void }>();

const INPUT = 'h-11 min-w-0 flex-1 truncate rounded-lg border-0 bg-transparent px-2 text-right text-base font-medium text-slate-900 placeholder:font-normal placeholder:text-blue-700 focus:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500';
const inputId = computed(() => `mobile-app-setting-${props.field.key}`);
const valueOf = (event: Event): string => (event.target as HTMLInputElement | HTMLSelectElement).value;

/** The desktop's words for a key: shown only (DEC-017). */
const keyState = computed(() => {
  const state = props.state?.kind === 'SECRET' ? props.state.secretState : 'NOT_SET';
  if (state === 'UNAVAILABLE') return 'Can’t be saved right now';
  return state === 'SET' ? 'Saved' : 'Not set';
});

/** A number setting takes digits only (the node checks the rest). */
const onNumberInput = (event: Event): void => {
  const input = event.target as HTMLInputElement;
  const digits = input.value.replace(/[^\d]/g, '');
  if (digits !== input.value) input.value = digits;
  emit('update:draft', { kind: 'number', value: digits });
};
const onMultiChoice = (event: Event): void => {
  const options = Array.from((event.target as HTMLSelectElement).selectedOptions).map((option) => option.value);
  emit('update:draft', { kind: 'multiChoice', value: options });
};
</script>
