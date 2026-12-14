// autobyteus-99 (Task 98 Round 6): core's writer and the server's reader of the interrupted-call source event agree.
// A native turn that is interrupted closes its open tool calls through core's `MemoryManager.finalizePendingToolCallsForTurn`
// (the writer's default source). Run replay then asks `isInterruptedToolResult` with the stored record's `{ sourceEvent, error }`
// (raw-trace-to-historical-replay-events.ts), so a call the user stopped reads "Stopped".
// Production: core's `MemoryManager` and `FileMemoryStore` (the real writer and store), the server's raw-trace normalizer,
// and `isInterruptedToolResult`. This test spells no source-event value and does not import core's constant, so it fails
// whenever the writer and the rule disagree. Its reason is neither known interruption error text: with `user_interrupt`
// or an empty reason the error alone would decide, and the test could not fail.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ToolInvocation } from "autobyteus-ts/agent/tool-invocation.js";
import { MemoryManager } from "autobyteus-ts/memory/memory-manager.js";
import { FileMemoryStore } from "autobyteus-ts/memory/store/file-store.js";
import { isInterruptedToolResult } from "../../../src/agent-memory/domain/tool-result-interruption.js";
import { toMemoryTraceEvent } from "../../../src/agent-memory/services/raw-trace-record-normalizer.js";

const tempDirs: string[] = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe("a native interrupted tool result: core's writer and the server's rule agree (autobyteus-99)", () => {
  it("the stored result of a call open when the turn is interrupted reads as interrupted by its source event alone", () => {
    const memoryDir = fs.mkdtempSync(path.join(os.tmpdir(), "native-interrupted-agreement-"));
    tempDirs.push(memoryDir);
    const store = new FileMemoryStore(memoryDir, "run-1", { agentRootSubdir: "" });
    const manager = new MemoryManager({ store });
    const turnId = manager.startTurn();
    manager.ingestToolIntents([new ToolInvocation("run_bash", { command: "sleep 600" }, "call-open", turnId)], turnId);

    manager.finalizePendingToolCallsForTurn(turnId, "agreement-test-stop");

    const stored = store.listRawTraceDicts().filter(
      (record) => record["trace_type"] === "tool_result" && record["tool_call_id"] === "call-open",
    );
    expect(stored).toHaveLength(1);
    const result = toMemoryTraceEvent(stored[0]!);

    // The stored error is the reason: a text the rule does not know as an interruption.
    expect(result.toolError).toBe("agreement-test-stop");
    // Guard: the error alone does not decide, so only the stored source event can make the next assertion true.
    expect(isInterruptedToolResult({ error: result.toolError })).toBe(false);
    // Run replay's shape: the stored source event with the stored error.
    expect(isInterruptedToolResult({ sourceEvent: result.sourceEvent, error: result.toolError })).toBe(true);
  });
});
