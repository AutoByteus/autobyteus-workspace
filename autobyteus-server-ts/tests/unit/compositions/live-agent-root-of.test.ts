import { describe, expect, it, vi } from "vitest";
import { LiveAgentRoots } from "../../../src/agent-collaboration/execution/services/live-agent-roots.js";
import { agentInputTargetOf, liveAgentRootOf } from "../../../src/compositions/live-agent-root-of.js";
import { buildContinueNotice } from "../../../src/agent-execution/turn-failures/continue-notice.js";

// autobyteus-83 DS-007: one translation per root kind between "post a notice / switch in place" and each root's own API.

const { notice } = buildContinueNotice();

describe("liveAgentRootOf", () => {
  describe("a standalone agent root", () => {
    const rootOf = (posted: unknown) => ({ agentRunId: "run-1", postAgentUserMessage: vi.fn(async () => posted), switchAgentRuntime: vi.fn(async () => ({ kind: "switched" })) });
    const live = (root: ReturnType<typeof rootOf>) => liveAgentRootOf({ kind: "agent", root: root as never })!;

    it("posts the notice as an input shown as a notice, in the root's own gate; an accepted post is accepted", async () => {
      const root = rootOf({ kind: "posted", post: { accepted: true } });
      expect(await live(root).postNotice("run-1", notice)).toEqual({ accepted: true });
      expect(root.postAgentUserMessage).toHaveBeenCalledExactlyOnceWith({ message: notice, postOptions: {} });
    });

    it("says why a notice was not taken: the agent's refusal, the root's refusal, or the admission's", async () => {
      expect(await live(rootOf({ kind: "posted", post: { accepted: false, message: "busy" } })).postNotice("run-1", notice)).toEqual({ accepted: false, reason: "busy" });
      expect(await live(rootOf({ kind: "posted", post: { accepted: false, code: "RUN_NOT_ACTIVE" } })).postNotice("run-1", notice)).toEqual({ accepted: false, reason: "RUN_NOT_ACTIVE" });
      expect(await live(rootOf({ kind: "refused", refusal: { message: "The Task is closed." } })).postNotice("run-1", notice)).toEqual({ accepted: false, reason: "The Task is closed." });
      expect(await live(rootOf({ kind: "admission_failed" })).postNotice("run-1", notice)).toEqual({ accepted: false, reason: "admission_failed" });
    });

    it("posts only to its own agent, and switches through the root", async () => {
      const root = rootOf({ kind: "posted", post: { accepted: true } });
      expect(await live(root).postNotice("another-run", notice)).toEqual({ accepted: false, reason: "it is not this run's agent" });
      expect(root.postAgentUserMessage).not.toHaveBeenCalled();
      const request = { from: { runtimeKind: "a", llmModelIdentifier: "b" } } as never;
      expect(await live(root).switchAgentRuntime("run-1", request)).toEqual({ kind: "switched" });
      expect(root.switchAgentRuntime).toHaveBeenCalledWith("run-1", request);
    });
  });

  describe("a Team root", () => {
    it("posts the notice to the member as a `post_message` command", async () => {
      const root = { executeAgentCommand: vi.fn(async () => ({ accepted: true })), switchAgentRuntime: vi.fn() };
      const live = liveAgentRootOf({ kind: "agent_team", root: root as never })!;
      expect(await live.postNotice("member-1", notice)).toEqual({ accepted: true });
      expect(root.executeAgentCommand).toHaveBeenCalledExactlyOnceWith("member-1", { kind: "post_message", message: notice, postOptions: {} });
    });

    it("says why a member did not take it", async () => {
      const root = { executeAgentCommand: vi.fn(async () => ({ accepted: false, code: "TARGET_NOT_PERMITTED", message: "not a member" })) };
      expect(await liveAgentRootOf({ kind: "agent_team", root: root as never })!.postNotice("member-1", notice)).toEqual({ accepted: false, reason: "not a member" });
    });
  });

  it("an Org container is no live agent root (its units are roots of their own)", () => {
    expect(liveAgentRootOf({ kind: "agent_org", root: {} as never })).toBeNull();
  });
});

