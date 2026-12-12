import {
  ApplicationAgentTargetError,
  isApplicationAgentTargetErrorCode,
  type ApplicationAgentBindingStatus,
  type ApplicationAgentConversationPage,
  type ApplicationAgentConversationReadOptions,
  type ApplicationAgentTargetAddress,
} from "@autobyteus/application-sdk-contracts";
import {
  exact,
  isApplicationAgentTargetAddress,
  isNonEmptyString,
  isNullableString,
  isOneOf,
  isRecord,
  isToolOutcome,
  type ValueValidator,
} from "./application-agent-event-validator.js";

type ConversationFetchResponse = { status: number; json: () => Promise<unknown> };
export type ConversationFetch = (input: string, init?: { method?: string }) => Promise<ConversationFetchResponse>;

/** A page cursor that no longer names the stored history (rewritten or compacted since): read the newest page again. */
export const CONVERSATION_PAGE_EXPIRED = "HISTORY_PAGE_EXPIRED";

/** A conversation request the host refused or could not answer; `code` is the host's (`RUN_NOT_RESTORED`, …) or null. */
export class ApplicationAgentConversationError extends Error {
  constructor(readonly code: string | null, message: string) {
    super(message);
    this.name = "ApplicationAgentConversationError";
  }
}

const unavailable = (): ApplicationAgentConversationError => new ApplicationAgentConversationError(null,
  "This AutoByteus has no conversation service, or it could not be reached.");

const entryBase = { entryId: isNonEmptyString, turnId: isNonEmptyString, at: isNullableString };
const isEntry: ValueValidator = (value) => {
  if (!isRecord(value)) return false;
  switch (value.kind) {
    case "USER_MESSAGE":
    case "AGENT_TEXT":
      return exact(value, { ...entryBase, kind: isOneOf(value.kind), text: (text) => typeof text === "string" });
    case "TOOL_CALL":
      return exact(value, {
        ...entryBase, kind: isOneOf("TOOL_CALL"), invocationId: isNonEmptyString, toolName: isNonEmptyString,
        arguments: (args) => args === null || isRecord(args), error: isNullableString,
        outcome: (outcome) => outcome === "RUNNING" || isToolOutcome(outcome),
      });
    case "TURN_FAILURE":
      return exact(value, { ...entryBase, kind: isOneOf("TURN_FAILURE"), message: (message) => typeof message === "string" });
    default:
      return false;
  }
};

const isPage = (value: unknown): value is ApplicationAgentConversationPage => exact(value, {
  address: isApplicationAgentTargetAddress,
  entries: (entries) => Array.isArray(entries) && entries.every(isEntry),
  earlier: isNullableString,
  working: (working) => typeof working === "boolean",
  ended: (ended) => typeof ended === "boolean",
});

const BINDING_STATUSES = ["ATTACHED", "TERMINATING", "TERMINATED", "FAILED", "ORPHANED"];

/** `<page base>/agent-conversations/<bindingId>[/<action>]?member=…&before=…`. */
export const conversationUrl = (
  pageBaseUrl: string,
  address: ApplicationAgentTargetAddress,
  action: "reopen" | "interrupt" | null,
  before: string | null = null,
): string => {
  const query = new URLSearchParams();
  if (address.memberAddress) query.set("member", address.memberAddress);
  if (before) query.set("before", before);
  const search = query.toString();
  return `${pageBaseUrl}/agent-conversations/${encodeURIComponent(address.bindingId)}${action ? `/${action}` : ""}${search ? `?${search}` : ""}`;
};

const request = async (fetchImpl: ConversationFetch, url: string, method: "GET" | "POST"): Promise<unknown> => {
  let response: ConversationFetchResponse;
  try {
    response = await fetchImpl(url, { method });
  } catch {
    throw unavailable();
  }
  const body = await response.json().catch(() => null);
  if (response.status === 200) return body;
  if (response.status === 409 && isRecord(body) && typeof body.code === "string" && typeof body.message === "string") {
    if (isApplicationAgentTargetErrorCode(body.code)) throw new ApplicationAgentTargetError(body.code, body.message);
    throw new ApplicationAgentConversationError(body.code, body.message);
  }
  if (isRecord(body) && typeof body.message === "string") throw new ApplicationAgentConversationError(null, body.message);
  throw unavailable();
};

/**
 * The page's agent conversation over its host's page routes (autobyteus-789 contract B and C): a history page, reopen
 * and interrupt. Refusals throw `ApplicationAgentTargetError` (`RUN_NOT_RESTORED` with the node's reason,
 * `TARGET_NOT_AVAILABLE`, …) or `ApplicationAgentConversationError` (`HISTORY_PAGE_EXPIRED`, an answer not in the contract).
 */
export const createApplicationAgentConversationClient = (fetchImpl: ConversationFetch, pageBaseUrl: string) => ({
  read: async (
    address: ApplicationAgentTargetAddress,
    options: ApplicationAgentConversationReadOptions = {},
  ): Promise<ApplicationAgentConversationPage> => {
    const body = await request(fetchImpl, conversationUrl(pageBaseUrl, address, null, options.before ?? null), "GET");
    if (!isPage(body)) throw unavailable();
    return body;
  },
  reopen: async (address: ApplicationAgentTargetAddress): Promise<{ status: ApplicationAgentBindingStatus }> => {
    const body = await request(fetchImpl, conversationUrl(pageBaseUrl, address, "reopen"), "POST");
    if (!isRecord(body) || !isOneOf(...BINDING_STATUSES)(body.status)) throw unavailable();
    return { status: body.status as ApplicationAgentBindingStatus };
  },
  interrupt: async (address: ApplicationAgentTargetAddress): Promise<void> => {
    await request(fetchImpl, conversationUrl(pageBaseUrl, address, "interrupt"), "POST");
  },
});

export type ApplicationAgentConversationClient = ReturnType<typeof createApplicationAgentConversationClient>;
