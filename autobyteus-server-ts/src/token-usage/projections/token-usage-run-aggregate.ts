import type { TokenUsageRunSummaryPayload } from "../../agent-execution/domain/agent-run-token-usage.js";
import type { TokenUsageRuntimeModelRow } from "../domain/runtime-model.js";
import type { TokenUsageRunRecord } from "../domain/token-usage-run-record.js";
import type { UsageFigures } from "../domain/usage-figures.js";
import { buildUsageFigures, tokenUsageSafeNumber } from "./usage-figures.js";

/** A run with usage: its record and its runtime models' rows. */
export type TokenUsageRun = Readonly<{
  record: TokenUsageRunRecord;
  rows: readonly TokenUsageRuntimeModelRow[];
}>;

/** A summary before its runtime models have their names. */
export type TokenUsageRunFigures = Omit<TokenUsageRunSummaryPayload, "runtime_models"> & Pick<UsageFigures, "runtime_models">;

const nullableSafeNumber = (value: bigint | null, field: string): number | null =>
  value === null ? null : tokenUsageSafeNumber(value, field);

/**
 * One summary of these runs. The latest prompt, context window and model are those of `agent` alone, so the context
 * meter describes the agent the user talks to, never a run it delegated; a Team or Org total has none.
 */
export const buildTokenUsageRunSummary = (input: {
  runId: string;
  agent: TokenUsageRunRecord | null;
  runs: readonly TokenUsageRun[];
  /** The delegated runs among them that used tokens: a delegated Team is one, whatever the number of its agents. */
  delegatedRunCount: number;
}): TokenUsageRunFigures => {
  const { agent, runs } = input;
  return {
    ...buildUsageFigures(runs.flatMap(({ rows }) => rows)),
    run_id: input.runId,
    delegated_run_count: input.delegatedRunCount,
    latest_prompt_tokens: nullableSafeNumber(agent?.latestPromptTokens ?? null, "latest_prompt_tokens"),
    effective_context_window_tokens: nullableSafeNumber(agent?.effectiveContextWindowTokens ?? null, "effective_context_window_tokens"),
    context_window_usage_percent: agent?.contextWindowUsagePercent ?? null,
    context_compaction_threshold_tokens: nullableSafeNumber(agent?.contextCompactionThresholdTokens ?? null, "context_compaction_threshold_tokens"),
    latest_model_provider: agent?.latestModelProvider ?? null,
    latest_model_identifier: agent?.latestModelIdentifier ?? null,
    latest_runtime_kind: agent?.latestRuntimeKind ?? null,
    has_cache_write_rate_assumption: runs.some(({ record }) => record.qualityFlags.includes("claude_sdk_cache_write_1h_assumed")),
    // D-9: records are never deleted and roll-up membership only grows, so the sum only grows.
    revision: tokenUsageSafeNumber(runs.reduce((sum, { record }) => sum + record.revision, 0n), "revision"),
  };
};
