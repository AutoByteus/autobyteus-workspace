<template>
  <!-- One row per runtime and model. Narrow: the name line stands above its numbers; wide: beside them. The columns are the
       same in both. With `groups` a row is a runtime, provider or model and opens into its runtime-and-model rows. -->
  <div class="usage-list" data-testid="runtime-model-usage">
    <div v-if="!nested && !namesOnly" class="usage-grid usage-head border-b border-slate-100 pb-1.5 text-xs text-slate-500" aria-hidden="true">
      <span class="usage-name">{{ nameLabel || format.t('usage.column.runtimeModel') }}</span>
      <span>{{ format.t('usage.column.input') }}</span><span>{{ format.t('usage.column.cacheHit') }}</span><span>{{ format.t('usage.column.output') }}</span>
      <span>{{ format.t('usage.column.cost') }}</span>
    </div>
    <ul class="divide-y divide-slate-100">
      <li v-for="entry in entries" :key="entry.key" class="py-1" :data-testid="`usage-row-${entry.row?.runtimeKind || (entry.group ? 'group' : 'earlier')}`" :data-key="entry.key">
        <button
          type="button"
          class="usage-grid -mx-2 w-[calc(100%+1rem)] rounded-lg px-2 py-2 text-left text-sm hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          :aria-expanded="opened.has(entry.key)"
          @click="toggle(entry.key)"
        >
          <span class="usage-name flex min-w-0 items-start gap-1.5">
            <Icon icon="heroicons:chevron-right-20-solid" class="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400 transition-transform" :class="{ 'rotate-90': opened.has(entry.key) }" aria-hidden="true" />
            <span class="min-w-0">
              <span class="block break-words font-medium text-slate-900">{{ entry.name }}</span>
              <FactLine v-if="entry.source.length" class="text-xs leading-5 text-slate-500" :facts="entry.source" />
            </span>
          </span>
          <span v-for="cell in entry.cells" :key="cell.name" class="tabular-nums text-slate-700" :title="cell.title">
            <span class="sr-only">{{ format.t(`usage.column.${cell.name}`) }}: </span>
            <span :class="cell.words ? 'text-xs text-slate-500' : ''">{{ cell.text }}</span>
          </span>
          <span v-if="entry.cost" class="tabular-nums">
            <span class="sr-only">{{ format.t('usage.column.cost') }}: </span>
            <span :class="entry.cost.muted ? 'text-slate-600' : 'font-medium text-slate-900'">{{ entry.cost.text }}</span>
            <span v-if="entry.cost.note" class="block text-xs leading-4 text-slate-500">{{ entry.cost.note }}</span>
          </span>
          <span v-if="entry.group" class="tabular-nums"><UsageMoneyFigures :named="entry.group.payer" :money="entry.group.figures" :local="onlyLocal({ runtimeModels: entry.group.rows })" /></span>
        </button>
        <RuntimeModelUsageParts v-if="entry.row && opened.has(entry.key)" class="usage-details pb-3 pt-1" :row="entry.row" :cache-assumption="cacheAssumption" />
        <RuntimeModelUsageList v-else-if="entry.group && opened.has(entry.key)" class="pb-1 pl-[1.375rem]" nested :rows="entry.group.rows" />
      </li>
    </ul>
  </div>
</template>

<script lang="ts">
import type { RuntimeModelUsage, UsageTotals } from '~/types/usageFigures';

export interface UsageGroup { key: string; name: string; rows: RuntimeModelUsage[]; figures: UsageTotals; /** A key, or another way of paying: its amounts are of one kind. */ payer?: boolean }
interface UsageCell { name: string; text: string; title?: string; words?: boolean }
interface UsageEntry { key: string; name: string; source: string[]; cells: UsageCell[]; cost?: { text: string; note: string; muted: boolean }; row?: RuntimeModelUsage; group?: UsageGroup }
</script>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import { Icon } from '@iconify/vue';
import FactLine from './FactLine.vue';
import RuntimeModelUsageParts from './RuntimeModelUsageParts.vue';
import UsageMoneyFigures from './UsageMoneyFigures.vue';
import { onlyLocal, useUsageFormat } from './usageFormatting';

const props = defineProps<{ rows?: readonly RuntimeModelUsage[]; groups?: readonly UsageGroup[]; nameLabel?: string; cacheAssumption?: boolean; nested?: boolean; /** The only row of a run: its figures already stand above it, and it is open at first. */ namesOnly?: boolean }>();
const format = useUsageFormat();
const opened = reactive(new Set<string>(props.namesOnly && props.rows?.[0] ? [props.rows[0].runtimeModelKey] : []));
const toggle = (key: string) => { if (!opened.delete(key)) opened.add(key); };
type UsageTotalsCells = Pick<UsageTotals, 'inputTokens' | 'outputTokens' | 'cacheReadRate' | 'cacheState'>;
const tokenCells = (row: UsageTotalsCells): UsageCell[] => [
  { name: 'input', text: format.short(row.inputTokens), title: format.number(row.inputTokens) },
  { name: 'cacheHit', text: format.cacheHit(row), title: row.cacheState === 'unknown' ? format.t('usage.cacheUnknownMeaning') : undefined, words: row.cacheReadRate === null },
  { name: 'output', text: format.short(row.outputTokens), title: format.number(row.outputTokens) },
];
const entries = computed<UsageEntry[]>(() => (props.groups
  ? props.groups.map((group) => ({ key: group.key, name: group.name, source: [], cells: tokenCells(group.figures), group }))
  : (props.rows ?? []).map((row) => ({ key: row.runtimeModelKey, name: format.modelName(row), source: format.source(row), row, ...(props.namesOnly ? { cells: [] } : { cells: tokenCells(row), cost: format.cost(row) }) }))));
</script>

<style scoped>
.usage-list { container-type: inline-size; }
.usage-grid { display: grid; grid-template-columns: 1fr 1.15fr 1fr 1.35fr; column-gap: 0.5rem; row-gap: 0.25rem; }
.usage-grid > :not(.usage-name) { text-align: right; min-width: 0; overflow-wrap: anywhere; }
.usage-name { grid-column: 1 / -1; }
.usage-head > .usage-name { display: none; }
.usage-details { padding-left: 1.375rem; }
@container (min-width: 40rem) {
  .usage-grid { grid-template-columns: minmax(0, 1fr) 5.5rem 6rem 5.5rem 7.5rem; column-gap: 0.75rem; }
  .usage-name { grid-column: auto; }
  .usage-head > .usage-name { display: block; padding-left: 1.375rem; }
}
</style>
