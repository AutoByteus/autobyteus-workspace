import { describe, expect, it } from "vitest";
import { ClaudeBackgroundTaskRegistry } from "../../../../../../src/agent-execution/backends/claude/session/claude-background-task-registry.js";
import type { AgentBackgroundTask } from "../../../../../../src/agent-execution/domain/agent-background-task.js";

const SID = "session-1";
const STARTED_AT = "2026-09-29T16:48:20.000Z";

const bgChanged = (tasks: Array<[string, string, string?]>) => ({
  type: "system", subtype: "background_tasks_changed", session_id: SID,
  tasks: tasks.map(([task_id, description, task_type = "local_bash"]) => ({ task_id, task_type, description })),
});
const taskStarted = (taskId: string, isBackgrounded: boolean, extra: Record<string, unknown> = {}) => ({
  type: "system", subtype: "task_started", session_id: SID, task_id: taskId, description: `desc ${taskId}`,
  task_type: "local_bash", is_backgrounded: isBackgrounded, ...extra,
});
const taskUpdated = (taskId: string, patch: Record<string, unknown>) => ({
  type: "system", subtype: "task_updated", session_id: SID, task_id: taskId, patch,
});
const taskProgress = (taskId: string) => ({
  type: "system", subtype: "task_progress", session_id: SID, task_id: taskId, description: "progress",
  usage: { total_tokens: 1, tool_uses: 1, duration_ms: 1 }, summary: "halfway",
});
const taskNotification = (taskId: string, status = "completed", summary = "Background command completed (exit code 0)") => ({
  type: "system", subtype: "task_notification", session_id: SID, task_id: taskId, status,
  output_file: `/tmp/${taskId}.out`, summary,
});

// Conversation frames mirror probe-bash-bg.log / probe-monitor.log (ticket background-task-shell-command).
const toolUse = (toolUseId: string, name: string, input: Record<string, unknown>) => ({
  type: "assistant", session_id: SID,
  message: { role: "assistant", content: [{ type: "text", text: "Starting it." }, { type: "tool_use", id: toolUseId, name, input }] },
});
const toolResult = (toolUseId: string) => ({
  type: "user", session_id: SID,
  message: { role: "user", content: [{ type: "tool_result", tool_use_id: toolUseId, content: "Command running in background" }] },
});

const createRegistry = () => {
  const emitted: AgentBackgroundTask[] = [];
  const registry = new ClaudeBackgroundTaskRegistry((task) => emitted.push(task), () => new Date(STARTED_AT));
  const feed = (...frames: Record<string, unknown>[]) => frames.forEach((frame) => {
    if (frame.type === "assistant" || frame.type === "user") {
      registry.observeConversationFrame(frame.type, frame, false);
    } else {
      registry.observeTaskFrame(frame);
    }
  });
  return { registry, emitted, feed };
};

const running = (
  taskId: string,
  description: string,
  kind: AgentBackgroundTask["kind"] = "shell",
  command: string | null = null,
): AgentBackgroundTask => ({
  taskId, kind, description, command, status: "running", summary: null, endReason: null, exitCode: null, startedAt: STARTED_AT,
});

