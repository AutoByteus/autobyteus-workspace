import { z } from "zod";
import { jsonValueSchema, nonEmptyStringSchema } from "./schema-helpers.js";

/**
 * The user's Continue on a failed turn (autobyteus-83), as every stream carries it: the turn, and optionally the model the
 * agent switches to first ("Switch and continue"). The runtime and model are the picker's own choice.
 */
export const continueTurnSwitchToSchema = z.object({
  runtime_kind: nonEmptyStringSchema,
  llm_model_identifier: nonEmptyStringSchema,
  llm_config: z.record(z.string(), jsonValueSchema).nullish(),
}).strict();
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
export const continueTurnOutcomeSchema = z.enum([
  "accepted", "already_continued", "not_continuable", "already_switched", "switch_refused", "not_accepted", "switched_not_continued",
]);
export type ContinueTurnOutcome = z.infer<typeof continueTurnOutcomeSchema>;

/** What a stream answers a `CONTINUE_TURN` with: the agent, the turn, the outcome, and the reason of a refused switch (else `null`). */
export const continueTurnResultFields = {
  agent_run_id: nonEmptyStringSchema,
  turn_id: nonEmptyStringSchema,
  outcome: continueTurnOutcomeSchema,
  reason: z.string().nullable(),
} as const;
/** The agent stream's `CONTINUE_TURN_RESULT` payload (its run is its own). */
export const continueTurnResultPayloadSchema = z.object(continueTurnResultFields).strict();
export type ContinueTurnResultPayload = Readonly<z.infer<typeof continueTurnResultPayloadSchema>>;
