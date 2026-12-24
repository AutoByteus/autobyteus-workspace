import type { Prisma, TokenUsageRunRuntimeModel } from "@prisma/client";
import { TOKEN_USAGE_COST_FIELDS, type TokenUsageCostTotals } from "../../domain/token-usage-accounting-summary.js";
import { isCacheState } from "../../domain/token-usage-component-basis.js";
import {
  RUNTIME_MODEL_TOKEN_FIELDS,
  isBilling,
  type RuntimeModelTokenTotals,
  type TokenUsageRuntimeModelRow,
} from "../../domain/runtime-model.js";
import { decodeTokenUsagePricingSummary, toPrismaField } from "./token-usage-run-summary-codec.js";

export const toPrismaRuntimeModelRow = (
  row: TokenUsageRuntimeModelRow,
): Prisma.TokenUsageRunRuntimeModelUncheckedCreateInput => ({
  runId: row.runId,
  runtimeModelKey: row.runtimeModelKey,
  ...row.identity,
  firstObservedAt: row.firstObservedAt,
  modelCallCount: row.modelCallCount,
  ...Object.fromEntries(RUNTIME_MODEL_TOKEN_FIELDS.map((field) => [toPrismaField(field), row.tokenTotals[field]])),
  ...Object.fromEntries(TOKEN_USAGE_COST_FIELDS.map((field) => [toPrismaField(field), row.costTotals[field]])),
  cacheState: row.cacheState,
  pricingSummaryJson: JSON.stringify(row.pricingSummary),
});

export const fromPrismaRuntimeModelRow = (row: TokenUsageRunRuntimeModel): TokenUsageRuntimeModelRow => {
  const valueOf = (field: string): unknown => row[toPrismaField(field) as keyof TokenUsageRunRuntimeModel];
  return {
    runId: row.runId,
    runtimeModelKey: row.runtimeModelKey,
    identity: {
      runtimeKind: row.runtimeKind,
      modelProvider: row.modelProvider,
      providerName: row.providerName,
      modelIdentifier: row.modelIdentifier,
      modelValue: row.modelValue,
      billing: isBilling(row.billing) ? row.billing : "unknown",
      keyId: row.keyId,
    },
    firstObservedAt: row.firstObservedAt,
    modelCallCount: row.modelCallCount,
    tokenTotals: Object.fromEntries(
      RUNTIME_MODEL_TOKEN_FIELDS.map((field) => [field, valueOf(field) as bigint]),
    ) as RuntimeModelTokenTotals,
    costTotals: Object.fromEntries(
      TOKEN_USAGE_COST_FIELDS.map((field) => [field, valueOf(field) as number | null]),
    ) as TokenUsageCostTotals,
    cacheState: isCacheState(row.cacheState) ? row.cacheState : "unknown",
    pricingSummary: decodeTokenUsagePricingSummary(row.pricingSummaryJson),
  };
};
