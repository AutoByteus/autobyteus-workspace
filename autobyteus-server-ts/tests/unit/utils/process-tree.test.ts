import { afterEach, describe, expect, it, vi } from "vitest";

const spawnSync = vi.hoisted(() => vi.fn());
vi.mock("node:child_process", () => ({ spawnSync }));

import {
  everyGroupMemberEnded,
  parseProcessTable,
  processGroupsInactive,
  processTableTimedOut,
  readProcessTable,
  selectDescendantPidsInGroup,
  selectDescendantProcessGroups,
  signalProcessGroups,
} from "../../../src/utils/process-tree.js";

// pid ppid pgid. The server (100) spawned AGY (200) without detaching, so AGY shares the server's group.
const PROCESS_TABLE = `
  PID  PPID  PGID
    1     0     1
  100     1   100
  200   100   100
  201   200   100
  300   200   300
  301   300   300
  302   301   300
  400   200   400
  401   400   400
  500   200   900
  700   200     1
  900     1   900
  600     1   600
  601   600   600
  101     1   100
garbage line
`;
const rows = parseProcessTable(PROCESS_TABLE);

afterEach(() => { vi.restoreAllMocks(); spawnSync.mockReset(); });

describe("descendant process-group selection", () => {
  it("selects only groups led by a live descendant of the root", () => {
    expect(selectDescendantProcessGroups(rows, 200, [100])).toEqual([300, 400]);
  });

  it("never selects excluded groups, pgid <= 1, foreign-led or unrelated groups", () => {
    const groups = selectDescendantProcessGroups(rows, 200, [100, 300]);
    expect(groups).toEqual([400]);
    for (const excluded of [100, 300, 1, 900, 600]) expect(groups).not.toContain(excluded);
  });

  it("selects the server's descendant-led groups from the server root", () => {
    expect(selectDescendantProcessGroups(rows, 100, [100])).toEqual([300, 400]);
  });

  it("finds nothing once the root is gone from the process table (its groups reparented)", () => {
    const afterCrash = parseProcessTable("  300     1   300\n  301   300   300\n  100     1   100\n");
    expect(selectDescendantProcessGroups(afterCrash, 200, [100])).toEqual([]);
  });
});

describe("descendant pids in one group", () => {
  it("selects the root's descendants in its own group, never the root or a non-descendant member", () => {
    expect(selectDescendantPidsInGroup(rows, 100, 100)).toEqual([200, 201]);
  });

  it("selects nothing when the root has no descendants in that group", () => {
    expect(selectDescendantPidsInGroup(rows, 600, 100)).toEqual([]);
  });
});

