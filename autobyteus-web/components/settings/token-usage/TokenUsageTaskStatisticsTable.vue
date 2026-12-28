<template>
  <div class="md:overflow-x-auto">
    <!-- Below 768 px a run is a block: its name, its runtimes and models, then its figures side by side. -->
    <table class="w-full max-md:block md:min-w-[56rem] text-sm [&>*>tr>*:first-child]:pl-0 [&>*>tr>*:last-child]:pr-0">
      <thead class="max-md:hidden" :class="tableHead">
        <tr>
          <th class="px-3 py-3" :aria-sort="sortAriaSort('task')">
            <button
              :class="sortHeaderButtonClass('task')"
              type="button"
              :aria-label="sortButtonLabel('task', t('settings.components.settings.TokenUsageStatistics.taskRun'))"
              :title="sortButtonLabel('task', t('settings.components.settings.TokenUsageStatistics.taskRun'))"
              @click="toggleSort('task')"
            >
              <span>{{ t('settings.components.settings.TokenUsageStatistics.taskRun') }}</span>
              <span
                class="inline-flex h-3 w-2 flex-col justify-center gap-0.5"
                aria-hidden="true"
                data-sort-indicator
              >
                <span :class="sortTriangleClass('task', 'asc')" />
                <span :class="sortTriangleClass('task', 'desc')" />
              </span>
            </button>
          </th>
          <th class="px-3 py-3" :aria-sort="sortAriaSort('runtime')">
            <button
              :class="sortHeaderButtonClass('runtime')"
              type="button"
              :aria-label="sortButtonLabel('runtime', t('usage.runtimesAndModels'))"
              :title="sortButtonLabel('runtime', t('usage.runtimesAndModels'))"
              @click="toggleSort('runtime')"
            >
              <span>{{ t('usage.runtimesAndModels') }}</span>
              <span
                class="inline-flex h-3 w-2 flex-col justify-center gap-0.5"
                aria-hidden="true"
                data-sort-indicator
              >
                <span :class="sortTriangleClass('runtime', 'asc')" />
                <span :class="sortTriangleClass('runtime', 'desc')" />
              </span>
            </button>
          </th>
          <th class="px-3 py-3 text-right" :aria-sort="sortAriaSort('input')">
            <button
              :class="sortHeaderButtonClass('input', true)"
              type="button"
              :aria-label="sortButtonLabel('input', t('settings.components.settings.TokenUsageStatistics.input'))"
              :title="sortButtonLabel('input', t('settings.components.settings.TokenUsageStatistics.input'))"
              @click="toggleSort('input')"
            >
              <span>{{ t('settings.components.settings.TokenUsageStatistics.input') }}</span>
              <span
                class="inline-flex h-3 w-2 flex-col justify-center gap-0.5"
                aria-hidden="true"
                data-sort-indicator
              >
                <span :class="sortTriangleClass('input', 'asc')" />
                <span :class="sortTriangleClass('input', 'desc')" />
              </span>
            </button>
          </th>
          <th class="px-3 py-3 text-right" :aria-sort="sortAriaSort('output')">
            <button
              :class="sortHeaderButtonClass('output', true)"
              type="button"
              :aria-label="sortButtonLabel('output', t('settings.components.settings.TokenUsageStatistics.output'))"
              :title="sortButtonLabel('output', t('settings.components.settings.TokenUsageStatistics.output'))"
              @click="toggleSort('output')"
            >
              <span>{{ t('settings.components.settings.TokenUsageStatistics.output') }}</span>
              <span
                class="inline-flex h-3 w-2 flex-col justify-center gap-0.5"
                aria-hidden="true"
                data-sort-indicator
              >
                <span :class="sortTriangleClass('output', 'asc')" />
                <span :class="sortTriangleClass('output', 'desc')" />
              </span>
            </button>
          </th>
          <th class="px-3 py-3 text-right" :aria-sort="sortAriaSort('totalCost')">
            <button
              :class="sortHeaderButtonClass('totalCost', true)"
              type="button"
              :aria-label="sortButtonLabel('totalCost', t('usage.column.cost'))"
              :title="sortButtonLabel('totalCost', t('usage.column.cost'))"
              @click="toggleSort('totalCost')"
            >
              <span>{{ t('usage.column.cost') }}</span>
              <span
                class="inline-flex h-3 w-2 flex-col justify-center gap-0.5"
                aria-hidden="true"
                data-sort-indicator
              >
                <span :class="sortTriangleClass('totalCost', 'asc')" />
                <span :class="sortTriangleClass('totalCost', 'desc')" />
              </span>
            </button>
          </th>
          <th class="px-3 py-3" :aria-sort="sortAriaSort('createdAt')">
            <button
              :class="sortHeaderButtonClass('createdAt')"
              type="button"
              :aria-label="sortButtonLabel('createdAt', t('settings.components.settings.TokenUsageStatistics.createdTime'))"
              :title="sortButtonLabel('createdAt', t('settings.components.settings.TokenUsageStatistics.createdTime'))"
              @click="toggleSort('createdAt')"
            >
              <span>{{ t('settings.components.settings.TokenUsageStatistics.createdTime') }}</span>
              <span
                class="inline-flex h-3 w-2 flex-col justify-center gap-0.5"
                aria-hidden="true"
                data-sort-indicator
              >
                <span :class="sortTriangleClass('createdAt', 'asc')" />
                <span :class="sortTriangleClass('createdAt', 'desc')" />
              </span>
            </button>
          </th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100 bg-white max-md:block">
        <template v-for="entry in visibleRows" :key="entry.row.rowId">
          <tr class="max-md:grid max-md:grid-cols-3 max-md:gap-y-2 max-md:py-3" :class="entry.depth > 0 ? 'align-top bg-slate-50/60 hover:bg-slate-100/60' : 'align-top hover:bg-slate-50'">
            <td class="px-3 py-3 max-md:col-span-3 max-md:!pl-0 max-md:py-0 md:min-w-[14rem]" :style="{ paddingLeft: `${0.75 + entry.depth * 1.25}rem` }">
              <div class="flex items-start gap-2">
                <button
                  v-if="entry.row.children.length"
                  class="mt-0.5 h-4 w-4 flex-shrink-0 rounded text-slate-400 hover:text-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  type="button"
                  :aria-expanded="expandedRows.has(entry.row.rowId)"
                  :aria-label="expandedRows.has(entry.row.rowId) ? t('settings.components.settings.TokenUsageStatistics.collapseTeam') : t('settings.components.settings.TokenUsageStatistics.expandTeam')"
                  @click="toggleExpanded(entry.row.rowId)"
                >
                  <Icon icon="heroicons:chevron-right-20-solid" class="h-4 w-4 transition-transform" :class="{ 'rotate-90': expandedRows.has(entry.row.rowId) }" aria-hidden="true" />
                </button>
                <span v-else-if="hasTree" class="w-4 flex-shrink-0" />
                <div :title="rowMetadata(entry.row)">
                  <div class="font-medium text-slate-900">{{ entry.depth > 0 ? '↳ ' : '' }}{{ entry.row.displayName }}</div>
                  <div v-if="entry.row.summary" class="text-xs text-slate-600">“{{ entry.row.summary }}”</div>
                </div>
              </div>
            </td>
            <td class="px-3 py-3 max-md:col-span-3 max-md:py-0 xl:min-w-[19.5rem]" :class="hasTree ? 'max-md:pl-6' : 'max-md:pl-0'">
              <button
                class="group flex items-start gap-1.5 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
                type="button"
                :aria-controls="detailRowId(entry.row)"
                :aria-expanded="detailRows.has(entry.row.rowId)"
                :data-testid="`run-details-${entry.row.runId}`"
                @click="toggleDetails(entry.row.rowId)"
              >
                <Icon icon="heroicons:chevron-right-20-solid" class="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400 transition-transform group-hover:text-blue-600" :class="{ 'rotate-90': detailRows.has(entry.row.rowId) }" aria-hidden="true" />
                <span class="min-w-0"><span v-for="name in new Set(entry.row.figures.runtimeModels.map(runtimeModel))" :key="name" class="block break-words text-slate-900 group-hover:underline">{{ name }}</span></span>
              </button>
            </td>
            <td class="px-3 py-3 text-right tabular-nums max-md:py-0 max-md:text-left" :class="hasTree ? 'max-md:pl-6' : 'max-md:pl-0'">
              <div class="text-xs text-slate-500 md:hidden">{{ t('usage.input') }}</div>
              <div :title="format.number(entry.row.figures.inputTokens)">{{ format.short(entry.row.figures.inputTokens) }}</div>
            </td>
            <td class="px-3 py-3 text-right tabular-nums max-md:py-0">
              <div class="text-xs text-slate-500 md:hidden">{{ t('usage.output') }}</div>
              <div :title="format.number(entry.row.figures.outputTokens)">{{ format.short(entry.row.figures.outputTokens) }}</div>
            </td>
            <td class="px-3 py-3 text-right max-md:py-0"><div class="text-xs text-slate-500 md:hidden">{{ t('usage.column.cost') }}</div><UsageMoneyFigures class="md:whitespace-nowrap" :money="entry.row.figures" :local="onlyLocal(entry.row.figures)" /></td>
            <td class="px-3 py-3 whitespace-nowrap max-md:col-span-3 max-md:py-0 max-md:text-xs max-md:text-slate-500" :class="hasTree ? 'max-md:pl-6' : 'max-md:pl-0'">
              <div><span class="mr-1 md:hidden">{{ t('settings.components.settings.TokenUsageStatistics.createdTime') }}</span>{{ formatter.formatCreatedAt(entry.row.createdAt) }}</div>
              <div v-if="createdTimeSourceLabel(entry.row.createdTimeSource)" class="text-xs text-amber-600">
                {{ createdTimeSourceLabel(entry.row.createdTimeSource) }}
              </div>
            </td>
          </tr>
          <tr v-if="detailRows.has(entry.row.rowId)" :id="detailRowId(entry.row)" class="bg-slate-50/60 max-md:block">
            <td colspan="6" class="py-3 max-md:block">
              <RunRuntimeModels class="px-3" :runtime-models="entry.row.figures.runtimeModels" />
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { Icon } from '@iconify/vue';
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts';
import { useLocalization } from '~/composables/useLocalization';
import type { TokenUsageSortDirection, TokenUsageTaskSortKey, TokenUsageTaskStatisticsRow } from '~/types/tokenUsageRunStatistics';
import RunRuntimeModels from '~/components/usage/RunRuntimeModels.vue';
import UsageMoneyFigures from '~/components/usage/UsageMoneyFigures.vue';
import { compareMoney, onlyLocal, useUsageFormat } from '~/components/usage/usageFormatting';
import type { RuntimeModelUsage } from '~/types/usageFigures';
import { createTokenUsageStatisticsFormatter, shortId } from './tokenUsageStatisticsUi';
import { tableHead } from '~/components/settings/styles/settingsStyles';

