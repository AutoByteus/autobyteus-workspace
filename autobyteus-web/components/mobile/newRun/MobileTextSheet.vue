<template>
  <!-- autobyteus-789 (DC-P03, REQ-015): a text or number setting on the phone. The shared row (MobileSettingRowShell) with
       "Not set" in grey when empty; a tap opens a sheet with a real field (bordered, focused at once), the help under it,
       and Done. Enter is Done; × keeps the saved row value. Number: the number keyboard and digits only (`decimal`: also a
       sign and a point, for a model setting such as temperature); with no help of its own, its range is the help
       ("From 1 to 20."). -->
  <MobileSettingRowShell
    :label="label"
    :test-id="testId"
    :value="modelValue"
    placeholder="Not set"
    :expanded="isOpen"
    :help="help"
    :error="error"
    :disabled="disabled"
    @open="open"
  >
    <MobileBottomSheet v-if="isOpen" :title="label" :test-id="`${testId}-sheet`" @close="isOpen = false">
      <div class="px-4 pb-2">
        <input
          v-model="text"
          type="text"
          :inputmode="kind === 'number' ? 'numeric' : kind === 'decimal' ? 'decimal' : 'text'"
          :maxlength="maxLength"
          class="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          :placeholder="kind === 'text' ? 'Not set' : ''"
          :aria-label="label"
          :aria-describedby="sheetHelp ? `${testId}-sheet-help` : undefined"
          autocomplete="off"
          data-autofocus
          :data-testid="`${testId}-input`"
          @input="onInput"
          @keydown.enter.prevent="done"
        >
        <p v-if="sheetHelp" :id="`${testId}-sheet-help`" class="mt-2 text-[0.8125rem] leading-5 text-slate-500">{{ sheetHelp }}</p>
      </div>
      <template #footer>
        <button type="button" class="h-12 w-full rounded-xl bg-blue-600 text-base font-semibold text-white active:bg-blue-700" :data-testid="`${testId}-done`" @click="done">Done</button>
      </template>
    </MobileBottomSheet>
  </MobileSettingRowShell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import MobileBottomSheet from '~/components/mobile/MobileBottomSheet.vue';
import MobileSettingRowShell from '~/components/mobile/MobileSettingRowShell.vue';

const props = withDefaults(defineProps<{
  label: string;
  /** The value as text ('' = not set). */
  modelValue: string;
  testId: string;
  kind?: 'text' | 'number' | 'decimal';
  help?: string;
  error?: string;
  min?: number | null;
  max?: number | null;
  maxLength?: number;
  disabled?: boolean;
}>(), { kind: 'text', help: '', error: '', min: null, max: null, maxLength: undefined, disabled: false });
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const isOpen = ref(false);
const text = ref('');
const sheetHelp = computed(() => props.help
  || (props.kind !== 'text' && props.min !== null && props.max !== null ? `From ${props.min} to ${props.max}.` : ''));
function open(): void { text.value = props.modelValue; isOpen.value = true; }
/** A number takes digits only, a decimal also a sign and a point (the node checks the rest). */
function onInput(): void {
  if (props.kind === 'number') text.value = text.value.replace(/[^\d]/g, '');
  else if (props.kind === 'decimal') text.value = text.value.replace(/[^\d.-]/g, '');
}
function done(): void {
  emit('update:modelValue', props.kind === 'text' ? text.value.trim() : text.value);
  isOpen.value = false;
}
</script>
