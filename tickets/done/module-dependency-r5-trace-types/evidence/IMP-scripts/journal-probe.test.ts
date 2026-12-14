// Evidence tooling for AC-003 (not a product test; copied into tests/agent-work-journal/ for the run, then removed).
// Renders one fixed memory that holds every hidden trace type through the real WorkJournalFileRenderer and writes the bytes.
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RuntimeKind } from "../../src/runtime-management/runtime-kind-enum.js";
import type { MemoryTraceEvent } from "../../src/agent-memory/domain/models.js";
import { BASE_TS, RecordBuilder, render } from "./journal-record-fixtures.js";

describe("journal probe", () => {
  it("renders a fixed memory with all hidden trace types", () => {
    const out = process.env.PROBE_OUT;
    expect(out, "PROBE_OUT must name the output file").toBeTruthy();
    const builder = new RecordBuilder();
    const runScopeInstruction: MemoryTraceEvent = {
      scope: "run", id: "rt_run_001", traceType: "system_instruction", sourceEvent: "SYSTEM_INSTRUCTIONS_SUPPLIED",
      content: "You are the coder agent. (run-scope system instructions)", turnId: null, seq: null, ts: BASE_TS,
    };
    const records: MemoryTraceEvent[] = [
      runScopeInstruction,
      builder.record("system_instruction", { content: "You are an agent. (turn-scope system instructions)" }),
      builder.user("Fix the bug"),
      builder.record("llm_request_recovery", { content: "LLM request 'r1' rolled back: provider error", sourceEvent: "LlmPhase.requestRecovery" }),
      builder.record("output_limit_recovery", { content: "Output limit reached; continue." }),
      builder.record("reasoning", { content: "thinking" }),
      builder.record("provider_compaction_boundary", { toolResult: { status: "compacting" } }),
      builder.record("tool_continuation", {}),
      builder.record("operation_boundary", { content: "Turn interrupted. Reason: user_interrupt. Do not retry." }),
      builder.record("future_record_type", { content: "kept" }),
      builder.agent("Done."),
    ];
    const parts: string[] = [];
    for (const runtimeKind of [RuntimeKind.CLAUDE_AGENT_SDK, null]) {
      const rendering = render(runtimeKind, records);
      parts.push(`=== runtime ${String(runtimeKind)} · rendered ${rendering.renderedRecordCount} · omitted ${rendering.omittedRecordCount} · source ${records.length}`, rendering.markdown, "");
    }
    writeFileSync(out!, parts.join("\n"));
    expect(parts.length).toBe(6);
  });
});
