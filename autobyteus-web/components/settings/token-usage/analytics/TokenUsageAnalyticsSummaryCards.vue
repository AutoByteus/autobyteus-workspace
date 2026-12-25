<template>
  <!-- The API cost of the period, apart from it what was not billed or has no known bill, and the tokens. -->
  <section class="token-summary rounded-2xl border border-slate-200 bg-white p-4 sm:p-5" :aria-label="t('settings.components.settings.TokenUsageAnalytics.summary')">
    <p v-if="result.coverage.status !== 'FULL'" class="mb-4 flex items-center gap-2 text-sm text-amber-800" data-testid="coverage"><span class="h-2 w-2 flex-shrink-0 rounded-full bg-amber-500" aria-hidden="true"></span>{{ coverageText(result) }}</p>
    <dl class="token-summary-grid" data-testid="token-summary-grid">
      <div v-for="figure in figures" :key="figure.id" class="min-w-0" :data-summary-id="figure.id">
        <dt class="text-sm text-slate-600">{{ figure.label }}</dt>
        <dd class="mt-1 text-2xl font-semibold tabular-nums" :class="figure.muted ? 'text-slate-600' : 'text-slate-950'" :title="figure.title">{{ figure.value }}</dd>
        <dd class="mt-1 text-xs text-slate-500">{{ figure.note }}</dd>
      </div>
    </dl>
    <p v-if="withoutPrice" class="mt-4 text-sm text-amber-700" data-testid="summary-unpriced">{{ withoutPrice }}</p>
    <p v-if="since" class="text-sm text-slate-500" :class="withoutPrice ? 'mt-1' : 'mt-4'" data-testid="summary-since">{{ t('usage.stats.billingSince', { date: since }) }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { moneyFigures, useUsageFormat, type MoneyKind } from '~/components/usage/usageFormatting';
import { billedWithoutPrice, spendRecorded, useCoverageText } from './coverageText';
import type { TokenUsageAnalyticsResult } from '~/types/tokenUsageAnalytics';

const props = defineProps<{ result: TokenUsageAnalyticsResult }>();
const { t, number, short, percent, money, day, unpriced } = useUsageFormat();
const coverageText = useCoverageText();
interface SummaryFigure { id: string; label: string; value: string; note: string; title?: string; muted?: boolean }
const withoutPrice = computed(() => unpriced(props.result.figures.unpricedTokens, 'long'));
const recorded = computed(() => spendRecorded(props.result));
const figures = computed<SummaryFigure[]>(() => {
  const { figures: all } = props.result;
  const tokens = all.inputTokens + all.outputTokens;
  const known = moneyFigures(all);
  /** Before the update nobody recorded which usage was billed and which was on a subscription. */
  const missing = (kind: MoneyKind): SummaryFigure => ({ id: kind, label: t(`usage.money.${kind}`), value: t('usage.stats.notRecorded'), note: '', muted: true });
  const apart = (kind: 'subscription' | 'unknown') => known.filter((figure) => figure.kind === kind).map(({ amount }) => ({ id: kind, label: t(`usage.money.${kind}`), value: money(amount), note: t(`usage.moneyNote.${kind}`), muted: true }));
  return [
    recorded.value ? { id: 'billed', label: t('usage.money.billed'), value: billedWithoutPrice(props.result) ? t('usage.noPrice') : money(all.billedCost ?? 0), note: t('usage.stats.estimated') } : missing('billed'),
    ...(recorded.value ? apart('subscription') : [missing('subscription')]), ...apart('unknown'),
    { id: 'tokens', label: t('usage.column.tokens'), value: short(tokens), title: number(tokens), note: all.cacheReadRate === null ? '' : t('usage.cacheHitRate', { percent: percent(all.cacheReadRate) }) },
  ];
});
/** The period starts before that day, and something of it is in Billing unknown. */
const since = computed(() => { const from = props.result.countsFrom; return from && props.result.figures.runtimeModels.some((row) => row.billing === 'unknown') ? day(from) : ''; });
</script>

<style scoped>
.token-summary { container-type: inline-size; }
.token-summary-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem 1rem; }
@container (min-width: 640px) { .token-summary-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
</style>
