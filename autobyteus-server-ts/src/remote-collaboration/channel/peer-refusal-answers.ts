import type { NeedsLaunchEntry } from "../../agent-collaboration/execution/remote/remote-run-channel.js";
import type { PeerRefusalRouting } from "../domain/remote-refusals.js";
import type { RemoteRefusalTarget } from "../domain/remote-requests.js";

/**
 * What a peer's refusal answer carries besides its code and text, read by `PeerClient` for every refused request:
 * the refused target, its Model Routing state (autobyteus-32) and the agents a start needs a launch for (autobyteus-771).
 */
type RefusedAnswer = Readonly<{ [field: string]: unknown }>;

const nonEmpty = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const isObject = (item: unknown): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item);
const isKind = (value: unknown): value is "agent" | "agent_team" => value === "agent" || value === "agent_team";

/** The refused target, when the peer named a valid one (`{kind, name}`); anything else is left out. */
export const refusalTargetOf = (value: unknown): RemoteRefusalTarget | undefined => {
  const target = value as { kind?: unknown; name?: unknown } | null;
  return target && typeof target === "object" && isKind(target.kind) && nonEmpty(target.name)
    ? Object.freeze({ kind: target.kind, name: target.name }) : undefined;
};

/** The peer's Model Routing state and failed agent on a refusal (autobyteus-32), read leniently: a malformed one is left out. */
export const refusalRoutingOf = (answer: RefusedAnswer): PeerRefusalRouting => {
  const state = answer.modelRouting as { state?: unknown; reason?: unknown } | undefined;
  const modelRouting = state?.state === "off" ? { state: "off" as const }
    : state?.state === "not_active" && nonEmpty(state.reason) ? { state: "not_active" as const, reason: state.reason } : undefined;
  return { ...(modelRouting ? { modelRouting } : {}), ...(nonEmpty(answer.agentName) ? { agentName: answer.agentName } : {}) };
};

/**
 * autobyteus-771: the agents a refused start needs a launch for, read strictly: a malformed list is left out (the refusal
 * stays a plain one), so a card never shows half an answer.
 */
export const needsLaunchOf = (value: unknown): readonly NeedsLaunchEntry[] | null => {
  if (!Array.isArray(value) || !value.length) return null;
  const suggestionOf = (item: unknown): NeedsLaunchEntry["suggestion"] | undefined => {
    if (item === null) return null;
    if (!isObject(item) || !nonEmpty(item.runtimeKind) || !nonEmpty(item.llmModelIdentifier)) return undefined;
    if (item.llmConfig !== null && !isObject(item.llmConfig)) return undefined;
    if (!["model_router", "agent_history", "node_fallback"].includes(item.proposedBy as string)) return undefined;
    if (item.reason !== null && typeof item.reason !== "string") return undefined;
    return Object.freeze({ runtimeKind: item.runtimeKind, llmModelIdentifier: item.llmModelIdentifier, llmConfig: (item.llmConfig as Record<string, unknown> | null),
      proposedBy: item.proposedBy as "model_router" | "agent_history" | "node_fallback", reason: item.reason as string | null });
  };
  const entries = value.map((item) => {
    if (!isObject(item) || !nonEmpty(item.address) || !nonEmpty(item.name) || typeof item.detail !== "string") return null;
    if (!["no_usable_default", "router_failed", "auto_approve_off"].includes(item.why as string)) return null;
    const suggestion = suggestionOf(item.suggestion);
    if (suggestion === undefined) return null;
    return Object.freeze({ address: item.address, name: item.name, why: item.why as NeedsLaunchEntry["why"], detail: item.detail, suggestion });
  });
  return entries.some((entry) => entry === null) ? null : Object.freeze(entries as NeedsLaunchEntry[]);
};
