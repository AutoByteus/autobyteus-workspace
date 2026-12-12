import type { ApplicationAgentInput, ApplicationAgentTargetAddress } from "./application-agent-bindings.js";
import type { ApplicationAgentEvent, ApplicationAgentToolOutcome } from "./application-agent-events.js";

export const APPLICATION_AGENT_COMMUNICATION_PROTOCOL = "autobyteus.application-agent-communication.v1" as const;

export type ApplicationAgentConnectionErrorCode =
  | "APPLICATION_NOT_AVAILABLE"
  | "TARGET_NOT_AVAILABLE"
  | "INVALID_TARGET"
  | "RUNTIME_NOT_ACTIVE"
  | "CONNECTION_ABORTED"
  | "PROTOCOL_ERROR"
  | "INPUT_REJECTED"
  | "EVENT_MAPPING_FAILED"
  | "EVENT_SERIALIZATION_FAILED"
  | "BACKPRESSURE_LIMIT"
  | "TRANSPORT_FAILED";

export type ApplicationAgentConnectionErrorPayload = {
  code: ApplicationAgentConnectionErrorCode;
  message: string;
  recoverable: boolean;
};

export class ApplicationAgentConnectionError extends Error {
  readonly code: ApplicationAgentConnectionErrorCode;
  readonly recoverable: boolean;

  constructor(input: ApplicationAgentConnectionErrorPayload) {
    super(input.message);
    this.name = "ApplicationAgentConnectionError";
    this.code = input.code;
    this.recoverable = input.recoverable;
  }
}

export type ApplicationAgentConnectionCloseReason =
  | "CLIENT_CLOSED"
  | "ABORTED"
  | "ESTABLISHMENT_FAILED"
  | "BINDING_ENDED"
  | "STREAM_FAILED"
  | "BACKPRESSURE_LIMIT"
  | "PROTOCOL_ERROR"
  | "TRANSPORT_FAILED";

export type ApplicationAgentConnectionClose = { reason: ApplicationAgentConnectionCloseReason };

export type ApplicationAgentClientFrame = {
  protocol: typeof APPLICATION_AGENT_COMMUNICATION_PROTOCOL;
  type: "INPUT";
  requestId: string;
  input: ApplicationAgentInput;
};

export type ApplicationAgentServerFrame =
  | { protocol: typeof APPLICATION_AGENT_COMMUNICATION_PROTOCOL; type: "READY"; address: ApplicationAgentTargetAddress }
  | { protocol: typeof APPLICATION_AGENT_COMMUNICATION_PROTOCOL; type: "INPUT_ACCEPTED"; requestId: string }
  | { protocol: typeof APPLICATION_AGENT_COMMUNICATION_PROTOCOL; type: "INPUT_REJECTED"; requestId: string; error: ApplicationAgentConnectionErrorPayload }
  | { protocol: typeof APPLICATION_AGENT_COMMUNICATION_PROTOCOL; type: "EVENT"; event: ApplicationAgentEvent }
  | { protocol: typeof APPLICATION_AGENT_COMMUNICATION_PROTOCOL; type: "ERROR"; error: ApplicationAgentConnectionErrorPayload }
  | { protocol: typeof APPLICATION_AGENT_COMMUNICATION_PROTOCOL; type: "CLOSED"; close: ApplicationAgentConnectionClose };

export type ApplicationAgentEventStreamError = {
  code: "EVENT_MAPPING_FAILED" | "EVENT_SERIALIZATION_FAILED" | "WORKER_TRANSPORT_FAILED" | "BACKPRESSURE_LIMIT";
  message: string;
  recoverable: boolean;
};

export type ApplicationAgentEventStreamClose = {
  reason: "UNSUBSCRIBED" | "ABORTED" | "BINDING_ENDED" | "RUNTIME_UNAVAILABLE" | "STREAM_FAILED" | "WORKER_STOPPED";
};

export type ApplicationAgentEventStreamSubscribeErrorCode =
  | "SUBSCRIPTION_NOT_AVAILABLE"
  | "INVALID_STREAM_TARGET"
  | "RUNTIME_NOT_ACTIVE"
  | "SUBSCRIPTION_ABORTED"
  | "WORKER_TRANSPORT_FAILED";

export class ApplicationAgentEventStreamSubscribeError extends Error {
  readonly code: ApplicationAgentEventStreamSubscribeErrorCode;
  readonly recoverable: boolean;

  constructor(input: { code: ApplicationAgentEventStreamSubscribeErrorCode; message: string; recoverable: boolean }) {
    super(input.message);
    this.name = "ApplicationAgentEventStreamSubscribeError";
    this.code = input.code;
    this.recoverable = input.recoverable;
  }
}

export type ApplicationAgentEventStreamObserver = {
  onEvent: (event: ApplicationAgentEvent) => void | Promise<void>;
  onError?: (error: ApplicationAgentEventStreamError) => void | Promise<void>;
  onClosed?: (close: ApplicationAgentEventStreamClose) => void | Promise<void>;
};

export type ApplicationAgentEventStreamOptions = { signal?: AbortSignal };

export type ApplicationAgentEventStreamSubscription = {
  subscriptionId: string;
  unsubscribe: () => Promise<void>;
};

type ApplicationAgentConversationEntryBase = {
  /** Stable within the conversation's history. */
  entryId: string;
  /** The turn the entry belongs to; the entries of one turn share it. */
  turnId: string;
  /** ISO time, or `null` when the stored history has none. */
  at: string | null;
};

/**
 * One entry of an agent conversation's stored history, oldest first. `USER_MESSAGE` is a person's message as sent (messages
 * between agents are left out); `AGENT_TEXT` the agent's reply text; `TOOL_CALL` one tool call (`RUNNING` while the current
 * turn has not finished it; `arguments` is `null` when larger than the event size limit); `TURN_FAILURE` the reason a turn
 * failed, as the node recorded it.
 */
export type ApplicationAgentConversationEntry =
  | (ApplicationAgentConversationEntryBase & { kind: "USER_MESSAGE"; text: string })
  | (ApplicationAgentConversationEntryBase & { kind: "AGENT_TEXT"; text: string })
  | (ApplicationAgentConversationEntryBase & {
      kind: "TOOL_CALL";
      invocationId: string;
      toolName: string;
      arguments: Record<string, unknown> | null;
      outcome: ApplicationAgentToolOutcome | "RUNNING";
      error: string | null;
    })
  | (ApplicationAgentConversationEntryBase & { kind: "TURN_FAILURE"; message: string });

/**
 * A page of an agent conversation's history (`agentCommunication.readConversation`): whole turns, oldest first.
 * `earlier` reads the page before (`null` at the start). `working`: the conversation's run works now. `ended`: the
 * conversation is not live (no connection until it is reopened).
 */
export type ApplicationAgentConversationPage = {
  address: ApplicationAgentTargetAddress;
  entries: ApplicationAgentConversationEntry[];
  earlier: string | null;
  working: boolean;
  ended: boolean;
};

export type ApplicationAgentConversationReadOptions = {
  /** The `earlier` cursor of a page read before; omitted: the newest page. */
  before?: string | null;
};
