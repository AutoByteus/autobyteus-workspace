import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { AgentRun } from "../../../src/agent-execution/domain/agent-run.js";
import { AgentRunConfig } from "../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRunBackend } from "../../../src/agent-execution/backends/agent-run-backend.js";
import { RawTraceItem } from "autobyteus-ts/memory/models/raw-trace-item.js";
import { RunMemoryFileStore } from "autobyteus-ts/memory/store/run-memory-file-store.js";
import { openTurnFailureOf } from "../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { AgentRunMemoryRecorder } from "../../../src/agent-memory/services/agent-run-memory-recorder.js";
import { AgentMemoryService } from "../../../src/agent-memory/services/agent-memory-service.js";
import { MemoryFileStore } from "../../../src/agent-memory/store/memory-file-store.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import {
  RAW_TRACES_ACTIVE_MEMORY_FILE_NAME,
  WORKING_CONTEXT_SNAPSHOT_FILE_NAME,
} from "autobyteus-ts/memory/store/memory-file-names.js";

const tempDirs = new Set<string>();

const mkTempDir = async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "agent-run-memory-recorder-"));
  tempDirs.add(dir);
  return dir;
};

afterEach(async () => {
  await Promise.all([...tempDirs].map((dir) => fs.rm(dir, { recursive: true, force: true })));
  tempDirs.clear();
});

const createRun = (input: {
  runtimeKind: RuntimeKind;
  memoryDir: string | null;
  recorder: AgentRunMemoryRecorder;
  turnId?: string | null;
}) => {
  const listeners = new Set<(event: unknown) => void>();
  const config = new AgentRunConfig({
    runtimeKind: input.runtimeKind,
    agentDefinitionId: "agent-def-1",
    llmModelIdentifier: "model-1",
    autoExecuteTools: false,
    workspaceId: "workspace-1",
    memoryDir: input.memoryDir,
  });
  const context = new AgentRunContext({ runId: "run-1", config, runtimeContext: null });
  const backend: AgentRunBackend = {
    runId: "run-1",
    runtimeKind: input.runtimeKind,
    compactionRecovery: { kind: "unsupported" } as const, backgroundTaskInspection: { kind: "unsupported" } as const,
    inputCapabilities: { activeTurnAppend: "unsupported" },
    getContext: () => context,
    isActive: () => true,
    getPlatformAgentRunId: () => "platform-run-1",
    getLifecycleSnapshot: () => ({
      availability: "active",
      phase: "idle",
      currentTurn: { kind: "NONE" },
    }),
    subscribeToSourceEventBatches: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatchUserInput: vi.fn(async () => ({
      forwarded: true,
      turnId: input.turnId ?? "turn-1",
    })),
    approveToolInvocation: vi.fn(async () => ({ accepted: true })),
    interrupt: vi.fn(async () => ({ accepted: true })),
    terminate: vi.fn(async () => ({ accepted: true })),
  };
  return {
    run: new AgentRun({ executionProfileKind: "general", providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch }, context, backend }),
    /** A batch of the runtime's events, as the backend publishes it to the run. */
    emit: (events: unknown[]) => { for (const listener of listeners) listener(events); },
    dispatched: backend.dispatchUserInput as ReturnType<typeof vi.fn>,
  };
};

const event = (eventType: AgentRunEventType, payload: Record<string, unknown>): AgentRunEvent => ({
  eventType,
  runId: "run-1",
  payload,
  statusHint: null,
});

const readView = (memoryDir: string) =>
  new AgentMemoryService(new MemoryFileStore(path.dirname(memoryDir), { runRootSubdir: "" }))
    .getRunMemoryView(path.basename(memoryDir), {
      includeRawTraces: true,
    });