describe("ClaudeBackgroundTaskRegistry background-task view (DS-002)", () => {
  it("lists a background shell task as running, then completed with the reported summary (probe J/O frame order)", () => {
    const { emitted, feed } = createRegistry();

    feed(bgChanged([["bg1", "Sleep 20 then write marker"]]), taskStarted("bg1", true), taskProgress("bg1"));
    expect(emitted).toEqual([running("bg1", "Sleep 20 then write marker")]);

    feed(bgChanged([]), taskUpdated("bg1", { status: "completed", end_time: 1 }), taskNotification("bg1"));
    expect(emitted.slice(1)).toEqual([
      { ...running("bg1", "Sleep 20 then write marker"), status: "completed", summary: null },
      { ...running("bg1", "Sleep 20 then write marker"), status: "completed", summary: "Background command completed (exit code 0)" },
    ]);
  });

  // autobyteus-473: a viewer that opens the run later starts from the view as it is now.
  it("lists the view now: running and ended tasks with their latest snapshot, none after the process ends", () => {
    const { registry, feed } = createRegistry();
    expect(registry.list()).toEqual([]);
    feed(bgChanged([["bg1", "first"], ["bg2", "second"]]), taskStarted("bg1", true), taskStarted("bg2", true));
    expect(registry.list()).toEqual([running("bg1", "first"), running("bg2", "second")]);

    feed(taskNotification("bg1", "failed", "Background command failed (exit code 1)"));
    expect(registry.list()).toEqual([
      { ...running("bg1", "first"), status: "failed", summary: "Background command failed (exit code 1)" },
      running("bg2", "second"),
    ]);

    registry.clear();
    expect(registry.list()).toEqual([]);
  });

  it("lists a running background task until its last task ends (the view the running count derives from)", () => {
    const running = (registry: { list(): readonly { status: string }[] }) => registry.list().some((task) => task.status === "running");
    const { registry, feed } = createRegistry();
    expect(running(registry)).toBe(false);
    feed(taskStarted("fg", false, { task_type: "local_agent" }));
    expect(running(registry)).toBe(false);
    feed(bgChanged([["bg1", "one"], ["bg2", "two"]]), taskStarted("bg1", true), taskStarted("bg2", true));
    expect(running(registry)).toBe(true);
    feed(taskUpdated("bg1", { status: "completed", end_time: 1 }), taskNotification("bg1"));
    expect(running(registry)).toBe(true);
    feed(taskUpdated("bg2", { status: "failed", end_time: 2 }), taskNotification("bg2", "failed", "exit 1"));
    expect(running(registry)).toBe(false);
    feed(bgChanged([["bg3", "three"]]), taskStarted("bg3", true));
    expect(running(registry)).toBe(true);
    registry.clear();
    expect(running(registry)).toBe(false);
  });

  it("never lists foreground tasks, even though they emit the same task frames (REQ-008, AC-010)", () => {
    const { emitted, feed } = createRegistry();

    feed(
      taskStarted("fg", false, { task_type: "local_agent" }),
      taskProgress("fg"),
      taskUpdated("fg", { status: "completed" }),
      taskNotification("fg"),
    );

    expect(emitted).toEqual([]);
  });

  it("adds a task moved from the foreground to the background", () => {
    const { emitted, feed } = createRegistry();

    feed(taskStarted("agent-1", false, { task_type: "local_agent", description: "Review the diff" }));
    feed(taskUpdated("agent-1", { is_backgrounded: true }));

    expect(emitted).toEqual([running("agent-1", "Review the diff", "subagent")]);
  });

  it("lists a task started directly in the background without a background_tasks_changed frame", () => {
    const { emitted, feed } = createRegistry();

    feed(taskStarted("wf-1", true, { task_type: "local_workflow", description: "spec workflow" }));

    expect(emitted).toEqual([running("wf-1", "spec workflow", "workflow")]);
  });

  it.each([
    ["local_bash", "shell"],
    ["local_agent", "subagent"],
    ["local_workflow", "workflow"],
    ["monitor_mcp", "monitor"],
    ["monitor_ws", "monitor"],
    ["mcp_task", "other"],
    ["remote_agent", "other"],
    ["dream", "other"],
  ] as const)("maps raw task_type %s to kind %s", (taskType, kind) => {
    const { emitted, feed } = createRegistry();

    feed(bgChanged([["t", "task", taskType]]));

    expect(emitted[0]?.kind).toBe(kind);
  });

  it("does not end a task because it left the background set; a terminal frame does", () => {
    const { emitted, feed } = createRegistry();

    feed(bgChanged([["bg1", "one"]]), bgChanged([]));

    expect(emitted.map((task) => task.status)).toEqual(["running"]);
  });

  it.each([
    [{ status: "failed", error: "exit 3" }, "failed", "exit 3"],
    [{ status: "killed" }, "stopped", null],
  ] as const)("maps a terminal task_updated patch %o to %s", (patch, status, summary) => {
    const { emitted, feed } = createRegistry();

    feed(bgChanged([["bg1", "one"]]), taskUpdated("bg1", patch));

    expect(emitted.at(-1)).toEqual({ ...running("bg1", "one"), status, summary });
  });

  it.each([
    ["completed", "completed"],
    ["failed", "failed"],
    ["stopped", "stopped"],
  ] as const)("finishes a running task from task_notification status %s", (notificationStatus, status) => {
    const { emitted, feed } = createRegistry();

    feed(bgChanged([["bg1", "one"]]), taskNotification("bg1", notificationStatus, "summary text"));

    expect(emitted.at(-1)).toEqual({ ...running("bg1", "one"), status, summary: "summary text" });
  });

  describe("end reason and exit code from the notification (autobyteus-483, REQ-003)", () => {
    const TIME_LIMIT = 'Background command "Run the suite" was stopped after reaching its background time limit';

    it.each([
      ["completed", 'Background command "Run the suite" completed (exit code 0)', "completed", null, 0],
      ["failed", 'Background command "Run the suite" failed with exit code 1', "failed", null, 1],
      ["stopped", TIME_LIMIT, "stopped", "time_limit", null],
      ["stopped", 'Background command "Run the suite" was stopped because the system is running low on memory', "stopped", "low_memory", null],
      ["stopped", 'Background command "Run the suite" was stopped', "stopped", null, null],
    ] as const)("finishes a task from a %s notification %j", (notificationStatus, summary, status, endReason, exitCode) => {
      const { emitted, feed } = createRegistry();

      feed(bgChanged([["bg1", "Run the suite"]]), taskNotification("bg1", notificationStatus, summary));

      expect(emitted.at(-1)).toEqual({ ...running("bg1", "Run the suite"), status, summary, endReason, exitCode });
    });

    it("fills the end reason of a task a killed task_updated ended first (probe J/O frame order)", () => {
      const { emitted, feed } = createRegistry();

      feed(bgChanged([["bg1", "Run the suite"]]), taskUpdated("bg1", { status: "killed" }), taskNotification("bg1", "stopped", TIME_LIMIT));

      expect(emitted.slice(1)).toEqual([
        { ...running("bg1", "Run the suite"), status: "stopped" },
        { ...running("bg1", "Run the suite"), status: "stopped", summary: TIME_LIMIT, endReason: "time_limit" },
      ]);
    });

    it("ends a task whose worker restarted as run_ended", () => {
      const { emitted, feed } = createRegistry();

      feed(bgChanged([["bg1", "Run the suite"]]), { ...taskNotification("bg1", "stopped", ""), reason: "worker_restart" });

      expect(emitted.at(-1)).toEqual({ ...running("bg1", "Run the suite"), status: "stopped", endReason: "run_ended" });
    });
  });

  it("emits a terminal task only once when its summary is already known", () => {
    const { emitted, feed } = createRegistry();

    feed(bgChanged([["bg1", "one"]]), taskNotification("bg1"), taskNotification("bg1"), taskUpdated("bg1", { status: "completed" }));

    expect(emitted.map((task) => task.status)).toEqual(["running", "completed"]);
  });

  it("fills an empty description once the CLI reports one", () => {
    const { emitted, feed } = createRegistry();

    feed(taskUpdated("bg1", { is_backgrounded: true }), bgChanged([["bg1", "Late description"]]));

    expect(emitted).toEqual([
      { ...running("bg1", ""), kind: "other" },
      { ...running("bg1", "Late description"), kind: "other" },
    ]);
  });

  it("changes only the finished task when two run concurrently (AC-012)", () => {
    const { emitted, feed } = createRegistry();

    feed(bgChanged([["a", "first"], ["b", "second"]]), taskNotification("b"));

    expect(emitted.map((task) => [task.taskId, task.status])).toEqual([["a", "running"], ["b", "running"], ["b", "completed"]]);
  });

  it("marks running tasks stopped when the process ends, then forgets them (REQ-009, AC-011)", () => {
    const { registry, emitted, feed } = createRegistry();
    feed(bgChanged([["a", "first"], ["b", "second"]]), taskNotification("a"));
    emitted.length = 0;

    registry.clear();
    feed(taskNotification("b"));

    expect(emitted).toEqual([{ ...running("b", "second"), status: "stopped", endReason: "run_ended" }]);
  });

  it("keeps the completion notice queue working alongside the view (BEH-006)", () => {
    const { registry, feed } = createRegistry();

    feed(bgChanged([["bg1", "Nightly tests"]]), taskStarted("bg1", true, { description: "Nightly tests" }), taskNotification("bg1"));

    expect(registry.pendingCount).toBe(1);
    expect(registry.drainForProviderTurn()).toBe("Background task completed: Nightly tests (completed)");
  });
});

