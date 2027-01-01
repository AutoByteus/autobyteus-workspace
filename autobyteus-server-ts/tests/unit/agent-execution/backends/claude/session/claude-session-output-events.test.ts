import { describe, expect, it } from "vitest";
import {
  buildClaudeTurnTerminalErrorEvent,
  isClaudeNoCredential,
  resolveClaudeTurnTerminalError,
  resolveClaudeResultRemainder,
} from "../../../../../../src/agent-execution/backends/claude/session/claude-session-output-events.js";
import {
  CLAUDE_NO_CREDENTIAL_FRAMES,
  CLAUDE_NORMAL_REPLY_MENTIONING_LOGIN_FRAMES,
  CLAUDE_NOT_LOGGED_IN_FRAMES,
  claudeResultFrame,
} from "../../../../../fixtures/claude-result-frames/claude-auth-marker-result-frames.js";

const resolve = (payload: Record<string, unknown>) => resolveClaudeTurnTerminalError({
  type: "result", is_error: true, ...payload,
});

describe("Claude terminal error text", () => {
  it("uses the SDK errors list in source order, ignoring unusable entries and private response fields", () => {
    expect(resolve({
      errors: [" Rate limit reached. ", null, 42, { message: "private" }, "", "  ", "Try again later."],
      response: "PRIVATE_RESPONSE_MARKER",
    })).toEqual({ code: "CLAUDE_RUNTIME_RESULT_ERROR", message: "Rate limit reached.\nTry again later." });
  });

  it.each([
    [{ result: "result", message: "message", error_message: "error_message", error: "error" }, "result"],
    [{ result: " ", message: "message", error_message: "error_message", error: "error" }, "message"],
    [{ message: 42, error_message: "error_message", error: "error" }, "error_message"],
    [{ error_message: {}, error: "error" }, "error"],
  ])("preserves scalar precedence (%j)", (payload, message) => {
    expect(resolve({ ...payload, errors: ["list cause"] })?.message).toBe(message);
  });

  it.each([undefined, null, [], [null, 42, {}, "", "  "], "not a list"].map((errors) => [errors]))(
    "falls back without stringifying unusable errors %j", (errors) => {
      expect(resolve({ errors })).toEqual({
        code: "CLAUDE_RUNTIME_RESULT_ERROR", message: "Claude runtime returned an error result.",
      });
    },
  );

  it.each([
    { errors: ["Workspace service unavailable. token=PRIVATE_TOKEN", "Authorization: Bearer PRIVATE_AUTH"] },
    { result: "Workspace service unavailable. token=PRIVATE_TOKEN\nAuthorization: Bearer PRIVATE_AUTH" },
  ])("reuses credential redaction for the selected terminal message %j", (payload) => {
    expect(resolve(payload)?.message).toBe("Workspace service unavailable. token=<redacted>\nAuthorization: Bearer <redacted>");
  });

  const NOT_SIGNED_IN = {
    code: "RUNTIME_NOT_SIGNED_IN",
    message: "Claude Agent SDK isn't signed in on the node this agent runs on. Sign in to Claude Agent SDK in Settings → Agent Runtimes for that node.",
    details: "Not logged in · Please run /login",
  };

  it("recognises not signed in with SDK errors[]", () => {
    expect(resolve({ errors: ["Not logged in · Please run /login"] })).toEqual(NOT_SIGNED_IN);
  });

  it.each([
    ["Claude Code 2.1.335 (api_error no_credential, SD-B2)", CLAUDE_NO_CREDENTIAL_FRAMES],
    ["SDK 0.3.280 / Claude Code 2.1.280 (no api_error field)", CLAUDE_NOT_LOGGED_IN_FRAMES],
  ])("classifies the real not-logged-in result of %s as not signed in, with Claude's text as details (autobyteus-22 AC-B2)", (_label, frames) => {
    expect(resolveClaudeTurnTerminalError(claudeResultFrame(frames))).toEqual(NOT_SIGNED_IN);
    const synthetic = frames.find((frame) => frame.type === "assistant");
    expect(isClaudeNoCredential(synthetic)).toBe(true);
    expect(isClaudeNoCredential(claudeResultFrame(frames))).toBe(true);
  });

  it("keeps other authentication failures, such as an invalid API key, with their own code and text (AC-B2)", () => {
    expect(resolve({ result: "Invalid API key · Please run /login", error: "authentication_failed" })).toEqual({
      code: "CLAUDE_RUNTIME_AUTHENTICATION_FAILED", message: "Invalid API key · Please run /login",
    });
    expect(isClaudeNoCredential({ type: "assistant", is_api_error_message: true, error: "authentication_failed",
      message: { content: [{ type: "text", text: "Invalid API key · Please run /login" }] } })).toBe(false);
  });

  it("never reads a reply that only mentions the words as no credential", () => {
    for (const frame of CLAUDE_NORMAL_REPLY_MENTIONING_LOGIN_FRAMES) expect(isClaudeNoCredential(frame)).toBe(false);
    expect(isClaudeNoCredential({ type: "assistant", message: { content: [{ type: "text", text: "Not logged in" }] } })).toBe(false);
    expect(isClaudeNoCredential({ type: "assistant", api_error: "no_credential", message: { content: [] } })).toBe(false);
  });

  it("builds the run's terminal error: not signed in keeps its code, text and details; other failures are CLAUDE_RUNTIME_TURN_FAILED", () => {
    expect(buildClaudeTurnTerminalErrorEvent("turn-1", NOT_SIGNED_IN).params).toEqual({
      ...NOT_SIGNED_IN, error_scope: "turn", error_effect: "terminal", turn_id: "turn-1",
    });
    expect(buildClaudeTurnTerminalErrorEvent("turn-2", { code: "CLAUDE_RUNTIME_RESULT_ERROR", message: "Overloaded." }).params).toEqual({
      code: "CLAUDE_RUNTIME_TURN_FAILED", message: "CLAUDE_RUNTIME_RESULT_ERROR: Overloaded.",
      error_scope: "turn", error_effect: "terminal", turn_id: "turn-2",
    });
  });

  it("never treats a successful reply as an error because its text mentions auth markers (AC-001)", () => {
    expect(resolveClaudeTurnTerminalError(claudeResultFrame(CLAUDE_NORMAL_REPLY_MENTIONING_LOGIN_FRAMES))).toBeNull();
    for (const reply of ["authentication_failed", "You are Not Logged In.", "Please run /login first."]) {
      expect(resolveClaudeTurnTerminalError({ type: "result", subtype: "success", is_error: false, result: reply })).toBeNull();
      expect(resolveClaudeTurnTerminalError({ type: "result", subtype: "success", result: reply })).toBeNull();
    }
  });

  it("uses the auth code only for SDK-reported errors whose code or text carries a marker", () => {
    expect(resolveClaudeTurnTerminalError({ type: "result", error: "authentication_failed" })?.code)
      .toBe("CLAUDE_RUNTIME_AUTHENTICATION_FAILED");
    expect(resolve({ result: "Overloaded." })?.code).toBe("CLAUDE_RUNTIME_RESULT_ERROR");
  });

  it("does not classify unrelated events or a successful result as errors just for an errors field", () => {
    expect(resolveClaudeTurnTerminalError({ type: "assistant", is_error: true, errors: ["unavailable"] })).toBeNull();
    expect(resolveClaudeTurnTerminalError({ type: "result", is_error: false, errors: ["unavailable"] })).toBeNull();
  });

  it("does not truncate ordinary messages", () => {
    const message = `Unfamiliar cause. ${"Provider explanation. ".repeat(160)}`;
    expect(resolve({ errors: [message] })?.message).toBe(message.trim());
  });
});

describe("Claude result text a turn has not shown yet", () => {
  const remainder = (resultText: string, assistantOutput: string, hasObservedStreamingDelta: boolean) =>
    resolveClaudeResultRemainder({ resultText, assistantOutput, hasObservedStreamingDelta });

  it("is the whole result when the turn showed nothing, and nothing after a full message", () => {
    expect(remainder("Done.", "", false)).toBe("Done.");
    expect(remainder("Done.", "Done.", false)).toBeNull();
  });

  it("is the rest of a streamed reply, and nothing when it is complete or differs", () => {
    expect(remainder("Hello there", "Hello", true)).toBe(" there");
    expect(remainder("Hello", "Hello", true)).toBeNull();
    expect(remainder("Hello", "Hello there", true)).toBeNull();
    expect(remainder("Other", "Hello", true)).toBeNull();
  });
});
