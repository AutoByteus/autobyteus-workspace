import type { AgentRunEvent } from "./agent-run-event.js";

const asTurnId = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
};

export const resolveAgentRunEventTurnId = (
  event: Pick<AgentRunEvent, "payload">,
): string | null =>
  asTurnId(event.payload.turnId) ?? asTurnId(event.payload.turn_id);

/**
 * Who started a turn (autobyteus-695), carried by every `TURN_STARTED` as `origin`: `"input"`, the turn was opened for
 * a message the platform sent; `"provider"`, the runtime started it on its own (e.g. Claude after a background task or
 * a Monitor event, Grok Build after a background command). A provider turn is never a message's turn.
 */
export type AgentRunTurnStartOrigin = "input" | "provider";

/** The `origin` of a `TURN_STARTED`. Every producer sets it, so a missing or unknown value is a producer bug. */
export const resolveAgentRunTurnStartOrigin = (
  event: Pick<AgentRunEvent, "eventType" | "payload">,
): AgentRunTurnStartOrigin => {
  const origin = event.payload.origin;
  if (origin === "input" || origin === "provider") return origin;
  throw new Error(`${event.eventType} has no valid turn origin (origin: ${JSON.stringify(origin ?? null)}).`);
};
