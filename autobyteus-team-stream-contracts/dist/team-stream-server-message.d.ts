import { z } from "zod";
import { teamAgentErrorPayloadSchema, teamAgentPayloadSchemas, teamInterruptCommandAckPayloadSchema, type TeamAgentMessageType } from "./team-agent-message-dtos.js";
import { teamCommunicationMessagePayloadSchema, teamMemberInputMessagePayloadSchema } from "./team-collaboration-message-dtos.js";
import { teamConnectedPayloadSchema, teamContinueTurnResultPayloadSchema, teamRunLifecyclePayloadSchema } from "./team-control-message-dtos.js";
export declare const teamExecutionViewSnapshotPayloadSchema: z.ZodObject<{
    root_team_run_id: z.ZodString;
    base_change_sequence: z.ZodNumber;
    live_sequence_id: z.ZodString;
    last_message_change_sequence: z.ZodNumber;
    execution_tree: z.ZodType<Readonly<{
        created_at: string;
        archived_at: string | null;
        application_binding: Readonly<{
            application_id: string;
            binding_id: string;
        }> | null;
        handoffs: readonly Readonly<{
            from: string;
            to: string;
            rules: readonly string[];
        }>[];
        root_team: Readonly<{
            address: "/";
            team_definition_id: string;
            team_definition_name: string;
            team_run_id: string;
            coordinator_address: string;
            default_launch_configuration: import("./team-execution-view-dtos.js").AgentLaunchConfigurationDto;
            members: readonly import("./team-execution-view-dtos.js").ConfiguredAgentExecutionDto[];
        }>;
    }>, unknown, z.core.$ZodTypeInternals<Readonly<{
        created_at: string;
        archived_at: string | null;
        application_binding: Readonly<{
            application_id: string;
            binding_id: string;
        }> | null;
        handoffs: readonly Readonly<{
            from: string;
            to: string;
            rules: readonly string[];
        }>[];
        root_team: Readonly<{
            address: "/";
            team_definition_id: string;
            team_definition_name: string;
            team_run_id: string;
            coordinator_address: string;
            default_launch_configuration: import("./team-execution-view-dtos.js").AgentLaunchConfigurationDto;
            members: readonly import("./team-execution-view-dtos.js").ConfiguredAgentExecutionDto[];
        }>;
    }>, unknown>>;
    agent_statuses: z.ZodArray<z.ZodObject<{
        agent_run_id: z.ZodString;
        member_address: z.ZodString;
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
    }, z.core.$strict>>;
    agent_input_states: z.ZodArray<z.ZodObject<{
        agent_run_id: z.ZodString;
        state: z.ZodObject<{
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
    }, z.core.$strict>>;
}, z.core.$strict>;
/** The Team view's tree at the snapshot's base (autobyteus-461 SR-084), sent right after it. */
export declare const teamRunTreeSnapshotPayloadSchema: z.ZodObject<{
    base_change_sequence: z.ZodNumber;
    rows: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        parentKey: z.ZodNullable<z.ZodString>;
        depth: z.ZodNumber;
        kind: z.ZodEnum<{
            agent: "agent";
            team: "team";
            team_member: "team_member";
            org_agent: "org_agent";
            org_team: "org_team";
            peer_agent: "peer_agent";
            peer_team: "peer_team";
            peer_member: "peer_member";
        }>;
        name: z.ZodString;
        address: z.ZodNullable<z.ZodString>;
        openTarget: z.ZodNullable<z.ZodObject<{
            runKind: z.ZodEnum<{
                agent: "agent";
                agent_team: "agent_team";
                agent_org: "agent_org";
            }>;
            runId: z.ZodString;
            agentRunId: z.ZodString;
            nodeId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        statusIds: z.ZodArray<z.ZodString>;
        launch: z.ZodOptional<z.ZodObject<{
            runtimeKind: z.ZodString;
            llmModelIdentifier: z.ZodString;
            llmConfig: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodType<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown, z.core.$ZodTypeInternals<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown>>>>;
            autoExecuteTools: z.ZodNullable<z.ZodBoolean>;
            workspaceRootPath: z.ZodNullable<z.ZodString>;
            source: z.ZodNullable<z.ZodUnion<readonly [z.ZodObject<{
                origin: z.ZodEnum<{
                    agent_default: "agent_default";
                    team_default: "team_default";
                    agent_history: "agent_history";
                    node_fallback: "node_fallback";
                    inherited: "inherited";
                    configured: "configured";
                    settings: "settings";
                }>;
                fallbacks: z.ZodArray<z.ZodObject<{
                    layer: z.ZodEnum<{
                        agent_default: "agent_default";
                        team_default: "team_default";
                        model_router: "model_router";
                    }>;
                    runtimeKind: z.ZodNullable<z.ZodString>;
                    llmModelIdentifier: z.ZodNullable<z.ZodString>;
                    reason: z.ZodEnum<{
                        incomplete: "incomplete";
                        runtime_unavailable: "runtime_unavailable";
                        signed_out: "signed_out";
                        model_unavailable: "model_unavailable";
                        blocked: "blocked";
                        model_settings_invalid: "model_settings_invalid";
                        router_not_active: "router_not_active";
                        router_failed: "router_failed";
                    }>;
                    detail: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>, z.ZodObject<{
                origin: z.ZodLiteral<"delegator">;
                chooser: z.ZodString;
                fallbacks: z.ZodTuple<[], null>;
            }, z.core.$strict>, z.ZodObject<{
                origin: z.ZodLiteral<"model_router">;
                fallbacks: z.ZodArray<z.ZodObject<{
                    layer: z.ZodEnum<{
                        agent_default: "agent_default";
                        team_default: "team_default";
                        model_router: "model_router";
                    }>;
                    runtimeKind: z.ZodNullable<z.ZodString>;
                    llmModelIdentifier: z.ZodNullable<z.ZodString>;
                    reason: z.ZodEnum<{
                        incomplete: "incomplete";
                        runtime_unavailable: "runtime_unavailable";
                        signed_out: "signed_out";
                        model_unavailable: "model_unavailable";
                        blocked: "blocked";
                        model_settings_invalid: "model_settings_invalid";
                        router_not_active: "router_not_active";
                        router_failed: "router_failed";
                    }>;
                    detail: z.ZodString;
                }, z.core.$strict>>;
                choiceReason: z.ZodString;
            }, z.core.$strict>]>>;
            ownSource: z.ZodBoolean;
        }, z.core.$strict>>;
        peer: z.ZodOptional<z.ZodObject<{
            nodeId: z.ZodString;
            nodeName: z.ZodString;
            title: z.ZodNullable<z.ZodString>;
            reachable: z.ZodNullable<z.ZodBoolean>;
        }, z.core.$strict>>;
        leaving: z.ZodOptional<z.ZodLiteral<true>>;
        definitionId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** The Team view's tree changed, numbered in its one sequence (an empty change still counts). */
export declare const teamRunTreeChangedPayloadSchema: z.ZodObject<{
    added: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        parentKey: z.ZodNullable<z.ZodString>;
        depth: z.ZodNumber;
        kind: z.ZodEnum<{
            agent: "agent";
            team: "team";
            team_member: "team_member";
            org_agent: "org_agent";
            org_team: "org_team";
            peer_agent: "peer_agent";
            peer_team: "peer_team";
            peer_member: "peer_member";
        }>;
        name: z.ZodString;
        address: z.ZodNullable<z.ZodString>;
        openTarget: z.ZodNullable<z.ZodObject<{
            runKind: z.ZodEnum<{
                agent: "agent";
                agent_team: "agent_team";
                agent_org: "agent_org";
            }>;
            runId: z.ZodString;
            agentRunId: z.ZodString;
            nodeId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        statusIds: z.ZodArray<z.ZodString>;
        launch: z.ZodOptional<z.ZodObject<{
            runtimeKind: z.ZodString;
            llmModelIdentifier: z.ZodString;
            llmConfig: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodType<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown, z.core.$ZodTypeInternals<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown>>>>;
            autoExecuteTools: z.ZodNullable<z.ZodBoolean>;
            workspaceRootPath: z.ZodNullable<z.ZodString>;
            source: z.ZodNullable<z.ZodUnion<readonly [z.ZodObject<{
                origin: z.ZodEnum<{
                    agent_default: "agent_default";
                    team_default: "team_default";
                    agent_history: "agent_history";
                    node_fallback: "node_fallback";
                    inherited: "inherited";
                    configured: "configured";
                    settings: "settings";
                }>;
                fallbacks: z.ZodArray<z.ZodObject<{
                    layer: z.ZodEnum<{
                        agent_default: "agent_default";
                        team_default: "team_default";
                        model_router: "model_router";
                    }>;
                    runtimeKind: z.ZodNullable<z.ZodString>;
                    llmModelIdentifier: z.ZodNullable<z.ZodString>;
                    reason: z.ZodEnum<{
                        incomplete: "incomplete";
                        runtime_unavailable: "runtime_unavailable";
                        signed_out: "signed_out";
                        model_unavailable: "model_unavailable";
                        blocked: "blocked";
                        model_settings_invalid: "model_settings_invalid";
                        router_not_active: "router_not_active";
                        router_failed: "router_failed";
                    }>;
                    detail: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>, z.ZodObject<{
                origin: z.ZodLiteral<"delegator">;
                chooser: z.ZodString;
                fallbacks: z.ZodTuple<[], null>;
            }, z.core.$strict>, z.ZodObject<{
                origin: z.ZodLiteral<"model_router">;
                fallbacks: z.ZodArray<z.ZodObject<{
                    layer: z.ZodEnum<{
                        agent_default: "agent_default";
                        team_default: "team_default";
                        model_router: "model_router";
                    }>;
                    runtimeKind: z.ZodNullable<z.ZodString>;
                    llmModelIdentifier: z.ZodNullable<z.ZodString>;
                    reason: z.ZodEnum<{
                        incomplete: "incomplete";
                        runtime_unavailable: "runtime_unavailable";
                        signed_out: "signed_out";
                        model_unavailable: "model_unavailable";
                        blocked: "blocked";
                        model_settings_invalid: "model_settings_invalid";
                        router_not_active: "router_not_active";
                        router_failed: "router_failed";
                    }>;
                    detail: z.ZodString;
                }, z.core.$strict>>;
                choiceReason: z.ZodString;
            }, z.core.$strict>]>>;
            ownSource: z.ZodBoolean;
        }, z.core.$strict>>;
        peer: z.ZodOptional<z.ZodObject<{
            nodeId: z.ZodString;
            nodeName: z.ZodString;
            title: z.ZodNullable<z.ZodString>;
            reachable: z.ZodNullable<z.ZodBoolean>;
        }, z.core.$strict>>;
        leaving: z.ZodOptional<z.ZodLiteral<true>>;
        definitionId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    removed: z.ZodArray<z.ZodString>;
    updated: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        parentKey: z.ZodNullable<z.ZodString>;
        depth: z.ZodNumber;
        kind: z.ZodEnum<{
            agent: "agent";
            team: "team";
            team_member: "team_member";
            org_agent: "org_agent";
            org_team: "org_team";
            peer_agent: "peer_agent";
            peer_team: "peer_team";
            peer_member: "peer_member";
        }>;
        name: z.ZodString;
        address: z.ZodNullable<z.ZodString>;
        openTarget: z.ZodNullable<z.ZodObject<{
            runKind: z.ZodEnum<{
                agent: "agent";
                agent_team: "agent_team";
                agent_org: "agent_org";
            }>;
            runId: z.ZodString;
            agentRunId: z.ZodString;
            nodeId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        statusIds: z.ZodArray<z.ZodString>;
        launch: z.ZodOptional<z.ZodObject<{
            runtimeKind: z.ZodString;
            llmModelIdentifier: z.ZodString;
            llmConfig: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodType<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown, z.core.$ZodTypeInternals<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown>>>>;
            autoExecuteTools: z.ZodNullable<z.ZodBoolean>;
            workspaceRootPath: z.ZodNullable<z.ZodString>;
            source: z.ZodNullable<z.ZodUnion<readonly [z.ZodObject<{
                origin: z.ZodEnum<{
                    agent_default: "agent_default";
                    team_default: "team_default";
                    agent_history: "agent_history";
                    node_fallback: "node_fallback";
                    inherited: "inherited";
                    configured: "configured";
                    settings: "settings";
                }>;
                fallbacks: z.ZodArray<z.ZodObject<{
                    layer: z.ZodEnum<{
                        agent_default: "agent_default";
                        team_default: "team_default";
                        model_router: "model_router";
                    }>;
                    runtimeKind: z.ZodNullable<z.ZodString>;
                    llmModelIdentifier: z.ZodNullable<z.ZodString>;
                    reason: z.ZodEnum<{
                        incomplete: "incomplete";
                        runtime_unavailable: "runtime_unavailable";
                        signed_out: "signed_out";
                        model_unavailable: "model_unavailable";
                        blocked: "blocked";
                        model_settings_invalid: "model_settings_invalid";
                        router_not_active: "router_not_active";
                        router_failed: "router_failed";
                    }>;
                    detail: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>, z.ZodObject<{
                origin: z.ZodLiteral<"delegator">;
                chooser: z.ZodString;
                fallbacks: z.ZodTuple<[], null>;
            }, z.core.$strict>, z.ZodObject<{
                origin: z.ZodLiteral<"model_router">;
                fallbacks: z.ZodArray<z.ZodObject<{
                    layer: z.ZodEnum<{
                        agent_default: "agent_default";
                        team_default: "team_default";
                        model_router: "model_router";
                    }>;
                    runtimeKind: z.ZodNullable<z.ZodString>;
                    llmModelIdentifier: z.ZodNullable<z.ZodString>;
                    reason: z.ZodEnum<{
                        incomplete: "incomplete";
                        runtime_unavailable: "runtime_unavailable";
                        signed_out: "signed_out";
                        model_unavailable: "model_unavailable";
                        blocked: "blocked";
                        model_settings_invalid: "model_settings_invalid";
                        router_not_active: "router_not_active";
                        router_failed: "router_failed";
                    }>;
                    detail: z.ZodString;
                }, z.core.$strict>>;
                choiceReason: z.ZodString;
            }, z.core.$strict>]>>;
            ownSource: z.ZodBoolean;
        }, z.core.$strict>>;
        peer: z.ZodOptional<z.ZodObject<{
            nodeId: z.ZodString;
            nodeName: z.ZodString;
            title: z.ZodNullable<z.ZodString>;
            reachable: z.ZodNullable<z.ZodBoolean>;
        }, z.core.$strict>>;
        leaving: z.ZodOptional<z.ZodLiteral<true>>;
        definitionId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    change_sequence: z.ZodNumber;
}, z.core.$strict>;
export declare const teamStreamServerMessageSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"AGENT_STATUS">;
    payload: z.ZodObject<{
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
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"TOKEN_USAGE_UPDATED">;
    payload: z.ZodObject<{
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
        quality_flags: z.ZodArray<z.ZodString>;
        run_summary_after_event: z.ZodNullable<z.ZodObject<{
            run_id: z.ZodString;
            root_team_run_id: z.ZodNullable<z.ZodString>;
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
        change_sequence: z.ZodNumber;
        agent_run_id: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"CONNECTED">;
    payload: z.ZodObject<{
        session_id: z.ZodString;
        root_team_run_id: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"TEAM_RUN_LIFECYCLE">;
    payload: z.ZodObject<{
        is_active: z.ZodBoolean;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"TEAM_EXECUTION_VIEW_SNAPSHOT">;
    payload: z.ZodObject<{
        root_team_run_id: z.ZodString;
        base_change_sequence: z.ZodNumber;
        live_sequence_id: z.ZodString;
        last_message_change_sequence: z.ZodNumber;
        execution_tree: z.ZodType<Readonly<{
            created_at: string;
            archived_at: string | null;
            application_binding: Readonly<{
                application_id: string;
                binding_id: string;
            }> | null;
            handoffs: readonly Readonly<{
                from: string;
                to: string;
                rules: readonly string[];
            }>[];
            root_team: Readonly<{
                address: "/";
                team_definition_id: string;
                team_definition_name: string;
                team_run_id: string;
                coordinator_address: string;
                default_launch_configuration: import("./team-execution-view-dtos.js").AgentLaunchConfigurationDto;
                members: readonly import("./team-execution-view-dtos.js").ConfiguredAgentExecutionDto[];
            }>;
        }>, unknown, z.core.$ZodTypeInternals<Readonly<{
            created_at: string;
            archived_at: string | null;
            application_binding: Readonly<{
                application_id: string;
                binding_id: string;
            }> | null;
            handoffs: readonly Readonly<{
                from: string;
                to: string;
                rules: readonly string[];
            }>[];
            root_team: Readonly<{
                address: "/";
                team_definition_id: string;
                team_definition_name: string;
                team_run_id: string;
                coordinator_address: string;
                default_launch_configuration: import("./team-execution-view-dtos.js").AgentLaunchConfigurationDto;
                members: readonly import("./team-execution-view-dtos.js").ConfiguredAgentExecutionDto[];
            }>;
        }>, unknown>>;
        agent_statuses: z.ZodArray<z.ZodObject<{
            agent_run_id: z.ZodString;
            member_address: z.ZodString;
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
        }, z.core.$strict>>;
        agent_input_states: z.ZodArray<z.ZodObject<{
            agent_run_id: z.ZodString;
            state: z.ZodObject<{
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
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"AGENT_COMMAND_ACK">;
    payload: z.ZodUnion<readonly [z.ZodObject<{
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
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"CONTINUE_TURN_RESULT">;
    payload: z.ZodObject<{
        agent_run_id: z.ZodString;
        turn_id: z.ZodString;
        outcome: z.ZodEnum<{
            accepted: "accepted";
            already_continued: "already_continued";
            not_continuable: "not_continuable";
            already_switched: "already_switched";
            switch_refused: "switch_refused";
            not_accepted: "not_accepted";
            switched_not_continued: "switched_not_continued";
        }>;
        reason: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"TEAM_COMMUNICATION_MESSAGE">;
    payload: z.ZodObject<{
        change_sequence: z.ZodNumber;
        message: z.ZodObject<{
            message_id: z.ZodString;
            sender_agent_run_id: z.ZodString;
            receiver_agent_run_id: z.ZodString;
            content: z.ZodString;
            message_type: z.ZodString;
            reference_files: z.ZodArray<z.ZodObject<{
                reference_id: z.ZodString;
                path: z.ZodString;
                type: z.ZodEnum<{
                    file: "file";
                    image: "image";
                    audio: "audio";
                    video: "video";
                    pdf: "pdf";
                    csv: "csv";
                    excel: "excel";
                    other: "other";
                }>;
                created_at: z.ZodString;
                updated_at: z.ZodString;
            }, z.core.$strict>>;
            created_at: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"MEMBER_INPUT_MESSAGE">;
    payload: z.ZodObject<{
        change_sequence: z.ZodNumber;
        recipient_agent_run_id: z.ZodString;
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
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"RUN_TREE_SNAPSHOT">;
    payload: z.ZodObject<{
        base_change_sequence: z.ZodNumber;
        rows: z.ZodArray<z.ZodObject<{
            key: z.ZodString;
            parentKey: z.ZodNullable<z.ZodString>;
            depth: z.ZodNumber;
            kind: z.ZodEnum<{
                agent: "agent";
                team: "team";
                team_member: "team_member";
                org_agent: "org_agent";
                org_team: "org_team";
                peer_agent: "peer_agent";
                peer_team: "peer_team";
                peer_member: "peer_member";
            }>;
            name: z.ZodString;
            address: z.ZodNullable<z.ZodString>;
            openTarget: z.ZodNullable<z.ZodObject<{
                runKind: z.ZodEnum<{
                    agent: "agent";
                    agent_team: "agent_team";
                    agent_org: "agent_org";
                }>;
                runId: z.ZodString;
                agentRunId: z.ZodString;
                nodeId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            statusIds: z.ZodArray<z.ZodString>;
            launch: z.ZodOptional<z.ZodObject<{
                runtimeKind: z.ZodString;
                llmModelIdentifier: z.ZodString;
                llmConfig: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodType<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown, z.core.$ZodTypeInternals<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown>>>>;
                autoExecuteTools: z.ZodNullable<z.ZodBoolean>;
                workspaceRootPath: z.ZodNullable<z.ZodString>;
                source: z.ZodNullable<z.ZodUnion<readonly [z.ZodObject<{
                    origin: z.ZodEnum<{
                        agent_default: "agent_default";
                        team_default: "team_default";
                        agent_history: "agent_history";
                        node_fallback: "node_fallback";
                        inherited: "inherited";
                        configured: "configured";
                        settings: "settings";
                    }>;
                    fallbacks: z.ZodArray<z.ZodObject<{
                        layer: z.ZodEnum<{
                            agent_default: "agent_default";
                            team_default: "team_default";
                            model_router: "model_router";
                        }>;
                        runtimeKind: z.ZodNullable<z.ZodString>;
                        llmModelIdentifier: z.ZodNullable<z.ZodString>;
                        reason: z.ZodEnum<{
                            incomplete: "incomplete";
                            runtime_unavailable: "runtime_unavailable";
                            signed_out: "signed_out";
                            model_unavailable: "model_unavailable";
                            blocked: "blocked";
                            model_settings_invalid: "model_settings_invalid";
                            router_not_active: "router_not_active";
                            router_failed: "router_failed";
                        }>;
                        detail: z.ZodString;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    origin: z.ZodLiteral<"delegator">;
                    chooser: z.ZodString;
                    fallbacks: z.ZodTuple<[], null>;
                }, z.core.$strict>, z.ZodObject<{
                    origin: z.ZodLiteral<"model_router">;
                    fallbacks: z.ZodArray<z.ZodObject<{
                        layer: z.ZodEnum<{
                            agent_default: "agent_default";
                            team_default: "team_default";
                            model_router: "model_router";
                        }>;
                        runtimeKind: z.ZodNullable<z.ZodString>;
                        llmModelIdentifier: z.ZodNullable<z.ZodString>;
                        reason: z.ZodEnum<{
                            incomplete: "incomplete";
                            runtime_unavailable: "runtime_unavailable";
                            signed_out: "signed_out";
                            model_unavailable: "model_unavailable";
                            blocked: "blocked";
                            model_settings_invalid: "model_settings_invalid";
                            router_not_active: "router_not_active";
                            router_failed: "router_failed";
                        }>;
                        detail: z.ZodString;
                    }, z.core.$strict>>;
                    choiceReason: z.ZodString;
                }, z.core.$strict>]>>;
                ownSource: z.ZodBoolean;
            }, z.core.$strict>>;
            peer: z.ZodOptional<z.ZodObject<{
                nodeId: z.ZodString;
                nodeName: z.ZodString;
                title: z.ZodNullable<z.ZodString>;
                reachable: z.ZodNullable<z.ZodBoolean>;
            }, z.core.$strict>>;
            leaving: z.ZodOptional<z.ZodLiteral<true>>;
            definitionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"RUN_TREE_CHANGED">;
    payload: z.ZodObject<{
        added: z.ZodArray<z.ZodObject<{
            key: z.ZodString;
            parentKey: z.ZodNullable<z.ZodString>;
            depth: z.ZodNumber;
            kind: z.ZodEnum<{
                agent: "agent";
                team: "team";
                team_member: "team_member";
                org_agent: "org_agent";
                org_team: "org_team";
                peer_agent: "peer_agent";
                peer_team: "peer_team";
                peer_member: "peer_member";
            }>;
            name: z.ZodString;
            address: z.ZodNullable<z.ZodString>;
            openTarget: z.ZodNullable<z.ZodObject<{
                runKind: z.ZodEnum<{
                    agent: "agent";
                    agent_team: "agent_team";
                    agent_org: "agent_org";
                }>;
                runId: z.ZodString;
                agentRunId: z.ZodString;
                nodeId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            statusIds: z.ZodArray<z.ZodString>;
            launch: z.ZodOptional<z.ZodObject<{
                runtimeKind: z.ZodString;
                llmModelIdentifier: z.ZodString;
                llmConfig: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodType<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown, z.core.$ZodTypeInternals<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown>>>>;
                autoExecuteTools: z.ZodNullable<z.ZodBoolean>;
                workspaceRootPath: z.ZodNullable<z.ZodString>;
                source: z.ZodNullable<z.ZodUnion<readonly [z.ZodObject<{
                    origin: z.ZodEnum<{
                        agent_default: "agent_default";
                        team_default: "team_default";
                        agent_history: "agent_history";
                        node_fallback: "node_fallback";
                        inherited: "inherited";
                        configured: "configured";
                        settings: "settings";
                    }>;
                    fallbacks: z.ZodArray<z.ZodObject<{
                        layer: z.ZodEnum<{
                            agent_default: "agent_default";
                            team_default: "team_default";
                            model_router: "model_router";
                        }>;
                        runtimeKind: z.ZodNullable<z.ZodString>;
                        llmModelIdentifier: z.ZodNullable<z.ZodString>;
                        reason: z.ZodEnum<{
                            incomplete: "incomplete";
                            runtime_unavailable: "runtime_unavailable";
                            signed_out: "signed_out";
                            model_unavailable: "model_unavailable";
                            blocked: "blocked";
                            model_settings_invalid: "model_settings_invalid";
                            router_not_active: "router_not_active";
                            router_failed: "router_failed";
                        }>;
                        detail: z.ZodString;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    origin: z.ZodLiteral<"delegator">;
                    chooser: z.ZodString;
                    fallbacks: z.ZodTuple<[], null>;
                }, z.core.$strict>, z.ZodObject<{
                    origin: z.ZodLiteral<"model_router">;
                    fallbacks: z.ZodArray<z.ZodObject<{
                        layer: z.ZodEnum<{
                            agent_default: "agent_default";
                            team_default: "team_default";
                            model_router: "model_router";
                        }>;
                        runtimeKind: z.ZodNullable<z.ZodString>;
                        llmModelIdentifier: z.ZodNullable<z.ZodString>;
                        reason: z.ZodEnum<{
                            incomplete: "incomplete";
                            runtime_unavailable: "runtime_unavailable";
                            signed_out: "signed_out";
                            model_unavailable: "model_unavailable";
                            blocked: "blocked";
                            model_settings_invalid: "model_settings_invalid";
                            router_not_active: "router_not_active";
                            router_failed: "router_failed";
                        }>;
                        detail: z.ZodString;
                    }, z.core.$strict>>;
                    choiceReason: z.ZodString;
                }, z.core.$strict>]>>;
                ownSource: z.ZodBoolean;
            }, z.core.$strict>>;
            peer: z.ZodOptional<z.ZodObject<{
                nodeId: z.ZodString;
                nodeName: z.ZodString;
                title: z.ZodNullable<z.ZodString>;
                reachable: z.ZodNullable<z.ZodBoolean>;
            }, z.core.$strict>>;
            leaving: z.ZodOptional<z.ZodLiteral<true>>;
            definitionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        removed: z.ZodArray<z.ZodString>;
        updated: z.ZodArray<z.ZodObject<{
            key: z.ZodString;
            parentKey: z.ZodNullable<z.ZodString>;
            depth: z.ZodNumber;
            kind: z.ZodEnum<{
                agent: "agent";
                team: "team";
                team_member: "team_member";
                org_agent: "org_agent";
                org_team: "org_team";
                peer_agent: "peer_agent";
                peer_team: "peer_team";
                peer_member: "peer_member";
            }>;
            name: z.ZodString;
            address: z.ZodNullable<z.ZodString>;
            openTarget: z.ZodNullable<z.ZodObject<{
                runKind: z.ZodEnum<{
                    agent: "agent";
                    agent_team: "agent_team";
                    agent_org: "agent_org";
                }>;
                runId: z.ZodString;
                agentRunId: z.ZodString;
                nodeId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            statusIds: z.ZodArray<z.ZodString>;
            launch: z.ZodOptional<z.ZodObject<{
                runtimeKind: z.ZodString;
                llmModelIdentifier: z.ZodString;
                llmConfig: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodType<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown, z.core.$ZodTypeInternals<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown>>>>;
                autoExecuteTools: z.ZodNullable<z.ZodBoolean>;
                workspaceRootPath: z.ZodNullable<z.ZodString>;
                source: z.ZodNullable<z.ZodUnion<readonly [z.ZodObject<{
                    origin: z.ZodEnum<{
                        agent_default: "agent_default";
                        team_default: "team_default";
                        agent_history: "agent_history";
                        node_fallback: "node_fallback";
                        inherited: "inherited";
                        configured: "configured";
                        settings: "settings";
                    }>;
                    fallbacks: z.ZodArray<z.ZodObject<{
                        layer: z.ZodEnum<{
                            agent_default: "agent_default";
                            team_default: "team_default";
                            model_router: "model_router";
                        }>;
                        runtimeKind: z.ZodNullable<z.ZodString>;
                        llmModelIdentifier: z.ZodNullable<z.ZodString>;
                        reason: z.ZodEnum<{
                            incomplete: "incomplete";
                            runtime_unavailable: "runtime_unavailable";
                            signed_out: "signed_out";
                            model_unavailable: "model_unavailable";
                            blocked: "blocked";
                            model_settings_invalid: "model_settings_invalid";
                            router_not_active: "router_not_active";
                            router_failed: "router_failed";
                        }>;
                        detail: z.ZodString;
                    }, z.core.$strict>>;
                }, z.core.$strict>, z.ZodObject<{
                    origin: z.ZodLiteral<"delegator">;
                    chooser: z.ZodString;
                    fallbacks: z.ZodTuple<[], null>;
                }, z.core.$strict>, z.ZodObject<{
                    origin: z.ZodLiteral<"model_router">;
                    fallbacks: z.ZodArray<z.ZodObject<{
                        layer: z.ZodEnum<{
                            agent_default: "agent_default";
                            team_default: "team_default";
                            model_router: "model_router";
                        }>;
                        runtimeKind: z.ZodNullable<z.ZodString>;
                        llmModelIdentifier: z.ZodNullable<z.ZodString>;
                        reason: z.ZodEnum<{
                            incomplete: "incomplete";
                            runtime_unavailable: "runtime_unavailable";
                            signed_out: "signed_out";
                            model_unavailable: "model_unavailable";
                            blocked: "blocked";
                            model_settings_invalid: "model_settings_invalid";
                            router_not_active: "router_not_active";
                            router_failed: "router_failed";
                        }>;
                        detail: z.ZodString;
                    }, z.core.$strict>>;
                    choiceReason: z.ZodString;
                }, z.core.$strict>]>>;
                ownSource: z.ZodBoolean;
            }, z.core.$strict>>;
            peer: z.ZodOptional<z.ZodObject<{
                nodeId: z.ZodString;
                nodeName: z.ZodString;
                title: z.ZodNullable<z.ZodString>;
                reachable: z.ZodNullable<z.ZodBoolean>;
            }, z.core.$strict>>;
            leaving: z.ZodOptional<z.ZodLiteral<true>>;
            definitionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        change_sequence: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"ERROR">;
    payload: z.ZodUnion<readonly [z.ZodObject<{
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
}, z.core.$strict>], "type">;
type TeamAgentServerMessage = {
    [K in TeamAgentMessageType]: Readonly<{
        type: K;
        payload: Readonly<z.infer<(typeof teamAgentPayloadSchemas)[K]>>;
    }>;
}[TeamAgentMessageType];
export type TeamStreamServerMessage = TeamAgentServerMessage | Readonly<{
    type: "CONNECTED";
    payload: z.infer<typeof teamConnectedPayloadSchema>;
}> | Readonly<{
    type: "TEAM_RUN_LIFECYCLE";
    payload: z.infer<typeof teamRunLifecyclePayloadSchema>;
}> | Readonly<{
    type: "TEAM_EXECUTION_VIEW_SNAPSHOT";
    payload: z.infer<typeof teamExecutionViewSnapshotPayloadSchema>;
}> | Readonly<{
    type: "AGENT_COMMAND_ACK";
    payload: z.infer<typeof teamInterruptCommandAckPayloadSchema>;
}> | Readonly<{
    type: "CONTINUE_TURN_RESULT";
    payload: z.infer<typeof teamContinueTurnResultPayloadSchema>;
}> | Readonly<{
    type: "TEAM_COMMUNICATION_MESSAGE";
    payload: z.infer<typeof teamCommunicationMessagePayloadSchema>;
}> | Readonly<{
    type: "MEMBER_INPUT_MESSAGE";
    payload: z.infer<typeof teamMemberInputMessagePayloadSchema>;
}> | Readonly<{
    type: "RUN_TREE_SNAPSHOT";
    payload: z.infer<typeof teamRunTreeSnapshotPayloadSchema>;
}> | Readonly<{
    type: "RUN_TREE_CHANGED";
    payload: z.infer<typeof teamRunTreeChangedPayloadSchema>;
}> | Readonly<{
    type: "ERROR";
    payload: z.infer<typeof teamAgentErrorPayloadSchema>;
}>;
export declare const parseTeamStreamServerMessage: (value: string | unknown) => TeamStreamServerMessage;
export declare const serializeTeamStreamServerMessage: (message: TeamStreamServerMessage) => string;
export {};
//# sourceMappingURL=team-stream-server-message.d.ts.map