describe("process-table reading", () => {
  const psResult = (stdout: string, pid = 999) => ({ pid, stdout, status: 0, signal: null, error: undefined });

  it("reads through one bounded ps call", () => {
    spawnSync.mockReturnValue(psResult(PROCESS_TABLE));
    expect(readProcessTable()).toEqual(rows);
    expect(spawnSync).toHaveBeenCalledWith("ps", ["-A", "-o", "pid=,ppid=,pgid="],
      expect.objectContaining({ encoding: "utf8", timeout: 2000 }));
  });

  it("drops the ps reader's own row, so the caller never selects its reader", () => {
    // The reader (999) is the server's (100) child in the server's group and lists itself.
    spawnSync.mockReturnValue(psResult(`${PROCESS_TABLE}  999   100   100\n`, 999));
    const table = readProcessTable();
    expect(table.map((row) => row.pid)).not.toContain(999);
    expect(selectDescendantPidsInGroup(table, 100, 100)).toEqual([200, 201]);
  });

  it("throws when the table cannot be read", () => {
    spawnSync.mockReturnValue({ pid: 0, stdout: "", status: null, signal: null, error: new Error("spawn ps ENOENT") });
    expect(() => readProcessTable()).toThrow("ENOENT");
    spawnSync.mockReturnValue({ pid: 999, stdout: "", status: 1, signal: null, error: undefined });
    expect(() => readProcessTable()).toThrow("ps exited with 1");
  });

  // autobyteus-685 E-7: only a timeout is a timeout (the AGY Stop reads once more on it, nothing else).
  it("tells a timeout from an exit or a spawn error", () => {
    const failureOf = (result: unknown) => { spawnSync.mockReturnValue(result); try { readProcessTable(); } catch (error) { return error; } return null; };
    expect(processTableTimedOut(failureOf({ pid: 999, stdout: "", status: null, signal: "SIGTERM", error: Object.assign(new Error("spawnSync ps ETIMEDOUT"), { code: "ETIMEDOUT" }) }))).toBe(true);
    expect(processTableTimedOut(failureOf({ pid: 999, stdout: "", status: 1, signal: null, error: undefined }))).toBe(false);
    expect(processTableTimedOut(failureOf({ pid: 0, stdout: "", status: null, signal: null, error: Object.assign(new Error("spawnSync ps ENOENT"), { code: "ENOENT" }) }))).toBe(false);
    expect(processTableTimedOut(new Error("ps did not answer within 2 s"))).toBe(false);
  });

  // autobyteus-685 E-2 (FU-A2): each cause is named, and the underlying error is kept as the cause.
  it.each([
    ["a timeout", { pid: 999, stdout: "", status: null, signal: "SIGTERM", error: Object.assign(new Error("spawnSync ps ETIMEDOUT"), { code: "ETIMEDOUT" }) }, "ps did not answer within 2 s"],
    ["a spawn error", { pid: 0, stdout: "", status: null, signal: null, error: Object.assign(new Error("spawnSync ps ENOENT"), { code: "ENOENT" }) }, "ps could not start (ENOENT)"],
    ["a non-zero exit", { pid: 999, stdout: "", status: 2, signal: null, error: undefined }, "ps exited with 2"],
    ["a signal", { pid: 999, stdout: "", status: null, signal: "SIGKILL", error: undefined }, "ps exited with SIGKILL"],
  ])("names %s", (_case, result, message) => {
    spawnSync.mockReturnValue(result);
    let thrown: unknown;
    try { readProcessTable(); } catch (error) { thrown = error; }
    expect((thrown as Error).message).toBe(message);
    expect((thrown as Error).cause).toBe(result.error);
  });
});

describe("process-group signalling", () => {
  it("signals each group by negative pgid and keeps going when one group is gone or not permitted", () => {
    const signalled: number[] = [];
    vi.spyOn(process, "kill").mockImplementation(((pid: number) => {
      signalled.push(pid);
      if (pid === -300) throw Object.assign(new Error("gone"), { code: "ESRCH" });
      if (pid === -400) throw Object.assign(new Error("denied"), { code: "EPERM" });
      return true;
    }) as typeof process.kill);

    expect(() => signalProcessGroups([300, 400, 500], "SIGTERM")).toThrow("Exact process-group signal failed");
    expect(signalled).toEqual([-300, -400, -500]);
  });

  it("treats only ESRCH as proof that a group is gone", () => {
    vi.spyOn(process, "kill").mockImplementation(((pid: number) => {
      if (pid === -300) throw Object.assign(new Error("gone"), { code: "ESRCH" });
      if (pid === -400) throw Object.assign(new Error("denied"), { code: "EPERM" });
      return true;
    }) as typeof process.kill);

    expect(processGroupsInactive([300])).toBe(true);
    expect(processGroupsInactive([300, 500])).toBe(false);
    expect(() => processGroupsInactive([400])).toThrow("denied");
  });
});

it("accepts only a confirmed zombie-only process group after a kill", () => {
  for (const [stdout, expected] of [["43 S\n42 Z\n42 Z+", true], ["42 Z\n42 S", false], ["43 Z", false]] as const) {
    spawnSync.mockReturnValueOnce({ status: 0, stdout });
    expect(everyGroupMemberEnded(42)).toBe(expected);
  }
  spawnSync.mockReturnValueOnce({ status: 1 });
  expect(everyGroupMemberEnded(42)).toBe(false);
});
