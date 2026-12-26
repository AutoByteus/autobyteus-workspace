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

  it("tells AGENT_AT_REST once when an agent that worked stops working (autobyteus-98)", () => {
    const { lifecycle, phases } = setUp();
    lifecycle.agentActivity("a", "running", 0);
    lifecycle.agentActivity("a", "idle", 0);
    lifecycle.agentActivity("a", "idle", 0);
    lifecycle.agentActivity("a", "running", 0);
    lifecycle.agentActivity("a", "error", 0);

    expect(phases()).toEqual(["AGENT_AT_REST", "AGENT_AT_REST"]);
  });

  it("counts an agent as working while a background task of it runs, whatever its turn does", () => {
    const { lifecycle, phases } = setUp();
    lifecycle.agentActivity("a", "running", 1);
    lifecycle.agentActivity("a", "idle", 1);
    expect(phases()).toEqual([]);

    lifecycle.agentActivity("a", "idle", 0);

    expect(phases()).toEqual(["AGENT_AT_REST"]);
  });

  it("tells each agent's rest on its own, while another still works", () => {
    const { lifecycle, phases } = setUp();
    lifecycle.agentStatus("a", "running");
    lifecycle.agentActivity("a", "running", 0);
    lifecycle.agentStatus("b", "running");
    lifecycle.agentActivity("b", "running", 0);
    lifecycle.agentStatus("a", "idle");
    lifecycle.agentActivity("a", "idle", 0);

    expect(phases()).toEqual(["WORKING", "AGENT_AT_REST"]);
  });

  it("tells no rest for an agent that was only stopped or started", () => {
    const { lifecycle, phases } = setUp();
    for (const status of ["offline", "initializing", "idle", "offline", "initializing", "error"]) {
      lifecycle.agentActivity("a", status, 0);
    }

    expect(phases()).toEqual([]);
  });
});
