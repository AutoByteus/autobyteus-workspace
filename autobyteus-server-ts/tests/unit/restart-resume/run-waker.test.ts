/**
 * The wake of stopped runs (autobyteus-448, autobyteus-461 DS-9; its own owner since autobyteus-959), whatever the
 * reason: runs are woken bottom-up along `delegatedFrom` (from the Task entries), at most 3 posts at a time on the node,
 * each restored without posting, checked again, then posted its claimed notice as an input it admits only as its first.
 * Roots, runs and notices are doubles.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import type { RootHistoryState } from "../../../src/restart-resume/root-history.js";
import { RootWakeRule } from "../../../src/restart-resume/root-wake-rule.js";
import { RunWaker, type WakeNotices, type WakeTarget } from "../../../src/restart-resume/run-waker.js";
import type { RootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import type { AgentRunInputOptions } from "../../../src/agent-execution/input/agent-run-input-contract.js";

const agentRoot = (id: string): RootExecutionIdentity => ({ rootSubjectKind: "agent", rootRunId: id });
const teamRoot = (id: string): RootExecutionIdentity => ({ rootSubjectKind: "agent_team", rootRunId: id });
const keyOf = (root: RootExecutionIdentity) => `${root.rootSubjectKind}:${root.rootRunId}`;
const host = (id: string): WakeTarget => ({ root: agentRoot(id), agentRunId: id, place: "host" });
const member = (teamRunId: string, agentRunId: string): WakeTarget => ({ root: teamRoot(teamRunId), agentRunId, place: "member" });

type Post = { agentRunId: string; via: "host" | "root"; message: AgentInputUserMessage; options: AgentRunInputOptions };

/** `parents`: child root key → the run that delegated to it (its Task entry's `delegatedFrom.delegatingRun`). */
const harness = (options: { concurrency?: number; postDelayMs?: number; parents?: Record<string, RootExecutionIdentity>; closed?: readonly string[] } = {}) => {
  const live = new Set<string>();
  const history = new Map<string, RootHistoryState>();
  const posts: Post[] = [];
  const refuse = new Map<string, { code: string; message: string }>();
  const order: string[] = [];
  const unclaimed = new Set<string>();
  const settled: [string, boolean][] = [];
  const told: [string, readonly string[]][] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  const post = async (agentRunId: string, via: Post["via"], message: AgentInputUserMessage, postOptions: AgentRunInputOptions = {}) => {
    inFlight += 1;
    maxInFlight = Math.max(maxInFlight, inFlight);
    posts.push({ agentRunId, via, message, options: postOptions });
    order.push(`post:${agentRunId}`);
    try {
      await new Promise((resolve) => setTimeout(resolve, options.postDelayMs ?? 1));
      const refusal = refuse.get(agentRunId);
      if (refusal) return { accepted: false, ...refusal };
      live.add(agentRunId);
      return { accepted: true, displayName: `Name ${agentRunId}` };
    } finally { inFlight -= 1; }
  };
  const roots = new Map<string, Record<string, ReturnType<typeof vi.fn>>>();
  const rootResolver = {
    resolveActive: vi.fn(() => null),
    resolveOrRestore: vi.fn(async (root: RootExecutionIdentity) => {
      if (history.get(keyOf(root)) === "gone") return null;
      order.push(`restore:${keyOf(root)}`);
      const resolved = roots.get(keyOf(root)) ?? {
        ensureAgentReady: vi.fn(async () => { order.push(`ready:${root.rootRunId}`); live.add(root.rootRunId); return {}; }),
        postAgentUserMessage: vi.fn(async (input: { message: AgentInputUserMessage; postOptions: AgentRunInputOptions }) =>
          ({ kind: "posted", run: {}, post: await post(root.rootRunId, "host", input.message, input.postOptions) })),
        executeAgentCommand: vi.fn((id: string, command: { message: AgentInputUserMessage; postOptions?: AgentRunInputOptions }) =>
          post(id, "root", command.message, command.postOptions)),
      };
      roots.set(keyOf(root), resolved);
      return { kind: root.rootSubjectKind, root: resolved } as never;
    }),
  };
  const rootRule = new RootWakeRule({
    rootHistory: async (root) => history.get(keyOf(root)) ?? "present",
    closedTasks: { refusal: async (root: RootExecutionIdentity) => options.closed?.includes(root.rootRunId) ? { accepted: false as const, code: "TASK_AGENT_RESOURCE_CLOSED" as const, message: "closed" } : null },
  });
  const waker = new RunWaker({
    rootRule,
    liveRuns: { getActiveRun: (id: string) => (live.has(id) ? {} : null) as never },
    rootResolver,
    tree: { parentOf: (run: { agentRunId?: string; teamRunId?: string }) => {
      const parent = options.parents?.["agentRunId" in run ? `agent:${run.agentRunId}` : `agent_team:${run.teamRunId}`];
      return parent ? { delegatingRun: parent, delegatorAgentRunId: parent.rootRunId } : null;
    } } as never,
    concurrency: options.concurrency,
  });
  const notices: WakeNotices = {
    claim: async (target) => unclaimed.has(target.agentRunId) ? null : {
      message: (continued) => {
        told.push([target.agentRunId, continued]);
        return new AgentInputUserMessage(`notice for ${target.agentRunId}`, SenderType.SYSTEM);
      },
      settle: (delivered) => { settled.push([target.agentRunId, delivered]); },
    },
    skipReasons: { unclaimed: "somebody else told it", notFirst: "input came first" },
  };
  const wake = (...targets: WakeTarget[]) => waker.wake(targets, notices, "Wake");
  const count = async (...targets: WakeTarget[]) => {
    const outcomes = await wake(...targets);
    return Object.fromEntries((["resumed", "skipped", "failed"] as const).map((kind) => [kind, outcomes.filter((outcome) => outcome.kind === kind).length]));
  };
  const toldOf = (agentRunId: string) => told.find(([id]) => id === agentRunId)?.[1];
  return { wake, count, notices, waker, live, history, posts, refuse, order, unclaimed, settled, toldOf, rootResolver, roots, maxInFlight: () => maxInFlight };
};

