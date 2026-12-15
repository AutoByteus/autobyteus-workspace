import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONTINUE_TEXT } from "../../../../../src/agent-execution/domain/continue-notice-text.js";
import { FailedTurnContinuation } from "../../../../../src/agent-collaboration/execution/services/failed-turn-continuation.js";
import { TurnFailureClaims } from "../../../../../src/agent-execution/turn-failures/turn-failure-claims.js";
import { turnFailureStateOf } from "../../../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { AgentRunMemoryRecorder } from "../../../../../src/agent-memory/services/agent-run-memory-recorder.js";
import { RunTraceFixture } from "../../../../helpers/turn-failure-fakes.js";

// autobyteus-83 DS-007: the user's Continue: claim, notice, switch-and-post or post, one continue per failure.
// The continuation acts on the agent its handler bound to the root it restored (SR-014: `AgentInputTarget`); the claim is the
// real one, over a recorder that attached nothing, as for a Team member or Org unit that has not started: the folder is the
// one the target names.

describe("FailedTurnContinuation", () => {
  let run: RunTraceFixture;
  let claims: TurnFailureClaims;
  /** Whether the failure of turn-1 is still open in the run's traces (the continue's own notice is written by the agent, not here). */
  const stateOfTurn1 = () => turnFailureStateOf(run.dir, "turn-1").kind;
  /** The agent as its root's binder gives it: where its traces are, and what a post and a switch do to it. */
  const targetOf = (input: { post?: { accepted: boolean }; switched?: unknown } = {}) => ({
    agentRunId: "run-1",
    memoryDir: run.dir,
    postNotice: vi.fn(async (_notice: unknown) => input.post ?? { accepted: true as const }),
    switchAgentRuntime: vi.fn(async (_request: unknown) => (input.switched ?? { kind: "switched" }) as never),
  });
  /** autobyteus-771 AR-009: the person's switch records the continuation asks for. */
  const recorder = () => ({ record: vi.fn(async () => undefined) });
  let personSwitches: ReturnType<typeof recorder>;
  const ROOT = { kind: "agent", runId: "run-1" } as const;
  const click = (target: ReturnType<typeof targetOf>, extra: Record<string, unknown> = {}) =>
    new FailedTurnContinuation({ claims, personSwitches })
      .continueTurn({ target: target as never, root: ROOT, turnId: "turn-1", switchTo: null, ...extra } as never);

  beforeEach(() => {
    run = new RunTraceFixture("failed-turn-continuation-");
    run.user("turn-1").failure("turn-1");
    claims = new TurnFailureClaims(new AgentRunMemoryRecorder());
    personSwitches = recorder();
  });
  afterEach(() => run.cleanup());

  it("Continue posts the notice, and an accepted post marks the failure continued", async () => {
    const target = targetOf();
    expect(await click(target)).toEqual({ outcome: "accepted" });
    expect(target.postNotice).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ content: CONTINUE_TEXT }));
    expect(target.switchAgentRuntime).not.toHaveBeenCalled();
    // the failure is continued from now on in this process, before the continue turn's notice is written
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("already_continued");
  });

  it("a second click answers already_continued and posts nothing more", async () => {
    const target = targetOf();
    await click(target);
    expect(await click(target)).toEqual({ outcome: "already_continued" });
    expect(target.postNotice).toHaveBeenCalledOnce();
  });

  it("after a restart a failure whose next turn began with a continue notice answers already_continued and posts nothing", async () => {
    run.continueNotice("turn-2").assistant("turn-2");
    const target = targetOf();
    expect(await click(target)).toEqual({ outcome: "already_continued" });
    expect(target.postNotice).not.toHaveBeenCalled();
  });

  it("two clicks at once, from two clients, post one notice (the claim is taken before anything is posted)", async () => {
    let release: (value: { accepted: true }) => void = () => undefined;
    const target = { ...targetOf(), postNotice: vi.fn((_notice: unknown) => new Promise<{ accepted: true }>((resolve) => { release = resolve; })) };
    const first = click(target);
    const second = click(target);
    await new Promise((resolve) => setTimeout(resolve, 10));
    release({ accepted: true });
    expect((await Promise.all([first, second])).map((result) => result.outcome).sort()).toEqual(["accepted", "already_continued"]);
    expect(target.postNotice).toHaveBeenCalledOnce();
  });

  it("a notice the agent did not take gives the claim back: nothing changed, and Continue works again", async () => {
    expect(await click(targetOf({ post: { accepted: false } }))).toEqual({ outcome: "not_accepted" });
    expect(stateOfTurn1()).toBe("open");
    expect(await click(targetOf())).toEqual({ outcome: "accepted" });
  });

  it("continues through a target that can only be posted to, and says why a post was not accepted (autobyteus-844)", async () => {
    const target = { agentRunId: "run-1", memoryDir: run.dir,
      postNotice: vi.fn(async (_notice: unknown) => ({ accepted: false, reason: "its run is not available" }) as never) };
    const continuation = new FailedTurnContinuation({ claims, personSwitches });
    await expect(continuation.continueTurn({ turnId: "turn-1", switchTo: null, target }))
      .resolves.toEqual({ outcome: "not_accepted", reason: "its run is not available" });
    expect(stateOfTurn1()).toBe("open");
    target.postNotice.mockResolvedValueOnce({ accepted: true } as never);
    await expect(continuation.continueTurn({ turnId: "turn-1", switchTo: null, target })).resolves.toEqual({ outcome: "accepted" });
  });

  it("a post that throws gives the claim back and lets the error through", async () => {
    const target = { ...targetOf(), postNotice: vi.fn(async (_notice: unknown): Promise<never> => { throw new Error("root gone"); }) };
    await expect(click(target)).rejects.toThrow("root gone");
    expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("claimed");
  });

  it("a turn with no failure, or one a newer turn closed, is not continuable and posts nothing", async () => {
    const target = targetOf();
    expect(await click(target, { turnId: "turn-9" })).toEqual({ outcome: "not_continuable" });
    run.user("turn-2").assistant("turn-2");
    expect(await click(target)).toEqual({ outcome: "not_continuable" });
    expect(target.postNotice).not.toHaveBeenCalled();
  });

  describe("Switch and continue", () => {
    const switchTo = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet-5", llmConfig: { effort: "high" } };

    it("switches in place with the failure's launch as `from`, a person's switch (no cause) and the notice; accepted continues the failure", async () => {
      const target = targetOf();
      expect(await click(target, { switchTo })).toEqual({ outcome: "accepted" });
      expect(target.switchAgentRuntime).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
        from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" },
        launch: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet-5", llmConfig: { effort: "high" } },
        cause: null,
        notice: expect.objectContaining({ content: CONTINUE_TEXT }),
        postOptions: {},
      }));
      expect(target.postNotice).not.toHaveBeenCalled();
      expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("already_continued");
    });

    it.each([
      [{ kind: "already_switched" }, { outcome: "already_switched" }],
      [{ kind: "not_quiet" }, { outcome: "not_accepted" }],
      [{ kind: "failed", reason: "gpt-x can't run now: its runtime does not offer it" }, { outcome: "switch_refused", reason: "gpt-x can't run now: its runtime does not offer it" }],
      [{ kind: "switched_not_posted", reason: "the continue message was not taken (busy)" }, { outcome: "switched_not_continued" }],
    ])("the root's %j ends as %j, gives the claim back, and does not mark the failure continued", async (switched, expected) => {
      expect(await click(targetOf({ switched }), { switchTo })).toEqual(expected);
      expect(stateOfTurn1()).toBe("open");
      expect((await claims.claim("run-1", "turn-1", run.dir)).kind).toBe("claimed");
    });

    it("autobyteus-771 AR-009: a committed switch asks for the person's switch record with the conversation's root", async () => {
      await click(targetOf(), { switchTo });
      expect(personSwitches.record).toHaveBeenCalledExactlyOnceWith({ root: ROOT, agentRunId: "run-1", turnId: "turn-1",
        to: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet-5", llmConfig: { effort: "high" } } });
    });

    it("autobyteus-771 AR-009: a switch committed without its continue is recorded too", async () => {
      await click(targetOf({ switched: { kind: "switched_not_posted", reason: "busy" } }), { switchTo });
      expect(personSwitches.record).toHaveBeenCalledOnce();
    });

    it("autobyteus-771 AR-009: no switch, or a plain Continue, records nothing", async () => {
      await click(targetOf({ switched: { kind: "not_quiet" } }), { switchTo });
      await click(targetOf());
      expect(personSwitches.record).not.toHaveBeenCalled();
    });

    it("autobyteus-771: a switch record that cannot be written changes nothing", async () => {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      personSwitches.record.mockRejectedValueOnce(new Error("disk full"));
      expect(await click(targetOf(), { switchTo })).toEqual({ outcome: "accepted" });
    });
  });
});
