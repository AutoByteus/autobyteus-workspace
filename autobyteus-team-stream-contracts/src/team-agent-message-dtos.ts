import { z } from "zod";
import {
  agentPresentationErrorPayloadSchemas,
  agentPresentationPayloadSchemas,
  nonEmptyStringSchema,
} from "@autobyteus/agent-presentation-contracts";
import { tokenUsageRunSummaryDtoSchema } from "./token-usage-run-summary-dto.js";

const execution = {
  change_sequence: z.number().int().positive(),
  agent_run_id: nonEmptyStringSchema,
};
const withExecution = <T extends z.ZodRawShape>(schema: z.ZodObject<T>) => schema.extend(execution).strict();

/**
 * What a Team's view shows of a member (autobyteus-688 C-6): its status and its token usage (the Team meter), with the
 * Team's sequence and the member's run. Its conversation is its own stream's (`/ws/agent/:agentRunId` with its root).
 */
export const teamAgentPayloadSchemas = {
  AGENT_STATUS: withExecution(agentPresentationPayloadSchemas.AGENT_STATUS),
  TOKEN_USAGE_UPDATED: withExecution(agentPresentationPayloadSchemas.TOKEN_USAGE_UPDATED.extend({
    run_summary_after_event: tokenUsageRunSummaryDtoSchema.nullable(),
  }).strict()),
} as const;

const errorExecution = {
  change_sequence: z.number().int().positive().nullable(),
  agent_run_id: nonEmptyStringSchema.nullable(),
  /** With `COLLABORATOR_ADD_FAILED`: the mentioned definition that could not be involved (the message is the reason). */
  collaborator_name: nonEmptyStringSchema.optional(),
};
export const teamAgentErrorPayloadSchema = z.union(
  [
    agentPresentationErrorPayloadSchemas.unscoped.extend(errorExecution).strict(),
    agentPresentationErrorPayloadSchemas.turn.extend(errorExecution).strict(),
    agentPresentationErrorPayloadSchemas.runtime.extend(errorExecution).strict(),
  ],
);

export const teamInterruptCommandAckPayloadSchema = z.union([
  z.object({ command_type: z.literal("INTERRUPT_GENERATION"), command_id: nonEmptyStringSchema, state: z.literal("accepted"), agent_run_id: nonEmptyStringSchema }).strict(),
  z.object({ command_type: z.literal("INTERRUPT_GENERATION"), command_id: nonEmptyStringSchema, state: z.enum(["rejected", "failed"]), code: nonEmptyStringSchema, message: z.string(), agent_run_id: nonEmptyStringSchema }).strict(),
]);

export type TeamAgentMessageType = keyof typeof teamAgentPayloadSchemas;
export type TeamAgentPayload<T extends TeamAgentMessageType> = Readonly<z.infer<(typeof teamAgentPayloadSchemas)[T]>>;
