<template>
  <!-- the hand, directly after a row's name: its agent waits for the user, or the row is
       folded over one that does. A long name gives way to it. -->
  <span v-if="waiting" class="ml-1 inline-flex flex-shrink-0 items-center self-center text-amber-500" :title="t('userRequest.waiting')" data-test="waiting-mark">
    <Icon icon="heroicons:hand-raised-20-solid" class="h-3.5 w-3.5" aria-hidden="true" />
    <span class="sr-only">{{ t('userRequest.waiting') }}</span>
  </span>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'

defineProps<{ waiting: boolean }>()
const { t } = useLocalization()
</script>