describe("AgentRunMemoryRecorder", () => {
  it("records an input's row and normalized events without a stream subscriber", async () => {
    const memoryDir = await mkTempDir();
    const recorder = new AgentRunMemoryRecorder();
    const { run, emit, dispatched } = createRun({ runtimeKind: RuntimeKind.CODEX_APP_SERVER, memoryDir, recorder });
    recorder.attachToRun(run);

    await run.postUserMessage(new AgentInputUserMessage("hello"));
    await vi.waitFor(() => expect(dispatched).toHaveBeenCalledOnce());
    // The input's turn starts: the run publishes its row right after (autobyteus-688 C-3), which the recorder keeps.
    emit([event(AgentRunEventType.TURN_STARTED, { turnId: "turn-1", turn_id: "turn-1", origin: "input" })]);
    await vi.waitFor(() => expect(readView(memoryDir).rawTraces?.length).toBe(1));
    await run.publishEvent(event(AgentRunEventType.ASSISTANT_COMPLETE, {
      turn_id: "turn-1",
      content: "hi there",
    }));
    await recorder.waitForIdle("run-1");

    expect(readView(memoryDir).rawTraces?.map((trace) => [trace.traceType, trace.content])).toEqual([
      ["user", "hello"],
      ["assistant", "hi there"],
    ]);
    await expect(fs.access(path.join(memoryDir, "working_context_snapshot.json"))).rejects.toThrow();
    await expect(fs.access(path.join(memoryDir, WORKING_CONTEXT_SNAPSHOT_FILE_NAME))).rejects.toThrow();
  });

  describe("a native runtime (autobyteus-83 SR-009)", () => {
    const failure = (turnId: string, extra: Record<string, unknown> = {}) => event(AgentRunEventType.TURN_FAILED, {
      turn_id: turnId, code: "RUNTIME_ERROR", message: "limit", error_kind: null, runtime_kind: "autobyteus", llm_model_identifier: "model-1", ...extra,
    });
    const linesOf = (memoryDir: string) => new RunMemoryFileStore(memoryDir).listRawTraceDicts();

    it.each([
      RuntimeKind.AUTOBYTEUS,
      "future_runtime" as RuntimeKind,
    ])("%s: its own records are the native runtime's, so the recorder writes its failed turns only, and stops when detached", async (runtimeKind) => {
      const memoryDir = await mkTempDir();
      const recorder = new AgentRunMemoryRecorder();
      const { run } = createRun({ runtimeKind, memoryDir, recorder });
      const unsubscribe = recorder.attachToRun(run);

      await run.postUserMessage(new AgentInputUserMessage("hello"));
      await run.publishEvent(event(AgentRunEventType.ASSISTANT_COMPLETE, { turn_id: "turn-1", content: "hi there" }));
      await recorder.waitForIdle("run-1");
      // nothing but a failure is written: the file is not even created
      await expect(fs.access(path.join(memoryDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME))).rejects.toThrow();

      await run.publishEvent(failure("turn-1", { error_kind: "usage_limit" }));
      await recorder.whenPersisted("run-1");
      expect(linesOf(memoryDir).map((line) => [line.trace_type, line.turn_id, line.error_kind, line.error_code])).toEqual([
        ["turn_failure", "turn-1", "usage_limit", "RUNTIME_ERROR"]]);

      unsubscribe();
      await run.publishEvent(failure("turn-2"));
      await recorder.waitForIdle("run-1");
      expect(linesOf(memoryDir)).toHaveLength(1);
    });

    it("appends a failure after the records the native runtime wrote, and a classification as a second record", async () => {
      const memoryDir = await mkTempDir();
      const nativeFile = new RunMemoryFileStore(memoryDir);
      nativeFile.appendRawTrace(new RawTraceItem({ id: "n1", ts: 1, turnId: "turn-1", seq: 1, traceType: "user", content: "hello", sourceEvent: "native" }));
      const recorder = new AgentRunMemoryRecorder();
      const { run } = createRun({ runtimeKind: RuntimeKind.AUTOBYTEUS, memoryDir, recorder });
      recorder.attachToRun(run);
      await run.publishEvent(failure("turn-1"));
      await run.publishEvent(failure("turn-1", { error_kind: "usage_limit" }));
      await recorder.whenPersisted("run-1");
      expect(linesOf(memoryDir).map((line) => [line.id === "n1" ? "native" : line.trace_type, line.error_kind ?? null])).toEqual([
        ["native", null], ["turn_failure", null], ["turn_failure", "usage_limit"]]);
      expect(openTurnFailureOf(memoryDir)).toMatchObject({ turnId: "turn-1", errorKind: "usage_limit" });
    });

    it("a failure the run published with no turn is not stored and says so", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const memoryDir = await mkTempDir();
      const recorder = new AgentRunMemoryRecorder();
      const { run } = createRun({ runtimeKind: RuntimeKind.AUTOBYTEUS, memoryDir, recorder });
      recorder.attachToRun(run);
      await run.publishEvent(event(AgentRunEventType.TURN_FAILED, { code: "RUNTIME_ERROR" }));
      await recorder.waitForIdle("run-1");
      expect(linesOf(memoryDir)).toHaveLength(0);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("invalid TURN_FAILED"));
      warn.mockRestore();
    });

    it("a run with no memory directory is not attached, and a native one says nothing about it", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const recorder = new AgentRunMemoryRecorder();
      const { run } = createRun({ runtimeKind: RuntimeKind.AUTOBYTEUS, memoryDir: null, recorder });
      const subscribeToEvents = vi.spyOn(run, "subscribeToEvents");
      recorder.attachToRun(run)();
      expect(subscribeToEvents).not.toHaveBeenCalled();
      expect(recorder.memoryDirOf("run-1")).toBeNull();
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    });
  });

  it("whenPersisted covers a failed turn's record, and memoryDirOf names an attached run's directory until it is detached and drained", async () => {
    const memoryDir = await mkTempDir();
    const recorder = new AgentRunMemoryRecorder();
    expect(recorder.memoryDirOf("run-1")).toBeNull();
    const { run } = createRun({ runtimeKind: RuntimeKind.CODEX_APP_SERVER, memoryDir, recorder });
    const detach = recorder.attachToRun(run);
    expect(recorder.memoryDirOf("run-1")).toBe(memoryDir);

    await run.publishEvent(event(AgentRunEventType.TURN_STARTED, { turnId: "turn-1", turn_id: "turn-1", origin: "input" }));
    await run.publishEvent(event(AgentRunEventType.ASSISTANT_COMPLETE, { turn_id: "turn-1", content: "I started." }));
    await run.publishEvent(event(AgentRunEventType.TURN_FAILED, {
      turn_id: "turn-1", code: "RUNTIME_ERROR", message: "limit", error_kind: "usage_limit", runtime_kind: "codex_app_server", llm_model_identifier: "gpt-5.5",
    }));
    await recorder.whenPersisted("run-1");
    expect(openTurnFailureOf(memoryDir)).toMatchObject({ turnId: "turn-1", errorKind: "usage_limit" });

    detach();
    await recorder.waitForIdle("run-1");
    await vi.waitFor(() => expect(recorder.memoryDirOf("run-1")).toBeNull());
    await expect(recorder.whenPersisted("run-1")).resolves.toBeUndefined();
  });

  it("a run switched from a native runtime to an external one keeps its queue, and the external recorder records from then on", async () => {
    const memoryDir = await mkTempDir();
    const recorder = new AgentRunMemoryRecorder();
    const native = createRun({ runtimeKind: RuntimeKind.AUTOBYTEUS, memoryDir, recorder });
    recorder.attachToRun(native.run);
    const external = createRun({ runtimeKind: RuntimeKind.CODEX_APP_SERVER, memoryDir, recorder });
    recorder.attachToRun(external.run);

    // the native run's listener was given up: only the external run's events are recorded now
    await native.run.publishEvent(event(AgentRunEventType.ASSISTANT_COMPLETE, { turn_id: "turn-1", content: "from native" }));
    await external.run.publishEvent(event(AgentRunEventType.ASSISTANT_COMPLETE, { turn_id: "turn-2", content: "from external" }));
    await recorder.waitForIdle("run-1");
    expect(readView(memoryDir).rawTraces?.map((trace) => [trace.traceType, trace.content])).toEqual([["assistant", "from external"]]);
  });

  it("detaches event subscriptions for recordable runs", async () => {
    const memoryDir = await mkTempDir();
    const recorder = new AgentRunMemoryRecorder();
    const { run } = createRun({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, memoryDir, recorder });
    const subscribeToEvents = vi.spyOn(run, "subscribeToEvents");
    const unsubscribe = recorder.attachToRun(run);

    expect(subscribeToEvents).toHaveBeenCalledOnce();
    unsubscribe();
  });

  it("records canonical route-backed send_message_to tool traces with MCP content result shape", async () => {
    const memoryDir = await mkTempDir();
    const recorder = new AgentRunMemoryRecorder();
    const { run } = createRun({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, memoryDir, recorder });
    recorder.attachToRun(run);

    await run.publishEvent(event(AgentRunEventType.TOOL_EXECUTION_STARTED, {
      invocation_id: "call-send-message-1",
      turn_id: "turn-send-message",
      tool_name: "send_message_to",
      arguments: {
        recipient_address: "pong",
        content: "hello pong",
        message_type: "roundtrip_ping",
      },
    }));
    await run.publishEvent(event(AgentRunEventType.TOOL_EXECUTION_SUCCEEDED, {
      invocation_id: "call-send-message-1",
      turn_id: "turn-send-message",
      tool_name: "send_message_to",
      arguments: {
        recipient_address: "pong",
        content: "hello pong",
        message_type: "roundtrip_ping",
      },
      result: [
        {
          type: "text",
          text: "Delivered message to pong.",
        },
      ],
    }));
    await recorder.waitForIdle("run-1");

    const traces = readView(memoryDir).rawTraces ?? [];
    expect(traces.map((trace) => [trace.traceType, trace.toolName, trace.toolCallId])).toEqual([
      ["tool_call", "send_message_to", "call-send-message-1"],
      ["tool_result", "send_message_to", "call-send-message-1"],
    ]);
    expect(traces[0]).toMatchObject({
      sourceEvent: AgentRunEventType.TOOL_EXECUTION_STARTED,
      toolArgs: {
        recipient_address: "pong",
        content: "hello pong",
        message_type: "roundtrip_ping",
      },
    });
    expect(traces[1]).toMatchObject({
      sourceEvent: AgentRunEventType.TOOL_EXECUTION_SUCCEEDED,
      toolResult: [
        {
          type: "text",
          text: "Delivered message to pong.",
        },
      ],
      toolError: null,
    });
    expect(traces[1]?.toolArgs).toBeNull();
    expect(traces[1]?.toolName).toBe("send_message_to");
    await expect(fs.access(path.join(memoryDir, "working_context_snapshot.json"))).rejects.toThrow();
    await expect(fs.access(path.join(memoryDir, WORKING_CONTEXT_SNAPSHOT_FILE_NAME))).rejects.toThrow();
  });
});
