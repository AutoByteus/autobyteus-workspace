<template>
  <!-- the "needs you" mark on the corner of a button that leads to the list. The
       button's own name says it. -->
  <span class="absolute flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-white ring-2 ring-white" :class="place" data-test="waiting-badge" aria-hidden="true">
    <Icon icon="heroicons:hand-raised-20-solid" class="h-3 w-3" />
  </span>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'

withDefaults(defineProps<{ place?: string }>(), { place: 'right-0 top-0' })
</script>