const props = defineProps<{ rows: TokenUsageTaskStatisticsRow[] }>();

type VisibleTaskRow = {
  row: TokenUsageTaskStatisticsRow;
  depth: number;
};

const { t, resolvedLocale } = useLocalization();
const formatter = createTokenUsageStatisticsFormatter(() => resolvedLocale.value);
const format = useUsageFormat();
const runtimeModel = (usage: RuntimeModelUsage) => (usage.runtimeKind ? `${agentRuntimeName(usage.runtimeKind)} · ${format.modelName(usage)}` : format.modelName(usage));
const sortKey = ref<TokenUsageTaskSortKey>('createdAt');
const sortDirection = ref<TokenUsageSortDirection>('desc');
const expandedRows = reactive(new Set<string>());
const detailRows = reactive(new Set<string>());

const valueForSort = (row: TokenUsageTaskStatisticsRow): string | number => {
  if (sortKey.value === 'createdAt') return new Date(row.createdAt).getTime();
  if (sortKey.value === 'input') return row.figures.inputTokens;
  if (sortKey.value === 'output') return row.figures.outputTokens;
  if (sortKey.value === 'runtime') return row.figures.runtimeModels.map(runtimeModel).join(', ');
  return `${row.displayName} ${row.summary ?? ''}`;
};

