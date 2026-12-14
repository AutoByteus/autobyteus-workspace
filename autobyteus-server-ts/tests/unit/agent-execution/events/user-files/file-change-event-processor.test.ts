import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { describe, expect, it, vi } from "vitest";
import { AgentRunEventType, type AgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { ClaudeSessionEventConverter } from "../../../../../src/agent-execution/backends/claude/events/claude-session-event-converter.js";
import { ClaudeSessionEventName } from "../../../../../src/agent-execution/backends/claude/events/claude-session-event-name.js";
import { AgyStreamEventConverter } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-stream-event-converter.js";
import { CodexThreadEventConverter } from "../../../../../src/agent-execution/backends/codex/events/codex-thread-event-converter.js";
import { CodexThreadEventName } from "../../../../../src/agent-execution/backends/codex/events/codex-thread-event-name.js";
import { AgentRunEventPipeline } from "../../../../../src/agent-execution/events/agent-run-event-pipeline.js";
import { FileChangePayloadBuilder } from "../../../../../src/agent-execution/events/processors/file-change/file-change-payload-builder.js";
import { FileChangeEventProcessor } from "../../../../../src/agent-execution/events/processors/file-change/file-change-event-processor.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";

const createPipelineHarness = (workspaceRoot: string, runtimeKind = RuntimeKind.AUTOBYTEUS) => {
  const runContext = {
    runId: "run-file-change-pipeline",
    config: { workspaceId: "workspace-1", runtimeKind },
    runtimeContext: null,
  } as any;
  const workspaceManager = {
    getWorkspaceById: vi.fn().mockReturnValue({ getBasePath: () => workspaceRoot }),
  } as any;
  const pipeline = new AgentRunEventPipeline([
    new FileChangeEventProcessor(new FileChangePayloadBuilder(workspaceManager)),
  ]);

  const process = async (events: AgentRunEvent[]) => pipeline.process({ runContext, events });
  const fileChanges = (events: AgentRunEvent[]) => events.filter((event) => event.eventType === AgentRunEventType.FILE_CHANGE);
  return { process, fileChanges };
};

const event = (eventType: AgentRunEventType, payload: Record<string, unknown>): AgentRunEvent => ({
  eventType,
  runId: "run-file-change-pipeline",
  statusHint: null,
  payload,
});

describe("FileChangeEventProcessor", () => {
  it("keeps Claude Read lifecycle events activity-only and emits no FILE_CHANGE", async () => {
    const workspaceRoot = "/tmp/workspace";
    const readPath = path.join(workspaceRoot, "src", "server.py");
    const converter = new ClaudeSessionEventConverter("run-file-change-pipeline");
    const { process, fileChanges } = createPipelineHarness(workspaceRoot);

    const convertedEvents = [
      ...converter.convert({
        method: ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_STARTED,
        params: {
          invocation_id: "read-1",
          tool_name: "Read",
          arguments: { file_path: readPath },
        },
      }),
      ...converter.convert({
        method: ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_COMPLETED,
        params: {
          invocation_id: "read-1",
          tool_name: "Read",
          arguments: { file_path: readPath },
          result: "print('hello')\n",
        },
      }),
    ];

    const processed = await process(convertedEvents);
    expect(convertedEvents.map((row) => row.eventType)).toEqual([
      AgentRunEventType.TOOL_EXECUTION_STARTED,
      AgentRunEventType.TOOL_EXECUTION_SUCCEEDED,
    ]);
    expect(fileChanges(processed)).toEqual([]);
  });

  it.each([
    ["Write", "write_file", "src/claude-write.txt"],
    ["Edit", "edit_file", "src/claude-edit.txt"],
    ["MultiEdit", "edit_file", "src/claude-multi-edit.txt"],
    ["NotebookEdit", "edit_file", "notebooks/example.ipynb"],
  ] as const)("emits FILE_CHANGE for Claude %s", async (toolName, expectedSourceTool, expectedPath) => {
    const workspaceRoot = "/tmp/workspace";
    const targetPath = path.join(workspaceRoot, expectedPath);
    const converter = new ClaudeSessionEventConverter("run-file-change-pipeline");
    const { process, fileChanges } = createPipelineHarness(workspaceRoot);
    const args = toolName === "NotebookEdit"
      ? { notebook_path: targetPath, new_source: "print('after')" }
      : { file_path: targetPath, content: "hello" };

    const processed = await process([
      ...converter.convert({
        method: ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_STARTED,
        params: {
          invocation_id: `invoke-${toolName}`,
          tool_name: toolName,
          arguments: args,
        },
      }),
      ...converter.convert({
        method: ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_COMPLETED,
        params: {
          invocation_id: `invoke-${toolName}`,
          tool_name: toolName,
          arguments: args,
          result: toolName === "NotebookEdit" ? { notebook_path: targetPath } : { filePath: targetPath },
        },
      }),
    ]);

    const changes = fileChanges(processed);
    expect(changes.at(-1)?.payload).toMatchObject({
      path: expectedPath,
      status: "available",
      sourceTool: expectedSourceTool,
      sourceInvocationId: `invoke-${toolName}`,
    });
  });

  it("does not project pathless AGY-native image DONE; preserves ordinary generated-output projection", async () => {
    const workspaceRoot = fs.mkdtempSync(path.join(os.tmpdir(), "agy-file-projection-"));
    try {
      const imagePath = path.join(workspaceRoot, "generated.png");
      const nativeEvent = (result: Record<string, unknown>) => event(AgentRunEventType.TOOL_EXECUTION_SUCCEEDED, {
        invocation_id: "native-image-1",
        tool_name: "generate_image",
        result,
      });
      const agy = createPipelineHarness(workspaceRoot, RuntimeKind.ANTIGRAVITY_CLI);
      expect(agy.fileChanges(await agy.process([nativeEvent({ provider_state: "DONE", output: null })]))).toEqual([]);
      expect(agy.fileChanges(await agy.process([nativeEvent({ provider_state: "DONE", file_path: imagePath })]))).toMatchObject([
        { payload: { path: "generated.png", status: "available", sourceTool: "generated_output" } },
      ]);
      const nonAgy = createPipelineHarness(workspaceRoot, RuntimeKind.CODEX_APP_SERVER);
      expect(nonAgy.fileChanges(await nonAgy.process([nativeEvent({ provider_state: "DONE", file_path: path.join(workspaceRoot, "not-on-disk.png") })]))).toMatchObject([
        { payload: { path: "not-on-disk.png", status: "available", sourceTool: "generated_output" } },
      ]);
    } finally {
      fs.rmSync(workspaceRoot, { recursive: true, force: true });
    }
  });

  it("projects exactly one generated_output entry for an AGY-resolved native image outside the workspace", async () => {
    const workspaceRoot = fs.mkdtempSync(path.join(os.tmpdir(), "agy-file-projection-"));
    const brainImage = path.join(os.tmpdir(), "agy-brain-conv", "golden_retriever_dog_1790572457860.jpg");
    try {
      const converter = new AgyStreamEventConverter("run-file-change-pipeline", "conversation", "gemini", undefined,
        () => ({ path: brainImage, outputText: `Using prompt: A dog\n\nGenerated image is saved at ${brainImage}.`, reason: null }));
      converter.startTurn("turn");
      const step = (state: string) => converter.convert({ event: "step_update", step_update: {
        conversation_id: "conversation", step_index: 2, step_type: "tool", state, tool_name: "generate_image",
        tool_info: { parameters: { ImageName: "golden_retriever_dog", Prompt: "A dog", AspectRatio: "1:1" } },
      } });
      const agy = createPipelineHarness(workspaceRoot, RuntimeKind.ANTIGRAVITY_CLI);
      const changes = agy.fileChanges(await agy.process([...step("ACTIVE"), ...step("DONE")]));
      expect(changes).toHaveLength(1);
      expect(changes[0]?.payload).toMatchObject({
        path: brainImage, status: "available", sourceTool: "generated_output",
        sourceInvocationId: "agy-tool-turn-2",
      });
    } finally {
      fs.rmSync(workspaceRoot, { recursive: true, force: true });
    }
  });

  it("emits streaming, pending, and available FILE_CHANGE updates for write_file preview", async () => {
    const { process, fileChanges } = createPipelineHarness("/tmp/workspace");

    const processed = await process([
      event(AgentRunEventType.SEGMENT_START, {
        id: "write-1",
        segment_type: "write_file",
        metadata: { path: "/tmp/workspace/src/hello.txt" },
      }),
      event(AgentRunEventType.SEGMENT_CONTENT, {
        id: "write-1",
        segment_type: "write_file",
        delta: "hello",
      }),
      event(AgentRunEventType.SEGMENT_END, {
        id: "write-1",
        segment_type: "write_file",
      }),
      event(AgentRunEventType.TOOL_EXECUTION_SUCCEEDED, {
        invocation_id: "write-1",
        tool_name: "write_file",
        arguments: { path: "/tmp/workspace/src/hello.txt" },
      }),
    ]);

    expect(fileChanges(processed).map((change) => ({
      status: change.payload.status,
      content: change.payload.content,
    }))).toEqual([
      { status: "streaming", content: "" },
      { status: "streaming", content: "hello" },
      { status: "pending", content: "hello" },
      { status: "available", content: "hello" },
    ]);
  });

  it("emits FILE_CHANGE for Codex edit_file lifecycle", async () => {
    const workspaceRoot = "/tmp/workspace";
    const converter = new CodexThreadEventConverter("run-file-change-pipeline", workspaceRoot);
    const { process, fileChanges } = createPipelineHarness(workspaceRoot);

    const processed = await process([
      ...converter.convert({
        method: CodexThreadEventName.ITEM_STARTED,
        params: {
          turnId: "turn-1",
          item: {
            type: "fileChange",
            id: "call_1",
            status: "inProgress",
            changes: [{ path: "/tmp/workspace/demo.py", diff: "print('hi')\n" }],
          },
        },
      }),
      ...converter.convert({
        method: CodexThreadEventName.ITEM_COMPLETED,
        params: {
          turnId: "turn-1",
          item: {
            type: "fileChange",
            id: "call_1",
            status: "completed",
            changes: [{ path: "/tmp/workspace/demo.py", diff: "print('hi')\n" }],
          },
        },
      }),
    ]);

    const changes = fileChanges(processed);
    expect(changes.at(-1)?.payload).toMatchObject({
      path: "demo.py",
      status: "available",
      sourceTool: "edit_file",
      sourceInvocationId: "call_1",
    });
  });

  it.each([
    ["generate_image", "assets/image.png", "image"],
    ["edit_image", "assets/edited.png", "image"],
    ["generate_speech", "audio/speech.wav", "audio"],
    ["generate_video", "video/generated.mp4", "video"],
    ["mcp__autobyteus_agent_tools__generate_video", "video/mcp-generated.mp4", "video"],
  ] as const)("emits generated-output FILE_CHANGE for %s", async (toolName, outputPath, artifactType) => {
    const workspaceRoot = "/tmp/workspace";
    const resolvedPath = path.join(workspaceRoot, outputPath);
    const { process, fileChanges } = createPipelineHarness(workspaceRoot);

    const processed = await process([
      event(AgentRunEventType.TOOL_EXECUTION_STARTED, {
        invocation_id: `${toolName}-1:0`,
        tool_name: toolName,
        arguments: { output_file_path: outputPath },
      }),
      event(AgentRunEventType.TOOL_EXECUTION_SUCCEEDED, {
        invocation_id: `${toolName}-1`,
        tool_name: toolName,
        result: { file_path: resolvedPath },
      }),
    ]);

    expect(fileChanges(processed).at(-1)?.payload).toMatchObject({
      path: outputPath,
      type: artifactType,
      status: "available",
      sourceTool: "generated_output",
      sourceInvocationId: `${toolName}-1`,
    });
  });

  it("rejects unknown non-mutation tools whose only path-like field is file_path", async () => {
    const { process, fileChanges } = createPipelineHarness("/tmp/workspace");

    const processed = await process([
      event(AgentRunEventType.TOOL_EXECUTION_STARTED, {
        invocation_id: "inspect-1",
        tool_name: "inspect_file",
        arguments: { file_path: "/tmp/workspace/src/input.py" },
      }),
      event(AgentRunEventType.TOOL_EXECUTION_SUCCEEDED, {
        invocation_id: "inspect-1",
        tool_name: "inspect_file",
        arguments: { file_path: "/tmp/workspace/src/input.py" },
        result: { filePath: "/tmp/workspace/src/input.py" },
      }),
    ]);

    expect(fileChanges(processed)).toEqual([]);
  });
});