describe("ClaudeBackgroundTaskRegistry shell commands (DS-004, REQ-002, REQ-007)", () => {
  const COMMAND = "sleep 6 && echo BG_DONE";

  it("fills the command into the existing row once task_started names the tool_use (probe-bash-bg order, AC-001)", () => {
    const { emitted, feed } = createRegistry();

    feed(
      toolUse("toolu_1", "Bash", { command: COMMAND, description: "Probe background sleep", run_in_background: true }),
      bgChanged([["bmojuvt1t", "Probe background sleep"]]),
      taskStarted("bmojuvt1t", false, { description: "Probe background sleep", tool_use_id: "toolu_1" }),
      toolResult("toolu_1"),
    );

    expect(emitted).toEqual([
      running("bmojuvt1t", "Probe background sleep"),
      running("bmojuvt1t", "Probe background sleep", "shell", COMMAND),
    ]);
  });

  it("keeps the command through completion", () => {
    const { emitted, feed } = createRegistry();

    feed(
      toolUse("toolu_1", "Bash", { command: COMMAND, run_in_background: true }),
      bgChanged([["bg1", "Probe"]]),
      taskStarted("bg1", false, { tool_use_id: "toolu_1" }),
      toolResult("toolu_1"),
      taskNotification("bg1"),
    );

    expect(emitted.at(-1)).toEqual({
      ...running("bg1", "Probe", "shell", COMMAND), status: "completed", summary: "Background command completed (exit code 0)",
    });
  });

  it("includes the command in the first snapshot of a task started directly in the background", () => {
    const { emitted, feed } = createRegistry();

    feed(toolUse("toolu_1", "Bash", { command: COMMAND }), taskStarted("bg1", true, { tool_use_id: "toolu_1" }));

    expect(emitted).toEqual([running("bg1", "desc bg1", "shell", COMMAND)]);
  });

  it("gives a Monitor task its monitored command (probe-monitor, AC-002)", () => {
    const { emitted, feed } = createRegistry();
    const monitored = "for i in 1 2 3; do echo tick-$i; sleep 1; done";

    feed(
      toolUse("toolu_m", "Monitor", { command: monitored, description: "Tick monitor" }),
      bgChanged([["mon1", "Tick monitor"]]),
      taskStarted("mon1", false, { description: "Tick monitor", tool_use_id: "toolu_m" }),
    );

    expect(emitted.at(-1)).toEqual(running("mon1", "Tick monitor", "shell", monitored));
  });

  // autobyteus-622: Monitor and TaskStop are offered to Claude sessions; a monitor ends like any background task.
  it("ends a running monitor stopped by TaskStop, from the CLI's killed and stopped frames (live probe-taskstop, AC-003)", () => {
    const { emitted, feed } = createRegistry();
    const monitored = "while true; do echo beat; sleep 5; done";
    feed(
      toolUse("toolu_m", "Monitor", { command: monitored, description: "Heartbeat" }),
      bgChanged([["mon1", "Heartbeat"]]),
      taskStarted("mon1", false, { description: "Heartbeat", tool_use_id: "toolu_m" }),
      toolUse("toolu_s", "TaskStop", { task_id: "mon1" }),
      taskUpdated("mon1", { status: "killed" }),
      taskNotification("mon1", "stopped", "Monitor \"Heartbeat\" stopped"),
    );

    // Repeated snapshots (the command, then the summary, filled in) collapse to the path the view shows.
    expect(emitted.map((task) => task.status).filter((status, index, all) => index === 0 || all[index - 1] !== status))
      .toEqual(["running", "stopped"]);
    expect(emitted.at(-1)).toMatchObject({ taskId: "mon1", kind: "shell", command: monitored, status: "stopped" });
  });

  it("marks a running monitor stopped with end reason run_ended when the run's process ends (AC-004)", () => {
    const { registry, emitted, feed } = createRegistry();
    const monitored = "tail -f /tmp/app.log";
    feed(
      toolUse("toolu_m", "Monitor", { command: monitored, description: "App log" }),
      bgChanged([["mon1", "App log"]]),
      taskStarted("mon1", false, { description: "App log", tool_use_id: "toolu_m" }),
    );
    emitted.length = 0;

    registry.clear();

    expect(emitted).toEqual([{ ...running("mon1", "App log", "shell", monitored), status: "stopped", endReason: "run_ended" }]);
  });

  it("keeps the command of a task moved to the background after it started (UNK-001)", () => {
    const { emitted, feed } = createRegistry();

    feed(
      toolUse("toolu_1", "Bash", { command: "pnpm test" }),
      taskStarted("bg1", false, { tool_use_id: "toolu_1" }),
      taskUpdated("bg1", { is_backgrounded: true }),
    );

    expect(emitted).toEqual([running("bg1", "desc bg1", "shell", "pnpm test")]);
  });

  it("lists an auto-backgrounded foreground Bash with its command from the first snapshot (live CLI 2.1.283 frame order, UNK-001)", () => {
    const { emitted, feed } = createRegistry();
    const command = "python3 -c \"import time; time.sleep(25); print('AUTO_BG_DONE')\"";

    // CLAUDE_AUTO_BACKGROUND_TASKS=1: task_started (foreground) → background_tasks_changed → task_updated → tool_result.
    feed(
      toolUse("toolu_a", "Bash", { command, description: "Run Python sleep" }),
      taskStarted("byn7y7hqp", false, { description: "Run Python sleep", tool_use_id: "toolu_a" }),
      bgChanged([["byn7y7hqp", "Run Python sleep"]]),
      taskUpdated("byn7y7hqp", { is_backgrounded: true }),
      toolResult("toolu_a"),
      bgChanged([]),
      taskUpdated("byn7y7hqp", { status: "completed" }),
      taskNotification("byn7y7hqp"),
    );

    expect(emitted[0]).toEqual(running("byn7y7hqp", "Run Python sleep", "shell", command));
    expect(emitted.every((task) => task.command === command)).toBe(true);
    expect(emitted.at(-1)).toMatchObject({ status: "completed", command });
  });

  it("keeps the command exactly as the tool call gave it, including surrounding whitespace and newlines", () => {
    const { emitted, feed } = createRegistry();
    const heredoc = "cat <<'EOF' > out.txt\nhello\nEOF\n";

    feed(toolUse("toolu_1", "Bash", { command: heredoc }), taskStarted("bg1", true, { tool_use_id: "toolu_1" }));

    expect(emitted[0]?.command).toBe(heredoc);
  });

  it.each([
    ["no tool_use_id", {}],
    ["an unknown tool_use_id", { tool_use_id: "toolu_other" }],
  ])("leaves the command null when task_started has %s (REQ-004, AC-005)", (_label, extra) => {
    const { emitted, feed } = createRegistry();

    feed(toolUse("toolu_1", "Bash", { command: COMMAND }), bgChanged([["bg1", "Probe"]]), taskStarted("bg1", true, extra));

    expect(emitted).toEqual([running("bg1", "Probe")]);
  });

  it("leaves subagent tasks without a command (AC-005)", () => {
    const { emitted, feed } = createRegistry();

    feed(
      toolUse("toolu_a", "Agent", { prompt: "Review the diff", run_in_background: true }),
      taskStarted("agent-1", true, { task_type: "local_agent", description: "Review the diff", tool_use_id: "toolu_a" }),
    );

    expect(emitted).toEqual([running("agent-1", "Review the diff", "subagent")]);
  });

  it("forgets a tool call's command once its tool_result arrives (QR-001)", () => {
    const { emitted, feed } = createRegistry();

    feed(toolUse("toolu_1", "Bash", { command: "ls" }), toolResult("toolu_1"), taskStarted("late", true, { tool_use_id: "toolu_1" }));

    expect(emitted).toEqual([running("late", "desc late")]);
  });

  it("learns tool commands even while an interrupt is requested", () => {
    const { registry, emitted, feed } = createRegistry();

    registry.observeConversationFrame("assistant", toolUse("toolu_1", "Bash", { command: COMMAND }), true);
    feed(taskStarted("bg1", true, { tool_use_id: "toolu_1" }));

    expect(emitted).toEqual([running("bg1", "desc bg1", "shell", COMMAND)]);
  });

  it("forgets every command when the process ends (QR-001)", () => {
    const { registry, emitted, feed } = createRegistry();

    feed(
      toolUse("toolu_1", "Bash", { command: "first" }),
      taskStarted("fg", false, { tool_use_id: "toolu_1" }),
      toolUse("toolu_2", "Bash", { command: "second" }),
    );
    registry.clear();
    feed(taskUpdated("fg", { is_backgrounded: true }), taskStarted("bg2", true, { tool_use_id: "toolu_2" }));

    expect(emitted).toEqual([running("fg", "", "other"), running("bg2", "desc bg2")]);
  });
});
