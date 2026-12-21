/**
 * autobyteus-498: after a change of account every live run of that runtime that is on an outdated one is stopped through its
 * owner, whatever it is doing. The answer counts the working runs that were stopped and the runs that could not be.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RuntimeAccountRunStopper } from "../../../../src/agent-execution/services/runtime-account-run-stopper.js";
import { composeRuntimeAccountRunStopper } from "../../../../src/compositions/runtime-account-run-stopper.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { ownRuntimeAccounts } from "../../../helpers/runtime-account-fixtures.js";

const CODEX = "codex_app_server";
const GROK = "grok_build";
let own: ReturnType<typeof ownRuntimeAccounts>;
beforeEach(() => { own = ownRuntimeAccounts(); });
afterEach(() => { vi.restoreAllMocks(); own.restore(); });

type Run = { runId: string; runtimeKind: string; processAccount: { accountId: string; signInRevision: number } | null; busy: boolean };
const run = (runId: string, input: Partial<Omit<Run, "runId">> = {}): Run =>
  ({ runId, runtimeKind: CODEX, processAccount: { accountId: "default", signInRevision: 0 }, busy: false, ...input });
const stopperOf = (runs: Run[]) => new RuntimeAccountRunStopper<Run>({ liveRuns: () => runs, busyStatusOf: ({ busy }) => ({ busy }) });

/** The account in use is a second one; the runs above are still on Default. */
const switched = () => { const id = own.add(CODEX); own.accounts.use(CODEX, id); return id; };

describe("RuntimeAccountRunStopper", () => {
  it("stops idle and working runs of the runtime; leaves other runtimes, runs without an account and those on the one in use", async () => {
    const inUse = switched();
    const stopper = stopperOf([run("idle"), run("working", { busy: true }), run("other-runtime", { runtimeKind: GROK, busy: true }),
      run("relay", { processAccount: null, busy: true }), run("in-use", { processAccount: { accountId: inUse, signInRevision: 0 }, busy: true })]);
    const stop = vi.fn(async (_runId: string) => true);
    stopper.bindStop(stop);
    await expect(stopper.stopOutdatedRuns(CODEX)).resolves.toEqual({ workingStopped: 1, notStopped: 0 });
    expect(stop.mock.calls).toEqual([["idle"], ["working"]]);
  });

  it("goes on when one can't be stopped or fails, and counts it by what its owner answered", async () => {
    switched();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const runs = [run("fails", { busy: true }), run("refuses", { busy: true }), run("idle-refuses"), run("stops", { busy: true })];
    const stopper = stopperOf(runs);
    stopper.bindStop(async (runId) => {
      if (runId === "fails") throw new Error("release failed");
      if (runId !== "stops") return false;
      // A replacement can be live under the same id before the counts are made: the owner's answer stands.
      runs.push(run("stops", { busy: true }));
      return true;
    });
    await expect(stopper.stopOutdatedRuns(CODEX)).resolves.toEqual({ workingStopped: 1, notStopped: 3 });
    expect(warn).toHaveBeenCalledExactlyOnceWith("RUNTIME_ACCOUNT_STOP_FAILED", { runId: "fails", reason: "release failed" });
  });

  it("asks all owners at once: a slow stop holds back no other", async () => {
    switched();
    const stopper = stopperOf([run("slow"), run("quick")]);
    const asked: string[] = [];
    let release!: () => void;
    const slow = new Promise<void>((resolve) => { release = resolve; });
    stopper.bindStop(async (runId) => { asked.push(runId); if (runId === "slow") await slow; return true; });
    const stopped = stopper.stopOutdatedRuns(CODEX);
    await vi.waitFor(() => expect(asked).toEqual(["slow", "quick"]));
    release();
    await expect(stopped).resolves.toEqual({ workingStopped: 0, notStopped: 0 });
  });

  it("refuses to work without its owners, and takes them once", async () => {
    const stopper = stopperOf([]);
    await expect(stopper.stopOutdatedRuns(CODEX)).rejects.toThrow("before its owners were bound");
    stopper.bindStop(async () => true);
    expect(() => stopper.bindStop(async () => true)).toThrow("already has its owners");
  });

  it("the composition stops what a reading made outdated, over the process's live runs", async () => {
    const live = new Map([["agent", { ...run("agent"), getStatusSnapshot: () => ({ status: "running" }), hasRunningBackgroundTasks: () => false }]]);
    vi.spyOn(AgentRunManager, "getInstance").mockReturnValue({
      listActiveRuns: () => [...live.keys()], getActiveRun: (id: string) => live.get(id) ?? null,
    } as never);
    own.signedInAs(CODEX, "first@example.invalid");
    const stopper = composeRuntimeAccountRunStopper(own.accounts);
    const stop = vi.fn(async (_runId: string) => true);
    stopper.bindStop(stop);
    own.accounts.signInEnded(CODEX, "default");
    // The run was started after the sign-in and before anybody read who signed in.
    live.get("agent")!.processAccount = { accountId: "default", signInRevision: own.accounts.launchFor(CODEX).signInRevision };
    own.signedInAs(CODEX, "somebody-else@example.invalid");
    await vi.waitFor(() => expect(stop).toHaveBeenCalledExactlyOnceWith("agent"));
  });
});
