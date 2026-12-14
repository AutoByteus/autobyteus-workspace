import { z } from "zod";
export declare const teamConnectedPayloadSchema: z.ZodObject<{
    session_id: z.ZodString;
    root_team_run_id: z.ZodString;
}, z.core.$strict>;
export declare const teamRunLifecyclePayloadSchema: z.ZodObject<{
    is_active: z.ZodBoolean;
}, z.core.$strict>;
export declare const teamSendMessageClientPayloadSchema: z.ZodObject<{
    content: z.ZodString;
    context_file_paths: z.ZodArray<z.ZodString>;
    image_urls: z.ZodArray<z.ZodString>;
    agent_run_id: z.ZodString;
    message_id: z.ZodString;
    dedupe_key: z.ZodString;
    mentions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            agent: "agent";
            agent_team: "agent_team";
        }>;
        definition_id: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export declare const teamInterruptClientPayloadSchema: z.ZodObject<{
    command_id: z.ZodString;
    agent_run_id: z.ZodString;
}, z.core.$strict>;
/** The user's Continue on one member's failed turn, with the model to switch to first when the user picked one (autobyteus-83). */
export declare const teamContinueTurnClientPayloadSchema: z.ZodObject<{
    agent_run_id: z.ZodString;
    turn_id: z.ZodString;
    switch_to: z.ZodNullable<z.ZodObject<{
        runtime_kind: z.ZodString;
        llm_model_identifier: z.ZodString;
        llm_config: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodType<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown, z.core.$ZodTypeInternals<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown>>>>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** The answer to a `CONTINUE_TURN`, to the client that sent it. */
export declare const teamContinueTurnResultPayloadSchema: z.ZodObject<{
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
export declare const teamToolApprovalClientPayloadSchema: z.ZodObject<{
    invocation_id: z.ZodString;
    agent_run_id: z.ZodString;
    reason: z.ZodNullable<z.ZodString>;
}, z.core.$strict>;
//# sourceMappingURL=team-control-message-dtos.d.ts.map