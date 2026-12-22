<template>
  <!-- autobyteus-789 (DC-P01, DC-P02, DC-P04): the phone's one setting row. The label takes the width it needs, the value
       gives way and truncates (at most 55%), an empty value is grey; the help line runs under the row, and the node's
       refusal in red in the same place. `kind`: `sheet` (the row is a button that opens its sheet, given as the default
       slot), `switch` (an on/off switch in the row) or `static` (a value shown only, with the `trailing` slot, e.g. a
       key's lock). -->
  <section class="border-b border-slate-100 bg-white" :data-testid="testId" :aria-label="label">
    <button
      v-if="kind === 'sheet'"
      type="button"
      class="flex min-h-[3.5rem] w-full items-center gap-3 py-2 text-left active:bg-slate-50 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
      :disabled="disabled"
      :data-testid="`${testId}-toggle`"
      aria-haspopup="dialog"
      :aria-expanded="expanded"
      @click="$emit('open')"
    >
      <span class="min-w-0 flex-1 text-[0.9375rem] leading-5 text-slate-700">{{ label }}</span>
      <span class="min-w-0 max-w-[55%] flex-shrink-0 truncate text-right text-base" :class="valueClass" :data-testid="`${testId}-value`">{{ shownValue }}</span>
      <Icon icon="heroicons:chevron-right-20-solid" class="h-5 w-5 flex-shrink-0 text-slate-300" aria-hidden="true" />
    </button>
    <div v-else class="flex min-h-[3.5rem] w-full items-center gap-3 py-2">
      <span :id="`${testId}-label`" class="min-w-0 flex-1 text-[0.9375rem] leading-5" :class="kind === 'switch' && disabled ? 'text-slate-400' : 'text-slate-700'" >{{ label }}</span>
      <button
        v-if="kind === 'switch'"
        type="button"
        role="switch"
        :aria-checked="checked"
        :aria-labelledby="`${testId}-label`"
        :disabled="disabled"
        class="relative inline-flex h-7 w-12 flex-shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50"
        :class="checked ? 'bg-blue-600' : 'bg-slate-300'"
        :data-testid="`${testId}-switch`"
        @click="$emit('toggle', !checked)"
      >
        <span class="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform" :class="checked ? 'translate-x-[1.375rem]' : 'translate-x-0.5'" aria-hidden="true" />
      </button>
      <template v-else>
        <span class="min-w-0 max-w-[55%] flex-shrink-0 truncate text-right text-base" :class="valueClass" :data-testid="`${testId}-value`">{{ shownValue }}</span>
        <slot name="trailing" />
      </template>
    </div>
    <p v-if="help" class="-mt-1 pb-3 pr-8 text-[0.8125rem] leading-5 text-slate-500" :data-testid="`${testId}-help`">{{ help }}</p>
    <p v-if="error" class="-mt-1 pb-3 text-[0.8125rem] font-medium leading-5 text-red-700" role="alert" :data-testid="`${testId}-error`">{{ error }}</p>
    <slot />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Icon } from '@iconify/vue';

const props = withDefaults(defineProps<{
  label: string;
  testId: string;
  kind?: 'sheet' | 'switch' | 'static';
  /** The value shown; '' shows `placeholder` in grey. */
  value?: string;
  placeholder?: string;
  /** Overrides the value's colour (a key's state). */
  valueTone?: string;
  checked?: boolean;
  expanded?: boolean;
  help?: string;
  error?: string;
  disabled?: boolean;
}>(), { kind: 'sheet', value: '', placeholder: '', valueTone: '', checked: false, expanded: false, help: '', error: '', disabled: false });
defineEmits<{ open: []; toggle: [value: boolean] }>();

const shownValue = computed(() => props.value || props.placeholder);
const valueClass = computed(() => props.valueTone || (props.value ? 'font-medium text-slate-900' : 'text-slate-400'));
</script>
