import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgyBackgroundTaskMonitor } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-background-task-monitor.js";
import type { AgyTaskExitMessageScan } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-task-exit-message-reader.js";
import type { AgentBackgroundTask } from "../../../../../src/agent-execution/domain/agent-background-task.js";

const conversation = "4e9ce167-65fe-4808-8472-494eae8e7a80";
const STARTED_AT = "2026-09-29T16:48:20.000Z";
const EMPTY: AgyTaskExitMessageScan = { settledFiles: [], exits: [], problem: null };
const daemon = { stepIndex: 2, toolName: "run_command", commandLine: "sleep 20; echo done > marker" };

const setup = () => {
  const emitted: AgentBackgroundTask[][] = [];
  const scans: AgyTaskExitMessageScan[] = [];
  const scanExitMessages = vi.fn((_skip: ReadonlySet<string>) => scans.shift() ?? EMPTY);
  const monitor = new AgyBackgroundTaskMonitor({
    runId: "run-1", conversationId: conversation, emit: (tasks) => emitted.push([...tasks]),
    scanExitMessages, pollIntervalMs: 2_000, now: () => new Date(STARTED_AT),
  });
  return { monitor, emitted, scans, scanExitMessages };
};

const running: AgentBackgroundTask = {
  taskId: `${conversation}/task-2`, kind: "shell", description: daemon.commandLine, command: daemon.commandLine,
  status: "running", summary: null, endReason: null, exitCode: null, startedAt: STARTED_AT,
};

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe("AgyBackgroundTaskMonitor (DS-003)", () => {
  it("lists a daemon left open at turn end as a running shell task whose command is its command line (REQ-003)", () => {
    const { monitor, emitted } = setup();

    monitor.track([daemon, { stepIndex: 4, toolName: "browser_subagent", commandLine: null }]);

    expect(emitted).toEqual([[running, { ...running, taskId: `${conversation}/task-4`, kind: "other", description: "browser_subagent", command: null }]]);
  });

  // autobyteus-473/517 (REQ-003): a viewer that opens the run later starts from every task of the run, running and
  // ended, each as its latest snapshot, like the Claude and native views.
  it("lists every task of the run with its latest snapshot: running, then ended by its exit or by AGY's stop", async () => {
    const { monitor, scans } = setup();
    expect(monitor.list()).toEqual([]);
    const second = { stepIndex: 5, toolName: "run_command", commandLine: "pnpm test" };
    monitor.track([daemon, second]);
    const secondRunning = { ...running, taskId: `${conversation}/task-5`, description: "pnpm test", command: "pnpm test" };
    expect(monitor.list()).toEqual([running, secondRunning]);
    scans.push({ settledFiles: ["m.json"], exits: [{ stepIndex: 2, exitCode: 3, summary: "The command exited with code 3." }], problem: null });
    await vi.advanceTimersByTimeAsync(0);
    const failed = { ...running, status: "failed", summary: "The command exited with code 3.", exitCode: 3 };
    expect(monitor.list()).toEqual([failed, secondRunning]);
    // A later turn that reports the ended step open again does not bring it back as running.
    monitor.track([daemon]);
    expect(monitor.list()).toEqual([failed, secondRunning]);

    monitor.stopAll();
    expect(monitor.list()).toEqual([failed, { ...secondRunning, status: "stopped", endReason: "run_ended" }]);
  });

  it("lists a running task from track until its exit, and none after AGY stops (the view the running count derives from)", async () => {
    const running = (monitor: { list(): readonly { status: string }[] }) => monitor.list().filter((task) => task.status === "running").length;
    const { monitor, scans } = setup();
    expect(running(monitor)).toBe(0);
    monitor.track([daemon]);
    expect(running(monitor)).toBe(1);
    scans.push({ settledFiles: ["m.json"], exits: [{ stepIndex: 2, exitCode: 0, summary: "The command exited with code 0." }], problem: null });
    await vi.advanceTimersByTimeAsync(0);
    expect(running(monitor)).toBe(0);

    const stopped = setup();
    stopped.monitor.track([daemon]);
    stopped.monitor.stopAll();
    expect(running(stopped.monitor)).toBe(0);
  });

  it("marks the task completed when AGY writes exit code 0, without another turn (AC-013a)", async () => {
    const { monitor, emitted, scans } = setup();
    monitor.track([daemon]);
    await vi.advanceTimersByTimeAsync(0);
    expect(emitted).toHaveLength(1);

    scans.push({ settledFiles: ["m.json"], exits: [{ stepIndex: 2, exitCode: 0, summary: "The command exited with code 0." }], problem: null });
    await vi.advanceTimersByTimeAsync(2_000);

    expect(emitted[1]).toEqual([{ ...running, status: "completed", summary: "The command exited with code 0.", exitCode: 0 }]);
  });

  it("marks the task failed for a non-zero exit code (AC-013b)", async () => {
    const { monitor, emitted, scans } = setup();
    scans.push({ settledFiles: ["m.json"], exits: [{ stepIndex: 2, exitCode: 3, summary: "The command exited with code 3." }], problem: null });

    monitor.track([daemon]);
    await vi.advanceTimersByTimeAsync(0);

    expect(emitted[1]).toEqual([{ ...running, status: "failed", summary: "The command exited with code 3.", exitCode: 3 }]);
  });

  it("stops polling once no task is running", async () => {
    const { monitor, scans, scanExitMessages } = setup();
    scans.push({ settledFiles: ["m.json"], exits: [{ stepIndex: 2, exitCode: 0, summary: null }], problem: null });
    monitor.track([daemon]);
    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(20_000);

    expect(scanExitMessages).toHaveBeenCalledTimes(1);
  });

  it("does not re-read settled files and matches an exit seen before its step was tracked", async () => {
    const { monitor, emitted, scans, scanExitMessages } = setup();
    monitor.track([{ ...daemon, stepIndex: 1 }]);
    scans.push({ settledFiles: ["early.json"], exits: [{ stepIndex: 2, exitCode: 0, summary: "early" }], problem: null });
    await vi.advanceTimersByTimeAsync(0);

    monitor.track([daemon]);
    await vi.advanceTimersByTimeAsync(0);

    expect(emitted.at(-1)).toEqual([{ ...running, status: "completed", summary: "early", exitCode: 0 }]);
    expect([...scanExitMessages.mock.calls[1]![0]]).toEqual(["early.json"]);
  });

  it("keeps a task running while messages are unreadable, logs once, and marks it stopped when AGY stops (fail-safe)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { monitor, emitted, scans } = setup();
    scans.push({ ...EMPTY, problem: "LIST_FAILED:EACCES" }, { ...EMPTY, problem: "LIST_FAILED:EACCES" });
    monitor.track([daemon]);
    await vi.advanceTimersByTimeAsync(4_000);
    expect(emitted).toEqual([[running]]);
    expect(warn).toHaveBeenCalledTimes(1);

    monitor.stopAll();

    expect(emitted[1]).toEqual([{ ...running, status: "stopped", endReason: "run_ended" }]);
  });

  it("watches nothing after stopAll until a later program reports a task (AC-013c; autobyteus-925 AC-016)", async () => {
    const { monitor, emitted, scans, scanExitMessages } = setup();
    monitor.track([daemon]);
    monitor.stopAll();
    scans.push({ settledFiles: ["m.json"], exits: [{ stepIndex: 2, exitCode: 0, summary: null }], problem: null });
    const stopped = { ...running, status: "stopped", endReason: "run_ended" };

    await vi.advanceTimersByTimeAsync(10_000);
    monitor.stopAll();
    expect(emitted).toEqual([[running], [stopped]]);
    expect(scanExitMessages).not.toHaveBeenCalled();

    monitor.track([{ ...daemon, stepIndex: 9 }]);
    const second = { ...running, taskId: `${conversation}/task-9` };
    expect(emitted[2]).toEqual([second]);
    expect(monitor.list()).toEqual([stopped, second]);
    monitor.stopAll();
    expect(monitor.list()).toEqual([stopped, { ...second, status: "stopped", endReason: "run_ended" }]);
  });

  it("treats a throwing scanner as unreadable rather than failing", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { monitor, emitted, scanExitMessages } = setup();
    scanExitMessages.mockImplementation(() => { throw new Error("boom"); });

    monitor.track([daemon]);
    await vi.advanceTimersByTimeAsync(2_000);

    expect(emitted).toEqual([[running]]);
  });
});
