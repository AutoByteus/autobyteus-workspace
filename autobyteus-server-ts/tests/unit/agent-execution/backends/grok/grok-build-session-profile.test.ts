import { describe, expect, it } from "vitest";
import { grokBuildSessionProfile } from "../../../../../src/agent-execution/backends/grok/grok-build-session-profile.js";
import { GROK_PROVIDER_TURN_NOTICE_SENDER_ID } from "../../../../../src/agent-execution/domain/system-task-notification-senders.js";
import { readFixture } from "../acp/acp-fake-agent-harness.js";

const context = {
  sessionId: "s-1", turnId: "t-1", hasCallUsage: false, callOrdinal: 3, model: "grok-4.7",
  callsAfterAnswer: { count: 0, lastUnfinished: false },
};

describe("grokBuildSessionProfile", () => {
  it("injects the composed prompt as rules and mirrors auto-execute as yoloMode, nothing else", () => {
    expect(grokBuildSessionProfile.sessionMeta({ composedPrompt: "You are X", autoExecuteTools: true }))
      .toEqual({ rules: "You are X", yoloMode: true });
  });

  it("always attaches Agent Tools MCP over HTTP, even with an empty list, and requires its readiness", () => {
    const descriptor = { name: "autobyteus_agent_tools" as const, transport: "streamable_http" as const, serverUrl: "http://h/mcp", enabledTools: [] };
    expect(grokBuildSessionProfile.mcpServers(descriptor)).toEqual([{ type: "http", name: "autobyteus_agent_tools", url: "http://h/mcp", headers: [] }]);
    expect(grokBuildSessionProfile.toolListReadTimeoutMs).toBe(15_000);
  });

  it("turns response_completed into one per-call usage payload, reports its prompt's signals, and ignores turn totals and bookkeeping", () => {
    const all = readFixture("prompt").filter((row) => row.dir === "in" && typeof row.msg.method === "string" && row.msg.method.startsWith("_x.ai/"))
      .flatMap((row) => grokBuildSessionProfile.interpretExtNotification(row.msg.method, row.msg.params, { ...context, hasCallUsage: true }));
    // The client prompt's own signals (autobyteus-517): the session takes them as the input prompt's id and its end.
    expect(all.map((effect) => effect.kind)).toEqual(["prompt_running", "usage", "usage", "prompt_completed"]);
    expect(all[0]).toMatchObject({ kind: "prompt_running", startedByAgent: false, promptId: "17b384a6-9ff9-4855-adb3-6071c8ae08d1" });
    expect(all[3]).toEqual({ kind: "prompt_completed", promptId: "17b384a6-9ff9-4855-adb3-6071c8ae08d1", stopReason: "end_turn", failure: null,
      mayBeResentMessage: false });
    const effects = all.filter((effect) => effect.kind === "usage");
    expect(effects[0]).toEqual({ kind: "usage", payload: expect.objectContaining({
      idempotency_key: "grok_build:s-1:t-1:3", call_sequence: 3, usage_scope: "per_call", input_token_semantic: "base_excludes_cache",
      reported_input_tokens: 15788, cache_read_input_tokens: 1152, cache_creation_input_tokens: 0,
      reported_output_tokens: 108, reasoning_output_tokens: 84, reported_total_tokens: 15788 + 1152 + 108,
      cache_state: "positive", model_provider: "GROK", model_identifier: "grok-4.7", runtime_kind: "grok_build",
    }) });
  });

  it("sets the chosen model first, then its valid effort or the same default the catalog shows", () => {
    const opened = { models: { availableModels: [
      { modelId: "plain" },
      { modelId: "next", _meta: { supportsReasoningEffort: true, reasoningEfforts: [
        { value: "low" }, { value: "high", default: true },
      ] } },
      { modelId: "first", _meta: { supportsReasoningEffort: true, reasoningEfforts: [{ id: "low" }] } },
    ] } };
    const choose = (model: string, reasoningEffort: string | null) =>
      grokBuildSessionProfile.configSelection({ model, reasoningEffort }, opened);
    const model = { configId: "model", value: "next" };
    expect(choose("next", "low")).toEqual([model, { configId: "reasoning_effort", value: "low" }]);
    for (const effort of [null, "medium"]) {
      expect(choose("next", effort)).toEqual([model, { configId: "reasoning_effort", value: "high" }]);
    }
    expect(choose("first", null)[1]?.value).toBe("low");
    for (const value of ["plain", "missing"]) expect(choose(value, "low")).toEqual([{ configId: "model", value }]);
  });

  it("ignores zero responses and uses a positive turn total only without per-call reporting", () => {
    const read = (update: Record<string, unknown>, hasCallUsage = false) =>
      grokBuildSessionProfile.interpretExtNotification("_x.ai/session_notification", { update }, { ...context, hasCallUsage });
    const usage = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
    expect(read({ sessionUpdate: "response_completed", usage })).toEqual([]);
    expect(read({ sessionUpdate: "response_completed", usage: { ...usage, cache_read_input_tokens: 4 } })).toHaveLength(1);
    const end = { sessionUpdate: "turn_completed", prompt_id: "p", stop_reason: "end_turn", usage: {
      inputTokens: 200, outputTokens: 40, totalTokens: 240, cachedReadTokens: 80, cacheCreationTokens: 0, reasoningTokens: 12,
    } };
    expect(read(end)).toMatchObject([{ kind: "usage", payload: {
      idempotency_key: "grok_build:s-1:t-1:turn:p", reports_model_call: false, call_sequence: null,
      reported_input_tokens: 200, cache_read_input_tokens: 80, reported_output_tokens: 40, reported_total_tokens: 240,
      reasoning_output_tokens: 12, input_token_semantic: "gross_includes_cache", latest_prompt_tokens: null,
    } }, { kind: "prompt_completed" }]);
    expect(read(end, true)).toMatchObject([{ kind: "prompt_completed" }]);
    expect(read({ ...end, usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 } })).toHaveLength(1);
  });

  describe("prompt signals (autobyteus-517, probe frames)", () => {
    const reminder = "<system-reminder>\nBackground task \"f60f\" completed (exit code: 0).\nUse get_command_or_subagent_output(\"f60f\") to see the full output.\n</system-reminder>";

    it("reads a running prompt Grok queued itself, with its reminder text without the wrapper as the notice", () => {
      expect(grokBuildSessionProfile.interpretExtNotification("_x.ai/queue/changed", { sessionId: "s-1", entries: [],
        runningPromptId: "task-completed-f60f", runningText: reminder, runningKind: "prompt" }, context)).toEqual([{
        kind: "prompt_running", startedByAgent: true, promptId: "task-completed-f60f", notice: {
          content: "Background task \"f60f\" completed (exit code: 0).\nUse get_command_or_subagent_output(\"f60f\") to see the full output.",
          senderId: GROK_PROVIDER_TURN_NOTICE_SENDER_ID,
        },
      }]);
    });

    it("keeps text without a wrapper as it is, and gives no notice without text", () => {
      expect(grokBuildSessionProfile.interpretExtNotification("_x.ai/queue/changed",
        { sessionId: "s-1", runningPromptId: "p-1", runningText: "  Run the suite.  " }, context))
        .toEqual([{ kind: "prompt_running", startedByAgent: true, promptId: "p-1", notice: { content: "Run the suite.", senderId: GROK_PROVIDER_TURN_NOTICE_SENDER_ID } }]);
      expect(grokBuildSessionProfile.interpretExtNotification("_x.ai/queue/changed",
        { sessionId: "s-1", runningPromptId: "p-2", runningText: "<system-reminder>\n</system-reminder>" }, context))
        .toEqual([{ kind: "prompt_running", startedByAgent: true, promptId: "p-2", notice: null }]);
    });

    it("reports nothing for a queue without a running prompt", () => {
      expect(grokBuildSessionProfile.interpretExtNotification("_x.ai/queue/changed", { sessionId: "s-1", entries: [] }, context)).toEqual([]);
      expect(grokBuildSessionProfile.interpretExtNotification("_x.ai/queue/changed",
        { sessionId: "s-1", entries: [{ id: "x", kind: "prompt", text: "queued" }] }, context)).toEqual([]);
    });

    it("reads turn_completed as the prompt's end, cancelled included, and ignores one without prompt id or stop reason", () => {
      const completed = (update: Record<string, unknown>) => grokBuildSessionProfile.interpretExtNotification("_x.ai/session_notification",
        { sessionId: "s-1", update: { sessionUpdate: "turn_completed", ...update } }, context);
      expect(completed({ prompt_id: "task-completed-f60f", stop_reason: "cancelled" })).toEqual([
        { kind: "prompt_completed", promptId: "task-completed-f60f", stopReason: "cancelled", failure: null, mayBeResentMessage: false },
      ]);
      expect(completed({ stop_reason: "end_turn" })).toEqual([]);
      expect(completed({ prompt_id: "p-1" })).toEqual([]);
    });
  });

  it("ignores unknown or malformed extension traffic (QR-005)", () => {
    expect(grokBuildSessionProfile.interpretExtNotification("_x.ai/brand_new", { anything: 1 }, context)).toEqual([]);
    expect(grokBuildSessionProfile.interpretExtNotification("_x.ai/session_notification",
      { update: { sessionUpdate: "response_completed", usage: { input_tokens: "x" } } }, context)).toEqual([]);
    expect(grokBuildSessionProfile.interpretExtNotification("_x.ai/session_notification",
      { update: { sessionUpdate: "response_completed", usage: { input_tokens: 1, output_tokens: 1 } } }, { ...context, turnId: null })).toEqual([]);
  });
});
