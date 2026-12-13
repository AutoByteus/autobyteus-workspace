<template>
  <!-- autobyteus-789 (DC-P03, REQ-014): a multi-choice setting on the phone. The shared row (MobileSettingRowShell) with a
       summary ("All 9", "None", one or two by name, "6 of 9"); its sheet lists every option with a check box and "N of M
       chosen"; a tap turns one on or off and the sheet stays open; Done or × closes it, keeping the choices. -->
  <MobileSettingRowShell
    :label="label"
    :test-id="testId"
    :value="modelValue.length ? summary : ''"
    placeholder="None"
    :expanded="isOpen"
    :help="help"
    :error="error"
    :disabled="disabled"
    @open="isOpen = true"
  >
    <MobileBottomSheet v-if="isOpen" :title="label" :test-id="`${testId}-sheet`" @close="isOpen = false">
      <template #header="{ titleId }">
        <div class="min-w-0">
          <h2 :id="titleId" class="truncate text-lg font-semibold text-slate-900">{{ label }}</h2>
          <p class="text-[0.8125rem] text-slate-500" :data-testid="`${testId}-count`">{{ chosenCount }} of {{ options.length }} chosen</p>
        </div>
      </template>
      <div role="group" :aria-label="label">
        <button
          v-for="option in options"
          :key="option.value"
          type="button"
          role="checkbox"
          :aria-checked="modelValue.includes(option.value)"
          class="flex min-h-[3.5rem] w-full items-center gap-3 px-4 text-left active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
          :data-testid="`${testId}-option`"
          @click="toggle(option.value)"
        >
          <span
            class="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border-2"
            :class="modelValue.includes(option.value) ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white'"
            aria-hidden="true"
          >
            <Icon v-if="modelValue.includes(option.value)" icon="heroicons:check-16-solid" class="h-4 w-4" />
          </span>
          <span class="min-w-0 flex-1 truncate text-base text-slate-900">{{ option.label }}</span>
        </button>
      </div>
      <template #footer>
        <button type="button" class="h-12 w-full rounded-xl bg-blue-600 text-base font-semibold text-white active:bg-blue-700" :data-testid="`${testId}-done`" @click="isOpen = false">Done</button>
      </template>
    </MobileBottomSheet>
  </MobileSettingRowShell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { Icon } from '@iconify/vue';
import MobileBottomSheet from '~/components/mobile/MobileBottomSheet.vue';
import MobileSettingRowShell from '~/components/mobile/MobileSettingRowShell.vue';

const props = withDefaults(defineProps<{
  label: string;
  options: readonly { value: string; label: string }[];
  modelValue: readonly string[];
  testId: string;
  help?: string;
  error?: string;
  disabled?: boolean;
}>(), { help: '', error: '', disabled: false });
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>();

const isOpen = ref(false);
const chosen = computed(() => props.options.filter((option) => props.modelValue.includes(option.value)));
const chosenCount = computed(() => chosen.value.length);
/** "All 9" when every option is on, one or two by name ("Reddit, Hacker News"), else "6 of 9". */
const summary = computed(() => {
  if (chosen.value.length === props.options.length) return `All ${props.options.length}`;
  if (chosen.value.length <= 2) return chosen.value.map((option) => option.label).join(', ');
  return `${chosen.value.length} of ${props.options.length}`;
});
/** Keeps the options' order. */
function toggle(value: string): void {
  const on = props.modelValue.includes(value);
  emit('update:modelValue', props.options.map((option) => option.value)
    .filter((entry) => (entry === value ? !on : props.modelValue.includes(entry))));
}
</script>
