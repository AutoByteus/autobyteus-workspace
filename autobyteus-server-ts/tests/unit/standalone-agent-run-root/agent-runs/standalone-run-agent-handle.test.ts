import { describe, expect, it, vi } from "vitest";
import { StandaloneRunAgentHandle } from "../../../../src/standalone-agent-run-root/domain/standalone-run-agent-handle.js";
import { UNUSED_IN_PLACE_SWITCH } from "../../../helpers/runtime-switch-fakes.js";

const HOST = "host-run";

const subject = () => {
  let live: { runId: string; isActive(): boolean } | null = null;
  let release!: () => void;
  let fail: Error | null = null;
  const gate = () => new Promise<void>((resolve) => { release = resolve; });
  let pending = gate();
  const context = { identity: { agentRunId: HOST } } as never;
  const backend = {
    getActiveRun: vi.fn(() => live as never),
    activateRunAgent: vi.fn(async (_id: string, _input: unknown) => {
      await pending;
      if (fail) throw fail;
      live = { runId: HOST, isActive: () => true };
      return { run: live as never, metadata: {} as never };
    }),
    ...UNUSED_IN_PLACE_SWITCH,
    terminateRunAgent: vi.fn(async () => {
      const was = live;
      live = null;
      return { outcome: was ? "terminated" as const : "not_active" as const, runtimeKind: null };
    }),
  };
  const buildMemberExecutionContext = vi.fn(async () => context);
  const handle = new StandaloneRunAgentHandle({ agentRunId: HOST, backend, buildMemberExecutionContext });
  return {
    handle, backend, buildMemberExecutionContext, context,
    release: () => release(),
    failNext: (error: Error) => { fail = error; },
    rearm: () => { fail = null; pending = gate(); },
    crash: () => { live = null; },
  };
};

describe("StandaloneRunAgentHandle", () => {
  it("joins concurrent callers into one activation with the root-built member context", async () => {
    const f = subject();
    expect(f.handle.readiness).toBe("offline");
    const first = f.handle.ensureReady();
    const second = f.handle.ensureReady();
    await vi.waitFor(() => expect(f.backend.activateRunAgent).toHaveBeenCalledOnce());
    expect(f.handle.readiness).toBe("activating");
    f.release();
    const [a, b] = await Promise.all([first, second]);
    expect(a).toBe(b);
    expect(f.backend.activateRunAgent).toHaveBeenCalledExactlyOnceWith(HOST, { memberExecutionContext: f.context });
    expect(f.handle.readiness).toBe("live");
    // A live host is returned as is: no second activation.
    await expect(f.handle.ensureReady()).resolves.toBe(a);
    expect(f.backend.activateRunAgent).toHaveBeenCalledOnce();
  });

  it("re-activates after a crash and lets a failed attempt be retried", async () => {
    const f = subject();
    f.release();
    await f.handle.ensureReady();
    f.crash();
    expect(f.handle.readiness).toBe("offline");
    f.rearm();
    f.failNext(new Error("provider unavailable"));
    const failed = f.handle.ensureReady();
    f.release();
    await expect(failed).rejects.toThrow("provider unavailable");
    expect(f.handle.readiness).toBe("offline");
    f.rearm();
    const retried = f.handle.ensureReady();
    f.release();
    await expect(retried).resolves.toMatchObject({ runId: HOST });
    expect(f.backend.activateRunAgent).toHaveBeenCalledTimes(3);
    expect(f.buildMemberExecutionContext).toHaveBeenCalledTimes(3);
  });

  it("terminates after an in-flight activation settles", async () => {
    const f = subject();
    const starting = f.handle.ensureReady();
    await vi.waitFor(() => expect(f.backend.activateRunAgent).toHaveBeenCalledOnce());
    const stopping = f.handle.terminate();
    expect(f.backend.terminateRunAgent).not.toHaveBeenCalled();
    f.release();
    await starting;
    await expect(stopping).resolves.toEqual({ outcome: "terminated", runtimeKind: null });
    await expect(f.handle.terminate()).resolves.toEqual({ outcome: "not_active", runtimeKind: null });
  });

  it.each([true, false])("autobyteus-498: an input that meets the stop after an account change waits for it (stopped: %s)", async (stopped) => {
    const f = subject();
    f.release();
    const before = await f.handle.ensureReady();
    f.backend.activateRunAgent.mockClear();
    let stop!: (value: boolean) => void;
    f.backend.stopForAccountChange = vi.fn((_id: string) => new Promise<boolean>((resolve) => { stop = resolve; })) as never;
    const stopping = f.handle.stopForAccountChange();
    let ready = false;
    const input = f.handle.ensureReady().then((run) => { ready = true; return run; });
    await new Promise((resolve) => setImmediate(resolve));
    expect(ready).toBe(false);
    if (stopped) f.crash();
    stop(stopped);
    await expect(stopping).resolves.toBe(stopped);
    const run = await input;
    expect(f.backend.stopForAccountChange).toHaveBeenCalledExactlyOnceWith(HOST);
    if (stopped) { expect(run).not.toBe(before); expect(f.backend.activateRunAgent).toHaveBeenCalledOnce(); }
    else { expect(run).toBe(before); expect(f.backend.activateRunAgent).not.toHaveBeenCalled(); }
  });

  it("autobyteus-498: a stop that fails doesn't fail the input that waited for it", async () => {
    const f = subject();
    f.release();
    const before = await f.handle.ensureReady();
    f.backend.stopForAccountChange = vi.fn(async () => { throw new Error("cannot stop"); }) as never;
    const stopping = f.handle.stopForAccountChange();
    const input = f.handle.ensureReady();
    await expect(stopping).rejects.toThrow("cannot stop");
    await expect(input).resolves.toBe(before);
  });
});
