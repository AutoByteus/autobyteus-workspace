<template>
  <div class="flex h-full min-h-0 flex-col bg-slate-50" data-testid="token-tab">
    <div class="min-h-0 flex-1 overflow-auto">
      <div class="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:p-5">
        <TokenUsageThroughputCard v-if="tps" :tps="tps" />
        <section v-if="summary" class="space-y-4" data-test="token-usage-primary">
          <section v-if="hasCurrentPrompt(summary)" class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div class="flex flex-wrap items-baseline justify-between gap-3">
              <h3 class="text-sm font-semibold text-slate-900" :title="t('shell.tokenUsage.latestPromptTooltip')">{{ t('shell.tokenUsage.latestPrompt') }}</h3>
              <span
                v-if="hasKnownContextCapacity(summary)"
                class="text-sm font-semibold tabular-nums"
                :class="awaitingPostCompactionReading ? 'text-slate-400' : isOverContextWindow(summary) ? 'text-amber-700' : 'text-slate-900'"
                data-test="context-percent"
              >{{ formatPercent(summary.contextWindowUsagePercent ?? 0) }}</span>
            </div>
            <div v-if="hasKnownContextCapacity(summary)" class="relative mt-3" data-test="context-bar">
              <div class="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  class="h-full rounded-full"
                  :class="awaitingPostCompactionReading ? 'bg-slate-300' : isOverContextWindow(summary) ? 'bg-amber-500' : 'bg-blue-500'"
                  :style="{ width: `${Math.min(Math.max(summary.contextWindowUsagePercent ?? 0, 0), 100)}%` }"
                  data-test="context-bar-fill"
                />
              </div>
              <div
                v-if="compactionMarkerPosition(summary) !== null"
                class="pointer-events-none absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded-full bg-slate-600"
                :style="{ left: compactionMarkerPosition(summary) ?? undefined }"
                aria-hidden="true"
                data-test="context-compaction-marker"
              />
            </div>
            <div v-if="hasKnownContextCapacity(summary)" class="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs text-slate-500">
              <p :class="{ 'text-slate-400': awaitingPostCompactionReading }" data-test="context-tokens">
                {{ number(summary.latestPromptTokens ?? 0) }} /
                {{ number(summary.effectiveContextWindowTokens ?? 0) }}
                {{ t('shell.tokenUsage.contextTokens') }}
              </p>
              <p v-if="summary.contextCompactionThresholdTokens !== null" class="ml-auto tabular-nums" data-test="context-compaction-label">
                {{ t('shell.tokenUsage.autoCompactsAt', { tokens: number(summary.contextCompactionThresholdTokens) }) }}
              </p>
            </div>
            <p v-else class="mt-2 text-sm" :class="awaitingPostCompactionReading ? 'text-slate-400' : 'text-slate-600'" data-test="context-limit-unavailable">
              {{ number(summary.latestPromptTokens ?? 0) }} · {{ t('shell.tokenUsage.contextLimitUnavailable') }}
            </p>
            <p v-if="awaitingPostCompactionReading" class="mt-2 text-xs font-medium text-slate-600" data-test="context-compacted-note">
              {{ t('shell.tokenUsage.compactedAwaitingReading') }}
            </p>
            <p v-else-if="isOverContextWindow(summary)" class="mt-1 text-xs font-medium text-amber-700" data-test="context-over-window">
              {{ t('shell.tokenUsage.overContextWindow') }}
            </p>
          </section>

          <RunUsageFigures v-if="summary.runtimeModels.length" :key="summary.runId" :figures="summary" :cache-assumption="summary.hasCacheWriteRateAssumption" />
        </section>

        <div v-else class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
          {{ emptyMessage }}
        </div>

        <TeamTokenUsageSummary
          v-if="groupKind"
          :kind="groupKind"
          :rows="memberRows"
          :total="total"
          :pending="pending"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import TokenUsageThroughputCard from '~/components/workspace/usage/TokenUsageThroughputCard.vue';
import RunUsageFigures from '~/components/workspace/usage/RunUsageFigures.vue';
import TeamTokenUsageSummary from '~/components/workspace/usage/TeamTokenUsageSummary.vue';
import { useUsageFormat } from '~/components/usage/usageFormatting';
import { useTokenUsageWorkspaceScope } from '~/composables/useTokenUsageWorkspaceScope';
import { useTokenUsageMeterStore } from '~/stores/tokenUsageMeterStore';
import type { TokenUsageRunSummary } from '~/types/tokenUsageMeter';

const { t, number, percent } = useUsageFormat();
const formatPercent = (value: number) => percent(value / 100);

const { tps, groupKind, summary, pending, missing, memberRows, total } = useTokenUsageWorkspaceScope();

const meterStore = useTokenUsageMeterStore();
/**
 * D-13: after a completed compaction on a runtime whose new size arrives only with its next call,
 * the previous reading stays, muted, with a note. The card's run (the host for a standalone
 * roll-up) owns the mark; only that run's next live model call clears it.
 */
const awaitingPostCompactionReading = computed(() => {
  const usage = summary.value;
  return Boolean(usage && (usage.latestRuntimeKind === 'autobyteus' || usage.latestRuntimeKind === 'claude_agent_sdk')
    && meterStore.isAwaitingPostCompactionReading(usage.runId));
});

const hasCurrentPrompt = (summary: TokenUsageRunSummary): boolean => (
  summary.latestPromptTokens !== null
);

const hasKnownContextCapacity = (summary: TokenUsageRunSummary): boolean => (
  summary.effectiveContextWindowTokens !== null
  && summary.effectiveContextWindowTokens > 0
  && summary.contextWindowUsagePercent !== null
);

/** Only the runtime's own reading can exceed its window (REQ-009); the bar stays clamped at 100 %. */
const isOverContextWindow = (summary: TokenUsageRunSummary): boolean => (
  hasKnownContextCapacity(summary) && (summary.contextWindowUsagePercent ?? 0) > 100
);

/** Marker position of the runtime-reported auto-compaction threshold on the context bar. */
const compactionMarkerPosition = (summary: TokenUsageRunSummary): string | null => {
  const threshold = summary.contextCompactionThresholdTokens;
  const window = summary.effectiveContextWindowTokens;
  if (threshold === null || window === null || window <= 0) return null;
  return `${Math.min(Math.max((threshold / window) * 100, 0), 100)}%`;
};

const emptyMessage = computed(() => t(
  missing.value === 'agent' ? 'usage.selectRun'
    : missing.value === 'member' ? 'usage.selectMember'
      : pending.value === 'reading' ? 'usage.loading'
        : pending.value === 'failed' ? 'usage.unavailable' : 'usage.empty',
));
</script>
