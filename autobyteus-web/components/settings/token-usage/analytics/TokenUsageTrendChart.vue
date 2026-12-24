<template>
  <section class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5" data-testid="usage-trend-section">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h3 class="text-base font-semibold text-gray-900">{{ t('settings.components.settings.TokenUsageAnalytics.usageOverTime') }}</h3>
      <div class="flex rounded-lg bg-slate-200/70 p-1" role="radiogroup" :aria-label="t('settings.components.settings.TokenUsageAnalytics.metric')">
        <button
          v-for="option in metrics"
          :key="option.value"
          type="button"
          role="radio"
          :aria-checked="metric === option.value"
          class="rounded-md px-3 py-1.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          :class="metric === option.value ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'"
          @click="$emit('update:metric', option.value)"
        >
          {{ option.label }}
        </button>
      </div>
    </div>

    <p v-if="nothing" class="mt-3 text-sm text-slate-500" data-testid="trend-nothing">{{ nothing }}</p>

    <div
      v-else
      class="trend-visual mt-5"
      role="img"
      tabindex="0"
      :aria-label="accessibleChartLabel"
      data-testid="daily-line-chart"
    >
      <div class="chart-y-labels" aria-hidden="true">
        <span v-for="(label, index) in yLabels" :key="index" :style="{ top: `${index * 50}%` }">{{ label }}</span>
      </div>
      <div class="line-plot" aria-hidden="true" data-axis-x="true" data-axis-y="true">
        <svg class="trend-line-svg" preserveAspectRatio="none" viewBox="0 0 100 100">
          <line x1="0" y1="50" x2="100" y2="50" class="midpoint-guide" vector-effect="non-scaling-stroke" data-guide="midpoint" />
          <path
            v-for="(path, index) in linePaths"
            :key="index"
            :d="path"
            class="trend-line"
            vector-effect="non-scaling-stroke"
            data-series="daily"
          />
        </svg>
        <span
          v-for="point in plottedPoints"
          :key="point.key"
          class="trend-point-wrap"
          :style="{ left: `${point.x}%`, top: `${point.y}%` }"
          data-point-marker
        >
          <span class="trend-point" :title="point.tooltip"></span>
        </span>
      </div>
      <div class="line-x-labels" aria-hidden="true">
        <span
          v-for="(tick, index) in xTicks"
          :key="tick.key"
          :class="{ first: index === 0, last: index === xTicks.length - 1 }"
          :style="{ left: `${tick.x}%` }"
        >{{ tick.label }}</span>
      </div>
    </div>

    <details class="mt-3 border-t border-slate-100 pt-3">
      <summary class="cursor-pointer text-sm font-semibold text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
        {{ t('settings.components.settings.TokenUsageAnalytics.exactBucketData') }}
      </summary>
      <div class="mt-3 max-h-64 overflow-auto rounded-xl border border-slate-200">
        <table class="min-w-full text-sm">
          <thead class="sticky top-0 bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th class="px-3 py-2 font-medium">UTC</th>
              <th class="px-3 py-2 text-right font-medium">{{ t('settings.components.settings.TokenUsageAnalytics.tokens') }}</th>
              <th v-for="kind in kinds" :key="kind" class="px-3 py-2 text-right font-medium">{{ t(`usage.money.${kind}`) }}</th>
              <th v-if="anyUnpriced" class="px-3 py-2 text-right font-medium">{{ t('usage.stats.withoutPrice') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="bucket in result.trendBuckets" :key="bucket.bucketStart" class="hover:bg-slate-50">
              <td class="whitespace-nowrap px-3 py-2">{{ bucketLabel(bucket.bucketStart, bucket.bucketEndExclusive) }}</td>
              <td class="px-3 py-2 text-right tabular-nums">{{ number(bucket.tokens) }}</td>
              <td v-for="kind in kinds" :key="kind" class="px-3 py-2 text-right tabular-nums">{{ kind !== 'unknown' && !recorded(bucket) ? t('usage.stats.notRecorded') : bucket[MONEY[kind]] === null ? '—' : money(bucket[MONEY[kind]]!) }}</td>
              <td v-if="anyUnpriced" class="px-3 py-2 text-right tabular-nums">{{ bucket.unpricedTokens === null ? t('usage.partlyPriced') : number(bucket.unpricedTokens) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import { useUsageFormat, type MoneyKind } from '~/components/usage/usageFormatting';
import { billedWithoutPrice, spendRecorded } from './coverageText';
import type { TokenUsageAnalyticsMetric, TokenUsageAnalyticsResult } from '~/types/tokenUsageAnalytics';

const props = defineProps<{ result: TokenUsageAnalyticsResult; metric: TokenUsageAnalyticsMetric }>();
defineEmits<{ 'update:metric': [value: TokenUsageAnalyticsMetric] }>();
const { t, resolvedLocale } = useLocalization();
const { number, short, money } = useUsageFormat();
const MONEY = { billed: 'billedCost', subscription: 'unbilledApiPriceCost', unknown: 'otherCost' } as const;
const kinds = computed(() => (Object.keys(MONEY) as MoneyKind[]).filter((kind) => props.result.figures[MONEY[kind]] !== null));
const anyUnpriced = computed(() => props.result.figures.unpricedTokens !== 0);
const metrics = computed<Array<{ value: TokenUsageAnalyticsMetric; label: string }>>(() => [
  { value: 'TOKENS', label: t('settings.components.settings.TokenUsageAnalytics.tokens') },
  { value: 'SPEND', label: t('usage.money.billed') },
]);
/** The line of the money is the money billed per token, like the total above. */
const nothing = computed(() => {
  if (props.metric !== 'SPEND' || props.result.figures.billedCost) return '';
  if (!spendRecorded(props.result)) return t('usage.stats.notRecorded');
  return t(billedWithoutPrice(props.result) ? 'usage.noPrice' : 'usage.stats.noSpend');
});
const yTitle = computed(() => t(props.metric === 'TOKENS' ? 'settings.components.settings.TokenUsageAnalytics.tokens' : 'usage.money.billed'));
const formatDate = (value: string, includeYear = false) => new Intl.DateTimeFormat(resolvedLocale.value, {
  month: 'short', day: 'numeric', ...(includeYear ? { year: 'numeric' } : {}), timeZone: 'UTC',
}).format(new Date(value));
const bucketLabel = (start: string, end: string) => {
  const inclusiveEnd = new Date(Date.parse(end) - 1).toISOString();
  return formatDate(start) === formatDate(inclusiveEnd)
    ? formatDate(start, true)
    : `${formatDate(start, true)} – ${formatDate(inclusiveEnd, true)}`;
};
type Bucket = TokenUsageAnalyticsResult['trendBuckets'][number];
/** Before `countsFrom` it was not recorded how usage was paid: such a day has no spend, not a spend of zero. */
const recorded = (bucket: Bucket): boolean => !props.result.countsFrom || Date.parse(bucket.bucketEndExclusive) > Date.parse(props.result.countsFrom);
const rawValue = (bucket: Bucket): number | null => (props.metric === 'TOKENS' ? bucket.tokens : recorded(bucket) ? bucket.billedCost ?? 0 : null);
const visibleValues = computed(() => props.result.trendBuckets.map((bucket) => rawValue(bucket) ?? 0));
const maximum = computed(() => Math.max(...visibleValues.value, 0));
const chartMax = computed(() => maximum.value || 1);
const formatScale = (value: number) => (props.metric === 'TOKENS' ? short(Math.round(value)) : money(value));
const yLabels = computed(() => [formatScale(chartMax.value), formatScale(chartMax.value / 2), formatScale(0)]);
const exactValue = (bucket: Bucket) => {
  const value = rawValue(bucket);
  return value === null ? t('usage.stats.notRecorded') : props.metric === 'TOKENS' ? number(value) : money(value);
};
const points = computed(() => {
  const buckets = props.result.trendBuckets;
  return buckets.map((bucket, index) => {
    const value = rawValue(bucket);
    return {
      key: bucket.bucketStart,
      x: buckets.length <= 1 ? 0 : (index / (buckets.length - 1)) * 100,
      y: value == null ? null : 100 - (value / chartMax.value) * 100,
      tooltip: `${bucketLabel(bucket.bucketStart, bucket.bucketEndExclusive)}: ${exactValue(bucket)}`,
    };
  });
});
const plottedPoints = computed(() => points.value.flatMap((point) => point.y == null ? [] : [{ ...point, y: point.y }]));
const linePaths = computed(() => {
  const paths: string[] = [];
  let current: string[] = [];
  for (const point of points.value) {
    if (point.y == null) {
      if (current.length) paths.push(current.join(' '));
      current = [];
      continue;
    }
    current.push(`${current.length ? 'L' : 'M'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`);
  }
  if (current.length) paths.push(current.join(' '));
  return paths;
});
const xTicks = computed(() => {
  const buckets = props.result.trendBuckets;
  if (!buckets.length) return [];
  const desired = buckets.length >= 5 ? [0, Math.round((buckets.length - 1) * 0.25), Math.round((buckets.length - 1) * 0.5), Math.round((buckets.length - 1) * 0.75), buckets.length - 1] : buckets.map((_, index) => index);
  return [...new Set(desired)].map((index) => ({
    key: buckets[index]!.bucketStart,
    x: points.value[index]!.x,
    label: formatDate(buckets[index]!.bucketStart),
  }));
});
const accessibleChartLabel = computed(() => {
  const series = props.result.trendBuckets.map((bucket) => `${bucketLabel(bucket.bucketStart, bucket.bucketEndExclusive)}: ${exactValue(bucket)}`).join('; ');
  return `${t('settings.components.settings.TokenUsageAnalytics.usageOverTime')}. ${yTitle.value}. ${t('settings.components.settings.TokenUsageAnalytics.dateUtc')}. ${series}`;
});
</script>

<style scoped>
/* Zero is the axis line, the highest value the upper edge, and each label stands at its value. */
.trend-visual { column-gap: 10px; display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) 25px; height: 240px; padding-top: 6px; }
.chart-y-labels { color: #64748b; font-size: 0.625rem; min-width: 46px; position: relative; }
.chart-y-labels span { line-height: 1; position: absolute; right: 0; transform: translateY(-50%); white-space: nowrap; }
.line-plot { border-bottom: 1.5px solid #94a3b8; border-left: 1.5px solid #94a3b8; min-width: 0; position: relative; }
.trend-line-svg { inset: 0; overflow: visible; position: absolute; width: 100%; height: 100%; }
.midpoint-guide { stroke: #e2e8f0; stroke-width: 1; }
.trend-line { fill: none; stroke: #2563eb; stroke-linecap: round; stroke-linejoin: round; stroke-width: 2.5; }
.trend-point-wrap { position: absolute; width: 0; }
.trend-point { background: white; border: 2px solid #2563eb; border-radius: 999px; box-shadow: 0 0 0 2px rgb(37 99 235 / 8%); display: block; height: 8px; position: absolute; transform: translate(-50%, -50%); width: 8px; }
.line-x-labels { color: #64748b; font-size: 0.625rem; grid-column: 2; position: relative; }
.line-x-labels span { padding-top: 8px; position: absolute; transform: translateX(-50%); white-space: nowrap; }
.line-x-labels span::before { background: #94a3b8; content: ''; height: 5px; left: 50%; position: absolute; top: 0; width: 1px; }
.line-x-labels span.first { transform: none; }
.line-x-labels span.first::before { left: 0; }
.line-x-labels span.last { transform: translateX(-100%); }
.line-x-labels span.last::before { left: 100%; }
@media (max-width: 640px) {
  .trend-visual { column-gap: 7px; height: 185px; }
  .chart-y-labels { min-width: 39px; }
  .chart-y-labels, .line-x-labels { font-size: 0.5625rem; }
  .line-x-labels span:nth-child(2), .line-x-labels span:nth-child(4) { display: none; }
  .trend-point { height: 7px; width: 7px; }
}
</style>
