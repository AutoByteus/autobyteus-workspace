import { describe, expect, it } from "vitest";
import { historyFrames } from "../../../../src/services/agent-streaming/history-frames.js";
import { buildHistoricalReplayEvents } from "../../../../src/run-history/projection/transformers/raw-trace-to-historical-replay-events.js";

describe("raw trace to historical replay events", () => {
  it("uses the persisted raw ID for a run-scoped system activity without a turn group", () => {
    const events = buildHistoricalReplayEvents([{
      scope: "run",
      id: "system-raw-id",
      traceType: "system_instruction",
      sourceEvent: "SYSTEM_INSTRUCTIONS_SUPPLIED",
      content: " exact\ncontent ",
      turnId: null,
      seq: null,
      ts: 10,
    }]);

    expect(events).toEqual([{
      eventId: "system-raw-id",
      kind: "system_instruction",
      activityId: "system-raw-id",
      content: " exact\ncontent ",
      ts: 10,
    }]);
    // Its history frame (autobyteus-688 C-2): the run's instructions, by the stored id.
    expect(historyFrames("run-1", events).map((frame) => frame.toJSON())).toEqual([{ type: "SYSTEM_INSTRUCTIONS_SUPPLIED",
      payload: expect.objectContaining({ trace_id: "system-raw-id", content: " exact\ncontent " }) }]);
  });

  it("keeps the hidden output-limit recovery note out of replayed history", () => {
    const events = buildHistoricalReplayEvents([
      { traceType: "user", content: "Write the spec.", turnId: "turn-1", seq: 1, ts: 1 },
      { traceType: "assistant", content: "Part one", turnId: "turn-1", seq: 2, ts: 2 },
      {
        traceType: "output_limit_recovery",
        sourceEvent: "OutputLimitRecovery",
        content: "System note: output token limit hit. Resume directly from where your previous message stopped.",
        turnId: "turn-1",
        seq: 3,
        ts: 3,
      },
      { traceType: "assistant", content: " and part two.", turnId: "turn-1", seq: 4, ts: 4 },
    ]);

    expect(events.map((event) => [event.kind, (event as { role?: string }).role, (event as { content?: string }).content]))
      .toEqual([
        ["message", "user", "Write the spec."],
        ["message", "assistant", "Part one"],
        ["message", "assistant", " and part two."],
      ]);
    expect(JSON.stringify(events)).not.toContain("System note");
  });

  it("merges tool call and result into one canonical tool replay event", () => {
    const events = buildHistoricalReplayEvents([
      {
        traceType: "user",
        content: "hi",
        turnId: "turn-1",
        seq: 1,
        ts: 1,
      },
      {
        traceType: "tool_call",
        toolCallId: "call-1",
        toolName: "search_web",
        toolArgs: { query: "projection layering" },
        turnId: "turn-1",
        seq: 2,
        ts: 2,
      },
      {
        traceType: "tool_result",
        toolCallId: "call-1",
        toolResult: { ok: true },
        turnId: "turn-1",
        seq: 3,
        ts: 3,
      },
    ]);

    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({
      kind: "message",
      role: "user",
      content: "hi",
    });
    expect(events[1]).toMatchObject({
      kind: "tool",
      invocationId: "call-1",
      toolName: "search_web",
      toolResult: { ok: true },
      status: "success",
      detailLevel: "source_limited",
    });
  });

  it("preserves historical AGY envelopes and canonical open_tab results as opaque payloads", () => {
    const canonical = { tab_id: "c1c04e", status: "opened", url: "about:blank", title: "Probe" };
    const results = [{ provider_state: "DONE", output: canonical }, canonical];
    const records = results.flatMap((toolResult, index) => [
      { traceType: "tool_call", toolCallId: `open-${index}`, toolName: "open_tab",
        toolArgs: { url: "about:blank" }, turnId: "turn", seq: index * 2 + 1, ts: index * 2 + 1 },
      { traceType: "tool_result", toolCallId: `open-${index}`, toolResult,
        turnId: "turn", seq: index * 2 + 2, ts: index * 2 + 2 },
    ]);
    const original = JSON.stringify(records);
    const events = buildHistoricalReplayEvents(records);
    expect(events).toHaveLength(2);
    results.forEach((toolResult, index) => {
      expect(events[index]).toMatchObject({ kind: "tool", invocationId: `open-${index}`,
        toolName: "open_tab", toolResult, status: "success" });
    });
    expect(JSON.stringify(records)).toBe(original);
  });

  it("restores an AGY provider ERROR denial as denied without changing generic error mapping", () => {
    const events = buildHistoricalReplayEvents([
      { traceType: "tool_call", toolCallId: "agy-denied", toolName: "run_command", toolArgs: {}, turnId: "turn", seq: 1, ts: 1 },
      { traceType: "tool_result", toolCallId: "agy-denied", toolResult: { status: "denied", provider_state: "ERROR" },
        toolError: "permission denied", turnId: "turn", seq: 2, ts: 2 },
      { traceType: "tool_call", toolCallId: "agy-done-denied", toolName: "run_command", toolArgs: {}, turnId: "turn", seq: 3, ts: 3 },
      { traceType: "tool_result", toolCallId: "agy-done-denied", toolResult: { status: "denied", provider_state: "DONE" },
        toolError: "permission denied", turnId: "turn", seq: 4, ts: 4 },
      { traceType: "tool_call", toolCallId: "other-error", toolName: "run_bash", toolArgs: {}, turnId: "turn", seq: 5, ts: 5 },
      { traceType: "tool_result", toolCallId: "other-error", toolResult: null,
        toolError: "failed", turnId: "turn", seq: 6, ts: 6 },
    ]);
    expect(events[0]).toMatchObject({ kind: "tool", invocationId: "agy-denied", status: "denied" });
    expect(events[1]).toMatchObject({ kind: "tool", invocationId: "agy-done-denied", status: "denied" });
    expect(events[2]).toMatchObject({ kind: "tool", invocationId: "other-error", status: "error" });
  });

  // autobyteus-688 F-API-4 (C-2, V-1): a stored outcome's frame carries what its live frame carried.
  it("gives a failed or denied call's history frame its arguments, stored result and provider state", () => {
    const events = buildHistoricalReplayEvents([
      { traceType: "tool_call", toolCallId: "fails", toolName: "mcp__shape-test__always_fails", toolArgs: { probe: 1 }, turnId: "turn", seq: 1, ts: 1 },
      { traceType: "tool_result", toolCallId: "fails", toolResult: { provider_state: "ERROR", output: "PROBE-FAILURE: deliberate" },
        toolError: "PROBE-FAILURE: deliberate", turnId: "turn", seq: 2, ts: 2 },
      { traceType: "tool_call", toolCallId: "denied", toolName: "run_command", toolArgs: { command: "rm" }, turnId: "turn", seq: 3, ts: 3 },
      { traceType: "tool_result", toolCallId: "denied", toolResult: { status: "denied", reason: "no", provider_state: "ERROR", output: null },
        toolError: "no", turnId: "turn", seq: 4, ts: 4 },
      { traceType: "tool_call", toolCallId: "plain-error", toolName: "run_bash", toolArgs: { command: "x" }, turnId: "turn", seq: 5, ts: 5 },
      { traceType: "tool_result", toolCallId: "plain-error", toolResult: null, toolError: "failed", turnId: "turn", seq: 6, ts: 6 },
    ] as never);
    const outcomes = historyFrames("run-1", events).map((frame) => frame.toJSON() as { type: string; payload: Record<string, unknown> })
      .filter((frame) => frame.type === "TOOL_EXECUTION_FAILED" || frame.type === "TOOL_DENIED");
    expect(outcomes).toHaveLength(3);
    expect(outcomes[0]).toMatchObject({ type: "TOOL_EXECUTION_FAILED", payload: { invocation_id: "fails", arguments: { probe: 1 },
      error: "PROBE-FAILURE: deliberate", provider_state: "ERROR", result: { provider_state: "ERROR", output: "PROBE-FAILURE: deliberate" } } });
    expect(outcomes[1]).toMatchObject({ type: "TOOL_DENIED", payload: { invocation_id: "denied", arguments: { command: "rm" },
      reason: "no", provider_state: "ERROR", result: { status: "denied", provider_state: "ERROR" } } });
    // A failure with no stored result carries none, and no provider state.
    expect(outcomes[2]).toMatchObject({ type: "TOOL_EXECUTION_FAILED", payload: { invocation_id: "plain-error", arguments: { command: "x" }, error: "failed" } });
    expect(outcomes[2]!.payload).not.toHaveProperty("result");
    expect(outcomes[2]!.payload).not.toHaveProperty("provider_state");
  });

  it("carries collision-safe raw, tool lifecycle, orphan, and legacy identity", () => {
    const equalRaw = buildHistoricalReplayEvents([
      { id: "r17", traceType: "assistant", content: "Done", turnId: "t", seq: 1, ts: 1 },
      { id: "r18", traceType: "assistant", content: "Done", turnId: "t", seq: 2, ts: 1 },
      { id: "orphan", traceType: "tool_result", toolResult: null, turnId: "t", seq: 3, ts: 2 },
      { traceType: "reasoning", content: "same", turnId: "", seq: 4, ts: 3 },
      { traceType: "reasoning", content: "same", turnId: "", seq: 4, ts: 3 },
    ]);

    expect(equalRaw[0].eventId).toBe("raw:v1:3:r17");
    expect(equalRaw[1].eventId).toBe("raw:v1:3:r18");
    expect(equalRaw[2].eventId).toBe("raw:v1:6:orphan");
    expect(equalRaw[3].eventId).toMatch(/^legacy:v1:[a-f0-9]{64}:0$/);
    expect(equalRaw[4].eventId).toMatch(/^legacy:v1:[a-f0-9]{64}:1$/);
    expect(equalRaw[3].turnGroupId).toBe(`ungrouped:${equalRaw[3].eventId}`);

    const callOnly = buildHistoricalReplayEvents([
      { id: "call", traceType: "tool_call", toolCallId: "c", toolName: "x", turnId: "t", seq: 1, ts: 1 },
    ]);
    const completed = buildHistoricalReplayEvents([
      { id: "call", traceType: "tool_call", toolCallId: "c", toolName: "x", turnId: "t", seq: 1, ts: 1 },
      { id: "result", traceType: "tool_result", toolCallId: "c", toolResult: "ok", turnId: "t", seq: 2, ts: 2 },
    ]);
    expect(callOnly[0].eventId).toBe("tool:v1:1:t:1:c");
    expect(completed[0].eventId).toBe(callOnly[0].eventId);
  });

  it("emits orphan tool results as standalone tool replay events", () => {
    const events = buildHistoricalReplayEvents([
      {
        traceType: "tool_result",
        toolResult: { ok: true },
        turnId: "turn-9",
        seq: 7,
        ts: 9,
      },
    ]);

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      kind: "tool",
      invocationId: "turn-9:7",
      toolResult: { ok: true },
      status: "success",
      detailLevel: "source_limited",
    });
  });

  it("emits one successful event for a split explicit-null result", () => {
    const events = buildHistoricalReplayEvents([
      {
        id: "rt-call", traceType: "tool_call", toolCallId: "call-null",
        toolName: "no_output_tool", toolArgs: {}, turnId: "turn-null", seq: 1, ts: 3,
      },
      {
        id: "rt-result", traceType: "tool_result", toolCallId: "call-null",
        toolResult: null, toolError: null, turnId: "turn-null", seq: 2, ts: 4,
      },
    ]);

    expect(events).toEqual([expect.objectContaining({
      kind: "tool", invocationId: "call-null", toolName: "no_output_tool",
      toolResult: null, toolError: null, status: "success",
    })]);
  });

  it("preserves terminal-side arguments from historical late-data pairs", () => {
    const events = buildHistoricalReplayEvents([
      {
        id: "rt-call", traceType: "tool_call", toolCallId: "call-web", toolName: "search_web",
        toolArgs: {}, turnId: "turn-web", seq: 1, ts: 1,
      },
      {
        id: "rt-result", traceType: "tool_result", toolCallId: "call-web", toolName: "search_web",
        toolArgs: { query: "cats", action_type: "search" }, toolResult: "done",
        turnId: "turn-web", seq: 2, ts: 2,
      },
    ]);

    expect(events).toEqual([expect.objectContaining({
      kind: "tool", invocationId: "call-web",
      toolArgs: { query: "cats", action_type: "search" }, toolResult: "done",
    })]);
  });

  it("ends an abandoned Codex compaction as one failed activity (AC-C01c)", () => {
    const marker = (seq: number, toolResult: Record<string, unknown>) => ({
      traceType: "provider_compaction_boundary", turnId: "turn-1", seq, ts: 10 + seq,
      toolResult: { provider: "codex", provider_thread_id: "thread-1", provider_event_id: "item-1",
        rotation_eligible: false, ...toolResult },
    });
    const events = buildHistoricalReplayEvents([
      marker(1, { source_surface: "codex.context_compaction_started",
        boundary_key: "codex:thread-1:item-1:compacting", status: "compacting" }),
      marker(2, { source_surface: "codex.context_compaction_abandoned",
        boundary_key: "codex:thread-1:item-1:failed", status: "failed",
        error_message: "Compaction interrupted before it completed (turn interrupted)." }),
    ]);
    expect(events.map((event) => event.kind === "compaction" ? event.phase : event.kind)).toEqual(["started", "failed"]);

    // Its history frames: one provider operation, started then failed (the view keeps one activity for it).
    const frames = historyFrames("run-1", events).map((frame) => frame.toJSON() as { type: string; payload: Record<string, unknown> })
      .filter((frame) => frame.type === "COMPACTION_STATUS");
    expect(frames.map((frame) => [frame.payload.phase, frame.payload.provider_event_id])).toEqual([["started", "item-1"], ["failed", "item-1"]]);
  });

  it("coalesces provider compacting and compacted boundaries by provider operation identity", () => {
    const events = buildHistoricalReplayEvents([
      {
        traceType: "provider_compaction_boundary",
        turnId: "turn-1",
        seq: 1,
        ts: 10,
        toolResult: {
          provider: "claude",
          source_surface: "claude.status_compacting",
          boundary_key: "claude:session-1:claude.status_compacting:operation-1:turn-1",
          provider_session_id: "session-1",
          provider_event_id: "operation-1",
          status: "compacting",
          rotation_eligible: false,
        },
      },
      {
        traceType: "provider_compaction_boundary",
        turnId: "turn-1",
        seq: 2,
        ts: 12,
        toolResult: {
          provider: "claude",
          source_surface: "claude.compact_boundary",
          boundary_key: "claude:session-1:claude.compact_boundary:operation-1:turn-1",
          provider_session_id: "session-1",
          provider_event_id: "operation-1",
          status: "compacted",
          rotation_eligible: true,
        },
      },
    ]);

    expect(events).toHaveLength(2);
    expect(events.map((event) => event.kind)).toEqual(["compaction", "compaction"]);
    expect(events[0]).toMatchObject({
      kind: "compaction",
      activityId: "compaction:provider:claude:session-1:operation-1:turn-1",
      phase: "started",
    });
    expect(events[1]).toMatchObject({
      kind: "compaction",
      activityId: "compaction:provider:claude:session-1:operation-1:turn-1",
      phase: "completed",
    });

    // Its history frames: one provider operation, started then completed at its own boundary.
    const frames = historyFrames("run-1", events).map((frame) => frame.toJSON() as { type: string; payload: Record<string, unknown> })
      .filter((frame) => frame.type === "COMPACTION_STATUS");
    expect(frames.map((frame) => [frame.payload.phase, frame.payload.provider_event_id, frame.payload.provider_session_id])).toEqual([
      ["started", "operation-1", "session-1"], ["completed", "operation-1", "session-1"]]);
    expect(frames[1]!.payload.boundary_key).toBe("claude:session-1:claude.compact_boundary:operation-1:turn-1");
  });
});
