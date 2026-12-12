<template>
  <!-- autobyteus-808 UIS-006 (SR-020, DEC-039): another node's window with no agents of its own (a computer With
       AutoByteus starts with none) says so, with the way to make one. Ported from the mock's ComputerAgentsEmpty.vue. -->
  <div class="mx-auto mt-10 max-w-xl px-6 text-center" data-testid="computer-agents-empty">
    <div class="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600" aria-hidden="true">
      <svg class="h-6 w-6" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.75" y="3.75" width="14.5" height="10" rx="1.5" /><path d="M7 16.5h6M10 13.75v2.75" stroke-linecap="round" /></svg>
    </div>
    <h2 class="mt-4 text-lg font-semibold text-gray-900">{{ t('computers.using.emptyTitle', { name }) }}</h2>
    <p class="mt-1 text-sm leading-6 text-gray-600">{{ t('computers.using.emptyLine') }}</p>
    <button
      type="button"
      class="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
      data-testid="computer-agents-new"
      @click="emit('create')"
    >
      <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11" stroke-linecap="round" /></svg>
      {{ t('computers.using.newAgent') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { useLocalization } from '~/composables/useLocalization';

defineProps<{ name: string }>();
const emit = defineEmits<{ (event: 'create'): void }>();
const { t } = useLocalization();
</script>
