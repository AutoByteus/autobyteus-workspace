import { z } from "zod";
import { nonEmptyStringSchema, nullableFiniteNumberSchema, nullableNonEmptyStringSchema } from "./schema-helpers.js";
const count = z.number().int().nonnegative().safe();
const cost = nullableFiniteNumberSchema;
const unitPrice = z.object({
    status: z.enum(["single", "mixed", "missing", "partial_missing", "not_applicable", "local_no_api_bill"]),
    price_per_million: nullableFiniteNumberSchema,
}).strict();
const tokenFigures = {
    model_call_count: count,
    gross_input_tokens: count,
    standard_input_tokens: count,
    cache_read_input_tokens: count,
    cache_creation_input_tokens: count,
    cache_creation_5m_input_tokens: count,
    cache_creation_1h_input_tokens: count,
    output_tokens: count,
    reasoning_output_tokens: count,
    /** Cache reads as a share of the input of the usage whose runtime reports cache use; null when none does. */
    cache_read_input_token_rate: nullableFiniteNumberSchema,
    cache_state: z.enum(["positive", "zero_reported", "not_reported", "unsupported_or_local", "unknown"]),
};
/** One runtime model with how it was paid (`runtime_models[]`). Its costs are US dollars, null where there is no price. */
const runtimeModelUsageSchema = z.object({
    runtime_model_key: nonEmptyStringSchema,
    runtime_kind: nullableNonEmptyStringSchema,
    /** Null only for earlier usage of several runtimes or models. */
    model_display_name: nullableNonEmptyStringSchema,
    billing: z.enum(["per_token", "subscription", "local", "unknown"]),
    /** The organization that paid, when it is known; its label is set only while it is `named`. */
    organization: z.object({
        id: nonEmptyStringSchema,
        label: nullableNonEmptyStringSchema,
        state: z.enum(["named", "removed", "unreadable"]),
    }).strict().nullable(),
    ...tokenFigures,
    estimated_api_input_cost: cost,
    estimated_api_standard_input_cost: cost,
    estimated_api_cache_read_input_cost: cost,
    estimated_api_cache_creation_input_cost: cost,
    estimated_api_cache_creation_5m_input_cost: cost,
    estimated_api_cache_creation_1h_input_cost: cost,
    estimated_api_output_cost: cost,
    estimated_api_reasoning_output_cost: cost,
    estimated_api_total_cost: cost,
    price_status: z.enum(["priced", "partly_priced", "no_price", "local"]),
    /** How many of the row's tokens have no price; null when that is not known. */
    unpriced_tokens: count.nullable(),
    missing_price_reasons: z.array(z.enum(["model_not_found", "no_public_price"])),
    unit_prices: z.object({
        standard_input: unitPrice,
        cache_read_input: unitPrice,
        cache_creation_input: unitPrice,
        cache_creation_5m_input: unitPrice,
        cache_creation_1h_input: unitPrice,
        output: unitPrice,
        reasoning_output: unitPrice,
    }).strict(),
}).strict();
/** What a run used and cost. The kinds of money are never added to each other. */
export const agentTokenUsageRunSummarySchema = z.object({
    run_id: nonEmptyStringSchema,
    /** How many delegated runs these figures include. */
    delegated_run_count: count,
    ...tokenFigures,
    billed_cost: cost,
    unbilled_api_price_cost: cost,
    other_cost: cost,
    /** How many of all tokens have no price; null when that is not known of some of them. */
    unpriced_tokens: count.nullable(),
    /** In the order of their first use. */
    runtime_models: z.array(runtimeModelUsageSchema),
    latest_prompt_tokens: count.nullable(),
    effective_context_window_tokens: count.nullable(),
    context_window_usage_percent: nullableFiniteNumberSchema,
    context_compaction_threshold_tokens: count.nullable(),
    latest_model_provider: nullableNonEmptyStringSchema,
    latest_model_identifier: nullableNonEmptyStringSchema,
    latest_runtime_kind: nullableNonEmptyStringSchema,
    has_cache_write_rate_assumption: z.boolean(),
    /** The freshness key: of two summaries of a run, the one with the higher revision is the newer. */
    revision: count,
}).strict();
/**
 * A run's usage changed: its whole summary after the observation, and this model call's speed. It has no figures of the
 * observation itself, so a frame that comes twice, late or on two streams changes nothing.
 */
export const agentTokenUsageUpdateSchema = z.object({
    run_id: nonEmptyStringSchema,
    /** False for a turn total or a context reading. */
    reports_model_call: z.boolean(),
    /** The call's TPS as its runtime measured it, or null when the call has none (DEC-003), with the model that served it. */
    output_throughput: z.object({
        method: z.enum(["generation", "end_to_end"]),
        output_tokens: z.number().int().nonnegative(),
        duration_ms: z.number().int().nonnegative(),
        model: nullableNonEmptyStringSchema,
    }).strict().nullable(),
    /** Null when the observation could not be saved. */
    run_summary_after_event: agentTokenUsageRunSummarySchema.nullable(),
}).strict();
//# sourceMappingURL=token-usage-presentation-dto.js.map