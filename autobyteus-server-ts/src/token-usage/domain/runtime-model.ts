import { createHash } from "node:crypto";
import type { TokenUsageCostTotals, TokenUsagePricingSummary, TokenUsageTokenTotals } from "./token-usage-accounting-summary.js";
import type { CacheState } from "./token-usage-component-basis.js";

/** How a model call was paid (data contract, Words). `unknown`: the runtime cannot tell. */
export const BILLINGS = ["per_token", "subscription", "local", "unknown"] as const;
export type Billing = typeof BILLINGS[number];

export const isBilling = (value: unknown): value is Billing =>
  typeof value === "string" && (BILLINGS as readonly string[]).includes(value);

/** Who served the calls, how they were paid and the organization that paid: one row of a run (C-1). */
export interface RuntimeModelIdentity {
  runtimeKind: string | null;
  modelProvider: string | null;
  providerName: string | null;
  modelIdentifier: string | null;
  modelValue: string | null;
  billing: Billing;
  providerOrganizationId: string | null;
}

/** Usage of one runtime model, as a run's row or a daily row holds it. */
export interface RuntimeModelUsage {
  runtimeModelKey: string;
  identity: RuntimeModelIdentity;
  firstObservedAt: Date;
  modelCallCount: bigint;
  tokenTotals: TokenUsageTokenTotals;
  costTotals: TokenUsageCostTotals;
  /** How many of the tokens have no price; null when that is not known (only earlier usage). */
  unpricedTokens: bigint | null;
  cacheState: CacheState;
  pricingSummary: TokenUsagePricingSummary;
}

/** One run's usage of one runtime model: the only place its usage and cost are read from. */
export interface TokenUsageRuntimeModelRow extends RuntimeModelUsage {
  runId: string;
}

const part = (value: string | null): string => {
  const text = value?.trim() || null;
  return text === null ? "N;" : `S${Buffer.byteLength(text, "utf8")}:${text};`;
};

/**
 * The identity's digest. An empty part has its own mark, so two rows that differ only in what
 * is empty stay apart, which a unique index over the nullable columns would not ensure in SQLite.
 */
export const runtimeModelKey = (identity: RuntimeModelIdentity): string => {
  const parts = [identity.runtimeKind, identity.modelProvider, identity.providerName,
    identity.modelIdentifier, identity.modelValue, identity.billing, identity.providerOrganizationId].map(part).join("");
  return `v1:${createHash("sha256").update(`token-usage-runtime-model:v1;${parts}`).digest("hex")}`;
};
