<template>
  <!-- autobyteus-808: Delete a kept computer, Close an agent's computer: asked first, saying what goes and what stays. -->
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" :data-testid="`${testid}-overlay`" @click.self="emit('cancel')" @keydown.esc="emit('cancel')">
    <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl" role="alertdialog" aria-modal="true" :aria-label="title" :data-testid="`${testid}-dialog`">
      <h3 class="text-lg font-semibold text-gray-900">{{ title }}</h3>
      <p class="mt-2 text-sm leading-6 text-gray-600">{{ text }}</p>
      <div class="mt-6 flex justify-end gap-2">
        <button ref="cancel" type="button" class="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :data-testid="`${testid}-cancel`" @click="emit('cancel')">{{ t('sharedFolders.cancel') }}</button>
        <button
          type="button"
          class="rounded-md px-4 py-2 text-sm font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          :class="danger ? 'bg-red-600 hover:bg-red-700 focus-visible:ring-red-500' : 'bg-blue-600 hover:bg-blue-700 focus-visible:ring-blue-500'"
          :data-testid="`${testid}-confirm`"
          @click="emit('confirm')"
        >{{ confirm }}</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useLocalization } from '~/composables/useLocalization';

defineProps<{ testid: string; title: string; text: string; confirm: string; danger?: boolean }>();
const emit = defineEmits<{ (event: 'cancel'): void; (event: 'confirm'): void }>();
const { t } = useLocalization();
const cancel = ref<HTMLButtonElement | null>(null);
onMounted(() => cancel.value?.focus());
</script>
