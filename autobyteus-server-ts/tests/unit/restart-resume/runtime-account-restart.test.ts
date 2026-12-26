/**
 * autobyteus-498, autobyteus-959: after a change of account every live run of that runtime that is on an outdated one is
 * stopped through its owner, whatever it is doing. The answer counts the runs that could not be stopped and comes when the
 * stops ended; the runs that were working, and those that had stopped at the usage limit, are then continued with the
 * account change notice. Runs, roots, the finder and the waker are doubles; the accounts are real.
 */
import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentRunManager } from "../../../src/agent-execution/services/agent-run-manager.js";
import { composeRuntimeAccountRestart } from "../../../src/compositions/runtime-account-restart-composition.js";
import type { AccountChangeTarget } from "../../../src/restart-resume/account-change-notice.js";
import { RuntimeAccountRestart } from "../../../src/restart-resume/runtime-account-restart.js";
import type { RunWaker, WakeNotices, WakeOutcome } from "../../../src/restart-resume/run-waker.js";
import type { RootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { ownRuntimeAccounts } from "../../helpers/runtime-account-fixtures.js";

const CODEX = "codex_app_server";
const GROK = "grok_build";
const CHANGED_AT = "2026-12-26T10:00:00.000Z";

let own: ReturnType<typeof ownRuntimeAccounts>;
beforeEach(() => {
  own = ownRuntimeAccounts();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); own.restore(); });

type Status = "idle" | "initializing" | "running" | "error";
type Run = {
  runId: string; runtimeKind: string; processAccount: { accountId: string; signInRevision: number } | null;
  status: Status; backgroundTasks: boolean;
  /** What asking it for its background tasks answers. */
  asked: "running" | "none" | "never" | "throws";
  getStatusSnapshot(): { status: Status };
  hasRunningBackgroundTasks(): boolean;
  inspectBackgroundTasks: ReturnType<typeof vi.fn>;
};
const run = (runId: string, input: Partial<Pick<Run, "runtimeKind" | "processAccount" | "status" | "backgroundTasks" | "asked">> = {}): Run => {
  const value = {
    runId, runtimeKind: CODEX, processAccount: { accountId: "default", signInRevision: 0 },
    status: "idle" as Status, backgroundTasks: false, asked: "none" as Run["asked"], ...input,
  } as Run;
  value.getStatusSnapshot = () => ({ status: value.status });
  value.hasRunningBackgroundTasks = () => value.backgroundTasks;
  value.inspectBackgroundTasks = vi.fn(() => {
    if (value.asked === "never") return new Promise(() => undefined);
    if (value.asked === "throws") return Promise.reject(new Error("no answer"));
    return Promise.resolve({ kind: "snapshot", tasks: value.asked === "running" ? [{ status: "running" }] : [] });
  });
  return value;
};

const teamRoot: RootExecutionIdentity = { rootSubjectKind: "agent_team", rootRunId: "team" };
const memberPlace = { root: teamRoot, place: "member" as const };

type Woken = { targets: readonly AccountChangeTarget[]; notices: WakeNotices<AccountChangeTarget>; label: string };

/** Every run is a member of one Team unless it is named in `hosts`, `unplaced` or `applications`. */
const harness = (runs: Run[], options: {
  hosts?: string[]; unplaced?: string[]; applications?: string[]; orgUnits?: string[] | "unreadable";
  limited?: AccountChangeTarget[] | Error; wake?: () => Promise<readonly WakeOutcome[]>;
} = {}) => {
  const woken: Woken[] = [];
  const stop = vi.fn(async (_runId: string) => true);
  const find = vi.fn(async (_kind: string, _besides: ReadonlySet<string>) => {
    if (options.limited instanceof Error) throw options.limited;
    return options.limited ?? [];
  });
  const claims = { claim: vi.fn(async () => ({ kind: "claimed" })), markContinued: vi.fn(), release: vi.fn() };
  const wake = vi.fn(async (targets: readonly AccountChangeTarget[], notices: WakeNotices<AccountChangeTarget>, label: string) => {
    woken.push({ targets, notices, label });
    return options.wake ? await options.wake() : targets.map(() => ({ kind: "resumed" as const, displayName: "name" }));
  });
  const restart = new RuntimeAccountRestart({
    liveRuns: () => runs as never,
    stop,
    roots: { placeOf: (id: string) => options.unplaced?.includes(id) ? null
      : options.hosts?.includes(id) ? { root: { rootSubjectKind: "agent", rootRunId: id }, place: "host" } : memberPlace },
    running: { isOutsideCollaboration: (id: string) => options.applications?.includes(id) ?? false },
    orgHolding: async (root: RootExecutionIdentity) => {
      if (options.orgUnits === "unreadable") throw new Error("container file unreadable");
      return options.orgUnits?.includes(root.rootRunId) ? { rootSubjectKind: "agent_org" as const, rootRunId: "org" } : null;
    },
    limitStopped: { find },
    waker: { wake: wake as unknown as RunWaker["wake"] },
    claims: claims as never,
    now: () => new Date(CHANGED_AT),
  });
  const continued = () => woken.flatMap(({ targets }) => targets.map((target) => target.agentRunId));
  return { restart, stop, find, wake, woken, continued, claims };
};

