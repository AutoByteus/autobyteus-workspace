import { agentPresentationPayloadSchemas } from "@autobyteus/agent-presentation-contracts";

/** A transient client event. Neither run execution nor the stream interprets the launch or failure codes. */
const schema = agentPresentationPayloadSchemas.SWITCH_PROPOSAL_UPDATED;
export type SwitchProposalPayload = ReturnType<typeof schema.parse>;
export const readSwitchProposalPayload = (payload: unknown): SwitchProposalPayload => schema.parse(payload);
