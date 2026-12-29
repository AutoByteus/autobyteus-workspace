import { EventEmitter } from "node:events";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CodexAppServerClient } from "../../../../../src/runtime-management/codex/client/codex-app-server-client.js";
import {
  describeCodexAppServerSpawnFailure,
} from "../../../../../src/runtime-management/codex/client/codex-app-server-process-failure.js";

const spawnMock = vi.hoisted(() => vi.fn());
const spawnSyncMock = vi.hoisted(() => vi.fn(() => ({ status: 0 })));
const processTree = vi.hoisted(() => ({ signalProcessGroups: vi.fn(), processGroupsInactive: vi.fn(() => true) }));

vi.mock("node:child_process", () => ({ spawn: spawnMock, spawnSync: spawnSyncMock }));
vi.mock("../../../../../src/utils/process-tree.js", () => processTree);

/** `pid: null`: the spawn failed (Node leaves `pid` undefined). */
type MockStdin = EventEmitter & { write: ReturnType<typeof vi.fn>; end: ReturnType<typeof vi.fn> };
type MockChild = EventEmitter & Record<string, unknown> & { stdin: MockStdin };
const mockChildProcess = (pid: number | null = 4321): MockChild => {
  const child = new EventEmitter() as MockChild;
  child.pid = pid ?? undefined;
  child.stdin = Object.assign(new EventEmitter(), { write: vi.fn(), end: vi.fn() });
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  child.kill = vi.fn();
  return child;
};

const startedClient = async (child = mockChildProcess()) => {
  spawnMock.mockReturnValue(child);
  const client = new CodexAppServerClient({ command: "test-owned-codex", args: ["app-server"], cwd: "/test-owned" });
  await client.start();
  return { child, client };
};

/** The app-server's group: `members` stay after the spawned process exits until this is set to 0. */
const group = { members: 1 };

