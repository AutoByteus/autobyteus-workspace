import {
  asFiniteNumber, asRecord, wholeRemainingPercent, toIsoTime, unexpectedUsageAnswer,
  type UsageLimitsReading,
} from "./usage-limits-reading.js";

/**
 * Grok ACP `_x.ai/billing` answer → one limit "Billing period" that resets at the period's end. Its remaining percent
 * is 100 − `creditUsagePercent` when Grok reports it, else null with a note saying so (UNK-001). Tier, caps and
 * balances are dropped.
 */
export const parseGrokUsageLimits = (answer: unknown): UsageLimitsReading => {
  const root = asRecord(answer);
  const config = asRecord(root?.config);
  const period = asRecord(config?.currentPeriod);
  const resetsAt = toIsoTime(period?.end ?? config?.billingPeriodEnd);
  if (!config || !resetsAt) throw unexpectedUsageAnswer();
  const usedPercent = asFiniteNumber(config.creditUsagePercent ?? root?.creditUsagePercent);
  const remainingPercent = usedPercent === null ? null : wholeRemainingPercent(100 - usedPercent);
  return {
    state: "read",
    limits: [{
      name: "Billing period",
      remainingPercent,
      resetsAt,
      exhausted: usedPercent !== null && usedPercent >= 100,
      appliesTo: { kind: "runtime" },
    }],
    ...(usedPercent === null ? { note: "Grok does not report how much of the period is used." } : {}),
  };
};

/** Grok 2.x reports the plan separately from pay-as-you-go. Routing may spend only the plan. */
export const parseGrokAccountUsage = (answer: unknown): UsageLimitsReading => {
  const usage = asRecord(answer);
  switch (usage?.kind) {
    case "planUsage": {
      const { period, usedPercent, resetsAtMs, partialFailure } = usage;
      // A partial answer can contain a placeholder zero, not a fully available plan.
      if (partialFailure !== null || (period !== "weekly" && period !== "monthly") ||
          typeof usedPercent !== "number" || !Number.isFinite(usedPercent) || typeof resetsAtMs !== "number") {
        throw unexpectedUsageAnswer();
      }
      const reset = new Date(resetsAtMs);
      if (!Number.isFinite(reset.getTime())) throw unexpectedUsageAnswer();
      return {
        state: "read",
        limits: [{
          name: period === "weekly" ? "Weekly" : "Monthly",
          remainingPercent: wholeRemainingPercent(100 - usedPercent),
          resetsAt: reset.toISOString(),
          exhausted: usedPercent >= 100,
          appliesTo: { kind: "runtime" },
        }],
      };
    }
    case "apiKey":
    case "modelEndpoint":
    case "noBillingData":
    case "managedByTeam":
      return { state: "not_reported" };
    default:
      throw unexpectedUsageAnswer();
  }
};
