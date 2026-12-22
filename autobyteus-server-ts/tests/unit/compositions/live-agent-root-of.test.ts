import { describe, expect, it, vi } from "vitest";
import { LiveAgentRoots } from "../../../src/agent-collaboration/execution/services/live-agent-roots.js";
import { agentInputTargetOf, liveAgentRootOf } from "../../../src/compositions/live-agent-root-of.js";
import { buildContinueNotice } from "../../../src/agent-execution/turn-failures/continue-notice.js";

// autobyteus-83 DS-007, SR-014: one translation per root kind between "post a notice / switch in place" and each root's own API.
// Model Routing switches through `liveAgentRootOf` (a live root the lookup found); the user's Continue acts through
// `agentInputTargetOf` (the root its handler restored): the switch is the same code, the post is Continue's alone.

const { notice } = buildContinueNotice();

describe("liveAgentRootOf (Model Routing: switch an agent in place)", () => {
  const request = { from: { runtimeKind: "a", llmModelIdentifier: "b" } } as never;

  it.each(["switched", "switched_not_posted", "not_quiet", "already_switched", "failed"])(
    "reports only committed switches (%s), for both routes", async (kind) => {
      const rootIdentity = { rootSubjectKind: "agent_team", rootRunId: "team-1" };
      const root = { rootIdentity, memberMemoryDirOf: () => "/memory", switchAgentRuntime: async () => ({ kind }) };
      const resolved = { kind: "agent_team" as const, root: root as never };
      const changed = vi.fn();
      await liveAgentRootOf(resolved, changed)!.switchAgentRuntime("lead", request);
      const target = await agentInputTargetOf(resolved, "lead", async () => null, changed);
      await target!.switchAgentRuntime(request);
      expect(changed.mock.calls).toEqual(kind === "switched" || kind === "switched_not_posted"
        ? [[rootIdentity], [rootIdentity]] : []);
    },
  );

  it("a standalone agent root reports the switch without a second post", async () => {
    const root = { rootIdentity: { rootSubjectKind: "agent", rootRunId: "run-1" }, agentRunId: "run-1", postAgentUserMessage: vi.fn(), switchAgentRuntime: vi.fn(async () => ({ kind: "switched" })), stopAgent: vi.fn(async () => true) };
    const changed = vi.fn();
    const live = liveAgentRootOf({ kind: "agent", root: root as never }, changed)!;
    expect(await live.switchAgentRuntime("run-1", request)).toEqual({ kind: "switched" });
    expect(root.switchAgentRuntime).toHaveBeenCalledExactlyOnceWith("run-1", request);
    expect(changed).toHaveBeenCalledExactlyOnceWith(root.rootIdentity);
    expect(Object.keys(live)).toEqual(["switchAgentRuntime", "stopAgent"]);
    expect(await live.stopAgent("run-1")).toBe(true);
    expect(root.stopAgent).toHaveBeenCalledExactlyOnceWith("run-1");
    // A stop changes no launch: nothing more is reported.
    expect(changed).toHaveBeenCalledOnce();
    expect(root.postAgentUserMessage).not.toHaveBeenCalled();
  });

  it("a Team root switches the member through the root", async () => {
    const root = { executeAgentCommand: vi.fn(), switchAgentRuntime: vi.fn(async () => ({ kind: "switched" })) };
    const live = liveAgentRootOf({ kind: "agent_team", root: root as never }, vi.fn())!;
    expect(await live.switchAgentRuntime("member-1", request)).toEqual({ kind: "switched" });
    expect(root.switchAgentRuntime).toHaveBeenCalledExactlyOnceWith("member-1", request);
    expect(root.executeAgentCommand).not.toHaveBeenCalled();
  });

  it("an Org container is no live agent root (its units are roots of their own)", () => {
    expect(liveAgentRootOf({ kind: "agent_org", root: {} as never }, vi.fn())).toBeNull();
  });
});

/**
 * SR-014: an agent as the continuation acts on it (a handler's restored root, no lookup of a live root): the folder is the
 * stored one (an agent root's from the run's stored location, a Team member's from the root's placement), the post is the
 * root's own gate or command, the switch is the live translation's, and a root that holds no such agent, or names no folder,
 * binds none.
 */
