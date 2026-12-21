import { redactProviderSecrets } from "autobyteus-ts";
import {
  asObject,
  asString,
  type ClaudeSessionEvent,
} from "../claude-runtime-shared.js";
import { ClaudeSessionEventName } from "../events/claude-session-event-name.js";
import { RUNTIME_NOT_SIGNED_IN, runtimeNotSignedInText } from "../../../domain/runtime-not-signed-in-error.js";
import { RuntimeKind } from "../../../../runtime-management/runtime-kind-enum.js";
import type { ClaudeTurnFailure } from "./claude-turn-tracker.js";

export const resolveClaudeIncrementalDelta = (options: {
  normalizedDelta: string;
  source: "stream_delta" | "assistant_message" | "result" | "unknown";
  assistantOutput: string;
  hasObservedStreamingDelta: boolean;
}): string | null => {
  const {
    normalizedDelta,
    source,
    assistantOutput,
    hasObservedStreamingDelta,
  } = options;

  if (source === "stream_delta") {
    return normalizedDelta;
  }

  if (source === "result" && assistantOutput.length > 0 && !hasObservedStreamingDelta) {
    return null;
  }

  if (!hasObservedStreamingDelta || (source !== "assistant_message" && source !== "result")) {
    return normalizedDelta;
  }

  if (normalizedDelta.startsWith(assistantOutput)) {
    const suffix = normalizedDelta.slice(assistantOutput.length);
    return suffix.length > 0 ? suffix : null;
  }

  if (assistantOutput.startsWith(normalizedDelta)) {
    return null;
  }

  return null;
};

export const isClaudeTurnTerminalChunk = (chunk: unknown): boolean => {
  const payload =
    chunk && typeof chunk === "object" && !Array.isArray(chunk)
      ? (chunk as Record<string, unknown>)
      : null;
  return asString(payload?.type)?.toLowerCase() === "result";
};

/** "please run /login" alone is not an authentication marker of its own: Claude says it after "Invalid API key" too. */
const AUTHENTICATION_FAILURE_MARKERS = ["authentication_failed", "please run /login"] as const;
const NOT_SIGNED_IN_MARKER = "not logged in";

const resolveResultErrorText = (payload: Record<string, unknown>): string | null => {
  const scalarText = asString(payload.result) ??
    asString(payload.message) ??
    asString(payload.error_message) ??
    asString(payload.error);
  if (scalarText) return scalarText;
  return Array.isArray(payload.errors)
    ? payload.errors.map(asString).filter((value): value is string => value !== null).join("\n") || null
    : null;
};

const assistantMessageText = (payload: Record<string, unknown>): string | null => {
  const content = asObject(payload.message)?.content;
  return Array.isArray(content)
    ? content.map((block) => asString(asObject(block)?.text)).filter((text): text is string => text !== null).join("\n") || null
    : null;
};

/**
 * Claude's own answer that it has no credential (SD-B2), on its synthetic assistant message (`is_api_error_message`) or
 * on its result (`is_error`): `api_error: "no_credential"` (Claude Code 2.1.335), or, from CLIs that do not send that
 * field (2.1.280), the "Not logged in" wording. The one predicate for the result's classification and for not
 * projecting the synthetic message as a reply. A reply that only mentions the words is not an error and never matches.
 */
export const isClaudeNoCredential = (chunkOrResult: unknown): boolean => {
  const payload = asObject(chunkOrResult);
  if (!payload) return false;
  const isResult = isClaudeTurnTerminalChunk(payload);
  if (isResult ? payload.is_error !== true && !asString(payload.error) : payload.is_api_error_message !== true) return false;
  if (payload.api_error === "no_credential") return true;
  const text = isResult ? resolveResultErrorText(payload) : assistantMessageText(payload);
  return text?.toLowerCase().includes(NOT_SIGNED_IN_MARKER) ?? false;
};

export const resolveClaudeTurnTerminalError = (
  chunk: unknown,
): ClaudeTurnFailure | null => {
  if (!isClaudeTurnTerminalChunk(chunk)) {
    return null;
  }
  const payload = asObject(chunk);
  if (!payload) {
    return null;
  }
  // Only SDK fields decide failure: on a successful result, `result` is the agent's own reply.
  const errorCode = asString(payload.error) ?? asString(payload.code);
  if (payload.is_error !== true && !errorCode) {
    return null;
  }
  const errorText = resolveResultErrorText(payload);
  const searchable = [errorCode, errorText]
    .filter((value): value is string => Boolean(value))
    .join("\n")
    .toLowerCase();
  const runtimeText = redactProviderSecrets(errorText ?? errorCode ?? "Claude runtime returned an error result.");
  if (isClaudeNoCredential(payload)) {
    return { code: RUNTIME_NOT_SIGNED_IN, message: runtimeNotSignedInText(RuntimeKind.CLAUDE_AGENT_SDK, null), details: runtimeText };
  }
  return {
    code: AUTHENTICATION_FAILURE_MARKERS.some((marker) => searchable.includes(marker))
      ? "CLAUDE_RUNTIME_AUTHENTICATION_FAILED"
      : "CLAUDE_RUNTIME_RESULT_ERROR",
    message: runtimeText,
  };
};

/**
 * The run's terminal error for a failed turn: a not-signed-in failure keeps its code, its text and Claude's own text as
 * details; any other failure is `CLAUDE_RUNTIME_TURN_FAILED` with "<code>: <message>".
 */
export const buildClaudeTurnTerminalErrorEvent = (
  turnId: string,
  failure: ClaudeTurnFailure,
): ClaudeSessionEvent => ({
  method: ClaudeSessionEventName.ERROR,
  params: {
    ...(failure.code === RUNTIME_NOT_SIGNED_IN
      ? { code: failure.code, message: failure.message, ...(failure.details ? { details: failure.details } : {}) }
      : { code: "CLAUDE_RUNTIME_TURN_FAILED", message: `${failure.code}: ${failure.message}` }),
    error_scope: "turn",
    error_effect: "terminal",
    turn_id: turnId,
  },
});
