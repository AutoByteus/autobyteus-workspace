/**
 * autobyteus-752 DS-003/004/010: `ApplicationComputerEventRelay` turns the manager's announcements into the owning
 * application's `COMPUTER_READY` / `COMPUTER_REMOVED`: after the orchestration startup recovery, through `ownerOf`, with
 * the binding and the producer (the member's name for a team); never for a user's computer, `application_removed` or `run_deleted`;
 * in the order announced; a failure never stops the next event.
 */
import { describe, expect, it, vi } from "vitest";
import type { ComputerLifecycleEvent, ComputerSummary } from "../../../src/computers/computer-lifecycle.js";
import { ApplicationComputerEventRelay } from "../../../src/application-computers/application-computer-event-relay.js";

const APP = "pkg::app-a";

const summary = (computerId: string, runId: string, kind: ComputerSummary["kind"] = "plain"): ComputerSummary => ({
  computerId, owner: { kind: "run", runId }, kind, state: "ready", createdAt: "2026-12-08T10:00:00.000Z",
});

const agentBinding = {
  bindingId: "binding-agent", applicationId: APP,
  runtime: { subject: "AGENT_RUN", agentRunId: "run-agent", definitionId: "def", members: [] },
};
const teamBinding = {
  bindingId: "binding-team", applicationId: APP,
  runtime: { subject: "TEAM_RUN", teamRunId: "team-1", definitionId: "team-def", members: [
    { memberAddress: "/Researcher", displayName: "Researcher", agentRunId: "run-member" },
  ], formerMembers: [
    { memberAddress: "/Writer", displayName: "Writer", agentRunId: "run-left" },
  ] },
};

const harness = () => {
  let openGate!: () => void;
  const gate = new Promise<void>((resolve) => { openGate = resolve; });
  const owners: Record<string, { applicationId: string; bindingId: string }> = {
    "run-agent": { applicationId: APP, bindingId: "binding-agent" },
    "run-member": { applicationId: APP, bindingId: "binding-team" },
    "run-gone": { applicationId: APP, bindingId: "binding-gone" },
    "run-left": { applicationId: APP, bindingId: "binding-team" },
  };
  const bindings: Record<string, unknown> = { "binding-agent": agentBinding, "binding-team": teamBinding };
  const appended: Array<{ family: string; binding: { bindingId: string }; producer: unknown; payload: unknown }> = [];
  const ingress = { appendComputerEvent: vi.fn(async (input: (typeof appended)[number]) => { appended.push(input); }) };
  const getBinding = vi.fn(async (_applicationId: string, bindingId: string) => (bindings[bindingId] ?? null) as never);
  const relay = new ApplicationComputerEventRelay({
    computers: { ownerOf: (computer) => (computer.owner.kind === "run" ? owners[computer.owner.runId] ?? null : null) },
    startupGate: { awaitReady: () => gate },
    bindings: { getBinding },
    ingress: ingress as never,
  });
  const announce = (event: ComputerLifecycleEvent) => relay.listener(event);
  return { announce, openGate, appended, ingress, getBinding };
};

describe("ApplicationComputerEventRelay", () => {
  it("journals nothing before the startup recovery; then COMPUTER_READY with the binding, the producer and the payload", async () => {
    const h = harness();
    h.announce({ type: "ready", computer: summary("cmp_1", "run-agent", "autobyteus") });
    await new Promise((resolve) => setImmediate(resolve));
    expect(h.ingress.appendComputerEvent).not.toHaveBeenCalled();

    h.openGate();
    await vi.waitFor(() => expect(h.appended).toHaveLength(1));
    expect(h.appended[0]).toEqual({
      family: "COMPUTER_READY",
      binding: agentBinding,
      producer: { agentRunId: "run-agent", displayName: null },
      payload: { computerId: "cmp_1", kind: "autobyteus" },
    });
  });

  it.each(["destroyed_by_agent", "idle", "removed_by_application", "application_stopped", "node_restarted", "computer_engine_stopped"] as const)(
    "COMPUTER_REMOVED with reason %s; a team member's computer names the member",
    async (reason) => {
      const h = harness();
      h.openGate();
      h.announce({ type: "removed", reason, computer: summary("cmp_2", "run-member") });
      await vi.waitFor(() => expect(h.appended).toHaveLength(1));
      expect(h.appended[0]).toEqual({
        family: "COMPUTER_REMOVED",
        binding: teamBinding,
        producer: { agentRunId: "run-member", displayName: "Researcher" },
        payload: { computerId: "cmp_2", kind: "plain", reason },
      });
    },
  );

  it("names a member that left the team: it may still have been working when it created the computer (autobyteus-87)", async () => {
    const h = harness();
    h.openGate();
    h.announce({ type: "ready", computer: summary("cmp_6", "run-left") });
    await vi.waitFor(() => expect(h.appended).toHaveLength(1));
    expect(h.appended[0]!.producer).toEqual({ agentRunId: "run-left", displayName: "Writer" });
  });

  it("no event for a user's own computer, for application_removed, run_deleted (SR-004) or start_failed", async () => {
    const h = harness();
    h.openGate();
    h.announce({ type: "ready", computer: summary("cmp_user", "run-user") });
    h.announce({ type: "removed", reason: "application_removed", computer: summary("cmp_3", "run-agent") });
    h.announce({ type: "removed", reason: "run_deleted", computer: summary("cmp_5", "run-agent") });
    h.announce({ type: "removed", reason: "start_failed", computer: summary("cmp_4", "run-agent") });
    h.announce({ type: "ready", computer: summary("cmp_last", "run-agent") });
    await vi.waitFor(() => expect(h.appended).toHaveLength(1));
    expect(h.appended[0]?.payload).toEqual({ computerId: "cmp_last", kind: "plain" });
    expect(h.getBinding).toHaveBeenCalledTimes(1);
  });

  it("journals in the order announced, even when an earlier binding read is slower", async () => {
    const h = harness();
    let releaseFirst!: () => void;
    const first = new Promise<void>((resolve) => { releaseFirst = resolve; });
    h.getBinding.mockImplementationOnce(async () => { await first; return agentBinding as never; });
    h.openGate();
    h.announce({ type: "ready", computer: summary("cmp_5", "run-agent") });
    h.announce({ type: "removed", reason: "idle", computer: summary("cmp_5", "run-agent") });
    await new Promise((resolve) => setImmediate(resolve));
    expect(h.appended).toEqual([]);

    releaseFirst();
    await vi.waitFor(() => expect(h.appended).toHaveLength(2));
    expect(h.appended.map((event) => event.family)).toEqual(["COMPUTER_READY", "COMPUTER_REMOVED"]);
  });

  it("a failure (binding gone, journal append failed) is given up and the next event is still journaled", async () => {
    const h = harness();
    h.openGate();
    h.ingress.appendComputerEvent.mockRejectedValueOnce(new Error("journal is locked"));
    h.announce({ type: "ready", computer: summary("cmp_6", "run-agent") });
    h.announce({ type: "ready", computer: summary("cmp_7", "run-gone") });
    h.announce({ type: "ready", computer: summary("cmp_8", "run-agent") });
    await vi.waitFor(() => expect(h.appended.map((event) => (event.payload as { computerId: string }).computerId)).toEqual(["cmp_8"]));
    expect(h.ingress.appendComputerEvent.mock.calls.map(([input]) => (input.payload as { computerId: string }).computerId)).toEqual(["cmp_6", "cmp_8"]);
  });
});
