import { describe, expect, it } from "vitest";
import {
  requireConversationModelSwitch, requireConversationTurnId,
} from "../../../src/application-orchestration/domain/application-conversation-change-validator.js";

// autobyteus-844: a switch or Continue request is an application's own input.

const FROM = { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a" };
const TO = { runtimeKind: "autobyteus", llmModelIdentifier: "qwen3" };

describe("application conversation change validator", () => {
  it("reads a switch, with absent settings and turn as null", () => {
    expect(requireConversationModelSwitch({ from: FROM, to: TO })).toEqual({ from: FROM, to: { ...TO, llmConfig: null }, turnId: null });
    expect(requireConversationModelSwitch({ from: FROM, to: { ...TO, llmConfig: { effort: "high" } }, turnId: "turn:v1:1:t1" }))
      .toEqual({ from: FROM, to: { ...TO, llmConfig: { effort: "high" } }, turnId: "turn:v1:1:t1" });
  });

  it.each([
    null,
    {},
    { from: FROM },
    { from: FROM, to: { runtimeKind: "typewriter", llmModelIdentifier: "m" } },
    { from: FROM, to: { ...TO, llmModelIdentifier: " " } },
    { from: FROM, to: { ...TO, llmConfig: "high" } },
    { from: FROM, to: TO, turnId: 3 },
  ])("refuses %j", (value) => {
    expect(() => requireConversationModelSwitch(value)).toThrow(expect.objectContaining({ code: "INVALID_TARGET" }));
  });

  it("requires a turn id for a Continue", () => {
    expect(requireConversationTurnId("turn:v1:1:t1")).toBe("turn:v1:1:t1");
    expect(() => requireConversationTurnId(undefined)).toThrow(expect.objectContaining({ code: "INVALID_TARGET" }));
  });
});