beforeEach(() => {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => { vi.restoreAllMocks(); });

describe("RunWaker: restore, check again, post a first-input-only notice", () => {
  it("restores each run through its root, then posts its notice as an input that only its first may be", async () => {
    const h = harness();

    await expect(h.count(host("host-1"), member("team-1", "worker-1"), host("copy-1"))).resolves.toEqual({ resumed: 3, skipped: 0, failed: 0 });

    expect(h.posts.map((post) => [post.agentRunId, post.via]).sort()).toEqual([["copy-1", "host"], ["host-1", "host"], ["worker-1", "root"]]);
    for (const post of h.posts) {
      expect(post.options).toEqual({ onlyAsFirstInput: true });
      expect(post.message.content).toBe(`notice for ${post.agentRunId}`);
    }
    // The host is made ready before the post; nothing is posted by the restore itself.
    expect(h.order.indexOf("ready:host-1")).toBeLessThan(h.order.indexOf("post:host-1"));
    expect(h.roots.get("agent_team:team-1")!.executeAgentCommand).toHaveBeenCalledWith("worker-1", expect.objectContaining({ kind: "post_message" }));
    expect(h.settled.sort()).toEqual([["copy-1", true], ["host-1", true], ["worker-1", true]]);
    expect(console.info).toHaveBeenCalledWith("Wake resumed member run 'worker-1' of agent_team 'team-1'");
  });

  it("DS-15: a run whose Task is closed is not restored and gets no notice; the others are woken", async () => {
    const h = harness({ closed: ["copy-1", "team-1"] });

    await expect(h.count(host("host-1"), host("copy-1"), member("team-1", "worker-1"))).resolves.toEqual({ resumed: 1, skipped: 2, failed: 0 });

    expect(h.posts.map((post) => post.agentRunId)).toEqual(["host-1"]);
    expect(h.rootResolver.resolveOrRestore.mock.calls.map(([root]) => (root as RootExecutionIdentity).rootRunId)).toEqual(["host-1"]);
    expect(h.order.filter((step) => step.includes("copy-1") || step.includes("team-1") || step.includes("worker-1"))).toEqual([]);
  });

  it("AC-003: skips live runs and runs whose root was stopped on purpose, archived or deleted, restoring nothing", async () => {
    const h = harness();
    h.live.add("live");
    h.history.set("agent:stopped", "terminated");
    h.history.set("agent_team:archived", "archived");
    h.history.set("agent:deleted", "gone");

    await expect(h.count(host("live"), host("stopped"), member("archived", "member"), host("deleted"), host("ok")))
      .resolves.toEqual({ resumed: 1, skipped: 4, failed: 0 });

    expect(h.posts.map((post) => post.agentRunId)).toEqual(["ok"]);
    expect(h.rootResolver.resolveOrRestore).toHaveBeenCalledTimes(1);
    expect(console.info).toHaveBeenCalledWith("Wake skipped host run 'deleted' of agent 'deleted': its root is no longer in history");
  });

  it("a unit of an Org is woken by its Org's history, having no row of its own, after its Org was opened; a stopped Org stays closed", async () => {
    const h = harness();
    for (const unit of ["agent:unit", "agent_team:crew", "agent:of-a-stopped-org"]) h.history.set(unit, "gone");
    h.history.set("agent_org:stopped-org", "terminated");
    const of = (rootRunId: string) => ({ org: { rootSubjectKind: "agent_org" as const, rootRunId } });
    // The restore of a unit is by its own run, after its Org's; only the history is the Org's.
    const restore = h.rootResolver.resolveOrRestore.getMockImplementation()!;
    h.rootResolver.resolveOrRestore.mockImplementation(async (root: RootExecutionIdentity) => {
      for (const unit of ["agent:unit", "agent_team:crew"]) h.history.delete(unit);
      return restore(root);
    });

    await expect(h.count({ ...host("unit"), ...of("org") }, { ...member("crew", "worker"), ...of("org") },
      { ...host("of-a-stopped-org"), ...of("stopped-org") })).resolves.toEqual({ resumed: 2, skipped: 1, failed: 0 });

    expect(h.posts.map((post) => post.agentRunId).sort()).toEqual(["unit", "worker"]);
    for (const unit of ["agent:unit", "agent_team:crew"]) {
      expect(h.order.indexOf("restore:agent_org:org")).toBeLessThan(h.order.indexOf(`restore:${unit}`));
    }
    expect(h.order).not.toContain("restore:agent_org:stopped-org");
    expect(console.info).toHaveBeenCalledWith("Wake skipped host run 'of-a-stopped-org' of agent 'of-a-stopped-org': its root is terminated");
  });

  it("a unit whose Org is not on this node is not restored by itself: failed, and nobody is told", async () => {
    const h = harness();
    h.history.set("agent_org:moved", "present");
    const restore = h.rootResolver.resolveOrRestore.getMockImplementation()!;
    h.rootResolver.resolveOrRestore.mockImplementation(async (root: RootExecutionIdentity) =>
      root.rootSubjectKind === "agent_org" ? null : restore(root));

    await expect(h.count({ ...member("crew", "worker"), org: { rootSubjectKind: "agent_org", rootRunId: "moved" } }))
      .resolves.toEqual({ resumed: 0, skipped: 0, failed: 1 });

    expect(h.order).toEqual([]);
    expect(h.settled).toEqual([]);
    expect(console.warn).toHaveBeenCalledWith("Wake could not resume member run 'worker' of agent_team 'crew': its Org is not on this node");
  });

  it("SR-005: a root stopped or archived while it was being restored gets no notice (the check after the restore)", async () => {
    const h = harness();
    const restore = h.rootResolver.resolveOrRestore.getMockImplementation()!;
    h.rootResolver.resolveOrRestore.mockImplementation(async (root: RootExecutionIdentity) => {
      const resolved = await restore(root);
      h.history.set(keyOf(root), root.rootSubjectKind === "agent" ? "archived" : "terminated");
      return resolved;
    });
    await expect(h.count(host("host-1"), member("team-1", "worker"))).resolves.toEqual({ resumed: 0, skipped: 2, failed: 0 });
    expect(h.posts).toEqual([]);
    expect(h.settled).toEqual([]);
    expect(console.info).toHaveBeenCalledWith(expect.stringContaining("archived (after the restore)"));
  });

  it("SR-005 / F-API-001: input that reached the run first wins; the wake is refused, not counted, and the notice is given back", async () => {
    const h = harness();
    h.refuse.set("host-1", { code: "AGENT_RUN_INPUT_NOT_FIRST", message: "AgentRun already had input." });
    h.refuse.set("worker", { code: "AGENT_RUN_INPUT_NOT_FIRST", message: "AgentRun already had input." });
    await expect(h.count(host("host-1"), member("team-1", "worker"))).resolves.toEqual({ resumed: 0, skipped: 2, failed: 0 });
    expect(h.settled.sort()).toEqual([["host-1", false], ["worker", false]]);
    expect(console.info).toHaveBeenCalledWith("Wake skipped host run 'host-1' of agent 'host-1': input came first");
  });

  it("a run whose notice can no longer be claimed is not posted to", async () => {
    const h = harness();
    h.unclaimed.add("host-1");
    await expect(h.count(host("host-1"), host("host-2"))).resolves.toEqual({ resumed: 1, skipped: 1, failed: 0 });
    expect(h.posts.map((post) => post.agentRunId)).toEqual(["host-2"]);
    expect(console.info).toHaveBeenCalledWith("Wake skipped host run 'host-1' of agent 'host-1': somebody else told it");
  });

  it("REQ-006: a failed restore, a root not on this node or a refused post is logged, given back and left stopped; the others continue", async () => {
    const h = harness();
    h.rootResolver.resolveOrRestore.mockImplementationOnce(async () => { throw new Error("TEAM_RUN_STATE_PACKAGE_INVALID: damaged"); });
    h.rootResolver.resolveOrRestore.mockImplementationOnce(async () => null);
    h.refuse.set("down", { code: "RUNTIME_COMMAND_FAILED", message: "provider down" });

    await expect(h.count(member("broken", "member"), host("not-eligible"), host("down"), host("ok")))
      .resolves.toEqual({ resumed: 1, skipped: 0, failed: 3 });

    expect(h.settled.sort()).toEqual([["down", false], ["ok", true]]);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("damaged"));
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("could not resume host run 'not-eligible'"));
    expect(console.warn).toHaveBeenCalledWith("Wake could not resume host run 'down' of agent 'down': provider down");
  });
});

