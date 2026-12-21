import { defaultAccount } from "../../../../helpers/runtime-account-fixtures.js";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CodexAppServerClientManager } from "../../../../../src/runtime-management/codex/client/codex-app-server-client-manager.js";
import type { CodexAppServerClient } from "../../../../../src/runtime-management/codex/client/codex-app-server-client.js";

/** A scripted client: `close` is set per test; `isGone`, `processId` and `exitStatus` as the real client reports them. */
const createFakeClient = (cwd: string, pid: number) => {
  const closeListeners = new Set<(error: Error | null) => void>();
  const state = { gone: false, exitStatus: null as { code: number | null; signal: NodeJS.Signals | null } | null };
  const client = {
    cwd, state,
    start: vi.fn(async () => undefined),
    request: vi.fn(async () => ({})),
    notify: vi.fn(),
    onClose: vi.fn((listener: (error: Error | null) => void) => { closeListeners.add(listener); return () => closeListeners.delete(listener); }),
    close: vi.fn(async () => { state.gone = true; }),
    get isGone() { return state.gone; },
    get processId() { return pid; },
    get exitStatus() { return state.exitStatus; },
    /** The app-server process exits on its own; `gone`: its whole group ended with it. */
    exit(code: number | null, { gone }: { gone: boolean }) {
      state.exitStatus = { code, signal: null };
      state.gone = gone;
      for (const listener of closeListeners) listener(new Error(`Codex app server process closed unexpectedly (${code}).`));
    },
  };
  return client;
};
type FakeClient = ReturnType<typeof createFakeClient>;

const setup = (configure: (client: FakeClient, index: number) => void = () => {}) => {
  const clients: FakeClient[] = [];
  const createClient = vi.fn((cwd: string) => {
    const client = createFakeClient(cwd, 101 + clients.length);
    configure(client, clients.length);
    clients.push(client);
    return client as unknown as CodexAppServerClient;
  });
  return { clients, createClient, manager: new CodexAppServerClientManager({ createClient }) };
};

const notConfirmed = (pid: number) => new Error(`Codex exact process exit could not be confirmed (pid ${pid}).`);
const refusal = "Codex's previous app-server for '/ws' (pid 101) did not exit after it was stopped. "
  + "AutoByteus will try again on the next message; if this keeps happening, restart the AutoByteus server.";