/**
 * SR-014: the same translation as an agent the continuation acts on (a handler's restored root, no lookup of a live root): the
 * folder is the stored one (an agent root's from the run's stored location, a Team member's from the root's placement), the post
 * and the switch are the live translation's (shared code), and a root that holds no such agent, or names no folder, binds none.
 */
describe("agentInputTargetOf", () => {
  const agentRoot = (posted: unknown = { kind: "posted", post: { accepted: true } }) => ({ agentRunId: "run-1", postAgentUserMessage: vi.fn(async () => posted), switchAgentRuntime: vi.fn(async () => ({ kind: "switched" })) });

  it("an agent root binds its own agent to the stored folder, before the agent is ready; posts and switches through the root", async () => {
    const root = agentRoot();
    const dirs = vi.fn(async (id: string) => `/memory/${id}`);
    const target = (await agentInputTargetOf({ kind: "agent", root: root as never }, " run-1 ", dirs))!;
    expect(dirs).toHaveBeenCalledExactlyOnceWith("run-1");
    expect(target).toMatchObject({ agentRunId: "run-1", memoryDir: "/memory/run-1" });
    expect(await target.postNotice(notice)).toEqual({ accepted: true });
    expect(root.postAgentUserMessage).toHaveBeenCalledExactlyOnceWith({ message: notice, postOptions: {} });
    const request = { from: { runtimeKind: "a", llmModelIdentifier: "b" } } as never;
    expect(await target.switchAgentRuntime(request)).toEqual({ kind: "switched" });
    expect(root.switchAgentRuntime).toHaveBeenCalledExactlyOnceWith("run-1", request);
  });

  it("an agent root binds no other agent, and none whose run has no stored folder", async () => {
    const dirs = vi.fn(async () => "/memory/x");
    expect(await agentInputTargetOf({ kind: "agent", root: agentRoot() as never }, "another-run", dirs)).toBeNull();
    expect(dirs).not.toHaveBeenCalled();
    expect(await agentInputTargetOf({ kind: "agent", root: agentRoot() as never }, "run-1", async () => null)).toBeNull();
  });

  it("a Team root binds the member it places, in the member's own folder, and posts it a `post_message` command", async () => {
    const root = { memberMemoryDirOf: (id: string) => id === "member-1" ? "/memory/member-1" : null,
      executeAgentCommand: vi.fn(async () => ({ accepted: true })), switchAgentRuntime: vi.fn(async () => ({ kind: "switched" })) };
    const dirs = vi.fn(async () => "/never-asked");
    const target = (await agentInputTargetOf({ kind: "agent_team", root: root as never }, "member-1", dirs))!;
    expect(target).toMatchObject({ agentRunId: "member-1", memoryDir: "/memory/member-1" });
    expect(await target.postNotice(notice)).toEqual({ accepted: true });
    expect(root.executeAgentCommand).toHaveBeenCalledExactlyOnceWith("member-1", { kind: "post_message", message: notice, postOptions: {} });
    expect(await agentInputTargetOf({ kind: "agent_team", root: root as never }, "stranger", dirs)).toBeNull();
    expect(dirs).not.toHaveBeenCalled();
  });
});

describe("LiveAgentRoots.postNotice", () => {
  const placed = { root: { rootSubjectKind: "agent", rootRunId: "run-1" } };

  it("posts through the live root that holds the agent", async () => {
    const root = { switchAgentRuntime: vi.fn(), postNotice: vi.fn(async () => ({ accepted: true as const })) };
    const roots = new LiveAgentRoots({ roots: { placeOf: () => placed as never }, liveRoot: () => root as never });
    expect(await roots.postNotice("run-1", notice)).toEqual({ accepted: true });
    expect(root.postNotice).toHaveBeenCalledWith("run-1", notice);
  });

  it("a run no live root holds, or a root that cannot take a notice, takes none", async () => {
    const none = new LiveAgentRoots({ roots: { placeOf: () => null }, liveRoot: () => null });
    expect(await none.postNotice("run-1", notice)).toEqual({ accepted: false, reason: "no live run on this node holds the agent" });
    const cannot = new LiveAgentRoots({ roots: { placeOf: () => placed as never }, liveRoot: () => null });
    expect(await cannot.postNotice("run-1", notice)).toEqual({ accepted: false, reason: "its agent root cannot take a notice" });
  });
});
