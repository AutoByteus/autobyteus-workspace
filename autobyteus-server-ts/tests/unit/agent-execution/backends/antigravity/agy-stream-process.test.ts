import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeChild extends EventEmitter {
  readonly stdout = new PassThrough();
  readonly stderr = new PassThrough();
  readonly written: string[] = [];
  readonly stdin = {
    writable: true,
    write: (line: string, callback: (error?: Error | null) => void) => { this.written.push(line); callback(null); return true; },
  };
  readonly kill = vi.fn((signal: NodeJS.Signals) => { this.signalCode = signal; queueMicrotask(() => this.emit("close", null, signal)); return true; });
  readonly pid = 4242;
  exitCode: number | null = null;
  signalCode: NodeJS.Signals | null = null;
  /** Deliver stdout synchronously so fake timers do not need to drive stream I/O. */
  emitLine(message: unknown): void { this.stdout.emit("data", `${JSON.stringify(message)}\n`); }
}

const children = vi.hoisted(() => [] as unknown[]);
const ps = vi.hoisted(() => ({ spawnSync: vi.fn() }));
vi.mock("node:child_process", () => ({
  spawn: vi.fn(() => { const child = new FakeChild(); children.push(child); return child; }),
  spawnSync: ps.spawnSync,
}));
const groups = vi.hoisted(() => ({ table: vi.fn((): unknown[] => []), signal: vi.fn(), inactive: vi.fn(() => true), realTable: null as null | (() => unknown[]) }));
vi.mock("../../../../../src/utils/process-tree.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../../../src/utils/process-tree.js")>();
  groups.realTable = actual.readProcessTable;
  return {
  ...actual,
  readProcessTable: groups.table,
  signalProcessGroups: groups.signal,
  processGroupsInactive: groups.inactive,
  };
});
/** A process table where AGY (4242, in this server's group) leads nothing and each pgid is led by an AGY child. */
const tableWithAgyGroups = (pgids: readonly number[]) => [
  { pid: process.pid, ppid: 1, pgid: process.pid },
  { pid: 4242, ppid: process.pid, pgid: process.pid },
  ...pgids.flatMap((pgid) => [{ pid: pgid, ppid: 4242, pgid }, { pid: pgid + 1, ppid: pgid, pgid }]),
];

import { spawn } from "node:child_process";
import { AgyStreamProcess } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-stream-process.js";
import type { AgyStreamMessage } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-stream-message.js";

const conversationId = "conversation-a";
const startInput = { capsulePath: "/tmp/capsule", agentName: "agent", workspacePath: "/tmp/workspace",
  model: "gemini-3.8-flash-low", conversationId };

const startProcess = async () => {
  const process = new AgyStreamProcess();
  const started = process.start(startInput);
  const child = children.at(-1) as FakeChild;
  child.emitLine({ event: "init", conversation_id: conversationId, init: {} });
  await started;
  const messages: AgyStreamMessage[] = [];
  const closes: Error[] = [];
  process.subscribe((message) => messages.push(message));
  process.onClose((error) => closes.push(error));
  return { process, child, messages, closes };
};

