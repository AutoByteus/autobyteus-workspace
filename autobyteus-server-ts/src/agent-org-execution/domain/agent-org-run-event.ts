import type { AgentPresentationMessage } from "@autobyteus/agent-presentation-contracts";
import type { CollaborationMemberExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { CollaborationCommunicationMessage } from "../../agent-collaboration/execution/communication/collaboration-communication-message.js";

export type AgentOrgRunEvent =
  | Readonly<{ kind: "agent_presentation"; execution: CollaborationMemberExecutionIdentity; message: AgentPresentationMessage }>
  | Readonly<{ kind: "communication"; message: CollaborationCommunicationMessage }>
  | Readonly<{ kind: "lifecycle"; isActive: boolean }>
  /** A container's units changed (a unit root registered or unregistered, a unit's parts): its views take a new snapshot. */
  | Readonly<{ kind: "composition_changed" }>;

/**
 * The events an Org's view numbers and sends (autobyteus-688 C-6): all but an agent's conversation, which its own stream
 * sends (`/ws/agent/:agentRunId` with its root). An agent's status and token usage stay.
 */
export const isAgentOrgViewEvent = (event: AgentOrgRunEvent): boolean => event.kind !== "agent_presentation"
  || event.message.type === "AGENT_STATUS" || event.message.type === "TOKEN_USAGE_UPDATED";

/** The Org's message events: the ones the client adds to the Team tab's lists (autobyteus-358, SR-008). */
export const isAgentOrgMessageEvent = (event: AgentOrgRunEvent): boolean => event.kind === "communication";
/** A committed message as the Org's message event (SR-072: the node's message feed numbers it in each view). */
/** An Org view names its messages' agents from its own tree; a message's parties are not part of its event (autobyteus-565). */
export const agentOrgMessageEvent = (input: Readonly<{ message: CollaborationCommunicationMessage }>): AgentOrgRunEvent =>
  ({ kind: "communication", message: input.message });