const compareRows = (a: TokenUsageTaskStatisticsRow, b: TokenUsageTaskStatisticsRow): number => {
  if (sortKey.value === 'totalCost') return compareMoney(a.figures, b.figures);
  const aValue = valueForSort(a);
  const bValue = valueForSort(b);
  return typeof aValue === 'number' && typeof bValue === 'number' ? aValue - bValue : String(aValue).localeCompare(String(bValue));
};

const sortedRows = computed(() => {
  const multiplier = sortDirection.value === 'asc' ? 1 : -1;
  return [...props.rows].sort((a, b) => compareRows(a, b) * multiplier || a.rowId.localeCompare(b.rowId));
});

const appendVisibleRows = (
  output: VisibleTaskRow[],
  rows: TokenUsageTaskStatisticsRow[],
  depth: number,
): void => {
  for (const row of rows) {
    output.push({ row, depth });
    if (expandedRows.has(row.rowId)) {
      appendVisibleRows(output, row.children, depth + 1);
    }
  }
};

/** The place of the open button, only when a row has one: a list of runs alone starts at the edge. */
const hasTree = computed(() => props.rows.some((row) => row.children.length));
const visibleRows = computed(() => {
  const rows: VisibleTaskRow[] = [];
  appendVisibleRows(rows, sortedRows.value, 0);
  return rows;
});

