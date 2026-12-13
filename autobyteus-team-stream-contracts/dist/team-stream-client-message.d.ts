import { z } from "zod";
export declare const teamStreamClientMessageSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"SEND_MESSAGE">;
    payload: z.ZodObject<{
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
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"INTERRUPT_GENERATION">;
    payload: z.ZodObject<{
        command_id: z.ZodString;
        agent_run_id: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"CONTINUE_TURN">;
    payload: z.ZodObject<{
        agent_run_id: z.ZodString;
        turn_id: z.ZodString;
        switch_to: z.ZodNullable<z.ZodObject<{
            runtime_kind: z.ZodString;
            llm_model_identifier: z.ZodString;
            llm_config: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodType<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown, z.core.$ZodTypeInternals<import("@autobyteus/agent-presentation-contracts").JsonValue, unknown>>>>>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"APPROVE_TOOL">;
    payload: z.ZodObject<{
        invocation_id: z.ZodString;
        agent_run_id: z.ZodString;
        reason: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"DENY_TOOL">;
    payload: z.ZodObject<{
        invocation_id: z.ZodString;
        agent_run_id: z.ZodString;
        reason: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>], "type">;
export type TeamStreamClientMessage = Readonly<z.infer<typeof teamStreamClientMessageSchema>>;
export declare const parseTeamStreamClientMessage: (value: string | unknown) => TeamStreamClientMessage;
export declare const serializeTeamStreamClientMessage: (message: TeamStreamClientMessage) => string;
//# sourceMappingURL=team-stream-client-message.d.ts.map