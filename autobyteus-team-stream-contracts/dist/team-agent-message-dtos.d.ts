import { z } from "zod";
/**
 * What a Team's view shows of a member (autobyteus-688 C-6): its status and its token usage (the Team meter), with the
 * Team's sequence and the member's run. Its conversation is its own stream's (`/ws/agent/:agentRunId` with its root).
 */
export declare const teamAgentPayloadSchemas: {
    readonly AGENT_STATUS: z.ZodObject<{
        recoverableBlock: z.ZodNullable<z.ZodObject<{
            operationId: z.ZodString;
            failureEpoch: z.ZodNumber;
            heldTurnId: z.ZodString;
            state: z.ZodEnum<{
                awaiting_user: "awaiting_user";
                authorized: "authorized";
                recovering: "recovering";
            }>;
            code: z.ZodString;
            message: z.ZodString;
        }, z.core.$strict>>;
        status: z.ZodEnum<{
            error: "error";
            offline: "offline";
            initializing: "initializing";
            idle: "idle";
            running: "running";
        }>;
        background_tasks_running: z.ZodNumber;
        last_turn_failed: z.ZodBoolean;
        trigger: z.ZodNullable<z.ZodString>;
        tool_name: z.ZodNullable<z.ZodString>;
        error_message: z.ZodNullable<z.ZodString>;
        error_details: z.ZodNullable<z.ZodString>;
        change_sequence: z.ZodNumber;
        agent_run_id: z.ZodString;
    }, z.core.$strict>;
    readonly TOKEN_USAGE_UPDATED: z.ZodObject<{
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
        change_sequence: z.ZodNumber;
        agent_run_id: z.ZodString;
    }, z.core.$strict>;
};
export declare const teamAgentErrorPayloadSchema: z.ZodUnion<readonly [z.ZodObject<{
    error_scope: z.ZodNull;
    error_effect: z.ZodNull;
    turn_id: z.ZodNull;
    occurred_at: z.ZodISODateTime;
    key_problem: z.ZodOptional<z.ZodObject<{
        problem: z.ZodEnum<{
            NO_KEY_IN_USE: "NO_KEY_IN_USE";
            VAULT_NOT_REACHABLE: "VAULT_NOT_REACHABLE";
            ACCESS_KEY_REFUSED: "ACCESS_KEY_REFUSED";
            SHARING_OFF: "SHARING_OFF";
            KEY_REMOVED: "KEY_REMOVED";
            KEY_REJECTED_BY_PROVIDER: "KEY_REJECTED_BY_PROVIDER";
        }>;
        keyring: z.ZodString;
        label: z.ZodNullable<z.ZodString>;
        vault: z.ZodNullable<z.ZodObject<{
            name: z.ZodString;
            address: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    code: z.ZodString;
    message: z.ZodString;
    details: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    provider_status: z.ZodOptional<z.ZodNullable<z.ZodUnion<readonly [z.ZodNumber, z.ZodString]>>>;
    provider_code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    provider_request_id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    change_sequence: z.ZodNullable<z.ZodNumber>;
    agent_run_id: z.ZodNullable<z.ZodString>;
    collaborator_name: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    error_scope: z.ZodLiteral<"turn">;
    error_effect: z.ZodEnum<{
        diagnostic: "diagnostic";
        terminal: "terminal";
    }>;
    turn_id: z.ZodString;
    occurred_at: z.ZodISODateTime;
    key_problem: z.ZodOptional<z.ZodObject<{
        problem: z.ZodEnum<{
            NO_KEY_IN_USE: "NO_KEY_IN_USE";
            VAULT_NOT_REACHABLE: "VAULT_NOT_REACHABLE";
            ACCESS_KEY_REFUSED: "ACCESS_KEY_REFUSED";
            SHARING_OFF: "SHARING_OFF";
            KEY_REMOVED: "KEY_REMOVED";
            KEY_REJECTED_BY_PROVIDER: "KEY_REJECTED_BY_PROVIDER";
        }>;
        keyring: z.ZodString;
        label: z.ZodNullable<z.ZodString>;
        vault: z.ZodNullable<z.ZodObject<{
            name: z.ZodString;
            address: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    code: z.ZodString;
    message: z.ZodString;
    details: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    provider_status: z.ZodOptional<z.ZodNullable<z.ZodUnion<readonly [z.ZodNumber, z.ZodString]>>>;
    provider_code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    provider_request_id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    change_sequence: z.ZodNullable<z.ZodNumber>;
    agent_run_id: z.ZodNullable<z.ZodString>;
    collaborator_name: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    error_scope: z.ZodLiteral<"runtime">;
    error_effect: z.ZodLiteral<"terminal">;
    turn_id: z.ZodNull;
    occurred_at: z.ZodISODateTime;
    key_problem: z.ZodOptional<z.ZodObject<{
        problem: z.ZodEnum<{
            NO_KEY_IN_USE: "NO_KEY_IN_USE";
            VAULT_NOT_REACHABLE: "VAULT_NOT_REACHABLE";
            ACCESS_KEY_REFUSED: "ACCESS_KEY_REFUSED";
            SHARING_OFF: "SHARING_OFF";
            KEY_REMOVED: "KEY_REMOVED";
            KEY_REJECTED_BY_PROVIDER: "KEY_REJECTED_BY_PROVIDER";
        }>;
        keyring: z.ZodString;
        label: z.ZodNullable<z.ZodString>;
        vault: z.ZodNullable<z.ZodObject<{
            name: z.ZodString;
            address: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    code: z.ZodString;
    message: z.ZodString;
    details: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    provider_status: z.ZodOptional<z.ZodNullable<z.ZodUnion<readonly [z.ZodNumber, z.ZodString]>>>;
    provider_code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    provider_request_id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    change_sequence: z.ZodNullable<z.ZodNumber>;
    agent_run_id: z.ZodNullable<z.ZodString>;
    collaborator_name: z.ZodOptional<z.ZodString>;
}, z.core.$strict>]>;
export declare const teamInterruptCommandAckPayloadSchema: z.ZodUnion<readonly [z.ZodObject<{
    command_type: z.ZodLiteral<"INTERRUPT_GENERATION">;
    command_id: z.ZodString;
    state: z.ZodLiteral<"accepted">;
    agent_run_id: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    command_type: z.ZodLiteral<"INTERRUPT_GENERATION">;
    command_id: z.ZodString;
    state: z.ZodEnum<{
        rejected: "rejected";
        failed: "failed";
    }>;
    code: z.ZodString;
    message: z.ZodString;
    agent_run_id: z.ZodString;
}, z.core.$strict>]>;
export type TeamAgentMessageType = keyof typeof teamAgentPayloadSchemas;
export type TeamAgentPayload<T extends TeamAgentMessageType> = Readonly<z.infer<(typeof teamAgentPayloadSchemas)[T]>>;
//# sourceMappingURL=team-agent-message-dtos.d.ts.map