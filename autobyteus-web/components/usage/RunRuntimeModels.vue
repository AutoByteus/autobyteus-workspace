<template>
  <!-- What a run used, per runtime and model. With one, its parts; with more, each has a row that opens. -->
  <RuntimeModelUsageParts v-if="runtimeModels.length === 1" :row="runtimeModels[0]!" paid />
  <RuntimeModelUsageList v-else :rows="runtimeModels" />
</template>

<script setup lang="ts">
import RuntimeModelUsageList from './RuntimeModelUsageList.vue';
import RuntimeModelUsageParts from './RuntimeModelUsageParts.vue';
import type { RuntimeModelUsage } from '~/types/usageFigures';

defineProps<{ runtimeModels: readonly RuntimeModelUsage[] }>();
</script>