const toggleSort = (key: TokenUsageTaskSortKey): void => {
  if (sortKey.value === key) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc';
    return;
  }
  sortKey.value = key;
  sortDirection.value = key === 'createdAt' || key === 'totalCost' ? 'desc' : 'asc';
};

const sortHeaderButtonClass = (key: TokenUsageTaskSortKey, alignRight = false): string => (
  [
    alignRight ? 'ml-auto' : '',
    'inline-flex items-center gap-1 rounded py-0.5 font-semibold',
    sortKey.value === key ? 'text-slate-900' : 'text-slate-600',
    'hover:text-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1',
  ].filter(Boolean).join(' ')
);

const sortAriaSort = (key: TokenUsageTaskSortKey): 'ascending' | 'descending' | 'none' => {
  if (sortKey.value !== key) return 'none';
  return sortDirection.value === 'asc' ? 'ascending' : 'descending';
};

const nextSortDirection = (key: TokenUsageTaskSortKey): TokenUsageSortDirection => {
  if (sortKey.value === key) return sortDirection.value === 'asc' ? 'desc' : 'asc';
  return key === 'createdAt' || key === 'totalCost' ? 'desc' : 'asc';
};

const sortButtonLabel = (key: TokenUsageTaskSortKey, columnLabel: string): string => {
  const directionKey = nextSortDirection(key) === 'asc'
    ? 'settings.components.settings.TokenUsageStatistics.sortByColumnAscending'
    : 'settings.components.settings.TokenUsageStatistics.sortByColumnDescending';
  return t(directionKey, { column: columnLabel });
};

const sortTriangleClass = (key: TokenUsageTaskSortKey, direction: TokenUsageSortDirection): string => {
  const active = sortKey.value === key && sortDirection.value === direction;
  const tone = active ? 'border-current' : 'border-slate-300';
  if (direction === 'asc') return `h-0 w-0 border-x-[3px] border-b-[4px] border-x-transparent ${tone}`;
  return `h-0 w-0 border-x-[3px] border-t-[4px] border-x-transparent ${tone}`;
};

const toggleExpanded = (rowId: string): void => {
  if (expandedRows.has(rowId)) expandedRows.delete(rowId);
  else expandedRows.add(rowId);
};

const toggleDetails = (rowId: string): void => {
  if (detailRows.has(rowId)) detailRows.delete(rowId);
  else detailRows.add(rowId);
};

const detailRowId = (row: TokenUsageTaskStatisticsRow): string => `token-usage-cost-details-${row.rowId.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

const createdTimeSourceLabel = (source: TokenUsageTaskStatisticsRow['createdTimeSource']): string => {
  if (source === 'FIRST_USAGE_OBSERVED') {
    return t('settings.components.settings.TokenUsageStatistics.firstUsageObserved');
  }
  return '';
};

const rowMetadata = (row: TokenUsageTaskStatisticsRow): string => {
  if (row.rowKind === 'TEAM_RUN' && row.rootTeamRunId) {
    return t('settings.components.settings.TokenUsageStatistics.teamIdSuffix', { id: shortId(row.rootTeamRunId) });
  }
  if (row.rowKind === 'MEMBER_RUN') {
    return t('settings.components.settings.TokenUsageStatistics.agentRunIdSuffix', { id: shortId(row.runId) });
  }
  return t('settings.components.settings.TokenUsageStatistics.runIdSuffix', { id: shortId(row.runId) });
};
</script>
