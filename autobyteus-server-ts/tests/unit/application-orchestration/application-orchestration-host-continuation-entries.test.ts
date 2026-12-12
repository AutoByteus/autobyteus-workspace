import { describe, expect, it, vi } from "vitest";
import { ApplicationBindingOperationQueue } from "../../../src/application-orchestration/services/application-binding-operation-queue.js";
import { ApplicationOrchestrationHostService } from "../../../src/application-orchestration/services/application-orchestration-host-service.js";

const record = (status: string) => ({
  bindingId: "b1", applicationId: "app", launchRequestId: "l1", status, executionResourceRef: { owner: "bundle" },
  createdAt: "t", updatedAt: "t", terminatedAt: null, lastErrorMessage: null,
  runtime: { subject: "AGENT_RUN", agentRunId: "run-1", definitionId: "d", members: [] },
});

const setup = () => {
  const order: string[] = [];
  const queue = new ApplicationBindingOperationQueue();
  const continuation = {
    reopen: vi.fn(async () => { order.push("reopen"); return record("ATTACHED"); }),
    shutDownIfIdle: vi.fn(async () => ({ shutDown: true, binding: record("TERMINATED") })),
  };
  const agentExecution = {
    interruptAgentRun: vi.fn(async () => undefined),
    postAgentInput: vi.fn(async () => { order.push("post"); return { kind: "ACCEPTED" }; }),
  };
  const teamExecution = { interruptTeamMember: vi.fn(async () => undefined) };
  const authorizeTarget = vi.fn(async (_applicationId: string, address: { memberAddress: string | null }) => ({
    binding: record("ATTACHED"),
    runtime: address.memberAddress === "team"
      ? { subject: "TEAM_RUN", teamRunId: "team-1", targetAgentRunId: null,
        producers: [{ agentRunId: "m1", displayName: "A" }, { agentRunId: "m2", displayName: "B" }] }
      : { subject: "AGENT_RUN", agentRunId: "run-1", producer: { agentRunId: "run-1", displayName: null } },
  }));
  const requireApplicationActive = vi.fn(async () => undefined);
  const host = new ApplicationOrchestrationHostService({
    startupGate: { awaitReady: vi.fn(async () => undefined) },
    availabilityService: { requireApplicationActive },
    agentTargetAuthorizationService: { authorizeTarget },
    runObserverService: { isWorking: vi.fn((bindingId: string) => bindingId === "b1") },
    agentExecution, teamExecution, queue, continuation,
  } as never);
  return { host, queue, order, continuation, agentExecution, teamExecution, requireApplicationActive };
};

describe("ApplicationOrchestrationHostService continuation entries (autobyteus-789)", () => {
  it("reopens and shuts down through the continuation service after the app's availability check, as public bindings", async () => {
    const { host, continuation, requireApplicationActive } = setup();
    await expect(host.reopenRunBinding("app", "b1")).resolves.toMatchObject({ bindingId: "b1", status: "ATTACHED" });
    await expect(host.shutDownRunBindingIfIdle("app", "b1")).resolves.toMatchObject({ shutDown: true, binding: { status: "TERMINATED" } });
    expect(continuation.reopen).toHaveBeenCalledWith("app", "b1");
    expect(continuation.shutDownIfIdle).toHaveBeenCalledWith("app", "b1");
    expect(requireApplicationActive).toHaveBeenCalledTimes(2);
  });

  it("refuses before the continuation when the app is not available", async () => {
    const { host, continuation, requireApplicationActive } = setup();
    requireApplicationActive.mockRejectedValueOnce(new Error("Application app is not available."));
    await expect(host.reopenRunBinding("app", "b1")).rejects.toThrow("not available");
    expect(continuation.reopen).not.toHaveBeenCalled();
  });

  it("interrupts the authorized agent run, or each member of a team address without a member", async () => {
    const { host, agentExecution, teamExecution } = setup();
    await host.interruptRun("app", { bindingId: "b1", memberAddress: null });
    expect(agentExecution.interruptAgentRun).toHaveBeenCalledWith("run-1");
    await host.interruptRun("app", { bindingId: "b1", memberAddress: "team" as never });
    expect(teamExecution.interruptTeamMember.mock.calls).toEqual([["team-1", "m1"], ["team-1", "m2"]]);
  });

  it("answers the observer's working fact", () => {
    const { host } = setup();
    expect(host.isBindingWorking("b1")).toBe(true);
    expect(host.isBindingWorking("b9")).toBe(false);
  });

  it("posts input in the binding's queue, after an operation already queued for it", async () => {
    const { host, queue, order } = setup();
    let release!: () => void;
    const held = queue.run("app", "b1", () => new Promise<void>((resolve) => { order.push("held"); release = resolve; }));
    const sent = host.sendRunInput("app", { address: { bindingId: "b1", memberAddress: null }, input: { text: "more leads" } });
    await new Promise((resolve) => setImmediate(resolve));
    expect(order).toEqual(["held"]);
    release();
    await held;
    await sent;
    expect(order).toEqual(["held", "post"]);
  });
});
