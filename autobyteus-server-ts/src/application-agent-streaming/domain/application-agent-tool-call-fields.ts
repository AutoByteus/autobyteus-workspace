import { APPLICATION_AGENT_EVENT_TEXT_LIMIT } from "./application-agent-streaming-models.js";

/**
 * A tool call's arguments as an application receives them, live (`TOOL_STARTED`) and in a conversation's history
 * (`TOOL_CALL`): the call's JSON object, or `null` when the call has none or its JSON is larger than the event text limit,
 * so one large call never makes a frame or a history page too large.
 */
export const toApplicationToolArguments = (value: unknown): Record<string, unknown> | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const json = JSON.stringify(value);
  return Buffer.byteLength(json, "utf8") > APPLICATION_AGENT_EVENT_TEXT_LIMIT ? null : JSON.parse(json) as Record<string, unknown>;
};

/**
 * A failed or denied tool call's error text as an application receives it (live `TOOL_FINISHED`, history `TOOL_CALL`):
 * `null` when there is none; text larger than the event text limit is cut to it.
 */
export const toApplicationToolError = (value: unknown): string | null => {
  if (typeof value !== "string" || !value.trim()) return null;
  if (Buffer.byteLength(value, "utf8") <= APPLICATION_AGENT_EVENT_TEXT_LIMIT) return value;
  return Buffer.from(value, "utf8").subarray(0, APPLICATION_AGENT_EVENT_TEXT_LIMIT).toString("utf8").replace(/�+$/u, "");
};
