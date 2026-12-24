import { describe, expect, it } from "vitest";
import {
  interpretGrokQueueChanged, interpretGrokSessionUpdate, interpretGrokTurnCompleted,
} from "../../../../../src/agent-execution/backends/grok/grok-build-prompt-signals.js";

const uuid = "00000000-0000-4000-8000-0123456789ab";
const note = (promptId: string, text: string) => interpretGrokSessionUpdate({
  sessionId: "s", _meta: { promptId }, update: { sessionUpdate: "user_message_chunk", content: { type: "text", text } },
});

describe("Grok prompt identity and notes (AC-022)", () => {
  it.each(["remote-turn-", "task-completed-", "task-completed-call_x#", "task-completed-task#",
    "notifications-goal-", "notifications-", "subagent-completed-", "new-kind-"])(
    "identifies %s by the trailing UUID only", (prefix) => {
      const name = prefix + uuid;
      expect(interpretGrokQueueChanged({ runningPromptId: name })).toMatchObject({ promptId: uuid, startedByAgent: true });
      expect(interpretGrokTurnCompleted({ sessionUpdate: "turn_completed", prompt_id: name, stop_reason: "end_turn" })).toMatchObject({ promptId: uuid });
      expect(note(name, "Hello")).toMatchObject([{ kind: "prompt_notice", promptId: uuid, notice: { content: "Hello" } }]);
    });

  it("ignores another update even if it carries an id and reason", () => {
    expect(interpretGrokTurnCompleted({ sessionUpdate: "response_completed", prompt_id: uuid, stop_reason: "end_turn" })).toBeNull();
  });

  it("keeps a non-UUID name, including a UUID not at the end", () => {
    const name = uuid + "-other";
    expect(interpretGrokQueueChanged({ runningPromptId: name })).toMatchObject({ promptId: name, startedByAgent: true });
    expect(interpretGrokTurnCompleted({ sessionUpdate: "turn_completed", prompt_id: name, stop_reason: "cancelled" })).toMatchObject({ promptId: name });
  });

  it("never echoes a client message, missing identity, non-text or agent output as a system note", () => {
    expect(interpretGrokQueueChanged({ runningPromptId: uuid, runningText: "mine" }))
      .toMatchObject({ promptId: uuid, startedByAgent: false, notice: null });
    expect(note(uuid, "mine")).toEqual([]);
    expect(note("", "unknown")).toEqual([]);
    expect(interpretGrokSessionUpdate({ sessionId: "s", _meta: { promptId: "own" },
      update: { sessionUpdate: "user_message_chunk", content: { type: "image", data: "", mimeType: "image/png" } } })).toEqual([]);
    expect(interpretGrokSessionUpdate({ sessionId: "s", _meta: { promptId: "own" },
      update: { sessionUpdate: "agent_message_chunk", content: { type: "text", text: "answer" } } })).toEqual([]);
  });

  it("marks only an end that kept the name remote-turn- as possibly a resent message (autobyteus-925)", () => {
    const end = (prompt_id: string) => interpretGrokTurnCompleted({ sessionUpdate: "turn_completed", prompt_id, stop_reason: "end_turn" });
    expect(end("remote-turn-" + uuid)).toMatchObject({ mayBeResentMessage: true });
    for (const name of [uuid, "task-completed-call_x#" + uuid, "notifications-goal-" + uuid]) {
      expect(end(name), name).toMatchObject({ mayBeResentMessage: false });
    }
  });

  it("takes no note from the text of a remote-turn- announcement: it can be the user's own message (autobyteus-925)", () => {
    expect(interpretGrokQueueChanged({ runningPromptId: "remote-turn-" + uuid, runningText: "Missed 2" }))
      .toMatchObject({ promptId: uuid, startedByAgent: true, notice: null });
  });

  it.each([
    ["  ordinary  ", "ordinary"],
    ["<system-reminder>\nDone\n</system-reminder>", "Done"],
    ['<system_notification source="goal">before<objective>\nline one\nline two\n</objective>after</system_notification>',
      "Continuing the goal: line one\nline two"],
    ["<system_notification>ignore<task>\nkind: shell\ntitle: loop tick\ndetail: hidden\n</task></system_notification>\n<user_query>ignore</user_query>",
      "Background task: loop tick"],
  ])("extracts only the reason for waking: %s", (input, content) => {
    expect(note("own", input)).toMatchObject([{ notice: { content, senderId: "system.grok_provider_turn" } }]);
  });
});

describe("Grok prompt failure details", () => {
  it.each([
    [{ error: { code: -1, message: "bad", data: "more" } }, "bad: more"],
    [{ error: {}, agent_result: "agent reason" }, "agent reason"],
    [{ error: null, agent_result: " " }, "Grok gave no reason."],
  ])("uses the most specific available reason for %j", (detail, failure) => {
    expect(interpretGrokTurnCompleted({
      sessionUpdate: "turn_completed", prompt_id: "agent", stop_reason: "error", ...detail,
    })).toMatchObject({ failure });
  });
});
