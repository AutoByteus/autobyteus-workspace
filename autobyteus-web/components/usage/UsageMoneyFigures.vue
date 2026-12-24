<template>
  <!-- Up to three amounts, each with what it is. They are different things and are never added. -->
  <div :class="size === 'large' ? 'flex flex-wrap gap-x-8 gap-y-3' : 'space-y-1'" data-testid="usage-money">
    <div v-for="figure in figures" :key="figure.kind" :data-kind="figure.kind" class="min-w-0">
      <p class="tabular-nums" :class="[size === 'large' ? 'text-2xl font-semibold' : 'text-sm font-medium', figure.kind === 'billed' ? 'text-slate-950' : 'text-slate-600']">{{ format.money(figure.amount) }}</p>
      <p v-if="!named" :class="size === 'large' ? 'mt-1 text-sm text-slate-600' : 'text-xs text-slate-500'">{{ format.t(size === 'large' ? `usage.moneyLine.${figure.kind}` : `usage.money.${figure.kind}`) }}</p>
    </div>
    <template v-if="!figures.length">
      <div v-if="local && !money.unpricedTokens">
        <p :class="size === 'large' ? 'text-2xl font-semibold text-slate-950' : 'text-sm text-slate-600'">{{ format.t('usage.noBill') }}</p>
        <p v-if="!named" :class="size === 'large' ? 'mt-1 text-sm text-slate-600' : 'text-xs text-slate-500'">{{ format.t('usage.billing.local') }}</p>
      </div>
      <p v-else :class="size === 'large' ? 'text-2xl font-semibold text-slate-500' : 'text-sm text-slate-600'">{{ format.t('usage.noPrice') }}</p>
    </template>
    <p v-if="money.unpricedTokens && figures.length" class="w-full text-amber-700" :class="size === 'large' ? 'text-sm' : 'text-xs'" data-testid="usage-unpriced">
      {{ format.t(size === 'large' ? 'usage.unpricedTokens' : 'usage.unpricedTokensShort', { tokens: format.short(money.unpricedTokens) }) }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { moneyFigures, useUsageFormat } from './usageFormatting';
import type { UsageMoney } from '~/types/usageFigures';

const props = withDefaults(defineProps<{ money: UsageMoney; /** Only local models: there is no bill. */ local?: boolean; size?: 'large' | 'small'; /** The row's name already says how it was paid. */ named?: boolean }>(), { local: false, named: false, size: 'small' });
const format = useUsageFormat();
const figures = computed(() => moneyFigures(props.money));
</script>