/** The account in use is a second one; the runs above are still on Default. */
const switched = () => { const id = own.add(CODEX); own.accounts.use(CODEX, id); return id; };
const settled = () => new Promise((resolve) => setImmediate(resolve));

describe("RuntimeAccountRestart: the stops", () => {
  it("stops idle and working runs of the runtime; leaves other runtimes, runs without an account and those on the one in use", async () => {
    const inUse = switched();
    const h = harness([run("idle"), run("working", { status: "running" }), run("other-runtime", { runtimeKind: GROK, status: "running" }),
      run("relay", { processAccount: null, status: "running" }), run("in-use", { processAccount: { accountId: inUse, signInRevision: 0 }, status: "running" })]);

    await expect(h.restart.restartOutdatedRuns(CODEX)).resolves.toEqual({ notStopped: 0 });
    await settled();

    expect(h.stop.mock.calls.map(([id]) => id).sort()).toEqual(["idle", "working"]);
    expect(h.continued()).toEqual(["working"]);
  });

  it("goes on when one cannot be stopped or its stop fails, counts both and continues neither", async () => {
    switched();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const h = harness(["fails", "refuses", "stops"].map((id) => run(id, { status: "running" })));
    h.stop.mockImplementation(async (runId) => {
      if (runId === "fails") throw new Error("release failed");
      return runId === "stops";
    });

    await expect(h.restart.restartOutdatedRuns(CODEX)).resolves.toEqual({ notStopped: 2 });
    await settled();

    expect(warn).toHaveBeenCalledExactlyOnceWith("RUNTIME_ACCOUNT_STOP_FAILED", { runId: "fails", reason: "release failed" });
    expect(h.continued()).toEqual(["stops"]);
  });

  it("asks all owners at once: a slow stop holds back no other", async () => {
    switched();
    const h = harness([run("slow"), run("quick")]);
    let release!: () => void;
    const slow = new Promise<void>((resolve) => { release = resolve; });
    h.stop.mockImplementation(async (runId) => { if (runId === "slow") await slow; return true; });

    const stopped = h.restart.restartOutdatedRuns(CODEX);
    await vi.waitFor(() => expect(h.stop.mock.calls.map(([id]) => id).sort()).toEqual(["quick", "slow"]));
    release();
    await expect(stopped).resolves.toEqual({ notStopped: 0 });
  });

  it("answers when the stops ended, not when the continuing did", async () => {
    switched();
    const h = harness([run("working", { status: "running" })], { wake: () => new Promise(() => undefined) });

    await expect(h.restart.restartOutdatedRuns(CODEX)).resolves.toEqual({ notStopped: 0 });
    await vi.waitFor(() => expect(h.wake).toHaveBeenCalledOnce());
  });
});

describe("RuntimeAccountRestart: which runs were working", () => {
  it("stops a busy run at once; asks an idle one for background tasks first and continues it when one runs", async () => {
    switched();
    const busy = run("busy", { status: "running" });
    const withTask = run("idle-with-task", { backgroundTasks: true });
    const asked = run("idle-asked", { asked: "running" });
    const quiet = run("idle-quiet");
    const silent = run("idle-throws", { asked: "throws" });
    const h = harness([busy, withTask, asked, quiet, silent]);

    await h.restart.restartOutdatedRuns(CODEX);
    await settled();

    expect([busy, withTask, asked, quiet, silent].map((one) => one.inspectBackgroundTasks.mock.calls.length)).toEqual([0, 0, 1, 1, 1]);
    expect(h.continued()).toEqual(["busy", "idle-with-task", "idle-asked"]);
    // Only the run that was in a turn had one cut off.
    expect(h.woken[0]!.targets.map((target) => target.interruptedTurn)).toEqual([true, false, false]);
  });

  it("waits a second at most for an idle run to say, then stops it and does not continue it", async () => {
    switched();
    vi.useFakeTimers();
    const h = harness([run("silent", { asked: "never" })]);

    const answer = h.restart.restartOutdatedRuns(CODEX);
    await vi.advanceTimersByTimeAsync(999);
    expect(h.stop).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await expect(answer).resolves.toEqual({ notStopped: 0 });
    expect(h.stop).toHaveBeenCalledExactlyOnceWith("silent");
    expect(h.continued()).toEqual([]);
  });

  it("counts a turn that began while it was asked", async () => {
    switched();
    const late = run("late");
    late.inspectBackgroundTasks.mockImplementation(async () => { late.status = "running"; return { kind: "snapshot", tasks: [] }; });
    const h = harness([late]);

    await h.restart.restartOutdatedRuns(CODEX);
    await settled();

    expect(h.woken[0]!.targets).toEqual([{ root: teamRoot, agentRunId: "late", place: "member", interruptedTurn: true, failure: null }]);
  });
});

