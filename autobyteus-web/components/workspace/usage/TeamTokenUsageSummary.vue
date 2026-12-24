<template>
  <!-- The members of a Team or an Org, each with what it delegated, and their total, which opens to its rows per runtime and model. -->
  <section class="group-usage rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" data-testid="group-usage" :data-kind="kind">
    <h3 class="text-sm font-semibold text-slate-900">{{ format.t(`usage.${kind}`) }}</h3>
    <table class="mt-3 w-full table-fixed text-sm">
      <colgroup><col><col class="group-usage-tokens"><col class="group-usage-tokens"><col class="group-usage-cost"></colgroup>
      <thead>
        <tr class="text-xs text-slate-500">
          <th scope="col" class="px-1.5 pb-1.5 text-left font-normal">{{ format.t('usage.member') }}</th>
          <th v-for="column in ['input', 'output', 'cost']" :key="column" scope="col" class="pb-1.5 pl-2 text-right font-normal last:pr-1.5">{{ format.t(`usage.column.${column}`) }}</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100 border-y border-slate-100">
        <tr v-for="row in rows" :key="row.agentRunId" class="align-top" :class="{ 'bg-blue-50/60': row.isFocused }" data-testid="group-member" :data-focused="row.isFocused ? 'true' : 'false'">
          <th scope="row" class="px-1.5 py-2 text-left font-normal">
            <span class="block break-words font-medium text-slate-900" :aria-current="row.isFocused ? 'true' : undefined">{{ row.displayName }}</span>
            <span v-if="teamOf(row.memberAddress)" class="block break-words text-xs text-slate-500">{{ teamOf(row.memberAddress) }}</span>
          </th>
          <template v-if="row.summary">
            <td class="whitespace-nowrap py-2 pl-2 text-right tabular-nums text-slate-700" :title="format.number(row.summary.inputTokens)">{{ format.short(row.summary.inputTokens) }}</td>
            <td class="whitespace-nowrap py-2 pl-2 text-right tabular-nums text-slate-700" :title="format.number(row.summary.outputTokens)">{{ format.short(row.summary.outputTokens) }}</td>
            <td class="py-2 pl-2 pr-1.5 text-right"><UsageMoneyFigures :money="row.summary" :local="onlyLocal(row.summary)" /></td>
          </template>
          <td v-else colspan="3" class="py-2 pl-2 pr-1.5 text-right text-slate-500">{{ format.t(pending === 'reading' ? 'usage.memberLoading' : pending === 'failed' ? 'usage.memberUnavailable' : 'usage.memberNoUsage') }}</td>
        </tr>
      </tbody>
      <tfoot v-if="total">
        <tr class="align-top" :title="format.included(total.delegatedRunCount) || undefined" data-testid="group-total">
          <th scope="row" class="py-2 pr-2 text-left font-semibold text-slate-900">
            <button type="button" class="-ml-1 inline-flex items-start gap-1 rounded text-left hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :aria-expanded="opened" @click="opened = !opened">
              <Icon icon="heroicons:chevron-right-20-solid" class="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400 transition-transform" :class="{ 'rotate-90': opened }" aria-hidden="true" />{{ format.t(`usage.${kind}Total`) }}
            </button>
          </th>
          <td class="whitespace-nowrap py-2 pl-2 text-right font-semibold tabular-nums text-slate-900" :title="format.number(total.inputTokens)">{{ format.short(total.inputTokens) }}</td>
          <td class="whitespace-nowrap py-2 pl-2 text-right font-semibold tabular-nums text-slate-900" :title="format.number(total.outputTokens)">{{ format.short(total.outputTokens) }}</td>
          <td class="py-2 pl-2 pr-1.5 text-right"><UsageMoneyFigures :money="total" :local="onlyLocal(total)" /></td>
        </tr>
      </tfoot>
    </table>
    <RuntimeModelUsageList v-if="opened && total" class="mt-2 border-t border-slate-100 pt-3" :rows="total.runtimeModels" />
    <p v-if="!total && pending === 'reading'" class="mt-3 text-xs text-slate-500">{{ format.t('usage.totalLoading') }}</p>
    <p v-else-if="!total && pending === 'failed'" class="mt-3 text-xs text-amber-700">{{ format.t('usage.totalUnavailable') }}</p>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Icon } from '@iconify/vue';
import RuntimeModelUsageList from '~/components/usage/RuntimeModelUsageList.vue';
import UsageMoneyFigures from '~/components/usage/UsageMoneyFigures.vue';
import { onlyLocal, useUsageFormat } from '~/components/usage/usageFormatting';
import type { TokenUsageMemberRow } from '~/composables/useTokenUsageWorkspaceScope';
import type { TokenUsageRunSummary } from '~/types/tokenUsageMeter';

/** `pending`: why nothing can be shown yet. */
defineProps<{ kind: 'team' | 'org'; rows: TokenUsageMemberRow[]; total: TokenUsageRunSummary | null; pending: 'reading' | 'failed' | null }>();
const format = useUsageFormat();
const opened = ref(false);
/** The team a member of an Org belongs to: "/review-team/researcher" is "review-team". */
const teamOf = (address: string) => address.split('/').filter(Boolean).slice(0, -1).join('/');
</script>

<style scoped>
/* On a phone's width the names need the room: "1.42M without a price" may take two lines. */
.group-usage { container-type: inline-size; }
.group-usage-tokens { width: 3.75rem; }
.group-usage-cost { width: 6.5rem; }
@container (min-width: 23rem) {
  .group-usage-tokens { width: 4.25rem; }
  .group-usage-cost { width: 8.75rem; }
}
</style>
