import type {
  TokenUsageAnalyticsInput,
  TokenUsageAnalyticsRange,
  TokenUsageAnalyticsRangePlan,
} from "../domain/token-usage-analytics.js";
import { isTokenUsageAnalyticsOpaqueKey } from "../projections/token-usage-analytics-contribution.js";

const DAY_MS = 86_400_000;
const utcMidnight = (date: Date): Date => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
const addDays = (date: Date, days: number): Date => new Date(date.getTime() + days * DAY_MS);
const monthStart = (year: number, month: number): Date => new Date(Date.UTC(year, month, 1));
const sameInstant = (left: Date, right: Date): boolean => left.getTime() === right.getTime();
const assertMidnight = (value: Date, field: string): void => {
  if (Number.isNaN(value.getTime()) || !sameInstant(value, utcMidnight(value))) {
    throw new Error(`TOKEN_USAGE_ANALYTICS_RANGE_NOT_UTC_MIDNIGHT:${field}`);
  }
};
/** Since when a period's usage has a known billing and its runs a known day; null when all of the period has. */
export const countsFrom = (periodStart: Date, billingRecordedFrom: Date | null): Date | null =>
  billingRecordedFrom && periodStart < billingRecordedFrom ? billingRecordedFrom : null;

export class TokenUsageAnalyticsRangePolicy {
  plan(input: TokenUsageAnalyticsInput, now = new Date()): TokenUsageAnalyticsRangePlan {
    assertMidnight(input.startTime, "startTime");
    assertMidnight(input.endTimeExclusive, "endTimeExclusive");
    if (input.startTime >= input.endTimeExclusive) throw new Error("TOKEN_USAGE_ANALYTICS_RANGE_INVALID");
    if (input.providerKey && !isTokenUsageAnalyticsOpaqueKey(input.providerKey)) throw new Error("TOKEN_USAGE_ANALYTICS_PROVIDER_KEY_INVALID");
    if (input.modelKey && !isTokenUsageAnalyticsOpaqueKey(input.modelKey)) throw new Error("TOKEN_USAGE_ANALYTICS_MODEL_KEY_INVALID");

    const today = utcMidnight(now);
    const tomorrow = addDays(today, 1);
    const thisMonthStart = monthStart(today.getUTCFullYear(), today.getUTCMonth());
    let selected: TokenUsageAnalyticsRange;

    switch (input.rangePreset) {
      case "THIS_MONTH":
        selected = { startTime: thisMonthStart, endTimeExclusive: tomorrow };
        break;
      case "LAST_MONTH":
        selected = { startTime: monthStart(today.getUTCFullYear(), today.getUTCMonth() - 1), endTimeExclusive: thisMonthStart };
        break;
      case "LAST_3_MONTHS":
        selected = { startTime: monthStart(today.getUTCFullYear(), today.getUTCMonth() - 2), endTimeExclusive: tomorrow };
        break;
      case "LAST_12_MONTHS":
        selected = { startTime: monthStart(today.getUTCFullYear(), today.getUTCMonth() - 11), endTimeExclusive: tomorrow };
        break;
      case "CUSTOM":
        selected = { startTime: input.startTime, endTimeExclusive: input.endTimeExclusive };
        break;
      default:
        throw new Error("TOKEN_USAGE_ANALYTICS_RANGE_PRESET_INVALID");
    }

    if (input.rangePreset !== "CUSTOM" && (!sameInstant(input.startTime, selected.startTime) || !sameInstant(input.endTimeExclusive, selected.endTimeExclusive))) {
      throw new Error("TOKEN_USAGE_ANALYTICS_PRESET_RANGE_MISMATCH");
    }
    const spanDays = Math.round((selected.endTimeExclusive.getTime() - selected.startTime.getTime()) / DAY_MS);
    return {
      preset: input.rangePreset,
      selected,
      granularity: spanDays <= 62 ? "DAY" : spanDays <= 180 ? "WEEK" : "MONTH",
    };
  }
}
