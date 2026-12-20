<template>
  <div class="flex h-full min-h-0 flex-col overflow-hidden">
    <div class="pt-2 md:pt-6" :class="pageSides">
      <div :class="tabList" role="tablist" :aria-label="t('settings.components.settings.TokenUsageAnalytics.viewLabel')">
        <button
          type="button"
          role="tab"
          :aria-selected="activeView === 'analytics'"
          :class="tabButton(activeView === 'analytics')"
          @click="activeView = 'analytics'"
        >
          {{ t('settings.components.settings.TokenUsageAnalytics.analytics') }}
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeView === 'runs'"
          :class="tabButton(activeView === 'runs')"
          @click="activeView = 'runs'"
        >
          {{ t('settings.components.settings.TokenUsageAnalytics.runDetails') }}
        </button>
      </div>
    </div>
    <TokenUsageAnalyticsView v-if="activeView === 'analytics'" />
    <TokenUsageRunDetailsView v-else />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import TokenUsageAnalyticsView from './token-usage/analytics/TokenUsageAnalyticsView.vue';
import TokenUsageRunDetailsView from './token-usage/TokenUsageRunDetailsView.vue';
import { pageSides, tabButton, tabList } from '~/components/settings/styles/settingsStyles';

const { t } = useLocalization();
const activeView = ref<'analytics' | 'runs'>('analytics');
</script>
