// What is not known of a period: usage from before it was tracked, and money from before it was recorded how usage is paid.
import { useLocalization } from '~/composables/useLocalization';
import type { TokenUsageAnalyticsResult } from '~/types/tokenUsageAnalytics';

export const useCoverageText = () => {
  const { t, resolvedLocale } = useLocalization();
  return (result: TokenUsageAnalyticsResult): string => {
    const date = `${new Intl.DateTimeFormat(resolvedLocale.value, {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC',
    }).format(new Date(result.coverage.coverageStart))} UTC`;
    return t('settings.components.settings.TokenUsageAnalytics.missingBefore', { date });
  };
};

/** A period that ended before spend was recorded has no total, not a total of zero. */
export const spendRecorded = ({ countsFrom, appliedRange }: TokenUsageAnalyticsResult): boolean => !countsFrom || countsFrom < appliedRange.endTimeExclusive;
/** Something was billed per token, but nothing of it has a price. */
export const billedWithoutPrice = ({ figures }: TokenUsageAnalyticsResult): boolean => figures.billedCost === null && figures.runtimeModels.some((row) => row.billing === 'per_token');
