import { appText, keyProblems, wrappedRefusal } from "../../helpers/key-problem-fixtures.js";
import { describe, expect, it, vi } from "vitest";
import { ApplicationAgentTargetError } from "@autobyteus/application-sdk-contracts";
import { ApplicationBindingOperationQueue } from "../../../src/application-orchestration/services/application-binding-operation-queue.js";
import {
  ApplicationRunBindingContinuationService,
  IDLE_SHUTDOWN_REASON,
} from "../../../src/application-orchestration/services/application-run-binding-continuation-service.js";
import type { ConversationSwitch } from "../../../src/application-orchestration/domain/conversation-switch.js";

type Status = "ATTACHED" | "TERMINATING" | "TERMINATED" | "FAILED" | "ORPHANED";

const agentBinding = (status: Status) => ({
  applicationId: "app", bindingId: "b1", status,
  runtime: { subject: "AGENT_RUN", agentRunId: "run-1", definitionId: "d", members: [] },
});
const teamBinding = (status: Status) => ({
  applicationId: "app", bindingId: "b2", status,
  runtime: { subject: "TEAM_RUN", teamRunId: "team-1", definitionId: "d",
    members: [{ memberAddress: "/writer", agentRunId: "member-1", displayName: "Writer" }] },
});

const waiting = (bindingId: string, memberAddress = "", over: Partial<ConversationSwitch> = {}): ConversationSwitch => ({
  bindingId, memberAddress, agentDefinitionId: "writer", savedAt: "2026-12-26T10:00:00.000Z",
  runtimeKind: "autobyteus", llmModelIdentifier: "qwen3", llmConfig: null, ...over,
});

