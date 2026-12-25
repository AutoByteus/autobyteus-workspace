import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { COMMAND_HELD_BACK_NOTE } from "autobyteus-ts";
import { AgentRunConfig } from "../../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../../src/agent-execution/domain/agent-run-context.js";
import { ClaudeAgentRunContext } from "../../../../../../src/agent-execution/backends/claude/backend/claude-agent-run-context.js";
import { buildClaudeSessionConfig } from "../../../../../../src/agent-execution/backends/claude/session/claude-session-config.js";
import { ClaudeSession } from "../../../../../../src/agent-execution/backends/claude/session/claude-session.js";
import { ClaudeProviderSessionLifecycle } from "../../../../../../src/agent-execution/backends/claude/session/claude-provider-session-lifecycle.js";
import { ClaudeSessionToolUseCoordinator } from "../../../../../../src/agent-execution/backends/claude/session/claude-session-tool-use-coordinator.js";
import { ClaudeSessionEventName } from "../../../../../../src/agent-execution/backends/claude/events/claude-session-event-name.js";
import { logger } from "../../../../../../src/agent-execution/backends/claude/claude-runtime-shared.js";
import { buildRuntimeAgentToolExposure } from "../../../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { RuntimeKind } from "../../../../../../src/runtime-management/runtime-kind-enum.js";
import { createAgentToolMcpRunSessionsStub } from "../../../../../helpers/agent-tool-mcp-run-sessions-stub.js";
import { createTestRunWorkspaceSkills } from "../../../../../fixtures/run-workspace-skills-fixtures.js";
import { createFakeClaudeSdkClient } from "../../../../../helpers/fake-claude-streaming-sdk.js";

// autobyteus-925 (DS-001, DS-005): a message that waits for a running Bash command moves it to the background after three
// seconds, so the CLI can hand the message over in the same turn. Frames and hook inputs are the recorded CLI 2.1.280 ones.

const SESSION_ID = "11111111-1111-4111-8111-111111111111";
const START = new Date("2026-12-24T14:00:00.000Z");

/** Lets the session's frame pump run; only timers are faked. */
const flush = async () => {
  for (let round = 0; round < 8; round += 1) await new Promise<void>((resolve) => setImmediate(resolve));
};
const elapse = async (ms: number) => {
  await vi.advanceTimersByTimeAsync(ms);
  await flush();
};

