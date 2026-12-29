<template>
  <!-- autobyteus-950 (U "Unpair and Remove"): asked under the row; one line says what ends, one what he can do after it. -->
  <div class="text-sm" role="alertdialog" :aria-labelledby="titleId" :aria-describedby="textId" :data-testid="`node-unpair-confirm-${rowKey}`" @keydown.esc.prevent="emit('cancel')">
    <p :id="titleId" class="nr-line font-medium text-slate-900">{{ t(`${NODES_PAGE_KEY}dialog.offTitle`, { name }) }}</p>
    <div :id="textId" class="leading-5 text-slate-600">
      <p>{{ what }}</p>
      <p>{{ after }}</p>
    </div>
    <div class="mt-2 flex gap-2">
      <button type="button" class="h-8 rounded-md bg-red-600 px-3 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-1" :data-testid="`node-unpair-yes-${rowKey}`" @click="emit('confirm')">{{ t('nodes.privateNetwork.unpair') }}</button>
      <button ref="cancelButton" type="button" class="h-8 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :data-testid="`node-unpair-cancel-${rowKey}`" @click="emit('cancel')">{{ t('nodes.privateNetwork.cancel') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, useId } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { NODES_PAGE_KEY } from '~/utils/nodeConnectionErrorText'

defineProps<{ rowKey: string; name: string; what: string; after: string }>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()
const { t } = useLocalization()
const titleId = `node-unpair-title-${useId()}`
const textId = `node-unpair-text-${useId()}`
const cancelButton = ref<HTMLButtonElement | null>(null)
onMounted(() => cancelButton.value?.focus())
</script>
