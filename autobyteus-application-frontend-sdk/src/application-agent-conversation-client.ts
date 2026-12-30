import { SDK_FAILURE_MESSAGES, sdkFailure } from "./sdk-failure.js";
import {
  ApplicationAgentTargetError,
  isApplicationAgentTargetErrorCode,
  type ApplicationAgentBindingStatus,
  type ApplicationAgentConversationPage,
  type ApplicationAgentConversationPageV2,
  type ApplicationAgentModelSwitch,
  type ApplicationAgentSwitchResult,
  type ApplicationAgentContinueResult,
  type ApplicationAgentSwitchOptions,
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
export type ConversationFetch = (input: string, init?: { method: string; headers?: Record<string, string>; body?: string }) => Promise<ConversationFetchResponse>;

/** A page cursor that no longer names the stored history (rewritten or compacted since): read the newest page again. */
export const CONVERSATION_PAGE_EXPIRED = "HISTORY_PAGE_EXPIRED";

/** A conversation request the host refused or could not answer; `code` is the host's (`RUN_NOT_RESTORED`, …) or null. */
export class ApplicationAgentConversationError extends Error {
  constructor(readonly code: string | null, message: string) {
    super(message);
    this.name = "ApplicationAgentConversationError";
  }
}

const unavailable = (): ApplicationAgentConversationError => sdkFailure(
  new ApplicationAgentConversationError(null, SDK_FAILURE_MESSAGES.service_unavailable), "service_unavailable",
);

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

const modelRef = { runtimeKind: isNonEmptyString, llmModelIdentifier: isNonEmptyString };
const choice = { ...modelRef, llmConfig: (config: unknown) => config === null || isRecord(config) };
const names = { runtimeName: isNonEmptyString, modelName: isNonEmptyString };
const isBoolean: ValueValidator = (value) => typeof value === "boolean";

const isSwitchingEntry: ValueValidator = (entry) => {
  if (!isRecord(entry)) return false;
  if (entry.kind === "TURN_FAILURE") return exact(entry, {
    ...entryBase, kind: isOneOf("TURN_FAILURE"), message: (message) => typeof message === "string",
    failure: (facts) => exact(facts, {
      ...modelRef, runtimeName: isNonEmptyString, usageLimit: isBoolean, continuable: isBoolean,
      resetsAt: (at) => at === null || (typeof at === "string" && Number.isFinite(Date.parse(at))),
    }),
  });
  if (entry.kind === "NOTICE") return exact(entry, {
    ...entryBase, kind: isOneOf("NOTICE"), notice: isOneOf("MODEL_CHANGED", "CONTINUED"),
    text: (text) => typeof text === "string",
  });
  return isEntry(entry);
};

const isSwitchingPage = (value: unknown): value is ApplicationAgentConversationPageV2 => exact(value, {
  version: (version) => version === 2, address: isApplicationAgentTargetAddress,
  entries: (entries) => Array.isArray(entries) && entries.every(isSwitchingEntry),
  earlier: isNullableString, working: isBoolean, ended: isBoolean,
  model: (model) => model === null || exact(model, { ...choice, ...names }),
});

const isSetting = (setting: unknown) => isRecord(setting) && isNonEmptyString(setting.name) && isNonEmptyString(setting.type)
  && (setting.values === undefined || Array.isArray(setting.values))
  && (setting.minimum === undefined || typeof setting.minimum === "number")
  && (setting.maximum === undefined || typeof setting.maximum === "number")
  && (setting.description === undefined || typeof setting.description === "string");

const isOptions = (value: unknown): value is ApplicationAgentSwitchOptions => exact(value, {
  models: (rows) => Array.isArray(rows) && rows.every((row) => exact(row, {
    ...modelRef, ...names, providerName: isNonEmptyString,
    settings: (settings) => settings === null || (Array.isArray(settings) && settings.every(isSetting)),
  })),
  suggested: (model) => model === null || exact(model, choice),
});

const BINDING_STATUSES = ["ATTACHED", "TERMINATING", "TERMINATED", "FAILED", "ORPHANED"];

/** `<page base>/agent-conversations/<bindingId>[/<action>]?member=…&before=…`. */
export const conversationUrl = (
  pageBaseUrl: string,
  address: ApplicationAgentTargetAddress,
  action: "reopen" | "interrupt" | "switch-options" | "model" | "continue" | null,
  before: string | null = null,
): string => {
  const query = new URLSearchParams();
  if (address.memberAddress) query.set("member", address.memberAddress);
  if (before) query.set("before", before);
  if (!action) query.set("version", "2");
  const search = query.toString();
  return `${pageBaseUrl}/agent-conversations/${encodeURIComponent(address.bindingId)}${action ? `/${action}` : ""}${search ? `?${search}` : ""}`;
};

const request = async (fetchImpl: ConversationFetch, url: string, method: "GET" | "POST", payload?: object): Promise<unknown> => {
  let response: ConversationFetchResponse;
  try {
    response = await fetchImpl(url, payload
      ? { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
      : { method });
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
  ): Promise<ApplicationAgentConversationPage | ApplicationAgentConversationPageV2> => {
    const body = await request(fetchImpl, conversationUrl(pageBaseUrl, address, null, options.before ?? null), "GET");
    if (!isPage(body) && !isSwitchingPage(body)) throw unavailable();
    return body;
  },
  switchOptions: async (address: ApplicationAgentTargetAddress, turnId: string | null): Promise<ApplicationAgentSwitchOptions> => {
    const url = conversationUrl(pageBaseUrl, address, "switch-options");
    const suffix = turnId ? `${url.includes("?") ? "&" : "?"}turn=${encodeURIComponent(turnId)}` : "";
    const body = await request(fetchImpl, url + suffix, "GET");
    if (!isOptions(body)) throw unavailable();
    return body;
  },
  switchModel: async (address: ApplicationAgentTargetAddress, change: ApplicationAgentModelSwitch): Promise<ApplicationAgentSwitchResult> => {
    const body = await request(fetchImpl, conversationUrl(pageBaseUrl, address, "model"), "POST", change);
    if (!exact(body, {
      outcome: isOneOf("SWITCHED", "ALREADY_SWITCHED", "ALREADY_CONTINUED", "WORKING", "REFUSED"), reason: isNullableString,
    })) throw unavailable();
    return body as ApplicationAgentSwitchResult;
  },
  continueTurn: async (address: ApplicationAgentTargetAddress, turnId: string): Promise<ApplicationAgentContinueResult> => {
    const body = await request(fetchImpl, conversationUrl(pageBaseUrl, address, "continue"), "POST", { turnId });
    if (!exact(body, {
      outcome: isOneOf("ACCEPTED", "ALREADY_CONTINUED", "NOT_ACCEPTED", "NOT_CONTINUABLE"), reason: isNullableString,
    })) throw unavailable();
    return body as ApplicationAgentContinueResult;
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