const setup = (initial: ReturnType<typeof agentBinding> | ReturnType<typeof teamBinding> | null, rows: ConversationSwitch[] = []) => {
  let stored = initial;
  const order: string[] = [];
  const bindingStore = {
    getBinding: vi.fn(async () => (stored ? structuredClone(stored) : null)),
    listNonterminalBindings: vi.fn(async () => (stored && stored.status !== "TERMINATED" && stored.status !== "ORPHANED"
      ? [structuredClone(stored)] : [])),
  };
  /** The listener the service gave the observer, while it follows it. */
  let atRest: ((applicationId: string, bindingId: string) => void) | null = null;
  const runObserverService = {
    onAgentAtRest: vi.fn((listener: (applicationId: string, bindingId: string) => void) => {
      atRest = listener;
      return () => { atRest = null; };
    }),
    isWorking: vi.fn((_bindingId: string) => false),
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
    switchQuietRunInPlace: vi.fn(async (): Promise<unknown> => { order.push("switch-quiet"); return { kind: "switched" }; }),
  };
  const teamExecution = {
    restoreTeamRunForInput: vi.fn(async () => { order.push("restore-team"); }),
    prepareIdleShutdown: vi.fn(async () => { order.push("prepare-team"); return prepared; }),
    terminateTeamRun: vi.fn(async () => { order.push("stop-team"); return true; }),
    switchMemberRuntime: vi.fn(async (): Promise<unknown> => { order.push("switch-member"); return { kind: "switched" }; }),
    continueMemberTurn: vi.fn(async (): Promise<unknown> => { order.push("continue-member"); return { outcome: "accepted" }; }),
    saveMemberLaunch: vi.fn(async (): Promise<unknown> => { order.push("save-member"); return { kind: "switched" }; }),
  };
  const conversationRuns = {
    factsOf: vi.fn(async (_run: unknown): Promise<unknown> => (
      { agentDefinitionId: "writer", runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a" })),
    failureStateOf: vi.fn(async (): Promise<string> => "open"),
    backgroundWorkOf: vi.fn(async (): Promise<string> => "none"),
  };
  const agentActivity = { agentActivityChanged: vi.fn() };
  const switchStore = {
    listForBinding: vi.fn(async (_applicationId: string, bindingId: string) => rows.filter((row) => row.bindingId === bindingId)),
    remove: vi.fn(async (_applicationId: string, _row: Partial<ConversationSwitch>) => { order.push("remove-waiting"); }),
    listBindingIds: vi.fn(async (_applicationId: string) => [...new Set(rows.map((row) => row.bindingId))]),
  };
  const queue = new ApplicationBindingOperationQueue();
  const service = new ApplicationRunBindingContinuationService({
    queue, bindingStore: bindingStore as never, runObserverService: runObserverService as never,
    terminalTransitionService: terminalTransitionService as never, agentExecution: agentExecution as never,
    teamExecution: teamExecution as never, conversationRuns: conversationRuns as never, agentActivity, switchStore,
  });
  const told = vi.fn(() => { order.push("tell-pages"); });
  service.onConversationSwitched(told);
  return {
    service, queue, order, prepared, agentExecution, teamExecution, runObserverService, terminalTransitionService,
    agentActivity, conversationRuns, bindingStore, switchStore, told,
    setStored: (value: typeof stored) => { stored = value; }, stored: () => stored,
    /** An agent of the binding's run came to rest, as the observer tells it. */
    comeToRest: (bindingId = stored?.bindingId ?? "b1") => atRest?.("app", bindingId),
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
  it("switches a live agent in place: the binding is never ended, its waiting switch goes and its open pages are told", async () => {
    const { service, order, agentExecution, terminalTransitionService, runObserverService, switchStore, told } = setup(agentBinding("ATTACHED"));
    await expect(service.switchModel("app", "b1", change())).resolves.toEqual({ outcome: "SWITCHED", reason: null });
    expect(order).toEqual(["check", "switch-quiet", "remove-waiting", "tell-pages"]);
    expect(agentExecution.switchQuietRunInPlace).toHaveBeenCalledWith({ agentRunId: "run-1", ...APP_SWITCH });
    expect(switchStore.remove).toHaveBeenCalledWith("app", { bindingId: "b1", memberAddress: "" });
    expect(told).toHaveBeenCalledWith("app", { bindingId: "b1", memberAddress: null });
    expect(terminalTransitionService.transition).not.toHaveBeenCalled();
    expect(runObserverService.detachBinding).not.toHaveBeenCalled();
  });

  it("observes a FAILED binding's switched run again before its pages are told", async () => {
    const { service, order, agentActivity } = setup(agentBinding("FAILED"));
    await expect(service.switchModel("app", "b1", change())).resolves.toMatchObject({ outcome: "SWITCHED" });
    expect(order).toEqual(["check", "switch-quiet", "remove-waiting", "attach-await", "tell-pages"]);
    expect(agentActivity.agentActivityChanged).toHaveBeenCalledWith("app");
  });

  it.each([
    [{ kind: "refused", code: "start_failed", reason: "it did not start" }, { outcome: "REFUSED", reason: "it did not start" }],
    [{ kind: "already_switched" }, { outcome: "ALREADY_SWITCHED", reason: null }],
    [{ kind: "not_quiet" }, { outcome: "WORKING", reason: null }],
  ])("answers the in-place switch's %j, keeping what waits and telling no page", async (outcome, result) => {
    const { service, agentExecution, switchStore, told } = setup(agentBinding("ATTACHED"));
    agentExecution.switchQuietRunInPlace.mockResolvedValueOnce(outcome);
    await expect(service.switchModel("app", "b1", change())).resolves.toEqual(result);
    expect(switchStore.remove).not.toHaveBeenCalled();
    expect(told).not.toHaveBeenCalled();
  });

  it.each(["switched", "switched_not_posted"])("returns the committed switch result for a member after %s", async (kind) => {
    const { service, teamExecution, switchStore, told } = setup(teamBinding("ATTACHED"));
    teamExecution.switchMemberRuntime.mockResolvedValueOnce({ kind });
    const to = { ...PICK, llmConfig: { effort: "high" } };
    await expect(service.switchModel("app", "b2", { ...change("member-1"), to })).resolves.toMatchObject({ outcome: "SWITCHED" });
    expect(switchStore.remove).toHaveBeenCalledWith("app", { bindingId: "b2", memberAddress: "/writer" });
    expect(told).toHaveBeenCalledWith("app", { bindingId: "b2", memberAddress: "/writer" });
  });

  it("commits an ended agent binding's switch without ending or restoring anything", async () => {
    const { service, order } = setup(agentBinding("TERMINATED"));
    await expect(service.switchModel("app", "b1", change(null, null))).resolves.toMatchObject({ outcome: "SWITCHED" });
    expect(order).toEqual(["check", "switch", "remove-waiting", "tell-pages"]);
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
    busy.agentExecution.switchQuietRunInPlace.mockResolvedValueOnce({ kind: "not_quiet" });
    await expect(busy.service.switchModel("app", "b1", change(null, null))).resolves.toEqual({ outcome: "WORKING", reason: null });
    expect(busy.order).toEqual(["check"]);
    const ending = setup(agentBinding("TERMINATING"));
    await expect(ending.service.switchModel("app", "b1", change())).resolves.toEqual({ outcome: "WORKING", reason: null });
    expect(ending.order).toEqual([]);
  });

  it("restores an ended Team, then switches only the member", async () => {
    const { service, order, teamExecution } = setup(teamBinding("TERMINATED"));
    await expect(service.switchModel("app", "b2", change("member-1"))).resolves.toMatchObject({ outcome: "SWITCHED" });
    expect(order).toEqual(["restore-team", "attach-await", "switch-member", "remove-waiting", "tell-pages"]);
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

describe("ApplicationRunBindingContinuationService waiting switches (autobyteus-98 DS-002, DS-003)", () => {
  it("switches an agent from the launch it runs on, removes the switch it applied and tells the open pages", async () => {
    const row = waiting("b1", "", { llmConfig: { effort: "high" } });
    const { service, order, agentExecution, switchStore, told } = setup(agentBinding("ATTACHED"), [row]);
    await expect(service.applyWaitingSwitches("app", "b1")).resolves.toEqual([{ kind: "switched" }]);
    expect(order).toEqual(["check", "switch-quiet", "remove-waiting", "tell-pages"]);
    expect(agentExecution.switchQuietRunInPlace).toHaveBeenCalledWith({
      agentRunId: "run-1", from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a" },
      launch: { runtimeKind: "autobyteus", llmModelIdentifier: "qwen3", llmConfig: { effort: "high" } }, cause: null, pendingSwitch: "re_edit",
    });
    // Removed by its save time, so a newer Save's switch stays.
    expect(switchStore.remove).toHaveBeenCalledWith("app", row);
    expect(told).toHaveBeenCalledWith("app", { bindingId: "b1", memberAddress: null });
  });

  it("does not stop an agent that already runs on the launch: the switch is only removed", async () => {
    const { service, order, conversationRuns } = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    conversationRuns.factsOf.mockResolvedValueOnce({ runtimeKind: "autobyteus", llmModelIdentifier: "qwen3", llmConfig: {} });
    await expect(service.applyWaitingSwitches("app", "b1")).resolves.toEqual([{ kind: "already" }]);
    expect(order).toEqual(["remove-waiting"]);
  });

  it("only commits an ended agent's switch: nothing is started until it is reopened", async () => {
    const { service, order, agentExecution } = setup(agentBinding("TERMINATED"), [waiting("b1")]);
    await expect(service.applyWaitingSwitches("app", "b1")).resolves.toEqual([{ kind: "switched" }]);
    expect(order).toEqual(["switch", "remove-waiting", "tell-pages"]);
    expect(agentExecution.switchQuietRunInPlace).not.toHaveBeenCalled();

    const same = setup(agentBinding("TERMINATED"), [waiting("b1")]);
    same.agentExecution.switchRuntimeInPlace.mockResolvedValueOnce({ kind: "refused", code: "same_launch", reason: "already on it" });
    await expect(same.service.applyWaitingSwitches("app", "b1")).resolves.toEqual([{ kind: "already" }]);
    expect(same.switchStore.remove).toHaveBeenCalled();
  });

  it.each([
    ["the agent works", { kind: "not_quiet" }, { kind: "waiting", on: "not_quiet" }],
    ["a switch is under way", { kind: "already_switched" }, { kind: "waiting", on: "not_quiet" }],
    ["the new runtime did not start", { kind: "refused", code: "start_failed", reason: "it did not start" }, { kind: "refused", reason: "it did not start" }],
  ])("keeps the switch for later while %s", async (_case, answer, outcome) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { service, agentExecution, switchStore, told } = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    agentExecution.switchQuietRunInPlace.mockResolvedValueOnce(answer);
    await expect(service.applyWaitingSwitches("app", "b1")).resolves.toEqual([outcome]);
    expect(switchStore.remove).not.toHaveBeenCalled();
    expect(told).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("never rejects: a switch that throws is refused with its text, and a table that cannot be read is nothing to apply", async () => {
    const throwing = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    throwing.agentExecution.switchQuietRunInPlace.mockRejectedValueOnce(new Error("the node is shutting down"));
    await expect(throwing.service.applyWaitingSwitches("app", "b1")).resolves.toEqual([{ kind: "refused", reason: "the node is shutting down" }]);
    const unreadable = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    unreadable.switchStore.listForBinding.mockRejectedValueOnce(new Error("database is locked"));
    await expect(unreadable.service.applyWaitingSwitches("app", "b1")).resolves.toEqual([]);
    expect(unreadable.order).toEqual([]);
  });

  it("leaves a switch of an ending binding waiting, and does nothing for an orphaned one", async () => {
    const ending = setup(agentBinding("TERMINATING"), [waiting("b1")]);
    await expect(ending.service.applyWaitingSwitches("app", "b1")).resolves.toEqual([{ kind: "waiting", on: "binding_ending" }]);
    const orphaned = setup(agentBinding("ORPHANED"), [waiting("b1")]);
    await expect(orphaned.service.applyWaitingSwitches("app", "b1")).resolves.toEqual([]);
    expect([...ending.order, ...orphaned.order]).toEqual([]);
  });

  it.each([
    [{ kind: "switched" }, { kind: "switched" }, ["save-member", "remove-waiting", "tell-pages"]],
    [{ kind: "unchanged" }, { kind: "already" }, ["save-member", "remove-waiting"]],
    [{ kind: "working" }, { kind: "waiting", on: "not_quiet" }, ["save-member"]],
    [{ kind: "refused", reason: "qwen3 can't run now" }, { kind: "refused", reason: "qwen3 can't run now" }, ["save-member"]],
  ])("saves a Team member's launch and answers %j as %j", async (answer, outcome, order) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const context = setup(teamBinding("ATTACHED"), [waiting("b2", "/writer")]);
    context.teamExecution.saveMemberLaunch.mockImplementationOnce(async () => { context.order.push("save-member"); return answer; });
    await expect(context.service.applyWaitingSwitches("app", "b2")).resolves.toEqual([outcome]);
    expect(context.order).toEqual(order);
    expect(context.teamExecution.saveMemberLaunch).toHaveBeenCalledWith("team-1", "/writer",
      { runtimeKind: "autobyteus", llmModelIdentifier: "qwen3", llmConfig: null });
    // A stopped Team is not started for a Save.
    expect(context.teamExecution.restoreTeamRunForInput).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("observes a FAILED binding again before its pages are told", async () => {
    const { service, order } = setup(agentBinding("FAILED"), [waiting("b1")]);
    await service.applyWaitingSwitches("app", "b1");
    expect(order).toEqual(["check", "switch-quiet", "remove-waiting", "attach-await", "tell-pages"]);
  });

  it("runs after an operation of the same binding already in its queue", async () => {
    const { service, queue, order } = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    let release!: () => void;
    const send = queue.run("app", "b1", () => new Promise<void>((resolve) => { order.push("send"); release = resolve; }));
    const applying = service.applyWaitingSwitches("app", "b1");
    await new Promise((resolve) => setImmediate(resolve));
    expect(order).toEqual(["send"]);
    release();
    await Promise.all([send, applying]);
    expect(order).toEqual(["send", "check", "switch-quiet", "remove-waiting", "tell-pages"]);
  });
});

describe("ApplicationRunBindingContinuationService: when a waiting switch is applied (autobyteus-98 DS-005)", () => {
  const settled = () => vi.advanceTimersByTimeAsync(0);

  it("applies it when an agent of the run comes to rest", async () => {
    const { comeToRest, order } = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    comeToRest();
    await vi.waitFor(() => expect(order).toEqual(["check", "switch-quiet", "remove-waiting", "tell-pages"]));
  });

  it("tries again every 2 s while a quiet check says no and the binding does no turn, until it switches", async () => {
    vi.useFakeTimers();
    const { comeToRest, order, agentExecution } = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    agentExecution.switchQuietRunInPlace.mockResolvedValue({ kind: "not_quiet" });
    comeToRest();
    await settled();
    expect(agentExecution.switchQuietRunInPlace).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(2_000);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(agentExecution.switchQuietRunInPlace).toHaveBeenCalledTimes(3);
    expect(order).not.toContain("remove-waiting");

    agentExecution.switchQuietRunInPlace.mockResolvedValue({ kind: "switched" });
    await vi.advanceTimersByTimeAsync(2_000);
    expect(order.filter((step) => step === "remove-waiting")).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(agentExecution.switchQuietRunInPlace, "the timer ends with the wait").toHaveBeenCalledTimes(4);
    vi.useRealTimers();
  });

  it("does not try again while the binding works: its next rest does", async () => {
    vi.useFakeTimers();
    const { comeToRest, agentExecution, runObserverService } = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    agentExecution.switchQuietRunInPlace.mockResolvedValue({ kind: "not_quiet" });
    runObserverService.isWorking.mockReturnValue(true);
    comeToRest();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(agentExecution.switchQuietRunInPlace).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("waits while the conversation's runtime runs a command in the background, asking again though the binding does no turn", async () => {
    vi.useFakeTimers();
    const { service, conversationRuns, agentExecution, order } = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    conversationRuns.backgroundWorkOf.mockResolvedValue("running");
    await expect(service.applyWaitingSwitches("app", "b1")).resolves.toEqual([{ kind: "waiting", on: "background_work" }]);
    expect(conversationRuns.backgroundWorkOf).toHaveBeenCalledWith({ agentRunId: "run-1" });
    expect(order, "nothing of the run is asked to stop").toEqual([]);

    await vi.advanceTimersByTimeAsync(120_000);
    expect(agentExecution.switchQuietRunInPlace, "a running command is waited for as long as it runs").not.toHaveBeenCalled();

    conversationRuns.backgroundWorkOf.mockResolvedValue("none");
    await vi.advanceTimersByTimeAsync(2_000);
    expect(order).toEqual(["check", "switch-quiet", "remove-waiting", "tell-pages"]);
    vi.useRealTimers();
  });

  it("asks again for a Team member's command while another member works", async () => {
    vi.useFakeTimers();
    const { comeToRest, conversationRuns, runObserverService, order } = setup(teamBinding("ATTACHED"), [waiting("b2", "/writer")]);
    runObserverService.isWorking.mockReturnValue(true);
    conversationRuns.backgroundWorkOf.mockResolvedValue("running");
    comeToRest();
    await settled();
    expect(conversationRuns.backgroundWorkOf).toHaveBeenCalledWith({ teamRunId: "team-1", memberRunId: "member-1" });
    expect(order).toEqual([]);

    conversationRuns.backgroundWorkOf.mockResolvedValue("none");
    await vi.advanceTimersByTimeAsync(2_000);
    expect(order).toEqual(["save-member", "remove-waiting", "tell-pages"]);
    vi.useRealTimers();
  });

  it("counts a runtime that has not answered for a whole minute as running nothing", async () => {
    vi.useFakeTimers();
    const { service, conversationRuns, order } = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    conversationRuns.backgroundWorkOf.mockResolvedValue("unknown");
    await expect(service.applyWaitingSwitches("app", "b1")).resolves.toEqual([{ kind: "waiting", on: "background_work" }]);

    await vi.advanceTimersByTimeAsync(58_000);
    expect(order).toEqual([]);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(order).toEqual(["check", "switch-quiet", "remove-waiting", "tell-pages"]);
    vi.useRealTimers();
  });

  it("starts the minute anew after an answer", async () => {
    vi.useFakeTimers();
    const { service, conversationRuns, order } = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    conversationRuns.backgroundWorkOf.mockResolvedValue("unknown");
    await service.applyWaitingSwitches("app", "b1");
    await vi.advanceTimersByTimeAsync(40_000);
    conversationRuns.backgroundWorkOf.mockResolvedValueOnce("running");
    await vi.advanceTimersByTimeAsync(2_000);
    await vi.advanceTimersByTimeAsync(58_000);
    expect(order).toEqual([]);
    vi.useRealTimers();
  });

  it("starts nothing on its own after dispose: it stops following the observer and drops the retry", async () => {
    vi.useFakeTimers();
    const { service, comeToRest, agentExecution } = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    agentExecution.switchQuietRunInPlace.mockResolvedValue({ kind: "not_quiet" });
    comeToRest();
    await settled();

    service.dispose();
    await vi.advanceTimersByTimeAsync(10_000);
    comeToRest();
    await settled();

    expect(agentExecution.switchQuietRunInPlace).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("applies it before an input, inside the input's own turn of the queue, and lets the input go on when it fails", async () => {
    const applied = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    await applied.queue.run("app", "b1", async () => {
      await applied.service.beforeInput("app", "b1");
      applied.order.push("post");
    });
    expect(applied.order).toEqual(["check", "switch-quiet", "remove-waiting", "tell-pages", "post"]);

    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const failing = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    failing.agentExecution.switchQuietRunInPlace.mockRejectedValueOnce(new Error("it did not start"));
    await expect(failing.queue.run("app", "b1", () => failing.service.beforeInput("app", "b1"))).resolves.toBeUndefined();
    warn.mockRestore();
  });

  it("applies it before a reopen: an ended run's switch is committed, then the run is restored", async () => {
    const { service, order } = setup(agentBinding("TERMINATED"), [waiting("b1")]);
    await expect(service.reopen("app", "b1")).resolves.toMatchObject({ status: "ATTACHED" });
    expect(order).toEqual(["switch", "remove-waiting", "tell-pages", "restore", "attach-await"]);
  });

  it("applies it before a Continue, which then goes on with the binding as the switch left it", async () => {
    const ended = setup(agentBinding("TERMINATED"), [waiting("b1")]);
    await ended.service.continueTurn("app", "b1", { memberRunId: null, turnId: "turn-1" });
    expect(ended.order).toEqual(["switch", "remove-waiting", "tell-pages", "restore", "attach-await", "continue"]);

    const failed = setup(agentBinding("FAILED"), [waiting("b1")]);
    await failed.service.continueTurn("app", "b1", { memberRunId: null, turnId: "turn-1" });
    expect(failed.order).toEqual(["check", "switch-quiet", "remove-waiting", "attach-await", "tell-pages", "continue"]);
  });

  it("applies every binding's at the start, and never rejects", async () => {
    const { service, order, switchStore } = setup(agentBinding("ATTACHED"), [waiting("b1")]);
    await service.applyAllWaitingSwitches("app");
    expect(switchStore.listBindingIds).toHaveBeenCalledWith("app");
    expect(order).toEqual(["check", "switch-quiet", "remove-waiting", "tell-pages"]);

    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    switchStore.listBindingIds.mockRejectedValueOnce(new Error("database is locked"));
    await expect(service.applyAllWaitingSwitches("app")).resolves.toBeUndefined();
    warn.mockRestore();
  });
});

describe("ApplicationRunBindingContinuationService: whose waiting switch it is (autobyteus-98 DS-005)", () => {
  type Member = Readonly<{ memberAddress: string; agentRunId: string; agent: string }>;
  const WRITER = { memberAddress: "/writer", agentRunId: "member-1", agent: "writer" };
  const NEW_WRITER = { memberAddress: "/writer", agentRunId: "member-3", agent: "new-writer" };
  const READER = { memberAddress: "/reader", agentRunId: "member-2", agent: "reader" };
  const teamOf = (status: Status, members: readonly Member[]) => ({ ...teamBinding(status), runtime: {
    subject: "TEAM_RUN", teamRunId: "team-run-1", definitionId: "d",
    members: members.map(({ agent: _agent, ...member }) => ({ ...member, displayName: member.memberAddress })),
  } }) as never;
  const rowFor = (member: Member) => waiting("b2", member.memberAddress, { agentDefinitionId: member.agent });
  /** A Team whose stored runs know their agents, and whose restore leaves it with `restored` as its members. */
  const setupTeam = (status: Status, members: readonly Member[], rows: ConversationSwitch[], restored = members) => {
    const harness = setup(teamOf(status, members), rows);
    harness.conversationRuns.factsOf.mockImplementation(async (run) => {
      const member = [...members, ...restored].find((candidate) => candidate.agentRunId === (run as { memberRunId: string }).memberRunId);
      return member ? { agentDefinitionId: member.agent, runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a" } : null;
    });
    harness.teamExecution.restoreTeamRunForInput.mockImplementation(async () => {
      harness.order.push("restore-team");
      harness.setStored(teamOf("TERMINATED", restored));
    });
    const switchedMembers = () => harness.teamExecution.saveMemberLaunch.mock.calls.map((call) => (call as unknown[])[1]);
    const removed = () => harness.switchStore.remove.mock.calls.map(([, row]) => row.memberAddress);
    return { ...harness, switchedMembers, removed };
  };

  it.each(["ATTACHED", "FAILED"] as const)(
    "drops the switch of an agent that has left a %s Team, another agent at its address or nobody, and switches the others",
    async (status) => {
      const gone = { memberAddress: "/gone", agentRunId: "member-9", agent: "gone" };
      const { service, switchedMembers, removed } = setupTeam(
        status, [NEW_WRITER, READER], [rowFor(WRITER), rowFor(READER), rowFor(gone)]);

      await expect(service.applyWaitingSwitches("app", "b2")).resolves
        .toEqual([{ kind: "already" }, { kind: "switched" }, { kind: "already" }]);

      expect(switchedMembers()).toEqual(["/reader"]);
      expect(removed()).toEqual(["/writer", "/reader", "/gone"]);
    });

  it("keeps the switch of an agent that has yet to join an ended Team, and does not ask again by itself", async () => {
    vi.useFakeTimers();
    try {
      const { service, switchedMembers, removed, switchStore } = setupTeam("TERMINATED", [WRITER, READER],
        [rowFor(NEW_WRITER), rowFor(READER), waiting("b2", "/added", { agentDefinitionId: "added" })]);

      await expect(service.applyWaitingSwitches("app", "b2")).resolves
        .toEqual([{ kind: "joins" }, { kind: "switched" }, { kind: "joins" }]);
      await vi.advanceTimersByTimeAsync(10_000);

      expect(switchedMembers()).toEqual(["/reader"]);
      expect(removed()).toEqual(["/reader"]);
      expect(switchStore.listForBinding).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the switch of a member whose stored run can't be read, and switches nothing by its address", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { service, conversationRuns, switchedMembers, removed } = setupTeam("ATTACHED", [WRITER], [rowFor(WRITER)]);
    conversationRuns.factsOf.mockResolvedValue(null);

    await expect(service.applyWaitingSwitches("app", "b2")).resolves
      .toEqual([{ kind: "refused", reason: "the conversation has no stored run" }]);

    expect(switchedMembers()).toEqual([]);
    expect(removed()).toEqual([]);
    warn.mockRestore();
  });

  const joining = [["takes the place of another", [WRITER, READER]], ["is new at its address", [READER]]] as const;

  it.each(joining)("switches an agent that %s after the restore, before the reopened binding is answered", async (_case, before) => {
    const { service, order, switchedMembers } = setupTeam("TERMINATED", before, [rowFor(NEW_WRITER)], [NEW_WRITER, READER]);

    await expect(service.reopen("app", "b2")).resolves.toMatchObject({
      status: "ATTACHED", runtime: { members: [{ agentRunId: "member-3" }, { agentRunId: "member-2" }] },
    });

    expect(order).toEqual(["restore-team", "attach-await", "save-member", "remove-waiting", "tell-pages"]);
    expect(switchedMembers()).toEqual(["/writer"]);
  });

  it.each(joining)("switches an agent that %s after the restore, before a Continue's turn", async (_case, before) => {
    const { service, order } = setupTeam("TERMINATED", before, [rowFor(NEW_WRITER)], [NEW_WRITER, READER]);

    await service.continueTurn("app", "b2", { memberRunId: "member-2", turnId: "turn-1" });

    expect(order).toEqual(["restore-team", "attach-await", "save-member", "remove-waiting", "tell-pages", "continue-member"]);
  });

  it("answers the reopen, and keeps the switch, when the agent that joined can't be switched", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { service, teamExecution, removed } = setupTeam("TERMINATED", [WRITER], [rowFor(NEW_WRITER)], [NEW_WRITER]);
    teamExecution.saveMemberLaunch.mockResolvedValue({ kind: "refused", reason: "not signed in" });

    await expect(service.reopen("app", "b2")).resolves.toMatchObject({ status: "ATTACHED" });

    expect(teamExecution.saveMemberLaunch).toHaveBeenCalledTimes(1);
    expect(removed()).toEqual([]);
    warn.mockRestore();
  });

  it("tries an ended Team's switches once when none of them waits for an agent to join", async () => {
    const { service, switchStore } = setupTeam("TERMINATED", [WRITER], [rowFor(WRITER)]);

    await service.reopen("app", "b2");

    expect(switchStore.listForBinding).toHaveBeenCalledTimes(1);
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

describe("ApplicationRunBindingContinuationService open conversations of a replaced app (autobyteus-87 DS-004)", () => {
  it.each(["ATTACHED", "FAILED"] as const)("ends a quiet %s agent conversation and brings it back at once, telling the app nothing", async (status) => {
    const { service, order, stored, terminalTransitionService, agentActivity } = setup(agentBinding(status));

    await service.takeUpOpenConversationsAgain("app");

    expect(order).toEqual(["prepare", "detach", "finish", "restore", "attach-await"]);
    expect(terminalTransitionService.transition).not.toHaveBeenCalled();
    expect(stored()).toMatchObject({ status: "ATTACHED" });
    expect(agentActivity.agentActivityChanged).toHaveBeenCalledWith("app");
  });

  it("does the same for a team's conversation", async () => {
    const { service, order, terminalTransitionService } = setup(teamBinding("ATTACHED"));
    await service.takeUpOpenConversationsAgain("app");
    expect(order).toEqual(["prepare-team", "detach", "finish", "restore-team", "attach-await"]);
    expect(terminalTransitionService.transition).not.toHaveBeenCalled();
  });

  it.each([{ kind: "not_quiet" }, { kind: "not_active" }])("leaves a conversation whose run answers %o as it is", async (answer) => {
    const { service, order, agentExecution } = setup(agentBinding("ATTACHED"));
    agentExecution.prepareIdleShutdown.mockResolvedValueOnce(answer as never);
    await service.takeUpOpenConversationsAgain("app");
    expect(order).toEqual([]);
  });

  it.each(["TERMINATING", "TERMINATED"] as const)("leaves a %s conversation as it is", async (status) => {
    const { service, order } = setup(agentBinding(status));
    await service.takeUpOpenConversationsAgain("app");
    expect(order).toEqual([]);
  });

  it.each([
    { why: "its run cannot be restored", arrange: (h: ReturnType<typeof setup>) => h.agentExecution.restoreAgentRun.mockRejectedValueOnce(new Error("no such agent")) },
    { why: "its run ended before it was observed", arrange: (h: ReturnType<typeof setup>) => h.runObserverService.attachBinding.mockResolvedValueOnce(false) },
  ])("ends the conversation as idle, so it can be reopened later, when $why", async ({ arrange }) => {
    const harness = setup(agentBinding("ATTACHED"));
    arrange(harness);

    await expect(harness.service.takeUpOpenConversationsAgain("app")).resolves.toBeUndefined();

    expect(harness.order.at(-1)).toBe(`transition:${IDLE_SHUTDOWN_REASON}`);
    expect(harness.stored()).toMatchObject({ status: "TERMINATED" });
  });

  it("stops the run as its owner when the quiet end is not accepted, then brings it back", async () => {
    const { service, order, prepared } = setup(agentBinding("ATTACHED"));
    prepared.finish.mockResolvedValueOnce(false);
    await service.takeUpOpenConversationsAgain("app");
    expect(order).toEqual(["prepare", "detach", "stop", "restore", "attach-await"]);
  });

  it("observes the run again, and keeps the conversation open, when it could not be ended at all", async () => {
    const { service, order, prepared, agentExecution, stored } = setup(agentBinding("ATTACHED"));
    prepared.finish.mockResolvedValueOnce(false);
    agentExecution.terminateAgentRun.mockRejectedValueOnce(new Error("the program does not answer"));

    await expect(service.takeUpOpenConversationsAgain("app")).resolves.toBeUndefined();

    expect(order).toEqual(["prepare", "detach", "attach"]);
    expect(stored()).toMatchObject({ status: "ATTACHED" });
  });

  it("goes on to the next conversation when one fails, and never rejects", async () => {
    const { service, order, bindingStore } = setup(agentBinding("ATTACHED"));
    bindingStore.listNonterminalBindings.mockResolvedValueOnce([agentBinding("ATTACHED"), agentBinding("ATTACHED")]);
    bindingStore.getBinding.mockRejectedValueOnce(new Error("unreadable binding"));

    await expect(service.takeUpOpenConversationsAgain("app")).resolves.toBeUndefined();
    expect(order).toEqual(["prepare", "detach", "finish", "restore", "attach-await"]);

    bindingStore.listNonterminalBindings.mockRejectedValueOnce(new Error("unreadable database"));
    await expect(service.takeUpOpenConversationsAgain("app")).resolves.toBeUndefined();
  });

  /** Two open conversations, an agent's (`b1`) and a team's (`b2`), read by their ids. */
  const two = () => {
    const harness = setup(agentBinding("ATTACHED"));
    const both = [agentBinding("ATTACHED"), teamBinding("ATTACHED")];
    harness.bindingStore.listNonterminalBindings.mockResolvedValue(both as never);
    const read = async (_applicationId: string, bindingId: string) => structuredClone(both.find((entry) => entry.bindingId === bindingId)!);
    harness.bindingStore.getBinding.mockImplementation(read as never);
    return { ...harness, read };
  };

  it("ends every conversation before it brings the first one back, so none holds what the old version used (UC-014)", async () => {
    const { service, order } = two();
    await service.takeUpOpenConversationsAgain("app");
    expect(order).toEqual(["prepare", "detach", "finish", "prepare-team", "detach", "finish",
      "restore", "attach-await", "restore-team", "attach-await"]);
  });

  it("does not let one conversation's failure in either pass stop the others", async () => {
    const first = two();
    first.prepared.finish.mockRejectedValueOnce(new Error("no answer"));
    first.agentExecution.terminateAgentRun.mockRejectedValueOnce(new Error("no answer"));
    await first.service.takeUpOpenConversationsAgain("app");
    // The agent's run could not be ended: it is observed again and not brought back; the team's is taken up.
    expect(first.order).toEqual(["prepare", "detach", "attach", "prepare-team", "detach", "finish", "restore-team", "attach-await"]);

    const second = two();
    second.bindingStore.getBinding.mockImplementationOnce(second.read as never).mockImplementationOnce(second.read as never)
      .mockRejectedValueOnce(new Error("unreadable binding"));
    await second.service.takeUpOpenConversationsAgain("app");
    expect(second.order).toEqual(["prepare", "detach", "finish", "prepare-team", "detach", "finish", "restore-team", "attach-await"]);
  });

  it("leaves a conversation that was stopped between the two passes (AR-008)", async () => {
    const { service, order, prepared, setStored, terminalTransitionService } = setup(agentBinding("ATTACHED"));
    prepared.finish.mockImplementationOnce(async () => { order.push("finish"); setStored(agentBinding("TERMINATED")); return true; });
    await service.takeUpOpenConversationsAgain("app");
    expect(order).toEqual(["prepare", "detach", "finish"]);
    expect(terminalTransitionService.transition).not.toHaveBeenCalled();
  });

  it("takes its turn in the conversation's queue, behind a send admitted first", async () => {
    const { service, queue, order } = setup(agentBinding("ATTACHED"));
    let release!: () => void;
    const sending = queue.run("app", "b1", () => new Promise<void>((resolve) => { release = () => { order.push("sent"); resolve(); }; }));
    const taking = service.takeUpOpenConversationsAgain("app");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(order).toEqual([]);
    release();
    await Promise.all([sending, taking]);
    expect(order[0]).toBe("sent");
    expect(order).toContain("restore");
  });
});
