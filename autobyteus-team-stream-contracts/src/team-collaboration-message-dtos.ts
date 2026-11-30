import { z } from "zod";
import { nonEmptyStringSchema } from "./schema-helpers.js";
import { teamReferenceFileDtoSchema } from "./team-reference-file-dto.js";

export const teamCommunicationMessageDtoSchema = z.object({
  message_id: nonEmptyStringSchema,
  sender_agent_run_id: nonEmptyStringSchema,
  receiver_agent_run_id: nonEmptyStringSchema,
  content: z.string(),
  message_type: nonEmptyStringSchema,
  reference_files: z.array(teamReferenceFileDtoSchema),
  created_at: nonEmptyStringSchema,
}).strict();

export const teamCommunicationMessagePayloadSchema = z.object({
  change_sequence: z.number().int().positive(),
  message: teamCommunicationMessageDtoSchema,
}).strict();

export const teamMemberInputContextFileDtoSchema = z.object({
  path: nonEmptyStringSchema,
  type: nonEmptyStringSchema.nullable(),
}).strict();

export const teamMemberInputMessagePayloadSchema = z.object({
  change_sequence: z.number().int().positive(),
  recipient_agent_run_id: nonEmptyStringSchema,
  message_id: nonEmptyStringSchema,
  dedupe_key: nonEmptyStringSchema,
  content: z.string(),
  input_origin: z.enum(["user_message", "inter_agent_delivery"]),
  received_at: nonEmptyStringSchema,
  context_file_paths: z.array(teamMemberInputContextFileDtoSchema),
  sender_agent_run_id: nonEmptyStringSchema.nullable(),
  parent_communication_message_id: nonEmptyStringSchema.nullable(),
  /** The peer node whose owner wrote this input (autobyteus-677 REQ-003); null for this node's person and for agents. */
  sender_peer_node: nonEmptyStringSchema.nullable().optional(),
}).strict();

export type TeamCommunicationMessageDto = Readonly<z.infer<typeof teamCommunicationMessageDtoSchema>>;
export type TeamCommunicationMessagePayload = Readonly<z.infer<typeof teamCommunicationMessagePayloadSchema>>;
export type TeamMemberInputMessagePayload = Readonly<z.infer<typeof teamMemberInputMessagePayloadSchema>>;
