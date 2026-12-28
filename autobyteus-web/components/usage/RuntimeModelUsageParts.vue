<template>
  <!-- What one runtime and model used, part by part, with its price and cost. -->
  <div>
    <FactLine class="pb-2 text-xs leading-5 text-slate-500" :facts="facts" />
    <table class="w-full text-sm" data-testid="usage-parts">
      <thead>
        <tr class="text-xs text-slate-500">
          <th scope="col" class="pb-1 text-left font-normal"><span class="sr-only">{{ format.t('usage.column.part') }}</span></th>
          <th scope="col" class="pb-1 pl-2 pr-0 text-right font-normal">{{ format.t('usage.column.tokens') }}</th>
          <th v-if="priced" scope="col" class="pb-1 pl-2 pr-0 text-right font-normal">{{ format.t('usage.column.price') }}</th>
          <th v-if="priced" scope="col" class="pb-1 pl-2 pr-0 text-right font-normal">{{ format.t('usage.column.cost') }}</th>
        </tr>
      </thead>
      <tbody class="text-slate-700">
        <tr v-for="part in format.parts(row)" :key="part.part" class="align-baseline" :data-part="part.part">
          <th scope="row" class="py-1 pr-0 text-left font-normal" :class="part.inOutput ? 'pl-3 text-slate-500' : 'pl-0'">{{ part.label }}</th>
          <td class="py-1 pl-2 pr-0 text-right tabular-nums" :class="part.inOutput ? 'text-slate-500' : 'text-slate-900'">{{ part.tokens }}</td>
          <td v-if="priced" class="whitespace-nowrap py-1 pl-2 pr-0 text-right tabular-nums text-slate-500">{{ part.price }}</td>
          <td v-if="priced" class="whitespace-nowrap py-1 pl-2 pr-0 text-right tabular-nums" :class="part.inOutput ? 'text-slate-500' : ''">{{ part.cost }}</td>
        </tr>
      </tbody>
    </table>
    <p v-if="row.runtimeKind === 'claude_agent_sdk'" class="mt-2 text-xs text-slate-500">{{ format.t('usage.claudeHelperCalls') }}</p>
    <p v-if="cacheAssumption && row.runtimeKind === 'claude_agent_sdk'" class="mt-1 text-xs text-slate-500">{{ format.t('usage.cacheAssumption') }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import FactLine from './FactLine.vue';
import { useUsageFormat } from './usageFormatting';
import type { RuntimeModelUsage } from '~/types/usageFigures';

const props = defineProps<{ row: RuntimeModelUsage; cacheAssumption?: boolean; /** Also says how it was paid, where no row above does. */ paid?: boolean }>();
const format = useUsageFormat();
/** A local model has no prices; a model without one says "No price" in its row. */
const facts = computed(() => [
  ...(props.paid ? format.paidBy(props.row) : []),
  props.row.calls === 1 ? format.t('usage.callsOne') : format.t('usage.calls', { count: format.number(props.row.calls) }),
  ...(props.row.priceStatus === 'no_price' ? [format.t(`usage.noPriceReason.${props.row.missingPriceReasons[0] ?? 'model_not_found'}`)] : []),
]);
const priced = computed(() => props.row.cost !== null);
</script>
