import { z } from "zod";
/** What a run used and cost. The kinds of money are never added to each other. */
export declare const agentTokenUsageRunSummarySchema: z.ZodObject<{
    billed_cost: z.ZodNullable<z.ZodNumber>;
    unbilled_api_price_cost: z.ZodNullable<z.ZodNumber>;
    other_cost: z.ZodNullable<z.ZodNumber>;
    unpriced_tokens: z.ZodNullable<z.ZodNumber>;
    runtime_models: z.ZodArray<z.ZodObject<{
        estimated_api_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_standard_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_cache_read_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_cache_creation_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_cache_creation_5m_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_cache_creation_1h_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_output_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_reasoning_output_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_total_cost: z.ZodNullable<z.ZodNumber>;
        price_status: z.ZodEnum<{
            local: "local";
            priced: "priced";
            partly_priced: "partly_priced";
            no_price: "no_price";
        }>;
        unpriced_tokens: z.ZodNullable<z.ZodNumber>;
        missing_price_reasons: z.ZodArray<z.ZodEnum<{
            model_not_found: "model_not_found";
            no_public_price: "no_public_price";
        }>>;
        unit_prices: z.ZodObject<{
            standard_input: z.ZodObject<{
                status: z.ZodEnum<{
                    single: "single";
                    mixed: "mixed";
                    missing: "missing";
                    partial_missing: "partial_missing";
                    not_applicable: "not_applicable";
                    local_no_api_bill: "local_no_api_bill";
                }>;
                price_per_million: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>;
            cache_read_input: z.ZodObject<{
                status: z.ZodEnum<{
                    single: "single";
                    mixed: "mixed";
                    missing: "missing";
                    partial_missing: "partial_missing";
                    not_applicable: "not_applicable";
                    local_no_api_bill: "local_no_api_bill";
                }>;
                price_per_million: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>;
            cache_creation_input: z.ZodObject<{
                status: z.ZodEnum<{
                    single: "single";
                    mixed: "mixed";
                    missing: "missing";
                    partial_missing: "partial_missing";
                    not_applicable: "not_applicable";
                    local_no_api_bill: "local_no_api_bill";
                }>;
                price_per_million: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>;
            cache_creation_5m_input: z.ZodObject<{
                status: z.ZodEnum<{
                    single: "single";
                    mixed: "mixed";
                    missing: "missing";
                    partial_missing: "partial_missing";
                    not_applicable: "not_applicable";
                    local_no_api_bill: "local_no_api_bill";
                }>;
                price_per_million: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>;
            cache_creation_1h_input: z.ZodObject<{
                status: z.ZodEnum<{
                    single: "single";
                    mixed: "mixed";
                    missing: "missing";
                    partial_missing: "partial_missing";
                    not_applicable: "not_applicable";
                    local_no_api_bill: "local_no_api_bill";
                }>;
                price_per_million: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>;
            output: z.ZodObject<{
                status: z.ZodEnum<{
                    single: "single";
                    mixed: "mixed";
                    missing: "missing";
                    partial_missing: "partial_missing";
                    not_applicable: "not_applicable";
                    local_no_api_bill: "local_no_api_bill";
                }>;
                price_per_million: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>;
            reasoning_output: z.ZodObject<{
                status: z.ZodEnum<{
                    single: "single";
                    mixed: "mixed";
                    missing: "missing";
                    partial_missing: "partial_missing";
                    not_applicable: "not_applicable";
                    local_no_api_bill: "local_no_api_bill";
                }>;
                price_per_million: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>;
        }, z.core.$strict>;
        model_call_count: z.ZodNumber;
        gross_input_tokens: z.ZodNumber;
        standard_input_tokens: z.ZodNumber;
        cache_read_input_tokens: z.ZodNumber;
        cache_creation_input_tokens: z.ZodNumber;
        cache_creation_5m_input_tokens: z.ZodNumber;
        cache_creation_1h_input_tokens: z.ZodNumber;
        output_tokens: z.ZodNumber;
        reasoning_output_tokens: z.ZodNumber;
        cache_read_input_token_rate: z.ZodNullable<z.ZodNumber>;
        cache_state: z.ZodEnum<{
            unknown: "unknown";
            positive: "positive";
            zero_reported: "zero_reported";
            not_reported: "not_reported";
            unsupported_or_local: "unsupported_or_local";
        }>;
        runtime_model_key: z.ZodString;
        runtime_kind: z.ZodNullable<z.ZodString>;
        model_display_name: z.ZodNullable<z.ZodString>;
        billing: z.ZodEnum<{
            unknown: "unknown";
            per_token: "per_token";
            subscription: "subscription";
            local: "local";
        }>;
        organization: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodNullable<z.ZodString>;
            state: z.ZodEnum<{
                named: "named";
                removed: "removed";
                unreadable: "unreadable";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    latest_prompt_tokens: z.ZodNullable<z.ZodNumber>;
    effective_context_window_tokens: z.ZodNullable<z.ZodNumber>;
    context_window_usage_percent: z.ZodNullable<z.ZodNumber>;
    context_compaction_threshold_tokens: z.ZodNullable<z.ZodNumber>;
    latest_model_provider: z.ZodNullable<z.ZodString>;
    latest_model_identifier: z.ZodNullable<z.ZodString>;
    latest_runtime_kind: z.ZodNullable<z.ZodString>;
    has_cache_write_rate_assumption: z.ZodBoolean;
    revision: z.ZodNumber;
    model_call_count: z.ZodNumber;
    gross_input_tokens: z.ZodNumber;
    standard_input_tokens: z.ZodNumber;
    cache_read_input_tokens: z.ZodNumber;
    cache_creation_input_tokens: z.ZodNumber;
    cache_creation_5m_input_tokens: z.ZodNumber;
    cache_creation_1h_input_tokens: z.ZodNumber;
    output_tokens: z.ZodNumber;
    reasoning_output_tokens: z.ZodNumber;
    cache_read_input_token_rate: z.ZodNullable<z.ZodNumber>;
    cache_state: z.ZodEnum<{
        unknown: "unknown";
        positive: "positive";
        zero_reported: "zero_reported";
        not_reported: "not_reported";
        unsupported_or_local: "unsupported_or_local";
    }>;
    run_id: z.ZodString;
    delegated_run_count: z.ZodNumber;
}, z.core.$strict>;
export type AgentTokenUsageRunSummary = Readonly<z.infer<typeof agentTokenUsageRunSummarySchema>>;
/**
 * A run's usage changed: its whole summary after the observation, and this model call's speed. It has no figures of the
 * observation itself, so a frame that comes twice, late or on two streams changes nothing.
 */
export declare const agentTokenUsageUpdateSchema: z.ZodObject<{
    run_id: z.ZodString;
    reports_model_call: z.ZodBoolean;
    output_throughput: z.ZodNullable<z.ZodObject<{
        method: z.ZodEnum<{
            generation: "generation";
            end_to_end: "end_to_end";
        }>;
        output_tokens: z.ZodNumber;
        duration_ms: z.ZodNumber;
        model: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>>;
    run_summary_after_event: z.ZodNullable<z.ZodObject<{
        billed_cost: z.ZodNullable<z.ZodNumber>;
        unbilled_api_price_cost: z.ZodNullable<z.ZodNumber>;
        other_cost: z.ZodNullable<z.ZodNumber>;
        unpriced_tokens: z.ZodNullable<z.ZodNumber>;
        runtime_models: z.ZodArray<z.ZodObject<{
            estimated_api_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_standard_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_cache_read_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_cache_creation_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_cache_creation_5m_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_cache_creation_1h_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_output_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_reasoning_output_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_total_cost: z.ZodNullable<z.ZodNumber>;
            price_status: z.ZodEnum<{
                local: "local";
                priced: "priced";
                partly_priced: "partly_priced";
                no_price: "no_price";
            }>;
            unpriced_tokens: z.ZodNullable<z.ZodNumber>;
            missing_price_reasons: z.ZodArray<z.ZodEnum<{
                model_not_found: "model_not_found";
                no_public_price: "no_public_price";
            }>>;
            unit_prices: z.ZodObject<{
                standard_input: z.ZodObject<{
                    status: z.ZodEnum<{
                        single: "single";
                        mixed: "mixed";
                        missing: "missing";
                        partial_missing: "partial_missing";
                        not_applicable: "not_applicable";
                        local_no_api_bill: "local_no_api_bill";
                    }>;
                    price_per_million: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strict>;
                cache_read_input: z.ZodObject<{
                    status: z.ZodEnum<{
                        single: "single";
                        mixed: "mixed";
                        missing: "missing";
                        partial_missing: "partial_missing";
                        not_applicable: "not_applicable";
                        local_no_api_bill: "local_no_api_bill";
                    }>;
                    price_per_million: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strict>;
                cache_creation_input: z.ZodObject<{
                    status: z.ZodEnum<{
                        single: "single";
                        mixed: "mixed";
                        missing: "missing";
                        partial_missing: "partial_missing";
                        not_applicable: "not_applicable";
                        local_no_api_bill: "local_no_api_bill";
                    }>;
                    price_per_million: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strict>;
                cache_creation_5m_input: z.ZodObject<{
                    status: z.ZodEnum<{
                        single: "single";
                        mixed: "mixed";
                        missing: "missing";
                        partial_missing: "partial_missing";
                        not_applicable: "not_applicable";
                        local_no_api_bill: "local_no_api_bill";
                    }>;
                    price_per_million: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strict>;
                cache_creation_1h_input: z.ZodObject<{
                    status: z.ZodEnum<{
                        single: "single";
                        mixed: "mixed";
                        missing: "missing";
                        partial_missing: "partial_missing";
                        not_applicable: "not_applicable";
                        local_no_api_bill: "local_no_api_bill";
                    }>;
                    price_per_million: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strict>;
                output: z.ZodObject<{
                    status: z.ZodEnum<{
                        single: "single";
                        mixed: "mixed";
                        missing: "missing";
                        partial_missing: "partial_missing";
                        not_applicable: "not_applicable";
                        local_no_api_bill: "local_no_api_bill";
                    }>;
                    price_per_million: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strict>;
                reasoning_output: z.ZodObject<{
                    status: z.ZodEnum<{
                        single: "single";
                        mixed: "mixed";
                        missing: "missing";
                        partial_missing: "partial_missing";
                        not_applicable: "not_applicable";
                        local_no_api_bill: "local_no_api_bill";
                    }>;
                    price_per_million: z.ZodNullable<z.ZodNumber>;
                }, z.core.$strict>;
            }, z.core.$strict>;
            model_call_count: z.ZodNumber;
            gross_input_tokens: z.ZodNumber;
            standard_input_tokens: z.ZodNumber;
            cache_read_input_tokens: z.ZodNumber;
            cache_creation_input_tokens: z.ZodNumber;
            cache_creation_5m_input_tokens: z.ZodNumber;
            cache_creation_1h_input_tokens: z.ZodNumber;
            output_tokens: z.ZodNumber;
            reasoning_output_tokens: z.ZodNumber;
            cache_read_input_token_rate: z.ZodNullable<z.ZodNumber>;
            cache_state: z.ZodEnum<{
                unknown: "unknown";
                positive: "positive";
                zero_reported: "zero_reported";
                not_reported: "not_reported";
                unsupported_or_local: "unsupported_or_local";
            }>;
            runtime_model_key: z.ZodString;
            runtime_kind: z.ZodNullable<z.ZodString>;
            model_display_name: z.ZodNullable<z.ZodString>;
            billing: z.ZodEnum<{
                unknown: "unknown";
                per_token: "per_token";
                subscription: "subscription";
                local: "local";
            }>;
            organization: z.ZodNullable<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodNullable<z.ZodString>;
                state: z.ZodEnum<{
                    named: "named";
                    removed: "removed";
                    unreadable: "unreadable";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        latest_prompt_tokens: z.ZodNullable<z.ZodNumber>;
        effective_context_window_tokens: z.ZodNullable<z.ZodNumber>;
        context_window_usage_percent: z.ZodNullable<z.ZodNumber>;
        context_compaction_threshold_tokens: z.ZodNullable<z.ZodNumber>;
        latest_model_provider: z.ZodNullable<z.ZodString>;
        latest_model_identifier: z.ZodNullable<z.ZodString>;
        latest_runtime_kind: z.ZodNullable<z.ZodString>;
        has_cache_write_rate_assumption: z.ZodBoolean;
        revision: z.ZodNumber;
        model_call_count: z.ZodNumber;
        gross_input_tokens: z.ZodNumber;
        standard_input_tokens: z.ZodNumber;
        cache_read_input_tokens: z.ZodNumber;
        cache_creation_input_tokens: z.ZodNumber;
        cache_creation_5m_input_tokens: z.ZodNumber;
        cache_creation_1h_input_tokens: z.ZodNumber;
        output_tokens: z.ZodNumber;
        reasoning_output_tokens: z.ZodNumber;
        cache_read_input_token_rate: z.ZodNullable<z.ZodNumber>;
        cache_state: z.ZodEnum<{
            unknown: "unknown";
            positive: "positive";
            zero_reported: "zero_reported";
            not_reported: "not_reported";
            unsupported_or_local: "unsupported_or_local";
        }>;
        run_id: z.ZodString;
        delegated_run_count: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type AgentTokenUsageUpdate = Readonly<z.infer<typeof agentTokenUsageUpdateSchema>>;
//# sourceMappingURL=token-usage-presentation-dto.d.ts.map