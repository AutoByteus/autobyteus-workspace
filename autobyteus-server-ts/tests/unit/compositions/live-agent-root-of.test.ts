import { describe, expect, it, vi } from "vitest";
import { LiveAgentRoots } from "../../../src/agent-collaboration/execution/services/live-agent-roots.js";
import { liveAgentRootOf } from "../../../src/compositions/live-agent-root-of.js";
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
