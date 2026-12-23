import { createHash } from "node:crypto";
import type { TokenUsageCostTotals, TokenUsagePricingSummary, TokenUsageTokenField } from "./token-usage-accounting-summary.js";
import type { CacheState } from "./token-usage-component-basis.js";

/** How a model call was paid (data contract, Words). `unknown`: the runtime cannot tell. */
export const BILLINGS = ["per_token", "subscription", "local", "unknown"] as const;
export type Billing = typeof BILLINGS[number];

export const isBilling = (value: unknown): value is Billing =>
  typeof value === "string" && (BILLINGS as readonly string[]).includes(value);

/** Who served the calls, how they were paid and the key that paid: one row of a run (C-1). */
export interface RuntimeModelIdentity {
  runtimeKind: string | null;
  modelProvider: string | null;
  providerName: string | null;
  modelIdentifier: string | null;
  modelValue: string | null;
  billing: Billing;
  keyId: string | null;
}

export const RUNTIME_MODEL_TOKEN_FIELDS = [
  "accounting_input_tokens",
  "standard_input_tokens",
  "cache_read_input_tokens",
  "cache_creation_input_tokens",
  "cache_creation_5m_input_tokens",
  "cache_creation_1h_input_tokens",
  "accounting_output_tokens",
  "reasoning_output_tokens",
] as const satisfies readonly TokenUsageTokenField[];
export type RuntimeModelTokenTotals = Record<typeof RUNTIME_MODEL_TOKEN_FIELDS[number], bigint>;

/** One run's usage of one runtime model: the only place its usage and cost are read from. */
export interface TokenUsageRuntimeModelRow {
  runId: string;
  runtimeModelKey: string;
  identity: RuntimeModelIdentity;
  firstObservedAt: Date;
  modelCallCount: bigint;
  tokenTotals: RuntimeModelTokenTotals;
  costTotals: TokenUsageCostTotals;
  cacheState: CacheState;
  pricingSummary: TokenUsagePricingSummary;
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
    identity.modelIdentifier, identity.modelValue, identity.billing, identity.keyId].map(part).join("");
  return `v1:${createHash("sha256").update(`token-usage-runtime-model:v1;${parts}`).digest("hex")}`;
};
