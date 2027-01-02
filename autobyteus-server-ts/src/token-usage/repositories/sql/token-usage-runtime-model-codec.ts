import type { Prisma, TokenUsageRunRuntimeModel } from "@prisma/client";
import {
  TOKEN_USAGE_COST_FIELDS,
  TOKEN_USAGE_TOKEN_FIELDS,
  type TokenUsageCostTotals,
  type TokenUsageTokenTotals,
} from "../../domain/token-usage-accounting-summary.js";
import { isCacheState } from "../../domain/token-usage-component-basis.js";
import { isBilling, type TokenUsageRuntimeModelRow } from "../../domain/runtime-model.js";
import { decodeTokenUsagePricingSummary, toPrismaField } from "./token-usage-run-summary-codec.js";

export const toPrismaRuntimeModelRow = (
  row: TokenUsageRuntimeModelRow,
): Prisma.TokenUsageRunRuntimeModelUncheckedCreateInput => ({
  runId: row.runId,
  runtimeModelKey: row.runtimeModelKey,
  ...row.identity,
  firstObservedAt: row.firstObservedAt,
  modelCallCount: row.modelCallCount,
  ...Object.fromEntries(TOKEN_USAGE_TOKEN_FIELDS.map((field) => [toPrismaField(field), row.tokenTotals[field]])),
  ...Object.fromEntries(TOKEN_USAGE_COST_FIELDS.map((field) => [toPrismaField(field), row.costTotals[field]])),
  unpricedTokens: row.unpricedTokens,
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
      providerOrganizationId: row.providerOrganizationId,
    },
    firstObservedAt: row.firstObservedAt,
    modelCallCount: row.modelCallCount,
    tokenTotals: Object.fromEntries(
      TOKEN_USAGE_TOKEN_FIELDS.map((field) => [field, valueOf(field) as bigint]),
    ) as TokenUsageTokenTotals,
    costTotals: Object.fromEntries(
      TOKEN_USAGE_COST_FIELDS.map((field) => [field, valueOf(field) as number | null]),
    ) as TokenUsageCostTotals,
    unpricedTokens: row.unpricedTokens,
    cacheState: isCacheState(row.cacheState) ? row.cacheState : "unknown",
    pricingSummary: decodeTokenUsagePricingSummary(row.pricingSummaryJson),
  };
};
