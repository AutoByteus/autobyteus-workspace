import { describe, expect, it, vi } from "vitest";
import { AgentActivationFence } from "../../../../src/agent-collaboration/execution/backends/configured-agent-execution-support.js";
import { TeamLaunchSave } from "../../../../src/agent-team-execution/services/team-launch-save.js";
import type { TeamMemberControl } from "../../../../src/agent-team-execution/backends/team-run-backend.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { testExecutionTree, testAgentNode } from "../../../fixtures/current-team-run-fixtures.js";

const patch = (scopeAddress: string, model = "new") => ({ scopeAddress, scopeKind: "CONFIGURED_AGENT" as const,
  runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: model, llmConfig: null });
const request = (mayStop: "none" | "idle" | "all", ...addresses: string[]) => ({
  teamRunId: "team", mayStop, selectionPatches: addresses.map(a => patch(a)), launchSource: { origin: "delegator", chooser: "lead", fallbacks: [] } as const,
});
function fixture() {
  let tree = testExecutionTree({ children: ["b", "a", "c"].map(n => testAgentNode("/" + n)), coordinatorAddress: "/a", rootTeamRunId: "team" });
  const order: string[] = [];
  function member(name: string) {
    const fence = new AgentActivationFence();
    const state = { status: "offline", model: "test-model", refuse: false };
    const stop = vi.fn(async () => {
      if (state.refuse) return { accepted: false, message: "failed" };
      state.status = "offline";
      return { accepted: true };
    });
    const cancel = vi.fn();
    const control: TeamMemberControl = {
      withActivationFence: op => fence.run(() => null, () => { order.push(name); return op(); }),
      isStopped: () => state.status === "offline",
      releaseRuntimeForUserStop: stop,
      tryPrepareTerminationIfQuiescent: async () => state.status === "idle" ? { cancel, commit: () => ({ finish: stop }) } : null,
      replaceSelection: selection => {
        expect(fence.held).not.toBeNull();
        expect(state.status).toBe("offline");
        state.model = selection.llmModelIdentifier;
      },
    };
    return { state, control, stop, cancel, activate: async () => {
      if (fence.held) await fence.held;
      state.status = "running";
      return state.model;
    } };
  }
  const a = member("a"), b = member("b"), c = member("c");
  const byId = new Map([["run-a", a], ["run-b", b], ["run-c", c]]);
  const write = vi.fn(async () => {});
  const failStop = vi.fn();
  const replace = vi.fn((next: typeof tree) => { tree = next; });
  const save = new TeamLaunchSave({
    getTree: () => tree, replaceTree: replace, enterLifecycleFailStop: failStop, assertAdmitting: () => {},
    memberControl: async id => byId.get(id)!.control,
    statuses: () => tree.rootTeam.members.map(node => ({ execution: { memberAddress: node.address },
      details: { status: byId.get(node.agentRunId)!.state.status, backgroundTasksRunning: 0 } })) as never,
    validator: { validate: vi.fn(), validateMany: async inputs => inputs.map(({ selection }) => ({
      kind: "valid" as const, continuation: "same_session" as const, selection,
    })) } as ConstructorParameters<typeof TeamLaunchSave>[0]["validator"],
    persistence: { commitExecutionTreeMutation: async plan => {
      const current = plan.prepareAgainstCurrent();
      await write();
      current.commitAfterDurability();
      return { outcome: "committed" };
    } },
  });
  return { a, b, c, order, write, failStop, replace, save, tree: () => tree };
}

describe("live Team member Save", () => {
  it.each(["idle", "running"])("Settings never stops a member (%s), even alongside a stopped member", async status => {
    const f = fixture();
    f.b.state.status = status;
    expect(await f.save.run(request("none", "/a", "/b"))).toMatchObject({ outcome: "RUN_ACTIVE", message: expect.stringContaining("b") });
    expect(f.write).not.toHaveBeenCalled();
    expect(f.b.stop).not.toHaveBeenCalled();
  });

  it("holds activation through the tree write and swap, while the other members work on", async () => {
    const f = fixture();
    f.a.state.status = f.c.state.status = "running";
    let incoming!: Promise<string>;
    f.write.mockImplementationOnce(async () => {
      incoming = f.b.activate();
      await Promise.resolve();
      expect(f.b.state.status).toBe("offline");
    });
    expect((await f.save.run(request("none", "/b"))).outcome).toBe("UPDATED");
    expect(await incoming).toBe("new");
    expect(f.tree().rootTeam.members[0]).toMatchObject({ launchConfiguration: { llmModelIdentifier: "new" }, launchSource: { chooser: "lead" } });
    expect(f.a.stop).not.toHaveBeenCalled();
    expect(f.c.stop).not.toHaveBeenCalled();
    expect(f.write).toHaveBeenCalledOnce();
  });

  it("takes overlapping fences in address order even when the requests disagree", async () => {
    const f = fixture();
    const results = await Promise.all([f.save.run(request("none", "/b", "/a")), f.save.run(request("none", "/a", "/b"))]);
    expect(results.map(result => result.outcome)).toEqual(["UPDATED", "UNCHANGED"]);
    expect(f.write).toHaveBeenCalledOnce();
    expect(f.order).toEqual(["a", "b", "a", "b"]);
  });

  it("cancels every quiet reservation on a busy refusal; the explicit retry reports only interrupted work", async () => {
    const f = fixture();
    f.a.state.status = "idle";
    f.b.state.status = f.c.state.status = "running";
    expect(await f.save.run(request("idle", "/a", "/b"))).toMatchObject({ outcome: "MEMBERS_RUNNING", runningMemberAddresses: ["/b"] });
    expect(f.a.cancel).toHaveBeenCalledOnce();
    expect(f.a.stop).not.toHaveBeenCalled();
    expect(f.write).not.toHaveBeenCalled();
    expect(await f.save.run(request("all", "/a", "/b"))).toMatchObject({ outcome: "UPDATED", stopped: { team: false, interruptedAddresses: ["/b"] } });
    expect(f.c.stop).not.toHaveBeenCalled();
  });

  it("stops an idle member but never for an unchanged or invalid choice", async () => {
    const f = fixture();
    f.a.state.status = "idle";
    expect((await f.save.run(request("idle", "/missing"))).outcome).toBe("VALIDATION_FAILED");
    expect((await f.save.run({ ...request("idle"), selectionPatches: [patch("/a", "test-model")] })).outcome).toBe("UNCHANGED");
    expect(f.a.stop).not.toHaveBeenCalled();
    expect((await f.save.run(request("idle", "/a"))).outcome).toBe("UPDATED");
    expect(f.a.stop).toHaveBeenCalledOnce();
  });

  it.each(["refused", "threw"])("reports both interruptions when the second release %s", async failure => {
    const f = fixture();
    f.a.state.status = f.b.state.status = "running";
    if (failure === "refused") f.b.state.refuse = true;
    else f.b.stop.mockRejectedValueOnce(new Error("release failed"));
    expect(await f.save.run(request("all", "/a", "/b"))).toMatchObject({ outcome: "STOP_FAILED", stopped: { interruptedAddresses: ["/a", "/b"] } });
    expect(f.write).not.toHaveBeenCalled();
  });

  it("fail-stops after durability if replacing the live tree fails", async () => {
    const f = fixture();
    f.replace.mockImplementationOnce(() => { throw new Error("failed"); });
    expect((await f.save.run(request("none", "/a"))).success).toBe(false);
    expect(f.failStop).toHaveBeenCalledOnce();
  });
});
