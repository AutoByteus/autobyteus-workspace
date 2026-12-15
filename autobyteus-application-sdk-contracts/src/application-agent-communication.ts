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

/*
 * Switching the runtime and model a conversation runs on, and continuing a failed turn (autobyteus-844). Everything here is
 * additive: the types above, which installed applications check exactly, do not change. A page asks for the facts with
 * version 2 of the conversation read; a node without them answers the page above.
 */

/** A runtime and one of its models. */
export type ApplicationAgentModelRef = {
  runtimeKind: string;
  llmModelIdentifier: string;
};

/** A runtime and model with the model's setting (`null`: the model's own defaults). */
export type ApplicationAgentModelChoice = ApplicationAgentModelRef & {
  llmConfig: Record<string, unknown> | null;
};

/** What a conversation runs on now (a team conversation: that member), with the names the product shows. */
export type ApplicationAgentConversationModel = ApplicationAgentModelChoice & {
  runtimeName: string;
  modelName: string;
};

/** What a failed turn failed on, and whether it can still be continued. */
export type ApplicationAgentTurnFailureFacts = ApplicationAgentModelRef & {
  runtimeName: string;
  /** The model's usage limit was reached. */
  usageLimit: boolean;
  /** ISO time the limit resets, for the newest open usage-limit failure when the node knows it; else `null`. */
  resetsAt: string | null;
  /** The failure is open: not continued, and no later turn. */
  continuable: boolean;
};

/**
 * The platform's two conversation notices: `MODEL_CHANGED`, the conversation moved to another runtime or model (`text` says
 * from which to which); `CONTINUED`, a failed turn was continued (`text` is empty).
 */
export type ApplicationAgentConversationNotice = "MODEL_CHANGED" | "CONTINUED";

/** One entry of the version-2 history: today's entries, a failure with its facts, and the platform's notices. */
export type ApplicationAgentConversationEntryV2 =
  | Exclude<ApplicationAgentConversationEntry, { kind: "TURN_FAILURE" }>
  | (ApplicationAgentConversationEntryBase & { kind: "TURN_FAILURE"; message: string; failure: ApplicationAgentTurnFailureFacts })
  | (ApplicationAgentConversationEntryBase & { kind: "NOTICE"; notice: ApplicationAgentConversationNotice; text: string });

/** A version-2 page: the conversation's history with the facts switching needs. */
export type ApplicationAgentConversationPageV2 = Omit<ApplicationAgentConversationPage, "entries"> & {
  version: 2;
  entries: ApplicationAgentConversationEntryV2[];
  /** `null` when the conversation's run has no stored launch. */
  model: ApplicationAgentConversationModel | null;
};

/** One setting of a model (for example Thinking), as the product's model picker reads it. */
export type ApplicationAgentModelSetting = {
  name: string;
  type: string;
  values?: readonly unknown[];
  minimum?: number;
  maximum?: number;
  default?: unknown;
  description?: string;
};

/** One model a conversation can switch to now. */
export type ApplicationAgentSwitchOption = ApplicationAgentModelRef & {
  runtimeName: string;
  providerName: string;
  modelName: string;
  settings: ApplicationAgentModelSetting[] | null;
};

/**
 * What a picker offers: the models that can run now (without the failed one, for a failed turn), and the model preselected
 * for that failure (`null` without a failure, or when the node has none to suggest).
 */
export type ApplicationAgentSwitchOptions = {
  models: ApplicationAgentSwitchOption[];
  suggested: ApplicationAgentModelChoice | null;
};

/** A switch of one conversation: `from` is the model the person saw, `turnId` the failed turn it is for (`null`: none). */
export type ApplicationAgentModelSwitch = {
  from: ApplicationAgentModelRef;
  to: ApplicationAgentModelChoice;
  turnId: string | null;
};

/**
 * `SWITCHED`: the conversation continues on `to` from its next input. `ALREADY_SWITCHED`: it is no longer on `from`. A pending
 * app switch may be edited. `ALREADY_CONTINUED`: the named failure was continued, or a later turn ran. `WORKING`: the agent is
 * working. `REFUSED`: the node refused the model (`reason`). Only `SWITCHED` changes anything.
 */
export type ApplicationAgentSwitchOutcome = "SWITCHED" | "ALREADY_SWITCHED" | "ALREADY_CONTINUED" | "WORKING" | "REFUSED";

export type ApplicationAgentSwitchResult = { outcome: ApplicationAgentSwitchOutcome; reason: string | null };

/**
 * `ACCEPTED`: the agent took the continue notice. `ALREADY_CONTINUED`: another device or the platform continued it first.
 * `NOT_CONTINUABLE`: the turn has no open failure. `NOT_ACCEPTED`: the agent did not take it (`reason`); nothing changed.
 */
export type ApplicationAgentContinueOutcome = "ACCEPTED" | "ALREADY_CONTINUED" | "NOT_CONTINUABLE" | "NOT_ACCEPTED";

export type ApplicationAgentContinueResult = { outcome: ApplicationAgentContinueOutcome; reason: string | null };

export type ApplicationAgentSwitchModelInput = ApplicationAgentModelSwitch & { address: ApplicationAgentTargetAddress };

export type ApplicationAgentContinueTurnInput = { address: ApplicationAgentTargetAddress; turnId: string };
