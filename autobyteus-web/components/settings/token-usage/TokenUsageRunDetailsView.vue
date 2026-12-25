<template>
  <div class="h-full min-h-0 overflow-auto">
    <div class="pb-6 pt-5 md:pb-8" :class="pageSides">
      <section :aria-label="t('settings.components.settings.TokenUsageAnalytics.runControls')">
        <p class="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500" :title="runsBefore" data-testid="runs-with-usage">{{ t('usage.stats.runsWithUsage') }}</p>
        <div class="mt-1 flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-2 max-sm:w-full">
            <input
              id="token-usage-start-date"
              v-model="startDate"
              type="date"
              class="min-w-0 max-sm:flex-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-medium text-slate-800 focus:border-blue-500 focus:ring-blue-500"
              :aria-label="t('settings.components.settings.TokenUsageStatistics.startDateAriaLabel')"
              :max="endDate"
            >
            <span class="text-sm text-slate-400">{{ t('settings.components.settings.TokenUsageStatistics.rangeSeparator') }}</span>
            <input
              id="token-usage-end-date"
              v-model="endDate"
              type="date"
              class="min-w-0 max-sm:flex-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-medium text-slate-800 focus:border-blue-500 focus:ring-blue-500"
              :aria-label="t('settings.components.settings.TokenUsageStatistics.endDateAriaLabel')"
              :min="startDate"
            >
          </div>
          <button
            :class="primaryButton"
            :disabled="store.loading"
            @click="fetchStatistics"
          >
            {{ store.loading ? t('settings.components.settings.TokenUsageStatistics.loadingStatistics') : t('settings.components.settings.TokenUsageStatistics.fetchStatistics') }}
          </button>
        </div>
        <p v-if="dateError" class="mt-3 text-sm text-rose-700" role="alert">{{ dateError }}</p>
        <p class="mt-3 text-sm text-slate-600" data-testid="run-details-meaning">{{ t('usage.stats.wholeLife') }}</p>
      </section>

      <div v-if="store.loading" class="mt-4 flex flex-col items-center justify-center gap-3 py-20 text-slate-600" aria-busy="true">
        <div class="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-b-blue-600"></div>
        <div>{{ t('settings.components.settings.TokenUsageStatistics.loadingStatisticsLong') }}</div>
      </div>

      <div v-else-if="displayError" class="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900" role="alert">
        {{ displayError }}
      </div>

      <div v-else-if="!store.taskRows.length" class="mt-4 border-t border-gray-200 pt-6 text-slate-600">
        <div class="font-semibold text-slate-900">{{ t('usage.stats.noRuns') }}</div>
      </div>

      <TokenUsageTaskStatisticsTable v-else class="mt-5" :rows="store.taskRows" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useUsageFormat } from '~/components/usage/usageFormatting';
import { useTokenUsageRunStatisticsStore } from '~/stores/tokenUsageRunStatistics';
import TokenUsageTaskStatisticsTable from './TokenUsageTaskStatisticsTable.vue';
import { pageSides, primaryButton } from '~/components/settings/styles/settingsStyles';

const store = useTokenUsageRunStatisticsStore();
const { t, day } = useUsageFormat();
/** Until that day only a run's first and last use were recorded. */
const runsBefore = computed(() => (store.countsFrom ? t('usage.stats.runsBefore', { date: day(store.countsFrom) }) : undefined));
const startDate = ref('');
const endDate = ref('');
const dateError = ref('');
const displayError = computed(() => store.error?.includes('TOKEN_USAGE_HISTORY_MIGRATION_REQUIRED')
  ? t('settings.components.settings.TokenUsageStatistics.historyMigrationRequired')
  : store.error ? t('usage.unavailable') : '');

const fetchStatistics = async (): Promise<void> => {
  dateError.value = '';
  if (!startDate.value || !endDate.value) {
    dateError.value = t('settings.components.settings.TokenUsageStatistics.selectDatesAlert');
    return;
  }
  if (startDate.value > endDate.value) {
    dateError.value = t('settings.components.settings.TokenUsageAnalytics.invalidDateOrder');
    return;
  }
  try {
    await store.fetchStatistics(startDate.value, endDate.value);
  } catch {
    // The store exposes the user-facing recoverable state.
  }
};

onMounted(() => {
  const today = new Date();
  const lastWeek = new Date(today);
  lastWeek.setDate(today.getDate() - 7);
  startDate.value = lastWeek.toISOString().split('T')[0] ?? '';
  endDate.value = today.toISOString().split('T')[0] ?? '';
  void fetchStatistics();
});
</script>
