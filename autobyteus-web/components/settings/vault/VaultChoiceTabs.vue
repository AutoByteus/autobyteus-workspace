<template>
  <!-- One control for "one of these is active": Gemini's modes, the web-search service, the vault. Choosing shows it; its own button makes it active. -->
  <div class="inline-flex max-w-full flex-wrap gap-1 rounded-lg max-sm:gap-0.5 border border-gray-200 bg-gray-100 p-1" role="tablist" :aria-label="label">
    <button
      v-for="(option, index) in options" :key="option.id" type="button" role="tab" :aria-selected="modelValue === option.id" :tabindex="modelValue === option.id ? 0 : -1"
      class="inline-flex min-h-8 max-lg:min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium max-sm:px-1.5 max-sm:text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      :class="modelValue === option.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'"
      :data-testid="`vault-choice-${option.id}`" @click="emit('update:modelValue', option.id)"
      @keydown.right.prevent="move($event, index, 1)" @keydown.left.prevent="move($event, index, -1)"
    >
      <span v-if="active === option.id" class="h-2 w-2 rounded-full bg-green-500" aria-hidden="true"></span>{{ option.name }}<span v-if="active === option.id" class="sr-only">{{ t('settings.vault.active') }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { useLocalization } from '~/composables/useLocalization'

const props = defineProps<{ options: { id: string; name: string }[]; modelValue: string; active: string | null; label: string }>()
const emit = defineEmits<{ (event: 'update:modelValue', id: string): void }>()
const { t } = useLocalization()
const move = (event: KeyboardEvent, index: number, step: number) => {
  const next = (index + step + props.options.length) % props.options.length
  emit('update:modelValue', props.options[next]!.id)
  ;((event.currentTarget as HTMLElement).parentElement!.children[next] as HTMLElement).focus()
}
</script>
