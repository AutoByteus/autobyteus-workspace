/** When a bound run counts as working, failed and attached again (autobyteus-97): the rule both reporters share. */
import { describe, expect, it } from "vitest";
import { ObservedRunLifecycle } from "../../../src/runtime-management/domain/observed-run-lifecycle.js";
import type { ObservedRunLifecycleEvent } from "../../../src/runtime-management/domain/observed-run-lifecycle-event.js";

const setUp = () => {
  const events: ObservedRunLifecycleEvent[] = [];
  const lifecycle = new ObservedRunLifecycle("TEAM_RUN", "team", (event) => events.push(event));
  const phases = () => events.map((event) => event.phase);
  return { lifecycle, events, phases };
};

describe("ObservedRunLifecycle", () => {
  it("tells WORKING while any agent runs and WAITING when none does, on change only", () => {
    const { lifecycle, events, phases } = setUp();
    lifecycle.attached();
    lifecycle.agentStatus("a", "running");
    lifecycle.agentStatus("b", "running");
    lifecycle.agentStatus("a", "idle");
    lifecycle.agentStatus("b", "offline");
    lifecycle.terminated();

    expect(phases()).toEqual(["ATTACHED", "WORKING", "WAITING", "TERMINATED"]);
    expect(events[0]).toEqual({ runtimeSubject: "TEAM_RUN", runId: "team", phase: "ATTACHED", occurredAt: expect.any(String) });
  });

  it("tells a failure after WAITING, and is attached again, before WORKING, when the run works again", () => {
    const { lifecycle, events, phases } = setUp();
    lifecycle.agentStatus("a", "running");
    lifecycle.agentFailed("a", "stream closed");
    expect(lifecycle.failed).toBe(true);
    lifecycle.agentStatus("a", "error");
    lifecycle.agentStatus("a", "running");
    expect(lifecycle.failed).toBe(false);
    lifecycle.agentFailed("a", "again");

    expect(phases()).toEqual(["WORKING", "WAITING", "FAILED", "ATTACHED", "WORKING", "WAITING", "FAILED"]);
    expect(events.filter((event) => event.phase === "FAILED").map((event) => event.errorMessage)).toEqual(["stream closed", "again"]);
  });

  it("stays failed while nobody runs", () => {
    const { lifecycle, phases } = setUp();
    lifecycle.agentFailed("a", null);
    lifecycle.agentStatus("a", "initializing");
    lifecycle.agentStatus("a", "idle");

    expect(phases()).toEqual(["FAILED"]);
    expect(lifecycle.failed).toBe(true);
  });

  it("is attached again at the next status of a member that works on, with no new WORKING", () => {
    const { lifecycle, phases } = setUp();
    lifecycle.agentStatus("a", "running");
    lifecycle.agentStatus("b", "running");
    lifecycle.agentFailed("a", "failed");
    lifecycle.agentStatus("b", "running");

    expect(phases()).toEqual(["WORKING", "FAILED", "ATTACHED"]);
  });
});
