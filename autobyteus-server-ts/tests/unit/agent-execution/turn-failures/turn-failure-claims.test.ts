import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TurnFailureClaims, type TurnFailureRecords } from "../../../../src/agent-execution/turn-failures/turn-failure-claims.js";
import { RunTraceFixture } from "../../../helpers/turn-failure-fakes.js";

// autobyteus-83 DEC-016 / SR-009: at most one continue per failure, kept in memory; the failure and whether it was continued
// are read from the run's raw traces.

describe("TurnFailureClaims", () => {
  let run: RunTraceFixture;
  let whenPersisted: ReturnType<typeof vi.fn<(runId: string) => Promise<void>>>;
  let records: TurnFailureRecords;
  let claims: TurnFailureClaims;
  beforeEach(() => {
    run = new RunTraceFixture();
    whenPersisted = vi.fn<(runId: string) => Promise<void>>(async () => undefined);
    records = { whenPersisted, memoryDirOf: (runId) => (runId === "run-1" ? run.dir : null) };
    claims = new TurnFailureClaims(records);
  });
  afterEach(() => run.cleanup());

  it("a claim waits for what the recorder was asked to write: a just-emitted failure is claimable", async () => {
    let written: () => void = () => undefined;
    whenPersisted.mockImplementationOnce(() => new Promise<void>((resolve) => { written = resolve; }));
    run.user("turn-1");
    const claim = claims.claim("run-1", "turn-1", run.dir);
    let settled = false;
    void claim.then(() => { settled = true; });
    await Promise.resolve();
    expect(settled).toBe(false);
    run.failure("turn-1");
    written();
    expect(await claim).toEqual({ kind: "claimed", turnId: "turn-1" });
    expect(whenPersisted).toHaveBeenCalledWith("run-1");
  });

  it("one claim per failure: a second claim, from another client or Model Routing, is already continued", async () => {
    run.user("turn-1").failure("turn-1");
    const [first, second, third] = await Promise.all([claims.claim("run-1", "turn-1", run.dir), claims.claim("run-1", "turn-1", run.dir), claims.claimOpen("run-1")]);
    expect([first.kind, second.kind, third.kind].sort()).toEqual(["already_continued", "already_continued", "claimed"]);
  });

  it("an accepted continue is remembered in this process: the failure stays continued before its notice is written, and after a newer turn", async () => {
    run.user("turn-1").failure("turn-1");
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("claimed");
    claims.markContinued("run-1", "turn-1");
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("already_continued");
    expect((await claims.claimOpen("run-1")).kind).toBe("already_continued");
    // the continue turn started with a record of its own that is no continue notice (a typed message won the race)
    run.user("turn-2").assistant("turn-2");
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("already_continued");
  });

  it("a released claim can be taken again, and releasing another turn's claim changes nothing", async () => {
    run.user("turn-1").failure("turn-1");
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("claimed");
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("already_continued");
    claims.release("run-1", "turn-1");
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("claimed");
    claims.release("run-1", "turn-0");
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("already_continued");
  });

  it("a run the recorder has not attached (a Team member or Org unit that has not started) is claimed by the folder the caller names", async () => {
    run.user("turn-1").failure("turn-1");
    expect(records.memoryDirOf("run-stopped-member")).toBeNull();
    expect(await claims.claim("run-stopped-member", "turn-1", run.dir)).toEqual({ kind: "claimed", turnId: "turn-1" });
    // Model Routing's claim has no folder of its own to name: its event comes from a live agent, which the recorder knows.
    expect((await claims.claimOpen("run-stopped-member")).kind).toBe("not_continuable");
  });

  it("a failure a newer turn closed, an unknown turn, a turn that did not fail and a folder without the run's traces cannot be continued", async () => {
    run.user("turn-1").failure("turn-1").user("turn-2").assistant("turn-2");
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("not_continuable");
    expect((await claims.claim("run-1", "turn-2", run.dir)).kind).toBe("not_continuable");
    expect((await claims.claim("run-1", "turn-9", run.dir)).kind).toBe("not_continuable");
    expect((await claims.claimOpen("run-1")).kind).toBe("not_continuable");
    expect((await claims.claim("run-unattached", "turn-1", "/no/such/run-dir")).kind).toBe("not_continuable");
    expect((await claims.claimOpen("run-unattached")).kind).toBe("not_continuable");
  });

  it("claims the open failure by its run, naming the turn it found", async () => {
    run.user("turn-1").failure("turn-1").user("turn-2").failure("turn-2");
    expect(await claims.claimOpen("run-1")).toEqual({ kind: "claimed", turnId: "turn-2" });
    // a click meanwhile on the card is already continued
    expect((await claims.claim("run-1", "turn-2", run.dir)).kind).toBe("already_continued");
  });

  describe("after a restart (nothing in memory: the answers come from the traces)", () => {
    it("a failure whose next turn began with a continue notice is already continued", async () => {
      run.user("turn-1").failure("turn-1").continueNotice("turn-2").assistant("turn-2");
      expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("already_continued");
    });

    it("R-18: a failure whose next turn began with the usage-limit notice of Model Routing's no-fallback is already continued", async () => {
      run.user("turn-1").failure("turn-1").continueNotice("turn-2", "model_routing").assistant("turn-2");
      expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("already_continued");
    });

    it("a failure a typed message closed is not continuable", async () => {
      run.user("turn-1").failure("turn-1").user("turn-2");
      expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("not_continuable");
    });

    it("UC-012: the earlier failure is already continued and the continue turn's own failure is claimable", async () => {
      run.user("turn-1").failure("turn-1").continueNotice("turn-2").user("turn-2").failure("turn-2", { errorKind: null }).failure("turn-1");
      expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("already_continued");
      expect((await claims.claim("run-1", "turn-2", run.dir)).kind).toBe("claimed");
    });

    it("a claim in flight at the restart is forgotten: the failure is open and claimable again, with no continue turn started", async () => {
      run.user("turn-1").failure("turn-1");
      expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("claimed");
      const afterRestart = new TurnFailureClaims(records);
      expect((await afterRestart.claim("run-1", "turn-1", run.dir)).kind).toBe("claimed");
    });

    it("a failure that survived two switches with no turn between is claimable (the archive walk)", async () => {
      run.user("turn-1").failure("turn-1").runtimeSwitch("switch-a").systemInstruction().runtimeSwitch("switch-b").systemInstruction();
      expect(await claims.claim("run-1", "turn-1", run.dir)).toEqual({ kind: "claimed", turnId: "turn-1" });
    });
  });

  it("tells an app what a claim would answer, and which turn can be continued, without taking the claim (autobyteus-844)", async () => {
    run.user("turn-1").failure("turn-1");
    await expect(claims.stateOf("run-1", "turn-1", run.dir)).resolves.toBe("open");
    await expect(claims.continuableTurnOf("run-1", run.dir)).resolves.toBe("turn-1");
    await expect(claims.stateOf("run-1", "turn-0", run.dir)).resolves.toBe("not_continuable");
    // Nothing was taken by asking.
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("claimed");
    await expect(claims.stateOf("run-1", "turn-1", run.dir)).resolves.toBe("already_continued");
    await expect(claims.continuableTurnOf("run-1", run.dir)).resolves.toBeNull();
    claims.release("run-1", "turn-1");
    run.user("turn-2").assistant("turn-2");
    await expect(claims.stateOf("run-1", "turn-1", run.dir)).resolves.toBe("not_continuable");
    await expect(claims.continuableTurnOf("run-1", run.dir)).resolves.toBeNull();
  });
});
