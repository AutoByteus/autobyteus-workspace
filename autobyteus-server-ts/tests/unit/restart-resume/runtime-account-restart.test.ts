/**
 * autobyteus-498, autobyteus-959: after a change of account every live run of that runtime that is on an outdated one is
 * stopped through its owner, whatever it is doing. The answer counts the runs that could not be stopped and comes when the
 * stops ended; the runs that were working, and those that had stopped at the usage limit, are then continued with the
 * account change notice. Runs, roots, the finder and the waker are doubles; the accounts are real. For the asking agent's
 * failed turn (autobyteus-979) the finder and the claims are real too, over real trace files.
 */
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentRunManager } from "../../../src/agent-execution/services/agent-run-manager.js";
import { composeRuntimeAccountRestart } from "../../../src/compositions/runtime-account-restart-composition.js";
import type { AccountChangeTarget } from "../../../src/restart-resume/account-change-notice.js";
import { LimitStoppedRuns } from "../../../src/restart-resume/limit-stopped-runs.js";
import { TurnFailureClaims } from "../../../src/agent-execution/turn-failures/turn-failure-claims.js";
import { RuntimeAccountRestart } from "../../../src/restart-resume/runtime-account-restart.js";
import type { RunWaker, WakeNotices, WakeOutcome } from "../../../src/restart-resume/run-waker.js";
import type { RootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { ownRuntimeAccounts } from "../../helpers/runtime-account-fixtures.js";
import { RunTraceFixture, type FailureFields } from "../../helpers/turn-failure-fakes.js";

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

/** A run that is in a turn and tells its events as `AgentRun` does: a snapshot soon after subscribing, then each one. */
const asking = (input: Parameters<typeof run>[1] = {}) => {
  const value = run("asking", { status: "running", ...input });
  const listeners = new Set<() => void>();
  const subscribeToEvents = vi.fn((listener: () => void) => {
    listeners.add(listener);
    queueMicrotask(listener);
    return () => { listeners.delete(listener); };
  });
  return Object.assign(value, {
    subscribeToEvents, listeners,
    /** The run reaches this status and says so. */
    reach: (status: Status) => { value.status = status; for (const listener of [...listeners]) listener(); },
  });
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
  const find = vi.fn(async (_kind: string, _besides: ReadonlySet<string>, _askedBy?: string) => {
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

    expect(h.find).toHaveBeenCalledExactlyOnceWith(CODEX, new Set(["host", "member"]), undefined);
    expect(h.woken).toHaveLength(1);
    expect(h.woken[0]!.label).toBe("Account change");
    expect(h.woken[0]!.targets.map((target) => [target.agentRunId, target.place])).toEqual([["host", "host"], ["member", "member"], ["at-limit", "member"]]);
    const notice = await h.woken[0]!.notices.claim(h.woken[0]!.targets[0]!);
    expect(notice!.message([]).metadata).toMatchObject({ sender_id: "system.account_change", message_id: `account-change:${CHANGED_AT}:host` });
    expect(console.info).toHaveBeenCalledWith(`Account change of ${CODEX}: 3 continued, 0 skipped, 0 failed`);
  });

  it("sends a unit of an Org to be woken through its Org, a working one and one at the limit alike", async () => {
    switched();
    const h = harness([run("unit", { status: "running" })], { hosts: ["unit"], limited: [limited], orgUnits: ["unit", "team"] });

    await h.restart.restartOutdatedRuns(CODEX);
    await settled();

    const org = { rootSubjectKind: "agent_org", rootRunId: "org" };
    expect(h.woken[0]!.targets.map((target) => [target.agentRunId, target.root.rootRunId, target.org]))
      .toEqual([["unit", "unit", org], ["at-limit", "team", org]]);
  });

  it("wakes by the run's own root when its Org cannot be read, and says so", async () => {
    switched();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const h = harness([run("working", { status: "running" })], { orgUnits: "unreadable" });

    await h.restart.restartOutdatedRuns(CODEX);
    await settled();

    expect(h.woken[0]!.targets.map((target) => [target.agentRunId, target.org])).toEqual([["working", undefined]]);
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

describe("RuntimeAccountRestart: the agent that asked for the change", () => {
  const pass = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
  const failedAtTheLimit: AccountChangeTarget = {
    root: teamRoot, agentRunId: "asking", place: "member", interruptedTurn: false, failure: null,
  };

  let second: string;
  beforeEach(() => {
    vi.useFakeTimers();
    second = switched();
  });

  it("is not stopped with the others and not counted: they are stopped and continued at once (AC-004)", async () => {
    const asker = asking();
    const h = harness([asker, run("other", { status: "running" })]);

    await expect(h.restart.restartOutdatedRuns(CODEX, "asking")).resolves.toEqual({ notStopped: 0 });
    await pass();

    expect(h.stop.mock.calls.map(([id]) => id)).toEqual(["other"]);
    expect(h.continued()).toEqual(["other"]);
  });

  it("is stopped when its turn ends, and left stopped: its next message starts it on the new account (AC-004)", async () => {
    const asker = asking();
    const h = harness([asker]);
    await h.restart.restartOutdatedRuns(CODEX, "asking");
    await pass(30_000);
    asker.reach("running");
    await pass();
    expect(h.stop).not.toHaveBeenCalled();

    asker.reach("idle");
    await pass();

    expect(h.stop.mock.calls).toEqual([["asking"]]);
    expect(h.continued()).toEqual([]);
    expect(asker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("is stopped after one minute of the same turn, and continued with the notice (AC-005)", async () => {
    const asker = asking();
    const h = harness([asker]);
    await h.restart.restartOutdatedRuns(CODEX, "asking");

    await pass(59_999);
    expect(h.stop).not.toHaveBeenCalled();
    await pass(1);

    expect(h.stop.mock.calls).toEqual([["asking"]]);
    expect(h.continued()).toEqual(["asking"]);
    expect(h.woken[0]!.targets[0]).toMatchObject({ interruptedTurn: true, failure: null });
    expect(asker.listeners.size).toBe(0);
  });

  it("is continued when a background task of its own still runs as the turn ends (AC-005)", async () => {
    const asker = asking({ backgroundTasks: true });
    const h = harness([asker]);
    await h.restart.restartOutdatedRuns(CODEX, "asking");

    asker.reach("idle");
    await pass();

    expect(h.continued()).toEqual(["asking"]);
    expect(h.woken[0]!.targets[0]).toMatchObject({ interruptedTurn: false });
  });

  it("is found by a second search when its turn failed at the old account's limit (AC-005)", async () => {
    const asker = asking();
    const h = harness([asker]);
    // As the real finder: a run is looked at only once it is no longer live, here once it was stopped.
    h.find.mockImplementation(async () => h.stop.mock.calls.length ? [failedAtTheLimit] : []);
    await h.restart.restartOutdatedRuns(CODEX, "asking");
    await pass();
    expect(h.continued()).toEqual([]);

    asker.reach("error");
    await pass();

    expect(h.stop.mock.calls).toEqual([["asking"]]);
    // Only the search after its stop is told who asked.
    expect(h.find.mock.calls.map(([, , askedBy]) => askedBy)).toEqual([undefined, "asking"]);
    expect(h.continued()).toEqual(["asking"]);
  });

  it("is left alone when the account was switched back, or it is no longer live, by the time its turn ends", async () => {
    const asker = asking();
    const h = harness([asker]);
    await h.restart.restartOutdatedRuns(CODEX, "asking");
    own.accounts.use(CODEX, "default");
    asker.reach("idle");
    await pass();
    expect(h.stop).not.toHaveBeenCalled();

    own.accounts.use(CODEX, second);
    const gone = asking();
    const live = [gone];
    const after = harness(live);
    await after.restart.restartOutdatedRuns(CODEX, "asking");
    live.length = 0;
    gone.reach("offline" as Status);
    await pass();
    expect(after.stop).not.toHaveBeenCalled();
    expect(after.find).toHaveBeenCalledOnce();
  });

  it("says so when it cannot be stopped, and continues nothing for it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const asker = asking({ backgroundTasks: true });
    const h = harness([asker]);
    h.stop.mockResolvedValue(false);
    await h.restart.restartOutdatedRuns(CODEX, "asking");

    asker.reach("idle");
    await pass();

    expect(h.continued()).toEqual([]);
    expect(warn).toHaveBeenCalledWith("RUNTIME_ACCOUNT_ASKING_AGENT_NOT_STOPPED", { runId: "asking" });
  });

  it("changes nothing when the asking agent is not on the switched account: all are stopped together", async () => {
    const asker = asking({ runtimeKind: GROK });
    const h = harness([asker, run("other")]);

    await h.restart.restartOutdatedRuns(CODEX, "asking");
    await pass();

    expect(h.stop.mock.calls).toEqual([["other"]]);
    expect(asker.subscribeToEvents).not.toHaveBeenCalled();
  });
});

describe("RuntimeAccountRestart: the asking agent's failed turn, with the real search and claims", () => {
  /**
   * A Team: the asking agent, live and in a turn, and another one that is stopped. Each has its conversation on Default
   * and one turn, which failed with these fields, or did not fail (`null`, as an interrupted one).
   */
  const team = (turns: Record<"asking" | "other", FailureFields | null>) => {
    const folders = new Map(Object.entries(turns).map(([id, failure]) => {
      const folder = fs.mkdtempSync(path.join(own.root, `memory-${id}-`));
      fs.writeFileSync(path.join(folder, "conversation_account.json"),
        JSON.stringify({ runtimeKind: CODEX, conversationId: `c-${id}`, accountId: "default" }));
      const trace = new RunTraceFixture("", folder).user("turn-1");
      if (failure) trace.failure("turn-1", failure); else trace.assistant("turn-1");
      return [id, folder] as const;
    }));
    const asker = asking();
    const live: Run[] = [asker];
    const posted: string[] = [];
    const finder = new LimitStoppedRuns({
      history: { present: async () => [teamRoot] },
      liveRuns: { getActiveRun: (id: string) => (live.find((one) => one.runId === id) ?? null) as never },
      agentFoldersOf: async () => folders,
      failureFactsOf: async (_root, id) =>
        ({ memoryDir: folders.get(id)!, agentDefinitionId: "writer", workspaceRootPath: null, applicationOwned: false }),
      accountInUse: (kind) => own.accounts.environmentOf(kind),
    });
    const find = vi.spyOn(finder, "find");
    const restart = new RuntimeAccountRestart({
      liveRuns: () => live as never,
      stop: async (id: string) => { live.splice(live.findIndex((one) => one.runId === id), 1); return true; },
      roots: { placeOf: () => memberPlace },
      running: { isOutsideCollaboration: () => false },
      orgHolding: async () => null,
      limitStopped: finder,
      waker: { wake: (async (targets: readonly AccountChangeTarget[], notices: WakeNotices<AccountChangeTarget>) => {
        for (const target of targets) {
          const notice = await notices.claim(target);
          if (notice) { posted.push(target.agentRunId); notice.settle(true); }
        }
        return [];
      }) as unknown as RunWaker["wake"] },
      claims: new TurnFailureClaims({ whenPersisted: async () => undefined, memoryDirOf: (id) => folders.get(id) ?? null }),
    });
    /** Every search started so far has ended, and what it found was posted. */
    const quiet = async () => {
      await Promise.all(find.mock.results.map((result) => result.value));
      for (let turn = 0; turn < 3; turn += 1) await settled();
    };
    return { restart, asker, live, posted, folders, find, quiet };
  };

  it("continues it once after a failure that is no usage limit, and takes no failure of the new account up again", async () => {
    const second = switched();
    const h = team({ asking: { errorKind: null }, other: { errorKind: null } });
    await h.restart.restartOutdatedRuns(CODEX, "asking");
    h.asker.reach("error");
    await vi.waitFor(() => expect(h.posted).toEqual(["asking"]));
    await h.quiet();

    // It went on, on the new account, and that turn failed as well.
    const folder = h.folders.get("asking")!;
    fs.writeFileSync(path.join(folder, "conversation_account.json"), JSON.stringify(
      { runtimeKind: CODEX, conversationId: "c-new", accountId: second, identityId: own.accounts.environmentOf(CODEX as never).identityId }));
    new RunTraceFixture("", folder).continueNotice("turn-2", "account_change").failure("turn-2", { errorKind: null });
    own.accounts.use(CODEX, "default");
    await h.restart.restartOutdatedRuns(CODEX);
    await h.quiet();

    expect(h.find).toHaveBeenCalledTimes(3);
    expect(h.posted).toEqual(["asking"]);
  });

  it("does not continue an asking agent the person interrupted, or one he stopped", async () => {
    switched();
    const interrupted = team({ asking: null, other: null });
    await interrupted.restart.restartOutdatedRuns(CODEX, "asking");
    interrupted.asker.reach("idle");
    await vi.waitFor(() => expect(interrupted.live).toEqual([]));
    await vi.waitFor(() => expect(interrupted.find).toHaveBeenCalledTimes(2));
    await interrupted.quiet();
    expect(interrupted.posted).toEqual([]);

    const stopped = team({ asking: { errorKind: null }, other: null });
    await stopped.restart.restartOutdatedRuns(CODEX, "asking");
    stopped.live.length = 0;
    stopped.asker.reach("offline" as Status);
    await stopped.quiet();
    expect(stopped.find).toHaveBeenCalledOnce();
    expect(stopped.posted).toEqual([]);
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
      running: { isOutsideCollaboration: () => false },
      history: { present: async () => [] },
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
