import { agentInputStateSchema } from "@autobyteus/agent-presentation-contracts";
import { runTreeChangeDtoSchema, runTreeRowDtoSchema } from "@autobyteus/collaboration-stream-contracts";
import { z } from "zod";
import {
  teamAgentErrorPayloadSchema,
  teamAgentPayloadSchemas,
  teamInterruptCommandAckPayloadSchema,
  type TeamAgentMessageType,
} from "./team-agent-message-dtos.js";
import {
  teamCommunicationMessagePayloadSchema,
  teamMemberInputMessagePayloadSchema,
} from "./team-collaboration-message-dtos.js";
import { teamConnectedPayloadSchema, teamContinueTurnResultPayloadSchema, teamRunLifecyclePayloadSchema } from "./team-control-message-dtos.js";
import { readonlyParsed } from "./schema-helpers.js";
import {
  teamAgentStatusDtoSchema,
  teamRunExecutionTreeDtoSchema,
} from "./team-execution-view-dtos.js";

const message = <T extends string, P extends z.ZodTypeAny>(type: T, payload: P) =>
  z.object({ type: z.literal(type), payload }).strict();

export const teamExecutionViewSnapshotPayloadSchema = z.object({
  root_team_run_id: z.string().trim().min(1),
  base_change_sequence: z.number().int().nonnegative(),
  /** The live sequence `base_change_sequence` counts in (one per root event publisher); a snapshot is always live. */
  live_sequence_id: z.string().min(1),
  /** The sequence of the Team's latest message through `base_change_sequence` (0 when none). */
  last_message_change_sequence: z.number().int().nonnegative(),
  execution_tree: teamRunExecutionTreeDtoSchema,
  agent_statuses: z.array(teamAgentStatusDtoSchema),
  agent_input_states: z.array(z.object({ agent_run_id: z.string().min(1), state: agentInputStateSchema }).strict()),
}).strict();

const changeSequence = { change_sequence: z.number().int().positive() };
/** The Team view's tree at the snapshot's base (autobyteus-461 SR-084), sent right after it. */
export const teamRunTreeSnapshotPayloadSchema = z.object({ base_change_sequence: z.number().int().nonnegative(), rows: z.array(runTreeRowDtoSchema) }).strict();
/** The Team view's tree changed, numbered in its one sequence (an empty change still counts). */
export const teamRunTreeChangedPayloadSchema = runTreeChangeDtoSchema.extend(changeSequence).strict();

export const teamStreamServerMessageSchema = z.discriminatedUnion("type", [
  message("AGENT_STATUS", teamAgentPayloadSchemas.AGENT_STATUS),
  message("TOKEN_USAGE_UPDATED", teamAgentPayloadSchemas.TOKEN_USAGE_UPDATED),
  z.object({ type: z.literal("CONNECTED"), payload: teamConnectedPayloadSchema }).strict(),
  z.object({ type: z.literal("TEAM_RUN_LIFECYCLE"), payload: teamRunLifecyclePayloadSchema }).strict(),
  z.object({ type: z.literal("TEAM_EXECUTION_VIEW_SNAPSHOT"), payload: teamExecutionViewSnapshotPayloadSchema }).strict(),
  z.object({ type: z.literal("AGENT_COMMAND_ACK"), payload: teamInterruptCommandAckPayloadSchema }).strict(),
  z.object({ type: z.literal("CONTINUE_TURN_RESULT"), payload: teamContinueTurnResultPayloadSchema }).strict(),
  z.object({ type: z.literal("TEAM_COMMUNICATION_MESSAGE"), payload: teamCommunicationMessagePayloadSchema }).strict(),
  z.object({ type: z.literal("MEMBER_INPUT_MESSAGE"), payload: teamMemberInputMessagePayloadSchema }).strict(),
  z.object({ type: z.literal("RUN_TREE_SNAPSHOT"), payload: teamRunTreeSnapshotPayloadSchema }).strict(),
  z.object({ type: z.literal("RUN_TREE_CHANGED"), payload: teamRunTreeChangedPayloadSchema }).strict(),
  z.object({ type: z.literal("ERROR"), payload: teamAgentErrorPayloadSchema }).strict(),
]);

type TeamAgentServerMessage = {
  [K in TeamAgentMessageType]: Readonly<{
    type: K;
    payload: Readonly<z.infer<(typeof teamAgentPayloadSchemas)[K]>>;
  }>
}[TeamAgentMessageType];

export type TeamStreamServerMessage =
  | TeamAgentServerMessage
  | Readonly<{ type: "CONNECTED"; payload: z.infer<typeof teamConnectedPayloadSchema> }>
  | Readonly<{ type: "TEAM_RUN_LIFECYCLE"; payload: z.infer<typeof teamRunLifecyclePayloadSchema> }>
  | Readonly<{ type: "TEAM_EXECUTION_VIEW_SNAPSHOT"; payload: z.infer<typeof teamExecutionViewSnapshotPayloadSchema> }>
  | Readonly<{ type: "AGENT_COMMAND_ACK"; payload: z.infer<typeof teamInterruptCommandAckPayloadSchema> }>
  | Readonly<{ type: "CONTINUE_TURN_RESULT"; payload: z.infer<typeof teamContinueTurnResultPayloadSchema> }>
  | Readonly<{ type: "TEAM_COMMUNICATION_MESSAGE"; payload: z.infer<typeof teamCommunicationMessagePayloadSchema> }>
  | Readonly<{ type: "MEMBER_INPUT_MESSAGE"; payload: z.infer<typeof teamMemberInputMessagePayloadSchema> }>
  | Readonly<{ type: "RUN_TREE_SNAPSHOT"; payload: z.infer<typeof teamRunTreeSnapshotPayloadSchema> }>
  | Readonly<{ type: "RUN_TREE_CHANGED"; payload: z.infer<typeof teamRunTreeChangedPayloadSchema> }>
  | Readonly<{ type: "ERROR"; payload: z.infer<typeof teamAgentErrorPayloadSchema> }>;

export const parseTeamStreamServerMessage = (value: string | unknown): TeamStreamServerMessage => {
  const decoded = typeof value === "string" ? JSON.parse(value) as unknown : value;
  return readonlyParsed(teamStreamServerMessageSchema.parse(decoded));
};

export const serializeTeamStreamServerMessage = (message: TeamStreamServerMessage): string =>
  JSON.stringify(teamStreamServerMessageSchema.parse(message));