describe("AgyStreamProcess turn liveness", () => {
  beforeEach(() => { children.length = 0; groups.table.mockReset().mockReturnValue([]); groups.signal.mockReset(); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("keeps a silent turn alive past five minutes and completes it on the later result", async () => {
    const run = await startProcess();
    await run.process.sendUserMessage("start pnpm dev and keep working");
    expect(run.child.written).toHaveLength(1);
    run.child.emitLine({ event: "step_update", step_update: { conversation_id: conversationId,
      step_index: 2, step_type: "tool", state: "ACTIVE", tool_name: "run_command" } });

    await vi.advanceTimersByTimeAsync(30 * 60_000);

    expect(run.child.kill).not.toHaveBeenCalled();
    expect(run.closes).toEqual([]);
    run.child.emitLine({ event: "result", result: { conversation_id: conversationId, status: "SUCCESS" } });
    expect(run.messages.map((message) => message.event)).toEqual(["step_update", "result"]);
    await run.process.sendUserMessage("next turn");
    expect(run.child.written).toHaveLength(2);
    expect(run.child.kill).not.toHaveBeenCalled();
  });

  it("still fails and stops the process when AGY exits mid-turn", async () => {
    const run = await startProcess();
    await run.process.sendUserMessage("work");
    run.child.emit("close", 1, null);
    expect(run.closes).toHaveLength(1);
    expect(run.closes[0]?.message).toContain("AGY process exited (1)");
    expect(run.child.kill).not.toHaveBeenCalled();
  });

  it("keeps the startup readiness timeout", async () => {
    const process = new AgyStreamProcess();
    const started = process.start(startInput);
    const rejection = expect(started).rejects.toThrow("AGY_STARTUP_TIMEOUT");
    await vi.advanceTimersByTimeAsync(60_000);
    await rejection;
    expect((children.at(-1) as FakeChild).kill).toHaveBeenCalledWith("SIGTERM");
  });
});

// autobyteus-718 (REQ-003, AC-002): agy 1.5.22 answers an unknown `--conversation` with a `result` before `init`, then exits 1
// (the probe's exact lines, evidence/IMP-agy-unknown-conversation-probe-706.txt).
describe("AgyStreamProcess startup refusals", () => {
  beforeEach(() => { children.length = 0; groups.table.mockReset().mockReturnValue([]); groups.signal.mockReset(); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const unknown = "00000000-0000-4000-8000-000000000000";

  it("fails the start with the CLI's status and reason when a result comes before init; the exit after it does not replace it", async () => {
    const process = new AgyStreamProcess();
    const closes: Error[] = [];
    process.onClose((error) => closes.push(error));
    const started = process.start({ ...startInput, conversationId: unknown });
    const child = children.at(-1) as FakeChild;
    child.stderr.emit("data", `error: conversation "${unknown}" not found\n`);
    child.emitLine({ event: "result", result: { conversation_id: unknown, status: "ERROR", response: "",
      error: `conversation "${unknown}" not found`, duration_seconds: 0.0000785, num_turns: 0,
      usage: { input_tokens: 0, output_tokens: 0, thinking_tokens: 0, cache_read_tokens: 0, total_tokens: 0 }, finished_reason: "error" } });
    child.emit("close", 1, null);
    const error = await started.catch((cause: unknown) => cause);
    expect(error).toMatchObject({ name: "AgyStartupRefusedError", status: "ERROR", reason: `conversation "${unknown}" not found`,
      message: `AGY_STARTUP_REFUSED: conversation "${unknown}" not found` });
    expect(closes[0]).toBe(error);
  });

  it("states the status when the CLI gives no reason", async () => {
    const process = new AgyStreamProcess();
    const started = process.start(startInput);
    (children.at(-1) as FakeChild).emitLine({ event: "result", result: { status: "ERROR" } });
    await expect(started).rejects.toThrow("AGY_STARTUP_REFUSED: Antigravity CLI ended with ERROR before it started.");
  });

  it("keeps AGY_STREAM_BEFORE_INIT for any other event before init", async () => {
    const process = new AgyStreamProcess();
    const started = process.start(startInput);
    (children.at(-1) as FakeChild).emitLine({ event: "step_update", step_update: { conversation_id: conversationId, step_index: 0 } });
    const error = await started.catch((cause: unknown) => cause);
    expect(error).toMatchObject({ message: "AGY_STREAM_BEFORE_INIT" });
    expect((error as Error).name).toBe("Error");
  });
});

describe("AgyStreamProcess stop cleans up AGY background process groups", () => {
  beforeEach(() => { children.length = 0; groups.table.mockReset().mockReturnValue([]); groups.signal.mockReset(); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("SIGTERMs AGY's background groups before AGY, then SIGKILLs the same groups after a short delay", async () => {
    const run = await startProcess();
    groups.table.mockReturnValue(tableWithAgyGroups([300, 400]));
    groups.inactive.mockImplementation(groups => groups.length === 0);

    run.process.stop();

    expect(groups.table).toHaveBeenCalledOnce();
    expect(groups.signal).toHaveBeenCalledWith([300, 400], "SIGTERM");
    expect(run.child.kill).toHaveBeenCalledWith("SIGTERM");
    expect(groups.signal.mock.invocationCallOrder[0]).toBeLessThan(run.child.kill.mock.invocationCallOrder[0]!);
    expect(groups.signal).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1_500);
    expect(groups.signal).toHaveBeenLastCalledWith([300, 400], "SIGKILL");
    groups.inactive.mockReturnValue(true);
    await vi.advanceTimersByTimeAsync(100);
    await run.process.stop();
    expect(groups.table).toHaveBeenCalledTimes(1);
    groups.inactive.mockReturnValue(true);
  });

  it("skips process-table access on Windows and still stops AGY itself", async () => {
    vi.spyOn(process, "platform", "get").mockReturnValue("win32");
    try {
      const run = await startProcess();
      run.process.stop();
      expect(groups.table).not.toHaveBeenCalled();
      expect(groups.signal).not.toHaveBeenCalled();
      expect(run.child.kill).toHaveBeenCalledWith("SIGTERM");
      await vi.advanceTimersByTimeAsync(100);
    } finally { vi.restoreAllMocks(); }
  });

  it("does not look for groups when AGY already exited on its own, but still reports the failure", async () => {
    const run = await startProcess();
    run.child.exitCode = 1;
    run.child.emit("close", 1, null);

    expect(run.closes).toHaveLength(1);
    expect(groups.table).not.toHaveBeenCalled();
    expect(groups.signal).not.toHaveBeenCalled();
  });

  it("cleans up groups when AutoByteus stops a live AGY after a stream protocol failure", async () => {
    const run = await startProcess();
    groups.table.mockReturnValue(tableWithAgyGroups([300]));
    run.child.stdout.emit("data", "not json\n");

    expect(run.closes).toHaveLength(1);
    expect(groups.signal).toHaveBeenCalledWith([300], "SIGTERM");
    expect(run.child.kill).toHaveBeenCalledWith("SIGTERM");
  });

  it("still stops its exact child independently when group discovery fails; keeps failed ownership proof", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const run = await startProcess();
      groups.table.mockImplementation(() => { throw new Error("ps timed out"); });

      const failed = expect(run.process.stop()).rejects.toThrow("background ownership discovery remains unconfirmed");
      expect(run.child.kill).toHaveBeenCalledWith("SIGTERM");
      await vi.advanceTimersByTimeAsync(100); await failed;
      await expect(run.process.stop()).rejects.toThrow("background ownership discovery remains unconfirmed");
      expect(groups.signal).not.toHaveBeenCalled();
    } finally { warn.mockRestore(); }
  });
});

// autobyteus-685 E-2 (FU-A2): a Stop that cannot read the process table names why, through the real `readProcessTable`.
describe("AgyStreamProcess Stop names the process table's cause", () => {
  beforeEach(() => { vi.useFakeTimers(); children.length = 0; groups.signal.mockReset(); groups.inactive.mockReset().mockReturnValue(true); });
  afterEach(() => { vi.useRealTimers(); groups.table.mockReset().mockReturnValue([]); ps.spawnSync.mockReset(); });

  it.each([
    ["ps times out", { pid: 999, stdout: "", status: null, signal: "SIGTERM", error: Object.assign(new Error("spawnSync ps ETIMEDOUT"), { code: "ETIMEDOUT" }) },
      "AGY exact background ownership discovery remains unconfirmed: ps did not answer within 2 s."],
    ["ps exits non-zero", { pid: 999, stdout: "", status: 1, signal: null, error: undefined },
      "AGY exact background ownership discovery remains unconfirmed: ps exited with 1."],
    ["ps cannot start", { pid: 0, stdout: "", status: null, signal: null, error: Object.assign(new Error("spawnSync ps EAGAIN"), { code: "EAGAIN" }) },
      "AGY exact background ownership discovery remains unconfirmed: ps could not start (EAGAIN)."],
  ])("when %s", async (_case, result, message) => {
    const run = await startProcess();
    groups.table.mockImplementation(() => groups.realTable!());
    ps.spawnSync.mockReturnValue(result);
    const failed = run.process.stop().then(() => null, (error: unknown) => error);
    await vi.advanceTimersByTimeAsync(100);
    const error = await failed as AggregateError;
    expect(error).toBeInstanceOf(AggregateError);
    expect(error.message).toBe(message);
    expect((error.errors[0] as Error).cause).toBe(result.error);
    expect(run.child.kill).toHaveBeenCalledWith("SIGTERM");
  });
});

// autobyteus-685 E-7 (SR-012): a `ps` timeout is read once more with the same limit; nothing else is retried.
describe("AgyStreamProcess Stop reads the process table once more on a timeout", () => {
  const timedOut = { pid: 999, stdout: "", status: null, signal: "SIGTERM", error: Object.assign(new Error("spawnSync ps ETIMEDOUT"), { code: "ETIMEDOUT" }) };
  const answered = (table: string) => ({ pid: 998, stdout: table, status: 0, signal: null, error: undefined });
  beforeEach(() => { vi.useFakeTimers(); children.length = 0; groups.signal.mockReset(); groups.inactive.mockReset().mockReturnValue(true); });
  afterEach(() => { vi.useRealTimers(); groups.table.mockReset().mockReturnValue([]); ps.spawnSync.mockReset(); });

  it("a first timeout, then an answer: the Stop succeeds and stops the groups the answer shows", async () => {
    const run = await startProcess();
    groups.table.mockImplementation(() => groups.realTable!());
    const table = [`${process.pid} 1 ${process.pid}`, `4242 ${process.pid} ${process.pid}`, "300 4242 300", "301 300 300"].join("\n");
    ps.spawnSync.mockReturnValueOnce(timedOut).mockReturnValueOnce(answered(table));
    const stopped = run.process.stop();
    await vi.advanceTimersByTimeAsync(100);
    await expect(stopped).resolves.toBeUndefined();
    expect(ps.spawnSync).toHaveBeenCalledTimes(2);
    expect(ps.spawnSync.mock.calls.map((call) => call[2]?.timeout)).toEqual([2000, 2000]);
    expect(groups.signal).toHaveBeenCalledWith([300], "SIGTERM");
  });

  it("two timeouts: the Stop fails with the named cause", async () => {
    const run = await startProcess();
    groups.table.mockImplementation(() => groups.realTable!());
    ps.spawnSync.mockReturnValue(timedOut);
    const failed = run.process.stop().then(() => null, (error: unknown) => error);
    await vi.advanceTimersByTimeAsync(100);
    expect(((await failed) as Error).message).toBe("AGY exact background ownership discovery remains unconfirmed: ps did not answer within 2 s.");
    expect(ps.spawnSync).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["a non-zero exit", { pid: 999, stdout: "", status: 1, signal: null, error: undefined }, "ps exited with 1"],
    ["a spawn error", { pid: 0, stdout: "", status: null, signal: null, error: Object.assign(new Error("spawnSync ps EAGAIN"), { code: "EAGAIN" }) }, "ps could not start (EAGAIN)"],
  ])("%s is not retried", async (_case, result, cause) => {
    const run = await startProcess();
    groups.table.mockImplementation(() => groups.realTable!());
    ps.spawnSync.mockReturnValue(result);
    const failed = run.process.stop().then(() => null, (error: unknown) => error);
    await vi.advanceTimersByTimeAsync(100);
    expect(((await failed) as Error).message).toContain(cause);
    expect(ps.spawnSync).toHaveBeenCalledTimes(1);
  });
});

describe("AgyStreamProcess launch arguments", () => {
  beforeEach(() => { children.length = 0; vi.mocked(spawn).mockClear(); });

  it.each([["new", null], ["resumed", conversationId]] as const)(
    "always passes --dangerously-skip-permissions for a %s conversation", async (_kind, id) => {
      const process = new AgyStreamProcess();
      const started = process.start({ ...startInput, conversationId: id });
      (children.at(-1) as FakeChild).emitLine({ event: "init", conversation_id: conversationId, init: {} });
      await started;
      const argv = vi.mocked(spawn).mock.calls.at(-1)?.[1] as string[];
      expect(argv).toContain("--dangerously-skip-permissions");
      expect(argv).toContain(id ? "--conversation" : "--new-project");
      process.stop();
    });
});