const createSession = (input: { capabilities?: string[] } = {}) => {
  const sdkClient = createFakeClaudeSdkClient({ providerSessionId: SESSION_ID, capabilities: input.capabilities });
  const runContext = new AgentRunContext({
    runId: "run-1",
    config: new AgentRunConfig({
      agentDefinitionId: "agent-1",
      llmModelIdentifier: "haiku",
      autoExecuteTools: true,
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      memoryDir: null,
      llmConfig: null,
    }),
    runtimeContext: new ClaudeAgentRunContext({
      workspaceSkills: createTestRunWorkspaceSkills(),
      sessionConfig: buildClaudeSessionConfig({
        model: "haiku", workingDirectory: "/tmp", permissionMode: "default", autoExecuteTools: true, llmConfig: null,
      }),
      carpenterSystemPrompt: "## Agent Identity\n\n- Name: Test agent",
      runtimeToolExposure: buildRuntimeAgentToolExposure([]),
      sessionId: null,
    }),
  });
  const session = new ClaudeSession({
    runContext,
    providerSessionLifecycle: ClaudeProviderSessionLifecycle.reserveNew(() => SESSION_ID),
    dependencies: {
      sdkClient: sdkClient as never,
      toolingCoordinator: new ClaudeSessionToolUseCoordinator(new Map(), new Map(), () => undefined),
      agentToolMcpRunSessions: createAgentToolMcpRunSessionsStub() as never,
      isRunSessionActive: () => true,
      terminateRunSession: vi.fn(async () => undefined),
    },
  });
  const tasks: Array<Record<string, unknown>> = [];
  session.subscribeRuntimeEvents((event) => {
    if (event.method === ClaudeSessionEventName.BACKGROUND_TASK_UPDATED) tasks.push(event.params as Record<string, unknown>);
  });

  /** Starts a turn whose first CLI turn is running; returns the fake CLI process. */
  const startTurn = async (text = "run the long loop") => {
    const result = await session.submitInput(new AgentInputUserMessage(text), { kind: "start_turn" });
    if (!result.accepted) throw new Error(result.code);
    await flush();
    const cli = sdkClient.current;
    cli.init();
    await flush();
    return { cli, turnId: result.turnId };
  };
  /** Sends a message into the running turn and lets the CLI say that it queued it. */
  const sendIntoTurn = async (turnId: string, text = "the data changed") => {
    await session.submitInput(new AgentInputUserMessage(text), { kind: "append_to_active_turn", turnId });
    await flush();
    const uuid = sdkClient.current.sent.at(-1)!.uuid;
    sdkClient.current.emit(lifecycle(uuid, "queued"));
    await flush();
    return uuid;
  };
  const hook = async (event: "PreToolUse" | "PostToolUse", values: Record<string, unknown>) => {
    const callback = sdkClient.sessions.at(-1)!.options.hooks![event]![0]!.hooks[0]!;
    return callback(
      { hook_event_name: event, session_id: SESSION_ID, transcript_path: "/tmp/t", cwd: "/tmp", tool_name: "Bash", ...values } as never,
      values.tool_use_id as string | undefined,
      { signal: new AbortController().signal },
    );
  };
  return { session, sdkClient, tasks, startTurn, sendIntoTurn, hook };
};

const lifecycle = (uuid: string, state: string) => ({ type: "command_lifecycle", command_uuid: uuid, state, session_id: SESSION_ID });
/** The model calls a tool; `parentToolUseId` is set for a subagent's call. */
const toolUse = (id: string, name: string, command: string, parentToolUseId: string | null = null) => ({
  type: "assistant", session_id: SESSION_ID, parent_tool_use_id: parentToolUseId,
  message: { id: `m-${id}`, role: "assistant", content: [{ type: "tool_use", id, name, input: { command } }] },
});
const taskStarted = (taskId: string, toolUseId: string, extra: Record<string, unknown> = {}) => ({
  type: "system", subtype: "task_started", session_id: SESSION_ID, task_id: taskId, tool_use_id: toolUseId,
  description: taskId, task_type: "local_bash", is_backgrounded: false, ...extra,
});
const movedToBackground = (taskId: string) =>
  ({ type: "system", subtype: "task_updated", session_id: SESSION_ID, task_id: taskId, patch: { is_backgrounded: true } });
const movedResult = (taskId: string) => ({
  stdout: "", stderr: "", interrupted: false, isImage: false, noOutputExpected: false,
  backgroundTaskId: taskId, backgroundOutputPath: `/tmp/tasks/${taskId}.output`, backgroundedByUser: true,
});