describe("agentInputTargetOf", () => {
  const agentRoot = (posted: unknown = { kind: "posted", post: { accepted: true } }) => ({ agentRunId: "run-1", postAgentUserMessage: vi.fn(async () => posted), switchAgentRuntime: vi.fn(async () => ({ kind: "switched" })) });
  const dirs = async (id: string) => `/memory/${id}`;
  const bound = async (root: ReturnType<typeof agentRoot>) => (await agentInputTargetOf({ kind: "agent", root: root as never }, "run-1", dirs, vi.fn()))!;

  describe("a standalone agent root", () => {
    it("binds its own agent to the stored folder, before the agent is ready; posts the notice as an input shown as a notice, in the root's own gate", async () => {
      const root = agentRoot();
      const lookup = vi.fn(dirs);
      const target = (await agentInputTargetOf({ kind: "agent", root: root as never }, " run-1 ", lookup, vi.fn()))!;
      expect(lookup).toHaveBeenCalledExactlyOnceWith("run-1");
      expect(target).toMatchObject({ agentRunId: "run-1", memoryDir: "/memory/run-1" });
      expect(await target.postNotice(notice)).toEqual({ accepted: true });
      expect(root.postAgentUserMessage).toHaveBeenCalledExactlyOnceWith({ message: notice, postOptions: {} });
    });

    it("says why a notice was not taken: the agent's refusal, the root's refusal, or the admission's", async () => {
      expect(await (await bound(agentRoot({ kind: "posted", post: { accepted: false, message: "busy" } }))).postNotice(notice)).toEqual({ accepted: false, reason: "busy" });
      expect(await (await bound(agentRoot({ kind: "posted", post: { accepted: false, code: "RUN_NOT_ACTIVE" } }))).postNotice(notice)).toEqual({ accepted: false, reason: "RUN_NOT_ACTIVE" });
      expect(await (await bound(agentRoot({ kind: "refused", refusal: { message: "The Task is closed." } }))).postNotice(notice)).toEqual({ accepted: false, reason: "The Task is closed." });
      expect(await (await bound(agentRoot({ kind: "admission_failed" }))).postNotice(notice)).toEqual({ accepted: false, reason: "admission_failed" });
    });

    it("switches through the root", async () => {
      const root = agentRoot();
      const request = { from: { runtimeKind: "a", llmModelIdentifier: "b" } } as never;
      expect(await (await bound(root)).switchAgentRuntime(request)).toEqual({ kind: "switched" });
      expect(root.switchAgentRuntime).toHaveBeenCalledExactlyOnceWith("run-1", request);
      expect(root.postAgentUserMessage).not.toHaveBeenCalled();
    });

    it("binds no other agent, and none whose run has no stored folder", async () => {
      const lookup = vi.fn(async () => "/memory/x");
      expect(await agentInputTargetOf({ kind: "agent", root: agentRoot() as never }, "another-run", lookup, vi.fn())).toBeNull();
      expect(lookup).not.toHaveBeenCalled();
      expect(await agentInputTargetOf({ kind: "agent", root: agentRoot() as never }, "run-1", async () => null, vi.fn())).toBeNull();
    });
  });

  describe("a Team root", () => {
    const teamRoot = (result: unknown = { accepted: true }) => ({ memberMemoryDirOf: (id: string) => id === "member-1" ? "/memory/member-1" : null,
      executeAgentCommand: vi.fn(async () => result), switchAgentRuntime: vi.fn(async () => ({ kind: "switched" })) });

    it("binds the member it places, in the member's own folder, and posts it a `post_message` command", async () => {
      const root = teamRoot();
      const lookup = vi.fn(async () => "/never-asked");
      const target = (await agentInputTargetOf({ kind: "agent_team", root: root as never }, "member-1", lookup, vi.fn()))!;
      expect(target).toMatchObject({ agentRunId: "member-1", memoryDir: "/memory/member-1" });
      expect(await target.postNotice(notice)).toEqual({ accepted: true });
      expect(root.executeAgentCommand).toHaveBeenCalledExactlyOnceWith("member-1", { kind: "post_message", message: notice, postOptions: {} });
      expect(await agentInputTargetOf({ kind: "agent_team", root: root as never }, "stranger", lookup, vi.fn())).toBeNull();
      expect(lookup).not.toHaveBeenCalled();
    });

    it("says why a member did not take it, and switches the member through the root", async () => {
      const refusing = teamRoot({ accepted: false, code: "TARGET_NOT_PERMITTED", message: "not a member" });
      const target = (await agentInputTargetOf({ kind: "agent_team", root: refusing as never }, "member-1", dirs, vi.fn()))!;
      expect(await target.postNotice(notice)).toEqual({ accepted: false, reason: "not a member" });
      const request = { from: { runtimeKind: "a", llmModelIdentifier: "b" } } as never;
      expect(await target.switchAgentRuntime(request)).toEqual({ kind: "switched" });
      expect(refusing.switchAgentRuntime).toHaveBeenCalledExactlyOnceWith("member-1", request);
    });
  });
});

describe("LiveAgentRoots.switchAgentRuntime", () => {
  const placed = { root: { rootSubjectKind: "agent", rootRunId: "run-1" } };
  const request = { from: { runtimeKind: "a", llmModelIdentifier: "b" } } as never;

  it("switches through the live root that holds the agent", async () => {
    const root = { switchAgentRuntime: vi.fn(async () => ({ kind: "switched" as const })) };
    const roots = new LiveAgentRoots({ roots: { placeOf: () => placed as never }, liveRoot: () => root as never });
    expect(await roots.switchAgentRuntime("run-1", request)).toEqual({ kind: "switched" });
    expect(root.switchAgentRuntime).toHaveBeenCalledWith("run-1", request);
  });

  it("a run no live root holds, or a root that cannot switch, is not switched", async () => {
    const none = new LiveAgentRoots({ roots: { placeOf: () => null }, liveRoot: () => null });
    expect(await none.switchAgentRuntime("run-1", request)).toEqual({ kind: "failed", reason: "no live run on this node holds the agent" });
    const cannot = new LiveAgentRoots({ roots: { placeOf: () => placed as never }, liveRoot: () => null });
    expect(await cannot.switchAgentRuntime("run-1", request)).toEqual({ kind: "failed", reason: "its agent root cannot switch an agent's runtime" });
  });

  it("autobyteus-498: stops an agent through the root that holds it, answers null for one no root holds, and no for a root that cannot", async () => {
    const root = { stopAgent: vi.fn(async () => true) };
    const roots = new LiveAgentRoots({ roots: { placeOf: () => placed as never }, liveRoot: () => root as never });
    expect(await roots.stopAgent("run-1")).toBe(true);
    expect(root.stopAgent).toHaveBeenCalledExactlyOnceWith("run-1");
    root.stopAgent.mockResolvedValueOnce(false);
    expect(await roots.stopAgent("run-1")).toBe(false);
    expect(await new LiveAgentRoots({ roots: { placeOf: () => null }, liveRoot: () => null }).stopAgent("run-1")).toBeNull();
    expect(await new LiveAgentRoots({ roots: { placeOf: () => placed as never }, liveRoot: () => null }).stopAgent("run-1")).toBe(false);
  });
});
