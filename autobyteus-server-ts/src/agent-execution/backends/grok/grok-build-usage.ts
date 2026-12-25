import type { AcpCallsAfterAnswer, AcpSessionEffectContext } from "../acp/acp-agent-session-profile.js";

const GROK = "grok_build";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const count = (value: unknown): number | null =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;

const identity = (context: AcpSessionEffectContext, cacheRead: number | null) => ({
  runtime_kind: GROK,
  model_provider: "GROK",
  provider_name: "Grok Build",
  model_identifier: context.model,
  model_value: context.model,
  cache_read_input_tokens: cacheRead,
  cache_state: cacheRead === null ? "not_reported" : cacheRead > 0 ? "positive" : "zero_reported",
  effective_context_window_tokens: null,
  context_window_usage_percent: null,
  context_compaction_threshold_tokens: null,
});

/** A response's input excludes cache reads. Empty responses do not establish per-call reporting. */
export const buildGrokBuildCallUsagePayload = (
  usage: unknown,
  context: AcpSessionEffectContext,
): Record<string, unknown> | null => {
  if (!isRecord(usage) || !context.turnId) return null;
  const input = count(usage.input_tokens);
  const output = count(usage.output_tokens);
  if (input === null || output === null) return null;
  const cacheRead = count(usage.cache_read_input_tokens);
  const cacheCreation = count(usage.cache_creation_input_tokens);
  const prompt = input + (cacheRead ?? 0) + (cacheCreation ?? 0);
  if (prompt + output === 0) return null;
  return {
    ...identity(context, cacheRead),
    idempotency_key: `${GROK}:${context.sessionId}:${context.turnId}:${context.callOrdinal}`,
    ingestion_kind: "grok_acp_call",
    usage_scope: "per_call",
    reports_model_call: true,
    call_sequence: context.callOrdinal,
    input_token_semantic: "base_excludes_cache",
    reported_input_tokens: input,
    reported_output_tokens: output,
    reported_total_tokens: prompt + output,
    cache_creation_input_tokens: cacheCreation,
    reasoning_output_tokens: count(usage.reasoning_tokens),
    latest_prompt_tokens: prompt,
    raw_usage_json: usage,
  };
};

/**
 * Grok 2's `modelCalls` is a prompt's tool rounds, plus one for its final answer. An answer that a message followed has
 * its tokens in the total but is not in that number. A prompt that was stopped or failed has no final answer: its number
 * is the tool rounds, at least 1, and without a tool call that 1 stands for the first such answer (autobyteus-925).
 */
const callsGrokLeftOut = ({ count: brought, toolCalled }: AcpCallsAfterAnswer, stopReason: string): number =>
  brought > 0 && !toolCalled && (stopReason === "cancelled" || stopReason === "error") ? brought - 1 : brought;

/**
 * A turn total includes cache reads and names a number of model calls, to which the calls it leaves out are added; it
 * does not tell the final prompt size.
 */
export const buildGrokBuildTurnUsagePayload = (
  usage: unknown,
  context: AcpSessionEffectContext,
  { promptId, stopReason }: Readonly<{ promptId: string; stopReason: string }>,
): Record<string, unknown> | null => {
  if (context.hasCallUsage || !context.turnId || !isRecord(usage)) return null;
  const input = count(usage.inputTokens);
  const output = count(usage.outputTokens);
  const total = count(usage.totalTokens);
  const named = count(usage.modelCalls);
  if (input === null || output === null || !total) return null;
  return {
    ...identity(context, count(usage.cachedReadTokens)),
    idempotency_key: `${GROK}:${context.sessionId}:${context.turnId}:turn:${promptId}`,
    ingestion_kind: "grok_acp_turn",
    usage_scope: "per_turn",
    reports_model_call: false,
    model_calls_in_total: named === null ? null : named + callsGrokLeftOut(context.callsAfterAnswer, stopReason),
    call_sequence: null,
    input_token_semantic: "gross_includes_cache",
    reported_input_tokens: input,
    reported_output_tokens: output,
    reported_total_tokens: total,
    cache_creation_input_tokens: count(usage.cacheCreationTokens),
    reasoning_output_tokens: count(usage.reasoningTokens),
    latest_prompt_tokens: null,
    raw_usage_json: usage,
  };
};