describe("Claude: a message moves the running Bash command to the background", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    vi.setSystemTime(START);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("moves the command by its tool call id after 3 s, words the result, and holds the next command back until the message is read", async () => {
    const { tasks, startTurn, sendIntoTurn, hook } = createSession();
    const { cli, turnId } = await startTurn();
    cli.emit(toolUse("toolu-1", "Bash", "sleep 60"), taskStarted("task-1", "toolu-1"));
    await elapse(4_000);
    const uuid = await sendIntoTurn(turnId);

    await elapse(2_999);
    expect(cli.moveCommandToBackground).not.toHaveBeenCalled();
    await elapse(1);
    expect(cli.moveCommandToBackground.mock.calls).toEqual([["toolu-1"]]);
    cli.emit(movedToBackground("task-1"));
    await flush();
    await elapse(1_000);
    expect(cli.moveCommandToBackground).toHaveBeenCalledTimes(1); // nothing runs in the foreground any more

    const output = await hook("PostToolUse", { tool_use_id: "toolu-1", tool_response: movedResult("task-1"), duration_ms: 7_981 });
    const startedAt = new Date(Date.now() - 7_981).toISOString();
    expect(output).toEqual({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        updatedToolOutput: {
          stdout: `This command is still running in the background (task task-1, started ${startedAt.slice(11, 19)} UTC, 8s ago). `
            + "Its output: /tmp/tasks/task-1.output. A new message has arrived for you, so you no longer wait for the command. "
            + "Read the message, then decide: let the command finish (you are told when it ends), or stop it with "
            + "TaskStop (task_id task-1) and run it again. Do not start another command that uses the same files while it runs.",
          stderr: "", interrupted: false, isImage: false, noOutputExpected: false,
          backgroundTaskId: undefined, backgroundOutputPath: undefined, backgroundedByUser: undefined,
        },
      },
    });
    // The panel shows when the command started, not when it was moved.
    expect(tasks.at(-1)).toMatchObject({ task_id: "task-1", status: "running", started_at: startedAt });

    expect(await hook("PreToolUse", { tool_use_id: "toolu-2", tool_input: { command: "rm -r build" } })).toEqual({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: COMMAND_HELD_BACK_NOTE },
    });
    cli.emit(lifecycle(uuid, "started"));
    await flush();
    expect(await hook("PreToolUse", { tool_use_id: "toolu-3", tool_input: { command: "ls" } })).toEqual({});
    // A later message holds nothing back before a command was moved for it.
    await sendIntoTurn(turnId, "one more");
    expect(await hook("PreToolUse", { tool_use_id: "toolu-4", tool_input: { command: "ls" } })).toEqual({});
  });

  it("moves only the main agent's foreground shell commands, and every one of them", async () => {
    const { startTurn, sendIntoTurn } = createSession();
    const { cli, turnId } = await startTurn();
    cli.emit(
      toolUse("toolu-main", "Bash", "sleep 60"), taskStarted("main", "toolu-main"),
      toolUse("toolu-second", "Bash", "sleep 70"), taskStarted("second", "toolu-second"),
      toolUse("toolu-sub", "Bash", "sleep 60", "toolu-agent"), taskStarted("sub", "toolu-sub"),
      toolUse("toolu-monitor", "Monitor", "tail -f log"), taskStarted("monitor", "toolu-monitor", { task_type: "monitor_ws" }),
      toolUse("toolu-bg", "Bash", "npm run dev"), taskStarted("bg", "toolu-bg", { is_backgrounded: true }),
      toolUse("toolu-done", "Bash", "pwd"), taskStarted("done", "toolu-done"),
      { type: "system", subtype: "task_notification", session_id: SESSION_ID, task_id: "done", status: "completed" },
    );
    await flush();
    await sendIntoTurn(turnId);

    await elapse(3_000);

    expect(cli.moveCommandToBackground.mock.calls).toEqual([["toolu-main"], ["toolu-second"]]);
  });

  it("moves a command that starts while the message still waits", async () => {
    const { startTurn, sendIntoTurn } = createSession();
    const { cli, turnId } = await startTurn();
    await sendIntoTurn(turnId);
    await elapse(3_000);
    expect(cli.moveCommandToBackground).not.toHaveBeenCalled();

    cli.emit(toolUse("toolu-1", "Bash", "sleep 60"), taskStarted("task-1", "toolu-1"));
    await elapse(1_000);

    expect(cli.moveCommandToBackground.mock.calls).toEqual([["toolu-1"]]);
  });

  it("moves nothing for a message the CLI takes within 3 s, or for an item of the CLI's own queue", async () => {
    const { startTurn, sendIntoTurn } = createSession();
    const { cli, turnId } = await startTurn();
    cli.emit(toolUse("toolu-1", "Bash", "sleep 60"), taskStarted("task-1", "toolu-1"), lifecycle("cli-own-item", "queued"));
    await flush();
    const uuid = await sendIntoTurn(turnId);
    await elapse(2_000);
    cli.emit(lifecycle(uuid, "started"));
    await elapse(10_000);

    expect(cli.moveCommandToBackground).not.toHaveBeenCalled();
  });

  it("moves and holds back nothing for messages a Stop ends", async () => {
    const { session, startTurn, sendIntoTurn, hook } = createSession();
    const { cli, turnId } = await startTurn();
    cli.emit(toolUse("toolu-1", "Bash", "sleep 60"), taskStarted("task-1", "toolu-1"));
    await flush();
    await sendIntoTurn(turnId);
    await elapse(3_000);
    await hook("PostToolUse", { tool_use_id: "toolu-1", tool_response: movedResult("task-1"), duration_ms: 1_000 });
    cli.moveCommandToBackground.mockClear();

    const stopped = session.interrupt(turnId);
    await flush();
    expect(await hook("PreToolUse", { tool_use_id: "toolu-2", tool_input: {} })).toEqual({});
    cli.result(cli.sent.map((message) => message.uuid));
    await elapse(10_000);
    await stopped;

    expect(cli.moveCommandToBackground).not.toHaveBeenCalled();
  });

  it("does not ask a CLI again that refuses to move a command, until it has a new process", async () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    const { sdkClient, startTurn, sendIntoTurn } = createSession();
    const first = await startTurn();
    first.cli.moveCommandToBackground.mockRejectedValue(new Error("background tasks are disabled"));
    first.cli.emit(toolUse("toolu-1", "Bash", "sleep 60"), taskStarted("task-1", "toolu-1"));
    await flush();
    await sendIntoTurn(first.turnId);

    await elapse(10_000);

    expect(first.cli.moveCommandToBackground).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls.filter(([text]) => String(text).includes("could not move a command"))).toHaveLength(1);

    first.cli.end(); // the process exits and fails the turn
    await flush();
    const second = await startTurn("again");
    expect(sdkClient.sessions).toHaveLength(2);
    second.cli.emit(toolUse("toolu-2", "Bash", "sleep 60"), taskStarted("task-2", "toolu-2"));
    await flush();
    await sendIntoTurn(second.turnId);
    await elapse(3_000);
    expect(second.cli.moveCommandToBackground.mock.calls).toEqual([["toolu-2"]]);
  });

  it("leaves every other tool call and result as the CLI gives it", async () => {
    const { startTurn, hook } = createSession();
    await startTurn();
    const result = movedResult("task-1");

    for (const values of [
      { tool_name: "Read", tool_response: result },
      { tool_name: "Bash", tool_response: result, agent_id: "agent-7" },
      { tool_name: "Bash", tool_response: { ...result, backgroundedByUser: undefined } }, // the agent's own background command
      { tool_name: "Bash", tool_response: { ...result, backgroundOutputPath: undefined } },
      { tool_name: "Bash", tool_response: "plain text" },
      { tool_name: "Bash", tool_response: null },
    ]) {
      expect(await hook("PostToolUse", { tool_use_id: "toolu-1", ...values })).toEqual({});
    }
    expect(await hook("PreToolUse", { tool_use_id: "toolu-1", tool_input: {} })).toEqual({});
  });

  it("warns once per process when the CLI cannot cancel queued input on Stop", async () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    const { startTurn } = createSession({ capabilities: ["msg_lifecycle_v1"] });
    const { cli } = await startTurn();
    cli.init();
    await flush();

    expect(warn.mock.calls.filter(([text]) => String(text).includes("interrupt_cancel_queued_v1"))).toEqual([[
      "Claude CLI for run 'run-1' does not advertise 'interrupt_cancel_queued_v1'; Stop cannot cancel input the CLI has already queued.",
    ]]);
  });
});
