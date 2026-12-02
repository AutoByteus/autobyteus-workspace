import type { TeamAgentExecutionBinding } from "./team-agent-execution-binding.js";
import type { TeamAgentEvent } from "./team-agent-event.js";
import type { CollaborationCommunicationMessage } from "../../agent-collaboration/execution/communication/collaboration-communication-message.js";

export enum TeamRunEventSourceType {
  AGENT = "AGENT",
  COMMUNICATION = "COMMUNICATION",
  MEMBER_INPUT = "MEMBER_INPUT",
  /** The team's members changed (it follows its definition, or a leaving member stopped): open views snapshot again. */
  MEMBERSHIP = "MEMBERSHIP",
}

export type TeamRunMemberInputOrigin = "user_message" | "inter_agent_delivery";
export type TeamRunMemberInputContextFile = Readonly<{ path: string; type: string | null }>;
export type TeamRunMemberInputEventPayload = Readonly<{
  recipientAgentRunId: string;
  messageId: string;
  dedupeKey: string;
  content: string;
  inputOrigin: TeamRunMemberInputOrigin;
  receivedAt: string;
  contextFilePaths: readonly TeamRunMemberInputContextFile[];
  senderAgentRunId: string | null;
  /** The peer node whose owner wrote this input (autobyteus-677 REQ-003); null otherwise. */
  senderPeerNode: string | null;
  parentCommunicationMessageId: string | null;
}>;

export type TeamRunEvent =
  | Readonly<{
      eventSourceType: TeamRunEventSourceType.AGENT;
      execution: TeamAgentExecutionBinding;
      payload: TeamAgentEvent;
    }>
  | Readonly<{
      eventSourceType: TeamRunEventSourceType.COMMUNICATION;
      payload: CollaborationCommunicationMessage;
    }>
  | Readonly<{
      eventSourceType: TeamRunEventSourceType.MEMBER_INPUT;
      agentRunId: string;
      payload: TeamRunMemberInputEventPayload;
    }>
  | Readonly<{ eventSourceType: TeamRunEventSourceType.MEMBERSHIP }>;

/** DS-007 a: the team's members changed; an open Team view takes a new snapshot (no frame of its own). */
export const TEAM_MEMBERSHIP_CHANGED_EVENT: TeamRunEvent = Object.freeze({ eventSourceType: TeamRunEventSourceType.MEMBERSHIP });

/**
 * The events a Team's view numbers and sends (autobyteus-688 C-6): only those it sends a frame for, so its sequence has no
 * gap (F-API-10). Not a member's conversation, which its own stream sends (`/ws/agent/:agentRunId` with its root); a
 * member's status and token usage (the Team meter) stay. Not a membership change: it has no frame; the view session
 * observes it and answers with a new live snapshot.
 */
export const isTeamRunViewEvent = (event: TeamRunEvent): boolean => {
  if (event.eventSourceType === TeamRunEventSourceType.MEMBERSHIP) return false;
  return event.eventSourceType !== TeamRunEventSourceType.AGENT
    || event.payload.eventType === "AGENT_STATUS" || event.payload.eventType === "TOKEN_USAGE_UPDATED";
};

/** The Team's message events: the ones the client adds to the Team tab's lists (autobyteus-358, SR-008). */
export const isTeamRunMessageEvent = (event: TeamRunEvent): boolean =>
  event.eventSourceType === TeamRunEventSourceType.COMMUNICATION;
/** A committed message as the Team's message event (SR-072: the node's message feed numbers it in each view). */
/** A Team view names its messages' agents from its own tree; a message's parties are not part of its event (autobyteus-565). */
export const teamRunMessageEvent = (input: Readonly<{ message: CollaborationCommunicationMessage }>): TeamRunEvent =>
  ({ eventSourceType: TeamRunEventSourceType.COMMUNICATION, payload: input.message });