describe("RuntimeAccountRestart: the continuing", () => {
  const limited: AccountChangeTarget = {
    root: teamRoot, agentRunId: "at-limit", place: "member", interruptedTurn: true, failure: { turnId: "turn-1", memoryDir: "/m" },
  };

  it("wakes the working runs, each in its place, and those that had stopped at the usage limit, under one change", async () => {
    switched();
    const h = harness([run("host", { status: "running" }), run("member", { status: "running" })], { hosts: ["host"], limited: [limited] });

    await h.restart.restartOutdatedRuns(CODEX);
    await settled();

    expect(h.find).toHaveBeenCalledExactlyOnceWith(CODEX, new Set(["host", "member"]));
    expect(h.woken).toHaveLength(1);
    expect(h.woken[0]!.label).toBe("Account change");
    expect(h.woken[0]!.targets.map((target) => [target.agentRunId, target.place])).toEqual([["host", "host"], ["member", "member"], ["at-limit", "member"]]);
    const notice = await h.woken[0]!.notices.claim(h.woken[0]!.targets[0]!);
    expect(notice!.message([]).metadata).toMatchObject({ sender_id: "system.account_change", message_id: `account-change:${CHANGED_AT}:host` });
    expect(console.info).toHaveBeenCalledWith(`Account change of ${CODEX}: 3 continued, 0 skipped, 0 failed`);
  });

  it("sends a unit of an Org to be woken by its Org's history, a working one and one at the limit alike", async () => {
    switched();
    const h = harness([run("unit", { status: "running" })], { hosts: ["unit"], limited: [limited], orgUnits: ["unit", "team"] });

    await h.restart.restartOutdatedRuns(CODEX);
    await settled();

    const org = { rootSubjectKind: "agent_org", rootRunId: "org" };
    expect(h.woken[0]!.targets.map((target) => [target.agentRunId, target.root.rootRunId, target.historyRoot]))
      .toEqual([["unit", "unit", org], ["at-limit", "team", org]]);
  });

  it("wakes by the run's own root when its Org cannot be read, and says so", async () => {
    switched();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const h = harness([run("working", { status: "running" })], { orgUnits: "unreadable" });

    await h.restart.restartOutdatedRuns(CODEX);
    await settled();

    expect(h.woken[0]!.targets.map((target) => [target.agentRunId, target.historyRoot])).toEqual([["working", undefined]]);
    expect(warn).toHaveBeenCalledExactlyOnceWith("Account change: the Org of agent_team 'team' could not be read: Error: container file unreadable");
  });

  it("continues no run outside every root and no application's run", async () => {
    switched();
    const h = harness([run("unplaced", { status: "running" }), run("of-an-application", { status: "running" })],
      { unplaced: ["unplaced"], applications: ["of-an-application"] });

    await expect(h.restart.restartOutdatedRuns(CODEX)).resolves.toEqual({ notStopped: 0 });
    await settled();

    expect(h.stop).toHaveBeenCalledTimes(2);
    expect(h.wake).not.toHaveBeenCalled();
  });

  it("continues the usage-limit runs when nothing was live", async () => {
    switched();
    const h = harness([], { limited: [limited] });

    await expect(h.restart.restartOutdatedRuns(CODEX)).resolves.toEqual({ notStopped: 0 });
    await settled();

    expect(h.continued()).toEqual(["at-limit"]);
  });

  it("still continues the working runs when the usage-limit runs cannot be found", async () => {
    switched();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const h = harness([run("working", { status: "running" })], { limited: new Error("no tree") });

    await h.restart.restartOutdatedRuns(CODEX);
    await settled();

    expect(h.continued()).toEqual(["working"]);
    expect(warn).toHaveBeenCalledExactlyOnceWith(`Account change of ${CODEX}: the usage-limit runs could not be found: Error: no tree`);
  });
});

describe("composeRuntimeAccountRestart", () => {
  it("stops what a reading made outdated, over the process's live runs", async () => {
    const live = new Map([["agent", run("agent", { status: "running" })]]);
    vi.spyOn(AgentRunManager, "getInstance").mockReturnValue({
      listActiveRuns: () => [...live.keys()], getActiveRun: (id: string) => live.get(id) ?? null,
    } as never);
    own.signedInAs(CODEX, "first@example.invalid");
    const stop = vi.fn(async (_runId: string) => true);
    composeRuntimeAccountRestart({
      accounts: own.accounts, memoryDir: fs.mkdtempSync(`${own.root}/memory-`), stop,
      running: { liveRoots: () => [], isOutsideCollaboration: () => false },
      delegations: { openLocalRuns: () => [] },
      containers: { containedInOf: async () => null },
      waker: { wake: vi.fn(async () => []) },
      claims: {} as never,
    });
    own.accounts.signInEnded(CODEX, "default");
    // The run was started after the sign-in and before anybody read who signed in.
    live.get("agent")!.processAccount = { accountId: "default", signInRevision: own.accounts.launchFor(CODEX).signInRevision };
    own.signedInAs(CODEX, "somebody-else@example.invalid");
    await vi.waitFor(() => expect(stop).toHaveBeenCalledExactlyOnceWith("agent"));
  });
});