describe("CodexAppServerClient stop (autobyteus-43)", () => {
  beforeEach(() => {
    spawnMock.mockReset(); spawnSyncMock.mockClear();
    processTree.signalProcessGroups.mockReset(); processTree.processGroupsInactive.mockReset();
    group.members = 1;
    processTree.processGroupsInactive.mockImplementation(() => group.members === 0);
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("spawns in its own process group on POSIX and remembers its pid", async () => {
    const { client } = await startedClient();
    expect(spawnMock.mock.calls[0]?.[2]).toMatchObject({ detached: true });
    expect(client.processId).toBe(4321);
    expect(client.isGone).toBe(false);
  });

  it("stops gracefully: stdin EOF and SIGTERM to the group; resolves once the process exited and its group is empty", async () => {
    const { child, client } = await startedClient();
    processTree.signalProcessGroups.mockImplementation((_groups: number[], signal: string) => {
      if (signal === "SIGTERM") queueMicrotask(() => { group.members = 0; child.emit("exit", 0, null); child.emit("close", 0, null); });
    });
    const closing = client.close();
    await vi.advanceTimersByTimeAsync(50);
    await closing;
    expect(child.stdin.end).toHaveBeenCalledOnce();
    expect(processTree.signalProcessGroups.mock.calls).toEqual([[[4321], "SIGTERM"]]);
    expect(client.isGone).toBe(true);
    expect(client.exitStatus).toEqual({ code: 0, signal: null });
  });

  it("tells its close listeners of the intentional close when the stdio closes after the exit was proven", async () => {
    const { child, client } = await startedClient();
    const onClose = vi.fn(); client.onClose(onClose);
    processTree.signalProcessGroups.mockImplementation(() => queueMicrotask(() => { group.members = 0; child.emit("exit", 0, null); }));
    const closing = client.close();
    await vi.advanceTimersByTimeAsync(50); await closing;
    expect(onClose).not.toHaveBeenCalled();
    child.emit("close", 0, null);
    expect(onClose).toHaveBeenCalledExactlyOnceWith(null);
  });

  it("forces SIGKILL to the group after 2 s and keeps waiting for the group to empty", async () => {
    const { child, client } = await startedClient();
    processTree.signalProcessGroups.mockImplementation((_groups: number[], signal: string) => {
      if (signal === "SIGKILL") queueMicrotask(() => { child.emit("exit", null, "SIGKILL"); child.emit("close", null, "SIGKILL"); });
    });
    let settled = false;
    const closing = client.close().then(() => { settled = true; });
    await vi.advanceTimersByTimeAsync(2_100);
    expect(processTree.signalProcessGroups.mock.calls).toEqual([[[4321], "SIGTERM"], [[4321], "SIGKILL"]]);
    expect(settled).toBe(false); // the leader exited; a member of its group has not yet
    group.members = 0;
    await vi.advanceTimersByTimeAsync(50);
    await closing;
    expect(settled).toBe(true);
  });

  it("rejects at 5 s naming the pid, and a later close repeats the stop on the same process without a relaunch", async () => {
    const { child, client } = await startedClient();
    const first = client.close(); expect(client.close()).toBe(first);
    const failed = expect(first).rejects.toThrow("Codex exact process exit could not be confirmed (pid 4321).");
    await vi.advanceTimersByTimeAsync(5_000); await failed;
    processTree.signalProcessGroups.mockImplementation(() => {
      queueMicrotask(() => { group.members = 0; child.emit("exit", null, "SIGTERM"); child.emit("close", null, "SIGTERM"); });
    });
    const second = client.close();
    await vi.advanceTimersByTimeAsync(50); await second;
    expect(processTree.signalProcessGroups.mock.calls.map((call) => call[1])).toEqual(["SIGTERM", "SIGKILL", "SIGTERM"]);
    expect(spawnMock).toHaveBeenCalledOnce();
  });

  it("rejects when the forced signal fails", async () => {
    const { client } = await startedClient();
    processTree.signalProcessGroups.mockImplementation((_groups: number[], signal: string) => {
      if (signal === "SIGKILL") throw new Error("test escalation denied");
    });
    const failed = expect(client.close()).rejects.toThrow("Codex exact process escalation failed");
    await vi.advanceTimersByTimeAsync(2_050); await failed;
  });

  it("AR-005 (i): stops the remembered group although the spawned process already exited on its own", async () => {
    const { child, client } = await startedClient();
    child.emit("exit", 1, null); child.emit("close", 1, null); // unexpected exit; a member of its group runs on
    expect(client.isGone).toBe(false);
    processTree.signalProcessGroups.mockImplementation((_groups: number[], signal: string) => {
      if (signal === "SIGKILL") group.members = 0;
    });
    const closing = client.close();
    await vi.advanceTimersByTimeAsync(2_050); await closing;
    expect(processTree.signalProcessGroups.mock.calls).toEqual([[[4321], "SIGTERM"], [[4321], "SIGKILL"]]);
  });

  it("AR-005 (ii): once gone, it never reads or signals the group again, even when that group id is in use again", async () => {
    const { child, client } = await startedClient();
    group.members = 0; child.emit("exit", 0, null); child.emit("close", 0, null);
    expect(client.isGone).toBe(true);
    group.members = 3; // the id now leads another process's group
    processTree.processGroupsInactive.mockClear();
    expect(client.isGone).toBe(true);
    await client.close();
    expect(processTree.processGroupsInactive).not.toHaveBeenCalled();
    expect(processTree.signalProcessGroups).not.toHaveBeenCalled();
  });

  it("is gone without signalling when the spawn produced no process", async () => {
    const { client } = await startedClient(mockChildProcess(null));
    expect(client.isGone).toBe(true);
    await client.close();
    expect(processTree.signalProcessGroups).not.toHaveBeenCalled();
  });

  it("fails the close loudly when the group's state cannot be read", async () => {
    const { child, client } = await startedClient();
    child.emit("exit", 1, null);
    processTree.processGroupsInactive.mockImplementation(() => { throw Object.assign(new Error("kill EPERM"), { code: "EPERM" }); });
    await expect(client.close()).rejects.toThrow("kill EPERM");
  });

  describe("on Windows", () => {
    const platform = Object.getOwnPropertyDescriptor(process, "platform")!;
    beforeEach(() => Object.defineProperty(process, "platform", { value: "win32" }));
    afterEach(() => Object.defineProperty(process, "platform", platform));

    it("spawns without a process group, stops with stdin EOF, and ends the tree with taskkill after 2 s", async () => {
      const { child, client } = await startedClient();
      expect(spawnMock.mock.calls[0]?.[2]).not.toHaveProperty("detached");
      spawnSyncMock.mockImplementation(() => {
        queueMicrotask(() => { child.emit("exit", 1, null); child.emit("close", 1, null); });
        return { status: 0 };
      });
      const closing = client.close();
      await vi.advanceTimersByTimeAsync(1_950);
      expect(child.stdin.end).toHaveBeenCalledOnce();
      expect(child.kill).not.toHaveBeenCalled(); // it would end the wrapper alone and orphan the native process
      expect(spawnSyncMock).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(100); await closing;
      expect(spawnSyncMock).toHaveBeenCalledExactlyOnceWith("taskkill", ["/PID", "4321", "/T", "/F"], expect.objectContaining({ timeout: 2_000 }));
      expect(processTree.signalProcessGroups).not.toHaveBeenCalled();
      expect(client.isGone).toBe(true);
    });

    it("does not run taskkill once the spawned process exited (its pid may be reused); gone needs its stdio closed too", async () => {
      const { child, client } = await startedClient();
      child.emit("exit", 0, null); // an orphan still holds its stdio
      expect(client.isGone).toBe(false);
      const failed = expect(client.close()).rejects.toThrow("could not be confirmed (pid 4321)");
      await vi.advanceTimersByTimeAsync(5_000); await failed;
      expect(spawnSyncMock).not.toHaveBeenCalled();
      child.emit("close", 0, null);
      expect(client.isGone).toBe(true);
    });
  });
});

describe("CodexAppServerClient, a process that ended on its own (autobyteus-68)", () => {
  const NOT_INSTALLED = "Codex App Server isn't installed on this node. Install it in Settings → Agent Runtimes.";
  const spawnError = (code: string) => Object.assign(new Error(`spawn test-owned-codex ${code}`), { code });
  const runningClient = async (cwd = process.cwd()) => {
    const child = mockChildProcess();
    spawnMock.mockReturnValue(child);
    const client = new CodexAppServerClient({ command: "test-owned-codex", args: ["app-server"], cwd });
    await client.start();
    return { child, client };
  };
  const refusal = (request: Promise<unknown>) => request.then(() => "answered", (error: Error) => error.message);

  beforeEach(() => {
    spawnMock.mockReset();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it("says that Codex is not installed for a missing program, also before the process closed", async () => {
    const { child, client } = await runningClient();
    const closed = vi.fn(); client.onClose(closed);
    const pending = refusal(client.request("initialize", {}));

    child.emit("error", spawnError("ENOENT"));

    expect(await pending).toBe(NOT_INSTALLED);
    // Between `error` and `close` the process object is still there: a request must not wait for its time limit.
    expect(await refusal(client.request("initialize", {}))).toBe(NOT_INSTALLED);
    child.emit("close", -2, null);
    expect(await refusal(client.request("initialize", {}))).toBe(NOT_INSTALLED);
    expect(() => client.notify("initialized")).toThrow(NOT_INSTALLED);
    expect(closed.mock.calls[0]?.[0]?.message).toBe(NOT_INSTALLED);
  });

  it.each([
    ["ENOENT of a missing folder", "ENOENT", "/test-owned/no-such-folder"],
    ["another spawn error", "EACCES", process.cwd()],
  ])("keeps the technical text for %s", async (_label, code, cwd) => {
    const { child, client } = await runningClient(cwd);
    const pending = refusal(client.request("initialize", {}));

    child.emit("error", spawnError(code));

    expect(await pending).toContain(`Codex app server process error: Error: spawn test-owned-codex ${code}.`);
    expect(await pending).toContain(`code=${code}`);
  });

  it("says that Codex is not installed for exit 127 before any answer, and fails later requests with it", async () => {
    const { child, client } = await runningClient();
    const pending = refusal(client.request("initialize", {}));

    child.emit("exit", 127, null); child.emit("close", 127, null);

    expect(await pending).toBe(NOT_INSTALLED);
    expect(await refusal(client.request("initialize", {}))).toBe(NOT_INSTALLED);
  });

  it.each([
    ["127 after it had answered", 127, true],
    ["another code", 1, false],
  ])("keeps the exit code's text for %s", async (_label, code, answers) => {
    const { child, client } = await runningClient();
    if (answers) {
      const answered = client.request("initialize", {});
      (child.stdout as EventEmitter).emit("data", Buffer.from('{"id":1,"result":{}}\n'));
      await answered;
    }
    const pending = refusal(client.request("account/read", {}));

    child.emit("exit", code, null); child.emit("close", code, null);

    const expected = `Codex app server process closed unexpectedly (${code}).`;
    expect(await pending).toBe(expected);
    expect(await refusal(client.request("account/read", {}))).toBe(expected);
  });

  it("hears a failed write to the process's stdin", async () => {
    const { child } = await runningClient();

    expect(() => child.stdin.emit("error", spawnError("EPIPE"))).not.toThrow();
  });

  it("remembers no end of a close it was asked for", async () => {
    const { child, client } = await runningClient();
    processTree.signalProcessGroups.mockReset(); processTree.processGroupsInactive.mockReturnValue(true);
    const closing = client.close();
    child.emit("exit", 0, null); child.emit("close", 0, null);
    await closing;

    expect(await refusal(client.request("initialize", {}))).toBe("Codex app server client is not started.");
  });
});

describe("CodexAppServerClient spawn diagnostics", () => {
  beforeEach(() => spawnMock.mockReset());
  afterEach(() => vi.useRealTimers());

  it("preserves the pre-ticket external Codex environment and real home selection", async () => {
    const originalHome = process.env.HOME;
    const originalCodexHome = process.env.CODEX_HOME;
    process.env.HOME = "/synthetic/operator-home";
    process.env.CODEX_HOME = "/synthetic/operator-codex-home";
    spawnMock.mockReturnValue(mockChildProcess());

    try {
      await new CodexAppServerClient({
        command: "codex",
        args: ["app-server"],
        cwd: "/synthetic/workspace",
      }).start();

      expect(spawnMock).toHaveBeenCalledWith("codex", ["app-server"], {
        cwd: "/synthetic/workspace",
        env: process.env,
        stdio: ["pipe", "pipe", "pipe"],
        detached: true,
      });
      const spawnOptions = spawnMock.mock.calls[0]?.[2];
      expect(spawnOptions.env.HOME).toBe("/synthetic/operator-home");
      expect(spawnOptions.env.CODEX_HOME).toBe("/synthetic/operator-codex-home");
    } finally {
      if (originalHome === undefined) delete process.env.HOME;
      else process.env.HOME = originalHome;
      if (originalCodexHome === undefined) delete process.env.CODEX_HOME;
      else process.env.CODEX_HOME = originalCodexHome;
    }
  });

  it("uses an explicitly supplied Codex environment without applying the governed-launcher policy", async () => {
    const explicitEnvironment = {
      HOME: "/synthetic/explicit-home",
      CODEX_HOME: "/synthetic/explicit-codex-home",
      CODEX_ACCOUNT_STATE: "synthetic-external-state",
    };
    spawnMock.mockReturnValue(mockChildProcess());

    await new CodexAppServerClient({
      command: "codex",
      args: ["app-server"],
      cwd: "/synthetic/workspace",
      env: explicitEnvironment,
    }).start();

    expect(spawnMock.mock.calls[0]?.[2]?.env).toStrictEqual(explicitEnvironment);
  });

  it("includes descriptor pressure and runtime context for EBADF failures", () => {
    const error = Object.assign(new Error("bad file descriptor"), { code: "EBADF" });

    const diagnostic = describeCodexAppServerSpawnFailure({
      command: "codex",
      args: ["app-server", "--json"],
      cwd: "/tmp/tutorial-workspace",
    }, error);

    expect(diagnostic).toContain("code=EBADF");
    expect(diagnostic).toContain("open_fds=");
    expect(diagnostic).toContain("fs_read=");
    expect(diagnostic).toContain("fs_write=");
    expect(diagnostic).toContain("runtime=codex_app_server");
    expect(diagnostic).toContain('cwd="/tmp/tutorial-workspace"');
    expect(diagnostic).toContain('command="codex"');
    expect(diagnostic).toContain('args=["app-server","--json"]');
    expect(diagnostic).toContain("Descriptor pressure is likely");
  });

  it("keeps non-descriptor spawn errors distinguishable", () => {
    const error = Object.assign(new Error("missing command"), { code: "ENOENT" });

    const diagnostic = describeCodexAppServerSpawnFailure({
      command: "missing-codex",
      args: [],
      cwd: "/tmp/superrepo",
    }, error);

    expect(diagnostic).toContain("code=ENOENT");
    expect(diagnostic).toContain('cwd="/tmp/superrepo"');
    expect(diagnostic).toContain('command="missing-codex"');
    expect(diagnostic).toContain("args=[]");
    expect(diagnostic).not.toContain("Descriptor pressure is likely");
  });
});
