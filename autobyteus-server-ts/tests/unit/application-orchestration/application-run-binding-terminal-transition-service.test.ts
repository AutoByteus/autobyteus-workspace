import { describe, expect, it, vi } from "vitest";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationRunBindingTerminalTransitionService } from "../../../src/application-orchestration/services/application-run-binding-terminal-transition-service.js";

const binding: ApplicationAgentBindingRecord = {
  applicationId: "app-1",
  bindingId: "binding-1",
  launchRequestId: "launch-1",
  status: "ATTACHED",
  executionResourceRef: { source: "bundle", kind: "AGENT", localId: "agent-1" },
  runtime: {
    subject: "AGENT_RUN",
    agentRunId: "agent-run-1",
    definitionId: "agent-def-1",
    members: [],
  },
  createdAt: "2026-08-25T10:00:00.000Z",
  updatedAt: "2026-08-25T10:00:00.000Z",
  terminatedAt: null,
  lastErrorMessage: null,
};

const endedAsAfter = async (
  status: ApplicationAgentBindingRecord["status"],
  input: { status: "TERMINATED" | "ORPHANED"; endedWhileWorking?: boolean },
) => {
  const persistBinding = vi.fn(async (next: ApplicationAgentBindingRecord) => structuredClone(next));
  const service = new ApplicationRunBindingTerminalTransitionService({
    bindingStore: {
      getBinding: vi.fn(async () => ({ ...structuredClone(binding), status })),
      persistBinding,
    } as never,
    ingressService: { appendBindingLifecycleEvent: vi.fn(async () => undefined) } as never,
    lifecycleHub: { publishTerminal: vi.fn() } as never,
  });
  await service.transition({ applicationId: "app-1", bindingId: "binding-1", reason: "test", ...input });
  expect(persistBinding).toHaveBeenCalledTimes(1);
  return (persistBinding.mock.calls[0] as unknown as [unknown, { endedAs?: string }])[1].endedAs;
};

describe("ApplicationRunBindingTerminalTransitionService record D (ended_as, SR-009)", () => {
  it("writes DONE for a run that was not working when it ended", async () => {
    expect(await endedAsAfter("ATTACHED", { status: "TERMINATED", endedWhileWorking: false })).toBe("DONE");
    expect(await endedAsAfter("ATTACHED", { status: "TERMINATED" })).toBe("DONE");
  });

  it("writes STOPPED for a run that was working when it was stopped", async () => {
    expect(await endedAsAfter("ATTACHED", { status: "TERMINATED", endedWhileWorking: true })).toBe("STOPPED");
    expect(await endedAsAfter("TERMINATING", { status: "TERMINATED", endedWhileWorking: true })).toBe("STOPPED");
  });

  it("writes FAILED for a failed binding that is then stopped, whatever the caller read", async () => {
    expect(await endedAsAfter("FAILED", { status: "TERMINATED", endedWhileWorking: true })).toBe("FAILED");
    expect(await endedAsAfter("FAILED", { status: "TERMINATED", endedWhileWorking: false })).toBe("FAILED");
  });

  it("writes FAILED for a failed binding whose run ends by itself or is lost", async () => {
    expect(await endedAsAfter("FAILED", { status: "TERMINATED" })).toBe("FAILED");
    expect(await endedAsAfter("FAILED", { status: "ORPHANED" })).toBe("FAILED");
  });

  it("writes DONE for a lost run that was not failed", async () => {
    expect(await endedAsAfter("ATTACHED", { status: "ORPHANED" })).toBe("DONE");
  });
});

describe("ApplicationRunBindingTerminalTransitionService terminal status", () => {
  it("durably persists terminal status with record D, and keeps the run lookup (SR-008)", async () => {
    const order: string[] = [];
    const persistBinding = vi.fn(async (next: ApplicationAgentBindingRecord) => {
      order.push(`persist:${next.status}`);
      return structuredClone(next);
    });
    const service = new ApplicationRunBindingTerminalTransitionService({
      bindingStore: {
        getBinding: vi.fn(async () => structuredClone(binding)),
        persistBinding,
      } as never,
      ingressService: { appendBindingLifecycleEvent: vi.fn(async () => undefined) } as never,
      lifecycleHub: { publishTerminal: vi.fn() } as never,
    });

    await expect(service.transition({
      applicationId: "app-1",
      bindingId: "binding-1",
      status: "TERMINATED",
      occurredAt: "2026-08-25T10:05:00.000Z",
      reason: "test",
      endedWhileWorking: true,
    })).resolves.toMatchObject({
      status: "TERMINATED",
      terminatedAt: "2026-08-25T10:05:00.000Z",
    });
    expect(order).toEqual(["persist:TERMINATED"]);
    expect(persistBinding).toHaveBeenCalledWith(expect.objectContaining({ status: "TERMINATED" }), { endedAs: "STOPPED" });
  });

  it("publishes nothing when terminal persistence fails", async () => {
    const publishTerminal = vi.fn();
    const service = new ApplicationRunBindingTerminalTransitionService({
      bindingStore: {
        getBinding: vi.fn(async () => structuredClone(binding)),
        persistBinding: vi.fn(async () => { throw new Error("persistence unavailable"); }),
      } as never,
      ingressService: { appendBindingLifecycleEvent: vi.fn() } as never,
      lifecycleHub: { publishTerminal } as never,
    });

    await expect(service.transition({
      applicationId: "app-1",
      bindingId: "binding-1",
      status: "ORPHANED",
      reason: "test",
    })).rejects.toThrow("persistence unavailable");
    expect(publishTerminal).not.toHaveBeenCalled();
  });
});
