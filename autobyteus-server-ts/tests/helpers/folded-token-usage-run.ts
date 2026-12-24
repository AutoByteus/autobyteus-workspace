import {
  TOKEN_USAGE_COST_FIELDS,
  TOKEN_USAGE_TOKEN_FIELDS,
  type TokenUsageCostTotals,
  type TokenUsageTokenTotals,
} from "../../src/token-usage/domain/token-usage-accounting-summary.js";
import type { TokenUsageRuntimeModelRow } from "../../src/token-usage/domain/runtime-model.js";
import type { TokenUsageRunRecord } from "../../src/token-usage/domain/token-usage-run-record.js";
import { buildTokenUsageRunSummary } from "../../src/token-usage/projections/token-usage-run-aggregate.js";
import { foldTokenUsageObservation, type TokenUsageRunFoldResult } from "../../src/token-usage/projections/token-usage-run-fold.js";

type FoldInput = Parameters<typeof foldTokenUsageObservation>[0];
/** A run as it is stored between calls. */
export type StoredUsageRun = Readonly<{ record: TokenUsageRunRecord | null; rows: readonly TokenUsageRuntimeModelRow[] }>;
/** What one observation did, with the run's usage after it: the sum of its rows. */
export type FoldedUsageRun = TokenUsageRunFoldResult & StoredUsageRun
  & Readonly<{ calls: bigint; tokens: TokenUsageTokenTotals; costs: TokenUsageCostTotals }>;

/** Adds the payload as it is given: its tokens and costs are not worked out again. */
export const AS_GIVEN = {
  componentResolver: { resolve: (payload: unknown) => payload } as never,
  costCalculator: { applyPolicy: (payload: unknown) => payload } as never,
};

export const foldInto = (
  run: StoredUsageRun | null, payload: FoldInput["payload"], pricingPolicy: FoldInput["pricingPolicy"],
  collaborators: Pick<FoldInput, "componentResolver" | "costCalculator"> = {},
): FoldedUsageRun => {
  const folded = foldTokenUsageObservation({ current: run?.record ?? null, rows: run?.rows ?? [], payload, pricingPolicy, ...collaborators });
  const { changedRow } = folded;
  const rows = changedRow
    ? [...(run?.rows ?? []).filter((row) => row.runtimeModelKey !== changedRow.runtimeModelKey), changedRow]
    : run?.rows ?? [];
  const costOf = (field: (typeof TOKEN_USAGE_COST_FIELDS)[number]) => {
    const costs = rows.flatMap((row) => row.costTotals[field] ?? []);
    return costs.length > 0 ? costs.reduce((sum, cost) => sum + cost, 0) : null;
  };
  return {
    ...folded, rows,
    calls: rows.reduce((sum, row) => sum + row.modelCallCount, 0n),
    tokens: Object.fromEntries(TOKEN_USAGE_TOKEN_FIELDS.map((field) => [field, rows.reduce((sum, row) => sum + row.tokenTotals[field], 0n)])) as TokenUsageTokenTotals,
    costs: Object.fromEntries(TOKEN_USAGE_COST_FIELDS.map((field) => [field, costOf(field)])) as TokenUsageCostTotals,
  };
};

/** The summary of an agent's run with the runs it delegated. */
export const summaryOfRuns = (agent: StoredUsageRun, ...delegated: StoredUsageRun[]) => buildTokenUsageRunSummary({
  runId: agent.record!.runId, agent: agent.record, delegatedRunCount: delegated.length,
  runs: [agent, ...delegated].map(({ record, rows }) => ({ record: record!, rows })),
});
