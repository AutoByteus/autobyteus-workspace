import { z } from "zod";
/** Why a run had no usable provider key; `label` and `vault` are null when unknown and for the node's own vault. */
export declare const keyProblemSchema: z.ZodObject<{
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
}, z.core.$strict>;
/** Runtime-neutral background-task vocabulary; runtime-specific task types are mapped by each server backend. */
export declare const backgroundTaskKindSchema: z.ZodEnum<{
    shell: "shell";
    subagent: "subagent";
    monitor: "monitor";
    workflow: "workflow";
    other: "other";
}>;
export declare const backgroundTaskStatusSchema: z.ZodEnum<{
    running: "running";
    completed: "completed";
    failed: "failed";
    stopped: "stopped";
}>;
/** Why an ended task ended, when its runtime says so: its time limit, low memory, or the end of its run. */
export declare const backgroundTaskEndReasonSchema: z.ZodEnum<{
    time_limit: "time_limit";
    low_memory: "low_memory";
    run_ended: "run_ended";
}>;
export type BackgroundTaskKind = z.infer<typeof backgroundTaskKindSchema>;
export type BackgroundTaskStatus = z.infer<typeof backgroundTaskStatusSchema>;
export type BackgroundTaskEndReason = z.infer<typeof backgroundTaskEndReasonSchema>;
export declare const agentPresentationPayloadSchemas: {
    readonly SYSTEM_INSTRUCTIONS_SUPPLIED: z.ZodObject<{
        trace_id: z.ZodString;
        content: z.ZodString;
        ts: z.ZodNumber;
    }, z.core.$strict>;
    readonly TURN_STARTED: z.ZodObject<{
        turn_id: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    readonly TURN_COMPLETED: z.ZodObject<{
        turn_id: z.ZodNullable<z.ZodString>;
        reason: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    readonly TURN_INTERRUPTED: z.ZodObject<{
        turn_id: z.ZodNullable<z.ZodString>;
        reason: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    /** The failed turn's current switch suggestion. The newest revision wins. */
    readonly SWITCH_PROPOSAL_UPDATED: z.ZodObject<{
        turn_id: z.ZodString;
        status: z.ZodEnum<{
            asking: "asking";
            ready: "ready";
        }>;
        ask_ms_left: z.ZodNullable<z.ZodNumber>;
        proposal: z.ZodNullable<z.ZodObject<{
            runtimeKind: z.ZodString;
            llmModelIdentifier: z.ZodString;
            llmConfig: z.ZodRecord<z.ZodString, z.ZodUnknown>;
        }, z.core.$strict>>;
        proposed_by: z.ZodNullable<z.ZodString>;
        reason: z.ZodNullable<z.ZodString>;
        router_failure: z.ZodNullable<z.ZodObject<{
            code: z.ZodString;
            detail: z.ZodNullable<z.ZodString>;
        }, z.core.$strict>>;
        revision: z.ZodNumber;
    }, z.core.$strict>;
    /**
     * A turn ended with an error and without an answer (autobyteus-83): one per failed turn. `message` is the error's
     * message as the wire carries it (it may be empty); `error_kind` is `usage_limit` when the failure is a usage limit;
     * `runtime_kind` and `llm_model_identifier` name the launch the turn failed on. `key_problem` is there only when the
     * turn failed for want of a usable key: which problem, whose key, and the other node's vault it comes from (`null`: own).
     */
    readonly TURN_FAILED: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        turn_id: z.ZodString;
        code: z.ZodString;
        message: z.ZodString;
        error_kind: z.ZodNullable<z.ZodLiteral<"usage_limit">>;
        runtime_kind: z.ZodString;
        llm_model_identifier: z.ZodString;
        account_label: z.ZodOptional<z.ZodString>;
        account_id: z.ZodOptional<z.ZodString>;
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
    }, z.core.$strict>;
    readonly SEGMENT_START: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        segment_id: z.ZodString;
        turn_id: z.ZodString;
        segment_type: z.ZodEnum<{
            text: "text";
            tool_call: "tool_call";
            write_file: "write_file";
            edit_file: "edit_file";
            run_bash: "run_bash";
            reasoning: "reasoning";
            media: "media";
        }>;
        metadata: z.ZodNullable<z.ZodType<import("./schema-helpers.js").JsonValue, unknown, z.core.$ZodTypeInternals<import("./schema-helpers.js").JsonValue, unknown>>>;
    }, z.core.$strict>;
    readonly SEGMENT_CONTENT: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        segment_id: z.ZodString;
        turn_id: z.ZodString;
        segment_type: z.ZodEnum<{
            text: "text";
            tool_call: "tool_call";
            write_file: "write_file";
            edit_file: "edit_file";
            run_bash: "run_bash";
            reasoning: "reasoning";
            media: "media";
        }>;
        delta: z.ZodString;
    }, z.core.$strict>;
    readonly SEGMENT_END: z.ZodObject<{
        segment_id: z.ZodString;
        turn_id: z.ZodString;
        metadata: z.ZodNullable<z.ZodType<import("./schema-helpers.js").JsonValue, unknown, z.core.$ZodTypeInternals<import("./schema-helpers.js").JsonValue, unknown>>>;
        interrupted: z.ZodBoolean;
        reason: z.ZodNullable<z.ZodString>;
        failed: z.ZodBoolean;
        error: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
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
    }, z.core.$strict>;
    readonly COMPACTION_STATUS: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        phase: z.ZodNullable<z.ZodString>;
        kind: z.ZodNullable<z.ZodString>;
        status: z.ZodNullable<z.ZodString>;
        turn_id: z.ZodNullable<z.ZodString>;
        compaction_operation_id: z.ZodNullable<z.ZodString>;
        requested_turn_id: z.ZodNullable<z.ZodString>;
        execution_turn_id: z.ZodNullable<z.ZodString>;
        selected_block_count: z.ZodNullable<z.ZodNumber>;
        compacted_block_count: z.ZodNullable<z.ZodNumber>;
        raw_trace_count: z.ZodNullable<z.ZodNumber>;
        summary_char_count: z.ZodNullable<z.ZodNumber>;
        compaction_invocation_id: z.ZodNullable<z.ZodString>;
        summarizer_provider: z.ZodNullable<z.ZodString>;
        completion_status: z.ZodNullable<z.ZodString>;
        compaction_model_identifier: z.ZodNullable<z.ZodString>;
        completion_reason: z.ZodNullable<z.ZodString>;
        summary_token_count: z.ZodNullable<z.ZodNumber>;
        error_message: z.ZodNullable<z.ZodString>;
        provider: z.ZodNullable<z.ZodString>;
        source_surface: z.ZodNullable<z.ZodString>;
        boundary_key: z.ZodNullable<z.ZodString>;
        provider_event_id: z.ZodNullable<z.ZodString>;
        provider_session_id: z.ZodNullable<z.ZodString>;
        provider_thread_id: z.ZodNullable<z.ZodString>;
        provider_timestamp: z.ZodNullable<z.ZodNumber>;
        trigger: z.ZodNullable<z.ZodString>;
        pre_tokens: z.ZodNullable<z.ZodNumber>;
        rotation_eligible: z.ZodNullable<z.ZodBoolean>;
    }, z.core.$strict>;
    readonly COMPACTION_BLOCKED: z.ZodObject<{
        block: z.ZodObject<{
            operationId: z.ZodString;
            failureEpoch: z.ZodNumber;
        }, z.core.$strict>;
        recovery: z.ZodNullable<z.ZodObject<{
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
    }, z.core.$strict>;
    readonly COMPACTION_RESUMED: z.ZodObject<{
        block: z.ZodObject<{
            operationId: z.ZodString;
            failureEpoch: z.ZodNumber;
        }, z.core.$strict>;
        recovery: z.ZodNullable<z.ZodObject<{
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
    }, z.core.$strict>;
    readonly AGENT_INPUT_STATE: z.ZodObject<{
        run_instance_id: z.ZodString;
        revision: z.ZodNumber;
        entries: z.ZodArray<z.ZodObject<{
            sequence: z.ZodNumber;
            message_id: z.ZodNullable<z.ZodString>;
            dedupe_key: z.ZodNullable<z.ZodString>;
            turn_id: z.ZodNullable<z.ZodString>;
            state: z.ZodEnum<{
                queued: "queued";
                held: "held";
                forwarded: "forwarded";
            }>;
            content: z.ZodString;
            sender_type: z.ZodEnum<{
                user: "user";
                agent: "agent";
                system: "system";
            }>;
            sender_peer_node: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            file_attachments: z.ZodArray<z.ZodObject<{
                uri: z.ZodString;
                file_type: z.ZodString;
                file_name: z.ZodNullable<z.ZodString>;
            }, z.core.$strict>>;
            accepted_at: z.ZodISODateTime;
        }, z.core.$strict>>;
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
    }, z.core.$strict>;
    readonly TOKEN_USAGE_UPDATED: z.ZodObject<{
        usage_event_id: z.ZodString;
        idempotency_key: z.ZodString;
        observed_at: z.ZodString;
        turn_id: z.ZodNullable<z.ZodString>;
        llm_call_id: z.ZodNullable<z.ZodString>;
        model_provider: z.ZodNullable<z.ZodString>;
        model_identifier: z.ZodNullable<z.ZodString>;
        model_value: z.ZodNullable<z.ZodString>;
        usage_scope: z.ZodEnum<{
            per_call: "per_call";
            per_turn: "per_turn";
            cumulative_snapshot: "cumulative_snapshot";
        }>;
        input_token_semantic: z.ZodEnum<{
            unknown: "unknown";
            gross_includes_cache: "gross_includes_cache";
            base_excludes_cache: "base_excludes_cache";
        }>;
        standard_input_tokens: z.ZodNullable<z.ZodNumber>;
        cache_miss_input_tokens: z.ZodNullable<z.ZodNumber>;
        cache_read_input_tokens: z.ZodNullable<z.ZodNumber>;
        cache_creation_input_tokens: z.ZodNullable<z.ZodNumber>;
        cache_creation_5m_input_tokens: z.ZodNullable<z.ZodNumber>;
        cache_creation_1h_input_tokens: z.ZodNullable<z.ZodNumber>;
        cache_state: z.ZodEnum<{
            unknown: "unknown";
            positive: "positive";
            zero_reported: "zero_reported";
            not_reported: "not_reported";
            unsupported_or_local: "unsupported_or_local";
        }>;
        reasoning_output_tokens: z.ZodNullable<z.ZodNumber>;
        billable_output_tokens: z.ZodNullable<z.ZodNumber>;
        meter_delta_input_tokens: z.ZodNullable<z.ZodNumber>;
        meter_delta_output_tokens: z.ZodNullable<z.ZodNumber>;
        meter_delta_total_tokens: z.ZodNullable<z.ZodNumber>;
        input_price_per_million: z.ZodNullable<z.ZodNumber>;
        output_price_per_million: z.ZodNullable<z.ZodNumber>;
        cached_input_read_price_per_million: z.ZodNullable<z.ZodNumber>;
        cached_input_write_price_per_million: z.ZodNullable<z.ZodNumber>;
        cached_input_write_5m_price_per_million: z.ZodNullable<z.ZodNumber>;
        cached_input_write_1h_price_per_million: z.ZodNullable<z.ZodNumber>;
        estimated_api_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_standard_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_cache_read_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_cache_creation_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_cache_creation_5m_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_cache_creation_1h_input_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_output_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_reasoning_output_cost: z.ZodNullable<z.ZodNumber>;
        estimated_api_total_cost: z.ZodNullable<z.ZodNumber>;
        currency: z.ZodNullable<z.ZodString>;
        api_cost_status: z.ZodEnum<{
            mixed: "mixed";
            local_no_api_bill: "local_no_api_bill";
            estimated: "estimated";
            price_missing: "price_missing";
            partial_price_missing: "partial_price_missing";
        }>;
        missing_price_dimensions: z.ZodArray<z.ZodString>;
        pricing_policy_key: z.ZodNullable<z.ZodString>;
        selected_pricing_tier_id: z.ZodNullable<z.ZodString>;
        latest_prompt_tokens: z.ZodNullable<z.ZodNumber>;
        effective_context_window_tokens: z.ZodNullable<z.ZodNumber>;
        context_window_usage_percent: z.ZodNullable<z.ZodNumber>;
        context_compaction_threshold_tokens: z.ZodNullable<z.ZodNumber>;
        reports_model_call: z.ZodBoolean;
        output_throughput: z.ZodNullable<z.ZodObject<{
            method: z.ZodEnum<{
                generation: "generation";
                end_to_end: "end_to_end";
            }>;
            output_tokens: z.ZodNumber;
            duration_ms: z.ZodNumber;
        }, z.core.$strict>>;
        run_summary_after_event: z.ZodNullable<z.ZodObject<{
            run_id: z.ZodString;
            agent_definition_id: z.ZodNullable<z.ZodString>;
            workspace_id: z.ZodNullable<z.ZodString>;
            gross_input_tokens: z.ZodNumber;
            standard_input_tokens: z.ZodNumber;
            cache_miss_input_tokens: z.ZodNumber;
            cache_read_input_tokens: z.ZodNumber;
            cache_creation_input_tokens: z.ZodNumber;
            cache_creation_5m_input_tokens: z.ZodNumber;
            cache_creation_1h_input_tokens: z.ZodNumber;
            output_tokens: z.ZodNumber;
            reasoning_output_tokens: z.ZodNumber;
            billable_output_tokens: z.ZodNumber;
            total_tokens: z.ZodNumber;
            cache_read_input_token_rate: z.ZodNullable<z.ZodNumber>;
            standard_input_token_rate: z.ZodNullable<z.ZodNumber>;
            cache_creation_input_token_rate: z.ZodNullable<z.ZodNumber>;
            cache_state: z.ZodEnum<{
                unknown: "unknown";
                positive: "positive";
                zero_reported: "zero_reported";
                not_reported: "not_reported";
                unsupported_or_local: "unsupported_or_local";
            }>;
            estimated_api_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_standard_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_cache_read_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_cache_creation_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_cache_creation_5m_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_cache_creation_1h_input_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_output_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_reasoning_output_cost: z.ZodNullable<z.ZodNumber>;
            estimated_api_total_cost: z.ZodNullable<z.ZodNumber>;
            currency: z.ZodNullable<z.ZodString>;
            api_cost_status: z.ZodEnum<{
                mixed: "mixed";
                local_no_api_bill: "local_no_api_bill";
                estimated: "estimated";
                price_missing: "price_missing";
                partial_price_missing: "partial_price_missing";
            }>;
            missing_price_dimensions: z.ZodArray<z.ZodString>;
            pricing_policy_key: z.ZodNullable<z.ZodString>;
            selected_pricing_tier_id: z.ZodNullable<z.ZodString>;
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
            latest_prompt_tokens: z.ZodNullable<z.ZodNumber>;
            effective_context_window_tokens: z.ZodNullable<z.ZodNumber>;
            context_window_usage_percent: z.ZodNullable<z.ZodNumber>;
            context_compaction_threshold_tokens: z.ZodNullable<z.ZodNumber>;
            latest_model_provider: z.ZodNullable<z.ZodString>;
            latest_model_identifier: z.ZodNullable<z.ZodString>;
            latest_selected_raw_model_id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            has_cache_write_rate_assumption: z.ZodOptional<z.ZodBoolean>;
            latest_runtime_kind: z.ZodNullable<z.ZodString>;
            usage_report_count: z.ZodNumber;
            revision: z.ZodNumber;
            updated_at: z.ZodNullable<z.ZodString>;
        }, z.core.$strict>>;
        quality_flags: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    readonly ASSISTANT_COMPLETE: z.ZodObject<{
        content: z.ZodNullable<z.ZodString>;
        reasoning: z.ZodNullable<z.ZodString>;
        usage: z.ZodNullable<z.ZodType<import("./schema-helpers.js").JsonValue, unknown, z.core.$ZodTypeInternals<import("./schema-helpers.js").JsonValue, unknown>>>;
        image_urls: z.ZodArray<z.ZodString>;
        audio_urls: z.ZodArray<z.ZodString>;
        video_urls: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    readonly TOOL_APPROVAL_REQUESTED: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        arguments: z.ZodType<import("./schema-helpers.js").JsonValue, unknown, z.core.$ZodTypeInternals<import("./schema-helpers.js").JsonValue, unknown>>;
        invocation_id: z.ZodString;
        tool_name: z.ZodString;
        turn_id: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    readonly TOOL_APPROVED: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        reason: z.ZodNullable<z.ZodString>;
        invocation_id: z.ZodString;
        tool_name: z.ZodString;
        turn_id: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    readonly TOOL_DENIED: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        arguments: z.ZodNullable<z.ZodType<import("./schema-helpers.js").JsonValue, unknown, z.core.$ZodTypeInternals<import("./schema-helpers.js").JsonValue, unknown>>>;
        reason: z.ZodNullable<z.ZodString>;
        error: z.ZodNullable<z.ZodString>;
        invocation_id: z.ZodString;
        tool_name: z.ZodString;
        turn_id: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    readonly TOOL_EXECUTION_STARTED: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        arguments: z.ZodNullable<z.ZodType<import("./schema-helpers.js").JsonValue, unknown, z.core.$ZodTypeInternals<import("./schema-helpers.js").JsonValue, unknown>>>;
        invocation_id: z.ZodString;
        tool_name: z.ZodString;
        turn_id: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    readonly TOOL_EXECUTION_SUCCEEDED: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        arguments: z.ZodNullable<z.ZodType<import("./schema-helpers.js").JsonValue, unknown, z.core.$ZodTypeInternals<import("./schema-helpers.js").JsonValue, unknown>>>;
        result: z.ZodNullable<z.ZodType<import("./schema-helpers.js").JsonValue, unknown, z.core.$ZodTypeInternals<import("./schema-helpers.js").JsonValue, unknown>>>;
        invocation_id: z.ZodString;
        tool_name: z.ZodString;
        turn_id: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    readonly TOOL_EXECUTION_FAILED: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        arguments: z.ZodNullable<z.ZodType<import("./schema-helpers.js").JsonValue, unknown, z.core.$ZodTypeInternals<import("./schema-helpers.js").JsonValue, unknown>>>;
        error: z.ZodString;
        invocation_id: z.ZodString;
        tool_name: z.ZodString;
        turn_id: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    readonly TOOL_EXECUTION_INTERRUPTED: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        arguments: z.ZodNullable<z.ZodType<import("./schema-helpers.js").JsonValue, unknown, z.core.$ZodTypeInternals<import("./schema-helpers.js").JsonValue, unknown>>>;
        reason: z.ZodString;
        invocation_id: z.ZodString;
        tool_name: z.ZodString;
        turn_id: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    /** Timed: a log that arrives before its call's start creates the call's row (autobyteus-628 D-3). */
    readonly TOOL_LOG: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        log_entry: z.ZodString;
        tool_invocation_id: z.ZodString;
        tool_name: z.ZodString;
        turn_id: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    readonly BACKGROUND_TASK_UPDATED: z.ZodObject<{
        task_id: z.ZodString;
        kind: z.ZodEnum<{
            shell: "shell";
            subagent: "subagent";
            monitor: "monitor";
            workflow: "workflow";
            other: "other";
        }>;
        description: z.ZodString;
        command: z.ZodNullable<z.ZodString>;
        status: z.ZodEnum<{
            running: "running";
            completed: "completed";
            failed: "failed";
            stopped: "stopped";
        }>;
        summary: z.ZodNullable<z.ZodString>;
        end_reason: z.ZodNullable<z.ZodEnum<{
            time_limit: "time_limit";
            low_memory: "low_memory";
            run_ended: "run_ended";
        }>>;
        exit_code: z.ZodNullable<z.ZodNumber>;
        started_at: z.ZodString;
    }, z.core.$strict>;
    /** `message_id`: the notice's one id, the same on every copy (autobyteus-526); null for a notice that has none. */
    readonly SYSTEM_TASK_NOTIFICATION: z.ZodObject<{
        occurred_at: z.ZodISODateTime;
        sender: z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"system">;
            sender_id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"execution">;
            identity: z.ZodObject<{
                agent_run_id: z.ZodString;
                member_address: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>]>;
        content: z.ZodString;
        message_id: z.ZodNullable<z.ZodString>;
        preface: z.ZodOptional<z.ZodString>;
        details: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strict>;
    readonly ARTIFACT_PERSISTED: z.ZodObject<{
        artifact_id: z.ZodString;
        path: z.ZodString;
        artifact_type: z.ZodString;
        status: z.ZodLiteral<"available">;
        description: z.ZodNullable<z.ZodString>;
        revision_id: z.ZodString;
        created_at: z.ZodString;
        updated_at: z.ZodString;
    }, z.core.$strict>;
    readonly FILE_CHANGE: z.ZodObject<{
        file_change_id: z.ZodString;
        path: z.ZodString;
        file_type: z.ZodString;
        status: z.ZodString;
        source_tool: z.ZodString;
        source_invocation_id: z.ZodNullable<z.ZodString>;
        content: z.ZodNullable<z.ZodString>;
        created_at: z.ZodString;
        updated_at: z.ZodString;
    }, z.core.$strict>;
    readonly MEMBER_INPUT_MESSAGE: z.ZodObject<{
        message_id: z.ZodString;
        dedupe_key: z.ZodString;
        content: z.ZodString;
        input_origin: z.ZodEnum<{
            user_message: "user_message";
            inter_agent_delivery: "inter_agent_delivery";
        }>;
        received_at: z.ZodString;
        context_file_paths: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            type: z.ZodNullable<z.ZodString>;
        }, z.core.$strict>>;
        sender_agent_run_id: z.ZodNullable<z.ZodString>;
        parent_communication_message_id: z.ZodNullable<z.ZodString>;
        sender_peer_node: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>;
};
export declare const agentPresentationErrorPayloadSchemas: {
    readonly unscoped: z.ZodObject<{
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
    }, z.core.$strict>;
    readonly turn: z.ZodObject<{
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
    }, z.core.$strict>;
    readonly runtime: z.ZodObject<{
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
    }, z.core.$strict>;
};
export declare const agentPresentationErrorPayloadSchema: z.ZodUnion<readonly [z.ZodObject<{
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
}, z.core.$strict>]>;
type KnownPresentationMessage = {
    [K in keyof typeof agentPresentationPayloadSchemas]: Readonly<{
        type: K;
        payload: Readonly<z.infer<(typeof agentPresentationPayloadSchemas)[K]>>;
    }>;
}[keyof typeof agentPresentationPayloadSchemas];
export type AgentPresentationMessage = KnownPresentationMessage | Readonly<{
    type: "ERROR";
    payload: Readonly<z.infer<typeof agentPresentationErrorPayloadSchema>>;
}>;
export declare const agentPresentationMessageSchema: z.ZodType<AgentPresentationMessage>;
export type AgentPresentationMessageType = AgentPresentationMessage["type"];
export {};
//# sourceMappingURL=agent-presentation-message-dtos.d.ts.map