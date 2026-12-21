import { describe, expect, it, vi } from "vitest";
import { RuntimeAccountRunMover } from "../../../../src/agent-execution/services/runtime-account-run-mover.js";
import { backgroundWorkOf } from "../../../../src/agent-execution/services/busy-runs.js";
import type { AgentRun } from "../../../../src/agent-execution/domain/agent-run.js";

const runWith = (view: unknown, processAccountId: string | null = "default") => ({
  runId: "run", runtimeKind: "codex_app_server", processAccountId,
  inspectBackgroundTasks: vi.fn(async () => view),
}) as unknown as AgentRun;

describe("RuntimeAccountRunMover with background inspection", () => {
  const away = { isActive: () => false };
  it.each([
    { kind: "snapshot", tasks: [{ status: "running" }] },
    { kind: "unavailable" },
  ])("keeps a $kind run with running or unknown work for both input and Remove", async view => {
    const run = runWith(view);
    const end = vi.fn(async () => true);
    const mover = new RuntimeAccountRunMover(away, backgroundWorkOf, () => [run], () => ({ busy: false }));
    expect(await mover.endIfOnInactiveAccount(run, end)).toBe("kept");
    expect(await mover.endIdleRunsOn(run.runtimeKind, "default", end)).toBe(false);
    expect(end).not.toHaveBeenCalled();
  });

  it("does not mistake an inspection timeout or rejection for idle", async () => {
    const stalled = runWith(new Promise(() => {}));
    expect(await backgroundWorkOf(stalled, 5)).toBe("unknown");
    const broken = runWith(null);
    vi.mocked(broken.inspectBackgroundTasks).mockRejectedValueOnce(new Error("unavailable"));
    expect(await backgroundWorkOf(broken, 50)).toBe("unknown");
  });

  it.each(["event-stream", "unsupported"])("defers %s quiescence to the run owner", async kind => {
    const run = runWith({ kind });
    const mover = new RuntimeAccountRunMover(away, backgroundWorkOf, () => [run], () => ({ busy: false }));
    const busy = vi.fn(async () => false);
    expect(await mover.endIfOnInactiveAccount(run, busy)).toBe("kept");
    expect(busy).toHaveBeenCalledOnce();
    expect(await mover.endIfOnInactiveAccount(run, async () => true)).toBe("ended");
  });

  it("leaves unscoped runs alone and rechecks selection after the inspection", async () => {
    const isActive = vi.fn(() => true).mockReturnValueOnce(false);
    const mover = new RuntimeAccountRunMover({ isActive }, backgroundWorkOf, () => [], () => ({ busy: false }));
    const end = vi.fn(async () => true);
    const unscoped = runWith(null, null);
    expect(await mover.endIfOnInactiveAccount(unscoped, end)).toBe("kept");
    expect(unscoped.inspectBackgroundTasks).not.toHaveBeenCalled();
    expect(await mover.endIfOnInactiveAccount(runWith({ kind: "snapshot", tasks: [] }), end)).toBe("kept");
    expect(isActive).toHaveBeenCalledTimes(2);
    expect(end).not.toHaveBeenCalled();
  });

  it("refuses removal if another run on the account appeared while ending an idle run", async () => {
    const first = runWith({ kind: "snapshot", tasks: [] });
    const live = [first, runWith(null, "work")];
    const mover = new RuntimeAccountRunMover(away, backgroundWorkOf, () => live, () => ({ busy: false }));
    const end = vi.fn(async () => {
      live.splice(0, 1, runWith({ kind: "unavailable" }));
      return true;
    });
    expect(await mover.endIdleRunsOn(first.runtimeKind, "default", end)).toBe(false);
    expect(end).toHaveBeenCalledExactlyOnceWith(first);
  });
});