describe("RunWaker: order and limit", () => {
  it("DS-9: wakes a delegated run before the run that delegated to it; its delegator is told only the accepted ones", async () => {
    const h = harness({ parents: { "agent:copy-ok": agentRoot("host-1"), "agent:copy-closed": agentRoot("host-1") } });
    h.refuse.set("copy-closed", { code: "TASK_AGENT_RESOURCE_CLOSED", message: "Task 7 is DONE." });

    await expect(h.count(host("host-1"), host("copy-ok"), host("copy-closed"))).resolves.toEqual({ resumed: 2, skipped: 0, failed: 1 });

    expect(h.posts.map((post) => post.agentRunId).slice(-1)).toEqual(["host-1"]);
    expect(h.toldOf("host-1")).toEqual(["Name copy-ok (copy-ok)"]);
    expect(h.toldOf("copy-ok")).toEqual([]);
  });

  it("DS-9: every woken member of a Team is told the runs its team run delegated to; a chain wakes deepest first", async () => {
    const h = harness({ parents: { "agent_team:team-copy": teamRoot("team-1"), "agent:grandchild": teamRoot("team-copy") } });

    await h.wake(member("team-1", "coordinator"), member("team-1", "worker"), member("team-copy", "team-copy-lead"), host("grandchild"));

    for (const id of ["coordinator", "worker"]) expect(h.toldOf(id)).toEqual(["Name team-copy-lead (team-copy-lead)"]);
    // One hop only: the team run's members are not told of the grandchild; the delegated team is.
    expect(h.toldOf("team-copy-lead")).toEqual(["Name grandchild (grandchild)"]);
    const order = h.posts.map((post) => post.agentRunId);
    expect(order.indexOf("grandchild")).toBeLessThan(order.indexOf("team-copy-lead"));
    expect(order.indexOf("team-copy-lead")).toBeLessThan(order.indexOf("coordinator"));
  });

  it("DEC-002: runs at most 3 posts at a time on the node, over all the wakes going on", async () => {
    const h = harness({ postDelayMs: 10 });
    const some = (prefix: string) => Array.from({ length: 5 }, (_, i) => host(`${prefix}${i}`));
    const [first, second] = await Promise.all([h.wake(...some("a")), h.wake(...some("b"))]);
    expect([...first, ...second].filter((outcome) => outcome.kind === "resumed")).toHaveLength(10);
    expect(h.maxInFlight()).toBe(3);
  });

  it("N-7: three runs with delegated runs under the cap of 3 never deadlock (a waiting delegator holds no slot)", async () => {
    const hosts = ["h1", "h2", "h3"];
    const parents = Object.fromEntries(hosts.flatMap((id) => [[`agent:${id}-copy-a`, agentRoot(id)], [`agent:${id}-copy-b`, agentRoot(id)]]));
    const h = harness({ postDelayMs: 10, parents });
    const outcome = await Promise.race([
      h.wake(...hosts.flatMap((id) => [host(id), host(`${id}-copy-a`), host(`${id}-copy-b`)])),
      new Promise((resolve) => setTimeout(() => resolve("deadlocked"), 3_000)),
    ]);
    expect(outcome).toHaveLength(9);
    expect(h.maxInFlight()).toBeLessThanOrEqual(3);
    const order = h.posts.map((post) => post.agentRunId);
    for (const id of hosts) {
      expect(order.indexOf(id)).toBeGreaterThan(order.indexOf(`${id}-copy-a`));
      expect(order.indexOf(id)).toBeGreaterThan(order.indexOf(`${id}-copy-b`));
    }
  });
});
