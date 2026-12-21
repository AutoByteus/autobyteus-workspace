import { appText, keyProblems, wrappedRefusal } from "../../helpers/key-problem-fixtures.js";
import { describe, expect, it, vi } from "vitest";
import { ApplicationAgentTargetError } from "@autobyteus/application-sdk-contracts";
import { ApplicationBindingOperationQueue } from "../../../src/application-orchestration/services/application-binding-operation-queue.js";
import {
  ApplicationRunBindingContinuationService,
  IDLE_SHUTDOWN_REASON,
} from "../../../src/application-orchestration/services/application-run-binding-continuation-service.js";

type Status = "ATTACHED" | "TERMINATING" | "TERMINATED" | "FAILED" | "ORPHANED";

const agentBinding = (status: Status) => ({
  applicationId: "app", bindingId: "b1", status,
  runtime: { subject: "AGENT_RUN", agentRunId: "run-1", definitionId: "d", members: [] },
});
const teamBinding = (status: Status) => ({
  applicationId: "app", bindingId: "b2", status,
  runtime: { subject: "TEAM_RUN", teamRunId: "team-1", definitionId: "d", members: [] },
});

const setup = (initial: ReturnType<typeof agentBinding> | ReturnType<typeof teamBinding> | null) => {
  let stored = initial;
  const order: string[] = [];
  const bindingStore = { getBinding: vi.fn(async () => (stored ? structuredClone(stored) : null)) };
  const runObserverService = {
    attachBinding: vi.fn(async (_binding: unknown, options?: { awaitInitialAttached?: boolean }) => {
      order.push(options?.awaitInitialAttached ? "attach-await" : "attach");
      if (stored) stored = { ...stored, status: "ATTACHED" };
      return true;
    }),
    detachBinding: vi.fn(async () => { order.push("detach"); }),
  };
  const terminalTransitionService = {
    transition: vi.fn(async (input: { status: Status; reason: string }) => {
      order.push(`transition:${input.reason}`);
      stored = stored && { ...stored, status: input.status };
      return stored;
    }),
  };
  const prepared = {
    kind: "prepared" as const,
    finish: vi.fn(async () => { order.push("finish"); return true; }),
    cancel: vi.fn(() => { order.push("cancel"); }),
  };
  const agentExecution = {
    restoreAgentRun: vi.fn(async () => { order.push("restore"); }),
    prepareIdleShutdown: vi.fn(async () => { order.push("prepare"); return prepared; }),
    terminateAgentRun: vi.fn(async () => { order.push("stop"); return true; }),
    checkRuntimeSwitch: vi.fn(async (): Promise<unknown> => { order.push("check"); return null; }),
    switchRuntimeInPlace: vi.fn(async (): Promise<unknown> => { order.push("switch"); return { kind: "switched" }; }),
    continueFailedTurn: vi.fn(async (): Promise<unknown> => { order.push("continue"); return { outcome: "accepted" }; }),
  };
  const teamExecution = {
    restoreTeamRunForInput: vi.fn(async () => { order.push("restore-team"); }),
    prepareIdleShutdown: vi.fn(async () => { order.push("prepare-team"); return prepared; }),
    terminateTeamRun: vi.fn(async () => { order.push("stop-team"); return true; }),
    switchMemberRuntime: vi.fn(async (): Promise<unknown> => { order.push("switch-member"); return { kind: "switched" }; }),
    continueMemberTurn: vi.fn(async (): Promise<unknown> => { order.push("continue-member"); return { outcome: "accepted" }; }),
  };
  const conversationRuns = {
    factsOf: vi.fn(async (): Promise<unknown> => ({ runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a" })),
    failureStateOf: vi.fn(async (): Promise<string> => "open"),
  };
  const agentActivity = { agentActivityChanged: vi.fn() };
  const queue = new ApplicationBindingOperationQueue();
  const service = new ApplicationRunBindingContinuationService({
    queue, bindingStore: bindingStore as never, runObserverService: runObserverService as never,
    terminalTransitionService: terminalTransitionService as never, agentExecution: agentExecution as never,
    teamExecution: teamExecution as never, conversationRuns: conversationRuns as never, agentActivity,
  });
  return {
    service, queue, order, prepared, agentExecution, teamExecution, runObserverService, terminalTransitionService,
    agentActivity, conversationRuns, setStored: (value: typeof stored) => { stored = value; },
  };
};

describe("ApplicationRunBindingContinuationService reopen (autobyteus-789 DS-F2)", () => {
  it("restores an ended agent run, waits for ATTACHED without RUN_STARTED, and tells the running feed", async () => {
    const { service, order, agentActivity } = setup(agentBinding("TERMINATED"));
    await expect(service.reopen("app", "b1")).resolves.toMatchObject({ status: "ATTACHED" });
    expect(order).toEqual(["restore", "attach-await"]);
    expect(agentActivity.agentActivityChanged).toHaveBeenCalledWith("app");
  });

  it("restores a team through its restore for input", async () => {
    const { service, order } = setup(teamBinding("TERMINATED"));
    await service.reopen("app", "b2");
    expect(order).toEqual(["restore-team", "attach-await"]);
  });

  it.each(["ATTACHED", "TERMINATING", "FAILED"] as const)("answers a %s binding as it is", async (status) => {
    const { service, order } = setup(agentBinding(status));
    await expect(service.reopen("app", "b1")).resolves.toMatchObject({ status });
    expect(order).toEqual([]);
  });

  it("rejects RUN_NOT_RESTORED with the restore's text, and the binding stays TERMINATED", async () => {
    const { service, agentExecution, runObserverService } = setup(agentBinding("TERMINATED"));
    agentExecution.restoreAgentRun.mockRejectedValueOnce(new Error("Codex isn't signed in on the node this agent runs on."));
    const error = await service.reopen("app", "b1").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApplicationAgentTargetError);
    expect(error).toMatchObject({ code: "RUN_NOT_RESTORED", message: "Codex isn't signed in on the node this agent runs on." });
    expect(runObserverService.attachBinding).not.toHaveBeenCalled();
  });

  it("rejects TARGET_NOT_AVAILABLE for an unknown or orphaned binding, or a run that ended before it was observed", async () => {
    await expect(setup(null).service.reopen("app", "b1")).rejects.toMatchObject({ code: "TARGET_NOT_AVAILABLE" });
    await expect(setup(agentBinding("ORPHANED")).service.reopen("app", "b1")).rejects.toMatchObject({ code: "TARGET_NOT_AVAILABLE" });
    const ended = setup(agentBinding("TERMINATED"));
    ended.runObserverService.attachBinding.mockResolvedValueOnce(false);
    await expect(ended.service.reopen("app", "b1")).rejects.toMatchObject({ code: "TARGET_NOT_AVAILABLE" });
  });
});

describe("ApplicationRunBindingContinuationService idle shutdown (autobyteus-789 DS-F2)", () => {
  it("prepares, detaches, finishes, then writes TERMINATED with reason idle_shutdown", async () => {
    const { service, order, terminalTransitionService } = setup(agentBinding("ATTACHED"));
    await expect(service.shutDownIfIdle("app", "b1")).resolves.toMatchObject({ shutDown: true, binding: { status: "TERMINATED" } });
    expect(order).toEqual(["prepare", "detach", "finish", `transition:${IDLE_SHUTDOWN_REASON}`]);
    expect(terminalTransitionService.transition).toHaveBeenCalledWith({
      applicationId: "app", bindingId: "b1", status: "TERMINATED", reason: "idle_shutdown", endedWhileWorking: false,
    });
  });

  it("shuts down a FAILED binding's team run through the team's owner", async () => {
    const { service, order } = setup(teamBinding("FAILED"));
    await expect(service.shutDownIfIdle("app", "b2")).resolves.toMatchObject({ shutDown: true });
    expect(order).toEqual(["prepare-team", "detach", "finish", "transition:idle_shutdown"]);
  });

  it.each([{ kind: "not_quiet" }, { kind: "not_active" }])("changes nothing when the owner answers %o", async (answer) => {
    const { service, order, agentExecution } = setup(agentBinding("ATTACHED"));
    agentExecution.prepareIdleShutdown.mockResolvedValueOnce(answer as never);
    await expect(service.shutDownIfIdle("app", "b1")).resolves.toMatchObject({ shutDown: false, binding: { status: "ATTACHED" } });
    expect(order).toEqual([]);
  });

  it.each(["TERMINATED", "TERMINATING", "ORPHANED"] as const)("answers shutDown false for a %s binding", async (status) => {
    const { service, agentExecution } = setup(agentBinding(status));
    await expect(service.shutDownIfIdle("app", "b1")).resolves.toMatchObject({ shutDown: false });
    expect(agentExecution.prepareIdleShutdown).not.toHaveBeenCalled();
  });

  it("cancels the preparation and observes the run again when the detach fails", async () => {
    const { service, order, runObserverService } = setup(agentBinding("ATTACHED"));
    runObserverService.detachBinding.mockRejectedValueOnce(new Error("detach failed"));
    await expect(service.shutDownIfIdle("app", "b1")).rejects.toThrow("detach failed");
    expect(order).toEqual(["prepare", "cancel", "attach"]);
  });

  it("stops the run as its owner when the finish is not accepted, and writes the transition either way", async () => {
    const { service, order, prepared } = setup(agentBinding("ATTACHED"));
    prepared.finish.mockResolvedValueOnce(false);
    await expect(service.shutDownIfIdle("app", "b1")).resolves.toMatchObject({ shutDown: true });
    expect(order).toEqual(["prepare", "detach", "stop", "transition:idle_shutdown"]);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const failing = setup(agentBinding("ATTACHED"));
    failing.prepared.finish.mockRejectedValueOnce(new Error("provider end failed"));
    await failing.service.shutDownIfIdle("app", "b1");
    expect(failing.order).toEqual(["prepare", "detach", "stop", "transition:idle_shutdown"]);
  });

  it("runs after an operation of the same binding already in its queue (a send admitted first)", async () => {
    const { service, queue, order } = setup(agentBinding("ATTACHED"));
    let releaseSend!: () => void;
    const send = queue.run("app", "b1", () => new Promise<void>((resolve) => {
      order.push("send");
      releaseSend = () => { order.push("send-admitted"); resolve(); };
    }));
    const shutdown = service.shutDownIfIdle("app", "b1");
    await new Promise((resolve) => setImmediate(resolve));
    expect(order).toEqual(["send"]);
    releaseSend();
    await send;
    await shutdown;
    expect(order.slice(0, 3)).toEqual(["send", "send-admitted", "prepare"]);
  });
});

describe("ApplicationBindingOperationQueue", () => {
  it("runs one binding's operations in call order whatever their outcome, and other bindings' at once", async () => {
    const queue = new ApplicationBindingOperationQueue();
    const order: string[] = [];
    let releaseFirst!: () => void;
    const first = queue.run("app", "b1", () => new Promise<void>((_resolve, reject) => {
      order.push("b1-first");
      releaseFirst = () => reject(new Error("first failed"));
    }));
    const second = queue.run("app", "b1", async () => { order.push("b1-second"); return 2; });
    const other = queue.run("app", "b2", async () => { order.push("b2"); return "other"; });
    await expect(other).resolves.toBe("other");
    expect(order).toEqual(["b1-first", "b2"]);
    releaseFirst();
    await expect(first).rejects.toThrow("first failed");
    await expect(second).resolves.toBe(2);
    expect(order).toEqual(["b1-first", "b2", "b1-second"]);
  });
});

const PICK = { runtimeKind: "autobyteus", llmModelIdentifier: "qwen3", llmConfig: null };
const change = (memberRunId: string | null = null, turnId: string | null = "turn-1") =>
  ({ memberRunId, from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a" }, to: PICK, turnId });
const APP_SWITCH = {
  from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a" }, launch: PICK, cause: null, pendingSwitch: "re_edit",
};

describe("ApplicationRunBindingContinuationService switch (autobyteus-844 DS-003)", () => {
  it.each(["ATTACHED", "FAILED"] as const)("checks a %s agent binding's switch, ends the quiet run as idle, then commits it", async (status) => {
    const { service, order, agentExecution } = setup(agentBinding(status));
    await expect(service.switchModel("app", "b1", change())).resolves.toEqual({ outcome: "SWITCHED", reason: null });
    expect(order).toEqual(["check", "prepare", "detach", "finish", `transition:${IDLE_SHUTDOWN_REASON}`, "switch"]);
    expect(agentExecution.switchRuntimeInPlace).toHaveBeenCalledWith({ agentRunId: "run-1", ...APP_SWITCH });
  });

  it.each(["switched", "switched_not_posted"])("returns the committed switch result for a member after %s", async (kind) => {
    const { service, teamExecution } = setup(teamBinding("ATTACHED"));
    teamExecution.switchMemberRuntime.mockResolvedValueOnce({ kind });
    const to = { ...PICK, llmConfig: { effort: "high" } };
    await expect(service.switchModel("app", "b2", { ...change("member-1"), to })).resolves.toMatchObject({ outcome: "SWITCHED" });
  });

  it("commits an ended agent binding's switch without ending or restoring anything", async () => {
    const { service, order } = setup(agentBinding("TERMINATED"));
    await expect(service.switchModel("app", "b1", change(null, null))).resolves.toMatchObject({ outcome: "SWITCHED" });
    expect(order).toEqual(["check", "switch"]);
  });

  it.each([
    [{ kind: "refused", reason: "qwen3 can't run now" }, { outcome: "REFUSED", reason: "qwen3 can't run now" }],
    [{ kind: "already_switched" }, { outcome: "ALREADY_SWITCHED", reason: null }],
  ])("leaves the conversation as it was when the check answers %j", async (refusal, result) => {
    const { service, order, agentExecution } = setup(agentBinding("FAILED"));
    agentExecution.checkRuntimeSwitch.mockResolvedValueOnce(refusal);
    await expect(service.switchModel("app", "b1", change())).resolves.toEqual(result);
    expect(order).toEqual([]);
  });

  it.each(["already_continued", "not_continuable"])("does not switch for a failure that is %s", async (state) => {
    const { service, order, conversationRuns } = setup(agentBinding("FAILED"));
    conversationRuns.failureStateOf.mockResolvedValueOnce(state);
    await expect(service.switchModel("app", "b1", change())).resolves.toEqual({ outcome: "ALREADY_CONTINUED", reason: null });
    expect(order).toEqual(["check"]);
  });

  it("answers WORKING, and changes nothing, while the run is not quiet or the binding is ending", async () => {
    const busy = setup(agentBinding("ATTACHED"));
    busy.agentExecution.prepareIdleShutdown.mockResolvedValueOnce({ kind: "not_quiet" } as never);
    await expect(busy.service.switchModel("app", "b1", change(null, null))).resolves.toEqual({ outcome: "WORKING", reason: null });
    expect(busy.order).toEqual(["check"]);
    const ending = setup(agentBinding("TERMINATING"));
    await expect(ending.service.switchModel("app", "b1", change())).resolves.toEqual({ outcome: "WORKING", reason: null });
    expect(ending.order).toEqual([]);
  });

  it("restores an ended Team, then switches only the member", async () => {
    const { service, order, teamExecution } = setup(teamBinding("TERMINATED"));
    await expect(service.switchModel("app", "b2", change("member-1"))).resolves.toMatchObject({ outcome: "SWITCHED" });
    expect(order).toEqual(["restore-team", "attach-await", "switch-member"]);
    expect(teamExecution.switchMemberRuntime).toHaveBeenCalledWith("team-1", "member-1", APP_SWITCH);
  });

  it("leaves an ended Team ended when the member is no longer on the model the person saw", async () => {
    const { service, order, conversationRuns } = setup(teamBinding("TERMINATED"));
    conversationRuns.factsOf.mockResolvedValueOnce({ runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet" });
    await expect(service.switchModel("app", "b2", change("member-1"))).resolves.toMatchObject({ outcome: "ALREADY_SWITCHED" });
    expect(order).toEqual([]);
  });

  it.each([
    [{ kind: "already_switched" }, { outcome: "ALREADY_SWITCHED", reason: null }],
    [{ kind: "not_quiet" }, { outcome: "WORKING", reason: null }],
    [{ kind: "failed", reason: "its Team run is not running" }, { outcome: "REFUSED", reason: "its Team run is not running" }],
  ])("answers the member switch's %j", async (outcome, result) => {
    const { service, teamExecution } = setup(teamBinding("ATTACHED"));
    teamExecution.switchMemberRuntime.mockResolvedValueOnce(outcome);
    await expect(service.switchModel("app", "b2", change("member-1", null))).resolves.toEqual(result);
  });
});

describe("ApplicationRunBindingContinuationService continue (autobyteus-844 DS-004)", () => {
  it("reopens an ended binding, then continues the failed turn", async () => {
    const { service, order, agentExecution } = setup(agentBinding("TERMINATED"));
    await expect(service.continueTurn("app", "b1", { memberRunId: null, turnId: "turn-1" }))
      .resolves.toEqual({ outcome: "ACCEPTED", reason: null });
    expect(order).toEqual(["restore", "attach-await", "continue"]);
    expect(agentExecution.continueFailedTurn).toHaveBeenCalledWith("run-1", "turn-1");
  });

  it("continues a live Team member's failed turn", async () => {
    const { service, order, teamExecution } = setup(teamBinding("ATTACHED"));
    await service.continueTurn("app", "b2", { memberRunId: "member-1", turnId: "turn-1" });
    expect(order).toEqual(["continue-member"]);
    expect(teamExecution.continueMemberTurn).toHaveBeenCalledWith("team-1", "member-1", "turn-1");
  });

  it.each([
    [{ outcome: "already_continued" }, { outcome: "ALREADY_CONTINUED", reason: null }],
    [{ outcome: "not_continuable" }, { outcome: "NOT_CONTINUABLE", reason: null }],
    [{ outcome: "not_accepted", reason: "its run is not available" }, { outcome: "NOT_ACCEPTED", reason: "its run is not available" }],
  ])("answers the continuation's %j", async (outcome, result) => {
    const { service, agentExecution } = setup(agentBinding("ATTACHED"));
    agentExecution.continueFailedTurn.mockResolvedValueOnce(outcome);
    await expect(service.continueTurn("app", "b1", { memberRunId: null, turnId: "turn-1" })).resolves.toEqual(result);
  });

  it("does not continue a binding that is ending, and refuses a binding whose run is gone", async () => {
    const ending = setup(agentBinding("TERMINATING"));
    await expect(ending.service.continueTurn("app", "b1", { memberRunId: null, turnId: "turn-1" }))
      .resolves.toEqual({ outcome: "NOT_ACCEPTED", reason: "its run is ending" });
    const gone = setup(agentBinding("ORPHANED"));
    await expect(gone.service.continueTurn("app", "b1", { memberRunId: null, turnId: "turn-1" }))
      .rejects.toMatchObject({ code: "TARGET_NOT_AVAILABLE" });
    expect([...ending.order, ...gone.order]).toEqual([]);
  });
});

describe.each(keyProblems)("C11: continuation with $problem", (keyProblem) => {
  it.each([false, true])("keeps RUN_NOT_RESTORED before input and Continue (team=%s)", async (team) => {
    const binding = team ? teamBinding("TERMINATED") : agentBinding("TERMINATED");
    const { service, agentExecution, teamExecution, runObserverService } = setup(binding);
    const restore = team ? teamExecution.restoreTeamRunForInput : agentExecution.restoreAgentRun;
    restore.mockRejectedValue(new AggregateError([new Error("cleanup"), wrappedRefusal(keyProblem)], "restore failed"));
    const expected = { code: "RUN_NOT_RESTORED", message: appText };
    await expect(service.reopen("app", binding.bindingId)).rejects.toMatchObject(expected);
    const turn = { memberRunId: team ? "member-1" : null, turnId: "turn-1" };
    await expect(service.continueTurn("app", binding.bindingId, turn)).rejects.toMatchObject(expected);
    expect(restore).toHaveBeenCalledTimes(2);
    expect(runObserverService.attachBinding).not.toHaveBeenCalled();
  });

  it.each([false, true])("projects a refused Continue after attach (team=%s)", async (team) => {
    const binding = team ? teamBinding("ATTACHED") : agentBinding("ATTACHED");
    const { service, agentExecution, teamExecution } = setup(binding);
    const post = team ? teamExecution.continueMemberTurn : agentExecution.continueFailedTurn;
    const reason = wrappedRefusal(keyProblem).message;
    post.mockResolvedValueOnce({ outcome: "not_accepted", reason, keyProblem });
    const turn = { memberRunId: team ? "member-1" : null, turnId: "turn-1" };
    await expect(service.continueTurn("app", binding.bindingId, turn)).resolves.toEqual({ outcome: "NOT_ACCEPTED", reason: appText });
    if (!team) return;
    teamExecution.switchMemberRuntime.mockResolvedValueOnce({ kind: "failed", reason, keyProblem });
    await expect(service.switchModel("app", "b2", change("member-1"))).resolves.toEqual({ outcome: "REFUSED", reason: appText });
  });
});
