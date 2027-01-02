<template>
  <section class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5" data-testid="detailed-usage-section">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
      <h3 class="text-base font-semibold text-gray-900">{{ t('settings.components.settings.TokenUsageAnalytics.detailedUsage') }}</h3>
      <label class="flex items-center gap-2 text-xs font-bold text-slate-600">
        {{ t('settings.components.settings.TokenUsageAnalytics.groupBy') }}
        <select
          :value="grouping"
          class="rounded-lg border border-slate-300 px-2 py-1.5 bg-white text-sm font-medium text-slate-800 focus:border-blue-500 focus:ring-blue-500"
          @change="onGroupingChange"
        >
          <option value="RUNTIME_MODEL">{{ t('settings.components.settings.TokenUsageAnalytics.runtimeModel') }}</option>
          <option value="RUNTIME">{{ t('settings.components.settings.TokenUsageAnalytics.runtime') }}</option>
          <option value="PROVIDER">{{ t('settings.components.settings.TokenUsageAnalytics.provider') }}</option>
          <option value="ORGANIZATION">{{ t('usage.column.organization') }}</option>
          <option value="MODEL">{{ t('settings.components.settings.TokenUsageAnalytics.model') }}</option>
        </select>
      </label>
    </div>
    <RuntimeModelUsageList :key="grouping" :rows="groups ? undefined : rows" :groups="groups" :name-label="!groups ? '' : grouping === 'ORGANIZATION' ? t('usage.column.organization') : t(`settings.components.settings.TokenUsageAnalytics.${grouping.toLowerCase()}`)" />
  </section>
</template>

<script setup lang="ts">
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts';
import { computed } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import RuntimeModelUsageList, { type UsageGroup } from '~/components/usage/RuntimeModelUsageList.vue';
import { groupFigures, useUsageFormat } from '~/components/usage/usageFormatting';
import type { TokenUsageAnalyticsGrouping, TokenUsageAnalyticsResult, TokenUsageAnalyticsRow } from '~/types/tokenUsageAnalytics';

const props = defineProps<{ result: TokenUsageAnalyticsResult; grouping: TokenUsageAnalyticsGrouping }>();
const emit = defineEmits<{ 'update:grouping': [value: TokenUsageAnalyticsGrouping] }>();
const { t } = useLocalization();
const format = useUsageFormat();
const onGroupingChange = (event: Event) => emit('update:grouping', (event.target as HTMLSelectElement).value as TokenUsageAnalyticsGrouping);

/** Every row has tokens, so they give the order; organizations are ordered by what they cost, the organizations of a provider together. */
const tokensOf = (figures: { inputTokens: number; outputTokens: number }) => figures.inputTokens + figures.outputTokens;
const rows = computed(() => [...props.result.figures.runtimeModels].sort((left, right) => tokensOf(right) - tokensOf(left)));
const groups = computed<UsageGroup[] | undefined>(() => {
  if (props.grouping === 'RUNTIME_MODEL') return undefined;
  /** What was not billed per token was paid by no organization. */
  const payer = (row: TokenUsageAnalyticsRow): [string, string] => (row.billing !== 'per_token' ? [row.billing, t(`usage.billing.${row.billing}`)]
    : [`${row.provider}:${row.organization?.id ?? ''}`, `${row.provider} · ${!row.organization ? t('usage.noVaultKey') : row.organization.state === 'named' ? row.organization.label : t(row.organization.state === 'removed' ? 'usage.removedOrganization' : 'usage.unreadableOrganization')}`]);
  const identity = (row: TokenUsageAnalyticsRow): [string, string] => (props.grouping === 'ORGANIZATION' ? payer(row) : props.grouping === 'RUNTIME' ? [row.runtimeKind, agentRuntimeName(row.runtimeKind)] : props.grouping === 'PROVIDER' ? [row.provider, row.provider] : [row.modelKey, format.modelName(row)]);
  const found = new Map<string, { name: string; rows: TokenUsageAnalyticsRow[] }>();
  for (const row of rows.value) {
    const [key, name] = identity(row);
    const group = found.get(key);
    if (group) group.rows.push(row);
    else found.set(key, { name, rows: [row] });
  }
  const made = [...found].map(([key, group]) => ({ key, ...group, figures: groupFigures(group.rows), payer: props.grouping === 'ORGANIZATION' }));
  const byTokens = (left: UsageGroup, right: UsageGroup) => tokensOf(right.figures) - tokensOf(left.figures);
  if (props.grouping !== 'ORGANIZATION') return made.sort(byTokens);
  /** Total per provider across its organizations; what no organization paid comes last. */
  const cost = new Map<string, number>();
  const providerOf = (group: (typeof made)[number]) => (group.rows[0]!.billing === 'per_token' ? group.rows[0]!.provider : '');
  for (const group of made) cost.set(providerOf(group), providerOf(group) ? (cost.get(providerOf(group)) ?? 0) + (group.figures.billedCost ?? 0) : -1);
  return made.sort((left, right) => cost.get(providerOf(right))! - cost.get(providerOf(left))! || providerOf(left).localeCompare(providerOf(right))
    || (right.figures.billedCost ?? -1) - (left.figures.billedCost ?? -1) || byTokens(left, right));
});
</script>
