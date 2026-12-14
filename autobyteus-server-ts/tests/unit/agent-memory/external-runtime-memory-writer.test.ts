import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExternalRuntimeMemoryWriter } from "../../../src/agent-memory/store/external-runtime-memory-writer.js";
import { AgentMemoryService } from "../../../src/agent-memory/services/agent-memory-service.js";
import { MemoryFileStore } from "../../../src/agent-memory/store/memory-file-store.js";
import {
  RAW_TRACES_ACTIVE_MEMORY_FILE_NAME,
  WORKING_CONTEXT_SNAPSHOT_FILE_NAME,
} from "autobyteus-ts/memory/store/memory-file-names.js";
import { RunMemoryFileStore } from "autobyteus-ts/memory/store/run-memory-file-store.js";
import { RawTraceItem } from "autobyteus-ts/memory/models/raw-trace-item.js";

const tempDirs = new Set<string>();

const mkTempDir = async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "external-runtime-memory-writer-"));
  tempDirs.add(dir);
  return dir;
};

afterEach(async () => {
  await Promise.all([...tempDirs].map((dir) => fs.rm(dir, { recursive: true, force: true })));
  tempDirs.clear();
});

describe("ExternalRuntimeMemoryWriter", () => {
  it.each([
    ["a zero-filled end", Buffer.alloc(1241, 0)],
    ["a torn last record", Buffer.from('{"id":"rt_x","trace_type":"tool_call","content":"Grö', "utf8")],
  ])("keeps every trace appended after %s left by an unclean shutdown (AC-004)", async (_label, damage) => {
    const memoryDir = await mkTempDir();
    const before = new ExternalRuntimeMemoryWriter({ memoryDir });
    before.appendRawTrace({ traceType: "user", turnId: "turn-1", content: "Größe – 日本語", sourceEvent: "test" });
    before.appendRawTrace({ traceType: "assistant", turnId: "turn-1", content: "Erledigt ✓", sourceEvent: "test" });
    const activePath = path.join(memoryDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME);
    await fs.appendFile(activePath, damage);

    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const restored = new ExternalRuntimeMemoryWriter({ memoryDir });
    restored.appendRawTrace({ traceType: "user", turnId: "turn-2", content: "continue", sourceEvent: "test" });
    restored.appendRawTrace({ traceType: "assistant", turnId: "turn-2", content: "continuing", sourceEvent: "test" });

    expect(new RunMemoryFileStore(memoryDir).listRawTraceDicts().map((record) => record.content))
      .toEqual(["Größe – 日本語", "Erledigt ✓", "continue", "continuing"]);
    expect((await fs.readFile(activePath)).includes(0)).toBe(false);
    expect(warn).toHaveBeenCalledWith("Removed the damaged end of a memory log.", expect.objectContaining({
      filePath: activePath, bytesRemoved: damage.length,
    }));
    warn.mockRestore();
  });

  it("writes exact normalized raw fields without creating a WorkingContext snapshot", async () => {
    const memoryDir = await mkTempDir();
    const writer = new ExternalRuntimeMemoryWriter({ memoryDir });

    const user = writer.appendRawTrace({
      traceType: "user",
      turnId: "turn-1",
      content: "hello",
      sourceEvent: "test-user",
      ts: 1_720_000_000_123,
      media: { images: ["file:///tmp/example.png"] },
      correlationId: "user-correlation",
    });
    const assistant = writer.appendRawTrace({
      traceType: "assistant",
      turnId: "turn-1",
      content: "hi",
      sourceEvent: "test-assistant",
      ts: 1_720_000_001,
    });

    expect(user).toMatchObject({
      traceType: "user",
      turnId: "turn-1",
      seq: 1,
      content: "hello",
      sourceEvent: "test-user",
      ts: 1_720_000_000.123,
      media: { images: ["file:///tmp/example.png"] },
      correlationId: "user-correlation",
    });
    expect(user.id).toMatch(/^rt_\d+_/);
    expect(assistant).toMatchObject({
      traceType: "assistant",
      turnId: "turn-1",
      seq: 2,
      content: "hi",
      sourceEvent: "test-assistant",
      ts: 1_720_000_001,
    });

    await expect(fs.access(path.join(memoryDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME))).resolves.toBeUndefined();
    await expect(fs.access(path.join(memoryDir, WORKING_CONTEXT_SNAPSHOT_FILE_NAME))).rejects.toThrow();

    const service = new AgentMemoryService(new MemoryFileStore(path.dirname(memoryDir), { runRootSubdir: "" }));
    const view = service.getRunMemoryView(path.basename(memoryDir), {
      includeRawTraces: true,
    });

    expect(view.rawTraces?.map((trace) => [trace.traceType, trace.content, trace.sourceEvent])).toEqual([
      ["user", "hello", "test-user"],
      ["assistant", "hi", "test-assistant"],
    ]);
    await expect(fs.access(path.join(memoryDir, "working_context_snapshot.json"))).rejects.toThrow();
    const persistedRawTraceKeys = new RunMemoryFileStore(memoryDir)
      .listRawTraceDicts()
      .flatMap((trace) => Object.keys(trace));
    expect(persistedRawTraceKeys).not.toContain("tags");
    expect(persistedRawTraceKeys).not.toContain("tool_result_ref");
    expect(persistedRawTraceKeys).not.toContain("working_context");
  });

  it("continues sequence numbers from active and complete archived traces after recreation", async () => {
    const memoryDir = await mkTempDir();
    const store = new RunMemoryFileStore(memoryDir);
    await fs.writeFile(
      path.join(memoryDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME),
      `${JSON.stringify({ id: "rt-1", ts: 1, turn_id: "turn-1", seq: 2, trace_type: "user", content: "old", source_event: "old" })}\n`,
      "utf-8",
    );
    store.appendRawTrace(new RawTraceItem({
      id: "rt-0",
      ts: 1,
      turnId: "turn-2",
      seq: 5,
      traceType: "user",
      content: "archived",
      sourceEvent: "old",
    }));
    store.pruneRawTracesById(["rt-0"]);

    const writer = new ExternalRuntimeMemoryWriter({ memoryDir });
    const turn1 = writer.appendRawTrace({
      traceType: "assistant",
      turnId: "turn-1",
      content: "new",
      sourceEvent: "test",
    });
    const turn2 = writer.appendRawTrace({
      traceType: "assistant",
      turnId: "turn-2",
      content: "new",
      sourceEvent: "test",
    });

    expect(turn1.seq).toBe(3);
    expect(turn2.seq).toBe(6);
    await expect(fs.access(path.join(memoryDir, WORKING_CONTEXT_SNAPSHOT_FILE_NAME))).rejects.toThrow();
  });

  it("writes strict call/result rows and hydrates archived calls with active null results", async () => {
    const memoryDir = await mkTempDir();
    const writer = new ExternalRuntimeMemoryWriter({ memoryDir });
    const callTrace = writer.appendRawTrace({
      traceType: "tool_call",
      turnId: "turn-1",
      content: "",
      sourceEvent: "TOOL_EXECUTION_SUCCEEDED",
      toolName: "no_output_tool",
      toolCallId: "call-1",
      toolArgs: {},
    });
    const store = new RunMemoryFileStore(memoryDir);
    store.pruneRawTracesById([callTrace.id]);
    writer.appendRawTrace({
      traceType: "tool_result",
      turnId: "turn-1",
      content: "",
      sourceEvent: "TOOL_EXECUTION_SUCCEEDED",
      toolName: "no_output_tool",
      toolCallId: "call-1",
      toolResult: null,
      toolError: null,
    });
    expect(store.listRawTraceDicts()[0]).toMatchObject({
      trace_type: "tool_result",
      tool_call_id: "call-1",
      tool_name: "no_output_tool",
      tool_result: null,
      tool_error: null,
    });
    expect(store.listRawTraceDicts()[0]).not.toHaveProperty("tool_args");

    const groups = new ExternalRuntimeMemoryWriter({ memoryDir }).readToolTraceLifecycleGroups();
    expect([...groups.values()]).toEqual([
      expect.objectContaining({
        identity: { turnId: "turn-1", toolCallId: "call-1" },
        call: expect.objectContaining({ id: callTrace.id, toolName: "no_output_tool", toolArgs: {} }),
        result: expect.objectContaining({ toolResult: null, toolError: null }),
      }),
    ]);
    await expect(fs.access(path.join(memoryDir, WORKING_CONTEXT_SNAPSHOT_FILE_NAME))).rejects.toThrow();
  });
  it("writes a failed turn's record in one shape, in the order it is asked, with the event's time and no turn-less fallback (autobyteus-83 SR-009)", async () => {
    const memoryDir = await mkTempDir();
    const writer = new ExternalRuntimeMemoryWriter({ memoryDir });
    writer.appendRawTrace({ traceType: "user", turnId: "turn-1", content: "hello", sourceEvent: "test" });
    const failure = { turn_id: "turn-1", code: "RUNTIME_ERROR", message: "limit", error_kind: "usage_limit" as const, runtime_kind: "codex_app_server", llm_model_identifier: "gpt-5.5" };
    writer.appendTurnFailure(failure, 1_800_000_000_500);
    writer.appendTurnFailure({ ...failure, error_kind: null }, null);

    const lines = new RunMemoryFileStore(memoryDir).listRawTraceDicts();
    expect(lines.map((line) => line.trace_type)).toEqual(["user", "turn_failure", "turn_failure"]);
    expect(lines[1]).toMatchObject({
      turn_id: "turn-1", content: "limit", source_event: "TURN_FAILED", error_code: "RUNTIME_ERROR", error_kind: "usage_limit",
      runtime_kind: "codex_app_server", llm_model_identifier: "gpt-5.5", ts: 1_800_000_000.5,
    });
    // a failure with no kind writes the field as null, so a later reader never mistakes "none" for "unread"
    expect(lines[2]).toHaveProperty("error_kind", null);
    expect(new Set(lines.map((line) => line.id)).size).toBe(3);
  });

  it("gives every record built in one millisecond its own ID, rt_<ms>_<uuid> with the clock's time and not the caller's (autobyteus-98 Round 4)", async () => {
    const memoryDir = await mkTempDir();
    const writer = new ExternalRuntimeMemoryWriter({ memoryDir });
    const clock = vi.spyOn(Date, "now").mockReturnValue(1_720_000_000_123);
    try {
      const providerTime = 1_600_000_000_000;
      const failure = { turn_id: "turn-1", code: "RUNTIME_ERROR", message: "limit", error_kind: null, runtime_kind: "codex_app_server", llm_model_identifier: "gpt-5.5" };
      const written = [
        writer.appendRawTrace({ traceType: "user", turnId: "turn-1", content: "hello", sourceEvent: "test", ts: providerTime }),
        writer.appendRawTrace({ traceType: "assistant", turnId: "turn-1", content: "hi", sourceEvent: "test", ts: providerTime }),
        writer.appendTurnFailure(failure, providerTime),
      ];

      const ids = written.map((trace) => trace.id);
      for (const id of ids) expect(id).toMatch(/^rt_1720000000123_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
      expect(new Set(ids).size).toBe(3);
      expect(new RunMemoryFileStore(memoryDir).listRawTraceDicts().map((record) => record.id)).toEqual(ids);
    } finally {
      clock.mockRestore();
    }
  });

  it("keeps the ID its caller supplies and writes nothing when it only builds a record (autobyteus-98 Round 4)", async () => {
    const memoryDir = await mkTempDir();
    const writer = new ExternalRuntimeMemoryWriter({ memoryDir });

    const marker = writer.buildRawTrace({ id: "rt_runtime_switch_abc", traceType: "user", turnId: "turn-1", content: "switch", sourceEvent: "test" });
    const generated = writer.buildRawTrace({ traceType: "user", turnId: "turn-1", content: "next", sourceEvent: "test" });

    expect(marker.id).toBe("rt_runtime_switch_abc");
    expect(generated.id).toMatch(/^rt_\d+_[0-9a-f-]{36}$/);
    expect(new RunMemoryFileStore(memoryDir).listRawTraceDicts()).toEqual([]);
  });
});