describe("CodexAppServerClientManager", () => {
  type ConsoleSpy = { mock: { calls: unknown[][] } };
  let warn: ConsoleSpy;
  let error: ConsoleSpy;
  beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
  const logged = (spy: ConsoleSpy) => spy.mock.calls.map((call) => String(call[0]));

  it("reuses one refcounted client per canonical cwd", async () => {
    const { clients, manager } = setup();
    const workspace = "/tmp/codex-client-manager-scope";

    const a = manager.beginAcquire(workspace, defaultAccount), b = manager.beginAcquire(path.join(workspace, ".", "nested", ".."), defaultAccount), c = manager.beginAcquire(workspace, defaultAccount);
    const sharedOne = await a.acquire(), sharedTwo = await b.acquire(), sharedThree = await c.acquire();

    expect(sharedTwo).toBe(sharedOne);
    expect(sharedThree).toBe(sharedOne);
    expect(clients).toHaveLength(1);
    expect(clients[0]?.cwd).toBe(path.resolve(workspace));

    await a.release();
    expect(clients[0]?.close).not.toHaveBeenCalled();
    await b.release();
    expect(clients[0]?.close).not.toHaveBeenCalled();
    await c.release();
    expect(clients[0]?.close).toHaveBeenCalledTimes(1);
    await a.release(); await b.release(); await c.release();
    expect(clients[0]?.close).toHaveBeenCalledTimes(1);
  });

  it("protects other exact holders; the successor retries the failed close and starts once the old process is gone", async () => {
    const { clients, createClient, manager } = setup((client, index) => {
      if (index === 0) client.close.mockRejectedValueOnce(notConfirmed(101));
    });
    const a = manager.beginAcquire("/ws", defaultAccount), b = manager.beginAcquire("/ws", defaultAccount);
    expect(await a.acquire()).toBe(await b.acquire());
    await a.release(); expect(clients[0]!.close).not.toHaveBeenCalled();
    await expect(b.release()).rejects.toThrow("could not be confirmed (pid 101)");
    await a.release(); expect(clients[0]!.close).toHaveBeenCalledOnce(); // A cannot decrement B twice.

    const next = manager.beginAcquire("/ws", defaultAccount);
    const successor = await next.acquire();
    expect(clients[0]!.close).toHaveBeenCalledTimes(2);
    expect(successor).toBe(clients[1]);
    expect(createClient).toHaveBeenCalledTimes(2); expect(clients[0]!.start).toHaveBeenCalledOnce();
    await b.release(); // B's later release affects only its own (gone) generation
    expect(clients[1]!.close).not.toHaveBeenCalled();
  });

  it("starts a separate app-server after sign-in while a working run still holds its own", async () => {
    const { manager } = setup();
    const first = manager.beginAcquire("/ws", defaultAccount);
    const previous = await first.acquire();
    const next = manager.beginAcquire("/ws", { ...defaultAccount, signInRevision: 1, identityId: "new" });
    expect(await next.acquire()).not.toBe(previous);
    expect(next.account?.identityId).toBe("new");
    await first.release();
    await next.release();
  });

  it.each([0, 1])("AC-001: a start at revision %i waits for the current close, then starts a new generation", async revision => {
    vi.useFakeTimers();
    const { clients, createClient, manager } = setup((client) => {
      client.close.mockImplementation(() => new Promise<void>((resolve) => setTimeout(() => { client.state.gone = true; resolve(); }, 1_000)));
    });
    const a = manager.beginAcquire("/ws", defaultAccount); await a.acquire();
    const releasing = a.release();
    const b = manager.beginAcquire("/ws", { ...defaultAccount, signInRevision: revision });
    let started: CodexAppServerClient | null = null;
    void b.acquire().then((client) => { started = client; });
    await vi.advanceTimersByTimeAsync(999);
    expect(started).toBeNull(); expect(createClient).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    await releasing;
    expect(started).toBe(clients[1]);
    expect(clients[0]!.close).toHaveBeenCalledOnce();
    expect(logged(warn)).toContain(
      '[CodexAppServerClientManager] start-waited-for-previous runtime=codex_app_server cwd="/ws" previousPid=101 waitedMs=1000');
  });

  it("AC-002: after the process exits, the next lease starts a new generation although a holder never releases", async () => {
    const { clients, manager } = setup();
    const stale = manager.beginAcquire("/ws", defaultAccount); await stale.acquire();
    clients[0]!.exit(1, { gone: true });
    expect(logged(warn)).toContain('[CodexAppServerClientManager] generation-exited-unexpectedly runtime=codex_app_server '
      + 'cwd="/ws" pid=101 code=1 signal=null holders=1 cause="Codex app server process closed unexpectedly (1)."');

    const next = manager.beginAcquire("/ws", defaultAccount);
    expect(await next.acquire()).toBe(clients[1]);
    expect(clients[0]!.close).not.toHaveBeenCalled(); // gone at exit: nothing left to stop
    await expect(stale.acquire()).rejects.toThrow("Codex client generation is closing.");
    await stale.release();
    expect(clients[1]!.close).not.toHaveBeenCalled();
    expect(await manager.beginAcquire("/ws", defaultAccount).acquire()).toBe(clients[1]);
  });

  it("AC-003: a close that cannot confirm the exit is retried (forced) by the next start, which starts only after the exit", async () => {
    const goneAtCreate: boolean[] = [];
    const { clients, manager } = setup((client, index) => {
      goneAtCreate.push(index === 0 ? false : clients[0]!.isGone);
      if (index === 0) client.close.mockRejectedValueOnce(notConfirmed(101)).mockRejectedValueOnce(notConfirmed(101));
    });
    const a = manager.beginAcquire("/ws", defaultAccount); await a.acquire();
    await expect(a.release()).rejects.toThrow("could not be confirmed");
    expect(logged(warn)).toContain('[CodexAppServerClientManager] generation-close-failed runtime=codex_app_server cwd="/ws" '
      + 'pid=101 holders=0 cause="Codex exact process exit could not be confirmed (pid 101)."');

    expect(await manager.beginAcquire("/ws", defaultAccount).acquire()).toBe(clients[1]);
    expect(clients[0]!.close).toHaveBeenCalledTimes(3); // the release's close, the start's close, its forced retry
    expect(goneAtCreate).toEqual([false, true]);
    expect(logged(warn)).toContain('[CodexAppServerClientManager] generation-forced-exit runtime=codex_app_server cwd="/ws" pid=101');
  });

  it("AC-004: a startup that never settles does not block the folder once its process is ended", async () => {
    const { clients, manager } = setup((client, index) => {
      if (index === 0) client.start.mockImplementation(() => new Promise<undefined>(() => {}));
    });
    const a = manager.beginAcquire("/ws", defaultAccount);
    void a.acquire().catch(() => undefined);
    await vi.waitFor(() => expect(clients[0]!.start).toHaveBeenCalledOnce());
    await a.release();
    expect(clients[0]!.close).toHaveBeenCalledOnce();
    expect(await manager.beginAcquire("/ws", defaultAccount).acquire()).toBe(clients[1]);
  });

  it("AC-005: refuses a start while the old process cannot be proved gone, with an actionable message, and tries again next time", async () => {
    let stillAlive = true;
    const { clients, createClient, manager } = setup((client, index) => {
      if (index === 0) client.close.mockImplementation(async () => {
        if (stillAlive) throw notConfirmed(101);
        client.state.gone = true;
      });
    });
    const a = manager.beginAcquire("/ws", defaultAccount); await a.acquire();
    await expect(a.release()).rejects.toThrow("could not be confirmed");

    await expect(manager.beginAcquire("/ws", defaultAccount).acquire()).rejects.toThrow(refusal);
    expect(logged(error)).toContain('[CodexAppServerClientManager] start-refused runtime=codex_app_server cwd="/ws" '
      + 'previousPid=101 cause="Codex exact process exit could not be confirmed (pid 101)."');
    await expect(manager.beginAcquire("/ws", defaultAccount).acquire()).rejects.toThrow(refusal); // re-evaluated, not a stored state
    expect(createClient).toHaveBeenCalledOnce();

    stillAlive = false;
    expect(await manager.beginAcquire("/ws", defaultAccount).acquire()).toBe(clients[1]);
  });

  it("AR-001: a refused generation never stands in for the live predecessor; the next start still waits on it and never spawns", async () => {
    let stillAlive = true;
    const { clients, createClient, manager } = setup((client, index) => {
      if (index === 0) client.close.mockImplementation(async () => {
        if (stillAlive) throw notConfirmed(101);
        client.state.gone = true;
      });
    });
    const g1 = manager.beginAcquire("/ws", defaultAccount); await g1.acquire();
    await expect(g1.release()).rejects.toThrow("could not be confirmed");

    const g2First = manager.beginAcquire("/ws", defaultAccount), g2Second = manager.beginAcquire("/ws", defaultAccount);
    await expect(g2First.acquire()).rejects.toThrow(refusal);
    const g2Releasing = g2Second.release();
    const g3 = manager.beginAcquire("/ws", defaultAccount);
    await expect(g3.acquire()).rejects.toThrow(refusal);
    await g2Releasing; await g2First.release();
    expect(createClient).toHaveBeenCalledOnce();

    stillAlive = false;
    expect(await manager.beginAcquire("/ws", defaultAccount).acquire()).toBe(clients[1]);
  });

  it("AR-005 (i), N-1: a crashed app-server whose group lives on is stopped at once, and the next start waits for that stop", async () => {
    vi.useFakeTimers();
    const { clients, manager } = setup((client) => {
      client.close.mockImplementation(() => client.state.gone ? Promise.resolve()
        : new Promise<void>((resolve) => setTimeout(() => { client.state.gone = true; resolve(); }, 500)));
    });
    const holder = manager.beginAcquire("/ws", defaultAccount); await holder.acquire();
    clients[0]!.exit(null, { gone: false }); // the leader exited; a member of its group still runs
    expect(clients[0]!.close).toHaveBeenCalledOnce(); // its holders were told; the stop starts now (N-1)

    let started: CodexAppServerClient | null = null;
    void manager.beginAcquire("/ws", defaultAccount).acquire().then((client) => { started = client; });
    await vi.advanceTimersByTimeAsync(499);
    expect(started).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    await vi.advanceTimersByTimeAsync(0);
    expect(started).toBe(clients[1]);
    expect(clients[0]!.close).toHaveBeenCalledOnce(); // the start awaited that same stop
    await holder.release();
    expect(clients[1]!.close).not.toHaveBeenCalled();
  });

  it("AR-005 (iii): gone generations leave the retiring set, so shutdown stops only what may still run", async () => {
    const { clients, manager } = setup((client, index) => {
      if (index === 1) client.close.mockRejectedValueOnce(notConfirmed(102));
    });
    const crashedHolder = manager.beginAcquire("/ws", defaultAccount); await crashedHolder.acquire();
    clients[0]!.exit(1, { gone: true }); // gone at exit
    const failedClose = manager.beginAcquire("/other", defaultAccount); await failedClose.acquire();
    await expect(failedClose.release()).rejects.toThrow("could not be confirmed"); // not gone: still retiring
    const live = manager.beginAcquire("/ws", defaultAccount); await live.acquire();

    await manager.close();
    expect(clients[0]!.close).not.toHaveBeenCalled();
    expect(clients[1]!.close).toHaveBeenCalledTimes(2);
    expect(clients[2]!.close).toHaveBeenCalledOnce();
    await manager.close();
    expect(clients.map((client) => client.close.mock.calls.length)).toEqual([0, 2, 1]);
  });
});

it("shares only within a cwd and account; Default and relay cannot reuse Work's client", async () => {
  const { manager, clients } = setup();
  const leases = [defaultAccount, { ...defaultAccount, accountId: "work" }, null, defaultAccount]
    .map(account => manager.beginAcquire("/ws", account));
  const opened = await Promise.all(leases.map(lease => lease.acquire()));
  expect(clients).toHaveLength(3);
  expect(opened[0]).toBe(opened[3]);
  expect(leases.map(lease => lease.isShared())).toEqual([true, false, false, true]);
  await Promise.all(leases.map(lease => lease.release()));
  await manager.close();
});
