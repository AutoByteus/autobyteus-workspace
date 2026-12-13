import { z } from "zod";
/**
 * The user's Continue on a failed turn (autobyteus-83), as every stream carries it: the turn, and optionally the model the
 * agent switches to first ("Switch and continue"). The runtime and model are the picker's own choice.
 */
export declare const continueTurnSwitchToSchema: z.ZodObject<{
    runtime_kind: z.ZodString;
    llm_model_identifier: z.ZodString;
    llm_config: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodType<import("./schema-helpers.js").JsonValue, unknown, z.core.$ZodTypeInternals<import("./schema-helpers.js").JsonValue, unknown>>>>>;
}, z.core.$strict>;
export type ContinueTurnSwitchTo = Readonly<z.infer<typeof continueTurnSwitchToSchema>>;
/**
 * How one Continue ended: the click's result, one per answer the card can show.
 * - `accepted`: the agent took the continue notice (after the switch, when one was asked);
 * - `already_continued`: another click, another client or Model Routing took this failure first;
 * - `not_continuable`: the turn has no failure to continue, or a newer turn started since;
 * - `already_switched`: the run is no longer on the failed launch, or a switch is pending; nothing changed;
 * - `switch_refused`: the switch was refused before anything changed (`reason`: the node's words);
 * - `not_accepted`: the agent was busy or did not take the notice; nothing changed, try again;
 * - `switched_not_continued`: the model was switched but the notice was not taken; Continue again.
 */
export declare const continueTurnOutcomeSchema: z.ZodEnum<{
    accepted: "accepted";
    already_continued: "already_continued";
    not_continuable: "not_continuable";
    already_switched: "already_switched";
    switch_refused: "switch_refused";
    not_accepted: "not_accepted";
    switched_not_continued: "switched_not_continued";
}>;
export type ContinueTurnOutcome = z.infer<typeof continueTurnOutcomeSchema>;
/** What a stream answers a `CONTINUE_TURN` with: the agent, the turn, the outcome, and the reason of a refused switch (else `null`). */
export declare const continueTurnResultFields: {
    readonly agent_run_id: z.ZodString;
    readonly turn_id: z.ZodString;
    readonly outcome: z.ZodEnum<{
        accepted: "accepted";
        already_continued: "already_continued";
        not_continuable: "not_continuable";
        already_switched: "already_switched";
        switch_refused: "switch_refused";
        not_accepted: "not_accepted";
        switched_not_continued: "switched_not_continued";
    }>;
    readonly reason: z.ZodNullable<z.ZodString>;
};
/** The agent stream's `CONTINUE_TURN_RESULT` payload (its run is its own). */
export declare const continueTurnResultPayloadSchema: z.ZodObject<{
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
export type ContinueTurnResultPayload = Readonly<z.infer<typeof continueTurnResultPayloadSchema>>;
//# sourceMappingURL=continue-turn-dtos.d.ts.map