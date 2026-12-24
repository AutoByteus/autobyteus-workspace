<template>
  <!-- Up to three amounts, each with what it is. They are different things and are never added. -->
  <div :class="size === 'large' ? 'flex flex-wrap gap-x-8 gap-y-3' : 'space-y-1'" data-testid="usage-money">
    <div v-for="figure in figures" :key="figure.kind" :data-kind="figure.kind" class="min-w-0">
      <p class="tabular-nums" :class="[size === 'large' ? 'text-2xl font-semibold' : 'text-sm font-medium', figure.kind === 'billed' ? 'text-slate-950' : 'text-slate-600']">{{ format.money(figure.amount) }}</p>
      <p v-if="!named" :class="size === 'large' ? 'mt-1 text-sm text-slate-600' : 'text-xs text-slate-500'">{{ format.t(size === 'large' ? `usage.moneyLine.${figure.kind}` : `usage.money.${figure.kind}`) }}</p>
    </div>
    <template v-if="!figures.length">
      <div v-if="local && money.unpricedTokens === 0">
        <p :class="size === 'large' ? 'text-2xl font-semibold text-slate-950' : 'text-sm text-slate-600'">{{ format.t('usage.noBill') }}</p>
        <p v-if="!named" :class="size === 'large' ? 'mt-1 text-sm text-slate-600' : 'text-xs text-slate-500'">{{ format.t('usage.billing.local') }}</p>
      </div>
      <p v-else :class="size === 'large' ? 'text-2xl font-semibold text-slate-500' : 'text-sm text-slate-600'">{{ format.t('usage.noPrice') }}</p>
    </template>
    <p v-if="unpriced" class="w-full" :class="[size === 'large' ? 'text-sm' : 'text-xs', money.unpricedTokens === null ? 'text-slate-500' : 'text-amber-700']" data-testid="usage-unpriced">{{ unpriced }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { moneyFigures, useUsageFormat } from './usageFormatting';
import type { UsageMoney } from '~/types/usageFigures';

const props = withDefaults(defineProps<{ money: UsageMoney; /** Only local models: there is no bill. */ local?: boolean; size?: 'large' | 'small'; /** The row's name already says how it was paid. */ named?: boolean; /** The rows right below say which of them has a part without a price. */ rowsBelow?: boolean }>(), { local: false, named: false, rowsBelow: false, size: 'small' });
const format = useUsageFormat();
const figures = computed(() => moneyFigures(props.money));
/** An amount for a part of the tokens never stands alone (DEC-030). */
const unpriced = computed(() => (!figures.value.length || (props.rowsBelow && props.money.unpricedTokens === null)
  ? '' : format.unpriced(props.money.unpricedTokens, props.size === 'large' ? 'long' : 'short')));
</script>
