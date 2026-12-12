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
  };
  const teamExecution = {
    restoreTeamRunForInput: vi.fn(async () => { order.push("restore-team"); }),
    prepareIdleShutdown: vi.fn(async () => { order.push("prepare-team"); return prepared; }),
    terminateTeamRun: vi.fn(async () => { order.push("stop-team"); return true; }),
  };
  const agentActivity = { agentActivityChanged: vi.fn() };
  const queue = new ApplicationBindingOperationQueue();
  const service = new ApplicationRunBindingContinuationService({
    queue, bindingStore: bindingStore as never, runObserverService: runObserverService as never,
    terminalTransitionService: terminalTransitionService as never, agentExecution: agentExecution as never,
    teamExecution: teamExecution as never, agentActivity,
  });
  return {
    service, queue, order, prepared, agentExecution, teamExecution, runObserverService, terminalTransitionService,
    agentActivity, setStored: (value: typeof stored) => { stored = value; },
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
