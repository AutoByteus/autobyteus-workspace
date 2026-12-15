import { describe, expect, it, vi } from "vitest";
import type { PendingRemoteStartRecord } from "../../../../../src/agent-collaboration/execution/remote/pending-remote-start-log.js";
import { PendingRemoteStarts } from "../../../../../src/agent-collaboration/execution/remote/pending-remote-starts.js";
import type { NeedsLaunchEntry } from "../../../../../src/agent-collaboration/execution/remote/remote-run-channel.js";
import type { TaskDelegationOutcome } from "../../../../../src/agent-collaboration/execution/task/task-delegation-command.js";

const senderRun = { rootSubjectKind: "agent", rootRunId: "run-pm" } as const;
const sender = { root: senderRun, memberAddress: "/pm" as never, agentRunId: "run-pm" };
const peer = { nodeId: "node-docker", name: "docker" };
const need = (address: string, name: string): NeedsLaunchEntry => ({
  address, name, why: "no_usable_default", detail: "",
  suggestion: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5", llmConfig: null, proposedBy: "agent_history", reason: null } as never,
});

type Harness = ReturnType<typeof harness>;
const harness = (options: Readonly<{
  outcome?: TaskDelegationOutcome;
  exists?: boolean;
  delivered?: boolean;
  stored?: readonly PendingRemoteStartRecord[];
}> = {}) => {
  const lines: PendingRemoteStartRecord[] = [];
  const toPeerRun = vi.fn(async (_input: unknown) => ({
    outcome: options.outcome ?? ({ delegated: true, delegatedRun: { kind: "agent", agentRunId: "run-reviewer" } } as TaskDelegationOutcome),
    launches: [],
    ...(options.outcome?.delegated && options.outcome.delegatedRun.kind === "team"
      ? { members: [{ address: "/design/lead", agentRunId: "run-lead" }, { address: "/design/dev", agentRunId: "run-dev" }] } : {}),
  }));
  const tell = vi.fn(async () => (options.delivered === false ? { delivered: false as const, reason: "the run is refused" } : { delivered: true as const }));
  const availableAgentRuntimes = vi.fn(async () => ({ accepted: true as const, nodeId: peer.nodeId, report: { runtimes: [] } as never }));
  let ids = 0;
  const starts = new PendingRemoteStarts({
    log: {
      append: async (record) => { lines.push(record); },
      readAll: async () => new Map((options.stored ?? []).map((record) => [record.id, record])),
    },
    delegation: { toPeerRun } as never,
    channel: () => ({ availableAgentRuntimes }) as never,
    notices: { tell },
    delegatingRunExists: async () => options.exists ?? true,
    newId: () => `ps_${++ids}`,
    now: () => new Date(Date.UTC(2026, 11, 15, 10, 0, ids)),
  });
  return { starts, lines, toPeerRun, tell, availableAgentRuntimes };
};

const hold = (h: Harness, address = "/reviewer", needs = [need("/reviewer", "reviewer")]) =>
  h.starts.create({ sender, senderRun, peer, address, spawn: { recipient_address: "/reviewer", description: "Review." } as never, needsLaunch: needs });

const chosen = { address: "/reviewer", runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus", llmConfig: { thinking: "high" } };

describe("PendingRemoteStarts", () => {
  it("holds a refused start as waiting and lists it for the delegating agent", async () => {
    const h = harness();
    const record = await hold(h);
    expect(record).toMatchObject({ id: "ps_1", status: "waiting", address: "/reviewer", result: null, lastError: null });
    expect(h.lines).toHaveLength(1);
    expect(h.starts.forDelegatingAgent("run-pm").map((held) => held.id)).toEqual(["ps_1"]);
    expect(h.starts.forDelegatingAgent("someone-else")).toEqual([]);
  });

  it("Start writes starting before the peer start, sends the person's launches, then started, and tells the agent", async () => {
    const h = harness();
    await hold(h);
    const action = await h.starts.start("ps_1", [chosen]);
    expect(action.kind).toBe("started");
    expect(h.lines.at(-1)?.choice?.whole).toEqual({ runtime: "claude_agent_sdk", model: "opus", settings: { thinking: "high" } });
    expect(h.lines.map((line) => line.status)).toEqual(["waiting", "starting", "started"]);
    expect(h.toPeerRun).toHaveBeenCalledWith(expect.objectContaining({
      launches: { chooser: "the person", whole: { runtime: "claude_agent_sdk", model: "opus", settings: { thinking: "high" } }, members: [] },
    }));
    expect(h.tell).toHaveBeenCalledWith(senderRun, "run-pm", 'reviewer started on node "docker": run run-reviewer.');
  });

  it("sends a Team's member launches by name, and leaves out empty settings", async () => {
    const h = harness({ outcome: { delegated: true, delegatedRun: { kind: "team", teamRunId: "team-1", teamCoordinatorAgentRunId: "run-lead" } } });
    await hold(h, "/design", [need("/design/lead", "lead")]);
    await h.starts.start("ps_1", [{ address: "/design/lead", runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5", llmConfig: {} }]);
    expect(h.toPeerRun).toHaveBeenCalledWith(expect.objectContaining({
      launches: { chooser: "the person", whole: null, members: [{ name: "lead", request: { runtime: "codex_app_server", model: "gpt-5.5" } }] },
    }));
    expect(h.tell).toHaveBeenCalledWith(senderRun, "run-pm", 'design started on node "docker": team run team-1 (coordinator run run-lead; members /design/lead: run-lead, /design/dev: run-dev).');
  });

  it("requires one choice per listed agent and refuses extra, missing or repeated addresses before starting", async () => {
    const h = harness();
    await hold(h, "/design", [need("/design/lead", "lead"), need("/design/dev", "dev")]);
    const lead = { ...chosen, address: "/design/lead" };
    for (const choices of [[], [lead], [lead, lead], [lead, chosen]]) {
      expect(await h.starts.start("ps_1", choices)).toMatchObject({ kind: "refused" });
    }
    expect(h.toPeerRun).not.toHaveBeenCalled();
    expect(h.lines).toHaveLength(1);
  });

  it("a refused Start waits again with the peer's reason and its new needs", async () => {
    const needs = [need("/reviewer", "reviewer"), need("/reviewer/helper", "helper")];
    const h = harness({ outcome: { delegated: false, message: "opus is blocked until 12:00.", launchNeeded: { node: "docker", needsLaunch: needs } } });
    await hold(h);
    const action = await h.starts.start("ps_1", [chosen]);
    expect(action).toMatchObject({ kind: "waiting", record: { status: "waiting", lastError: "opus is blocked until 12:00.", needsLaunch: needs } });
    expect(h.tell).not.toHaveBeenCalled();
  });

  it("the first action wins: a second Start while starting is refused, and a later Cancel is told it started", async () => {
    let finish: (() => void) | null = null;
    const h = harness();
    h.toPeerRun.mockImplementationOnce(async () => {
      await new Promise<void>((resolve) => { finish = resolve; });
      return { outcome: { delegated: true, delegatedRun: { kind: "agent", agentRunId: "run-reviewer" } }, launches: [] };
    });
    await hold(h);
    const first = h.starts.start("ps_1", [chosen]);
    await vi.waitFor(() => expect(finish).not.toBeNull());
    expect(await h.starts.start("ps_1", [chosen])).toEqual({ kind: "refused", reason: "It is already starting." });
    expect(await h.starts.cancel("ps_1")).toEqual({ kind: "refused", reason: "It is already starting." });
    finish!();
    expect((await first).kind).toBe("started");
    expect(await h.starts.cancel("ps_1")).toEqual({ kind: "refused", reason: "It was already started." });
    expect(h.toPeerRun).toHaveBeenCalledTimes(1);
  });

  it("Cancel starts nothing and tells the agent; a later Start is told it was cancelled", async () => {
    const h = harness();
    await hold(h);
    expect((await h.starts.cancel("ps_1")).kind).toBe("cancelled");
    expect(h.tell).toHaveBeenCalledWith(senderRun, "run-pm", 'The person cancelled the delegation of reviewer to node "docker". Nothing was started.');
    expect(await h.starts.start("ps_1", [chosen])).toEqual({ kind: "refused", reason: "It was already cancelled." });
    expect(h.toPeerRun).not.toHaveBeenCalled();
  });

  it("an undelivered notice is kept on the start with why", async () => {
    const h = harness({ delivered: false });
    await hold(h);
    const action = await h.starts.cancel("ps_1");
    expect(action).toMatchObject({ kind: "cancelled", record: { status: "cancelled", noticeUndelivered: "the run is refused" } });
  });

  it("a deleted delegating run closes the start as cancelled without a notice or a peer start", async () => {
    const h = harness({ exists: false });
    await hold(h);
    const action = await h.starts.start("ps_1", [chosen]);
    expect(action).toMatchObject({ kind: "cancelled", record: { status: "cancelled", lastError: "The delegating run no longer exists." } });
    expect(h.toPeerRun).not.toHaveBeenCalled();
    expect(h.tell).not.toHaveBeenCalled();
  });

  it("at a restart, a start left starting waits again with the may-have-started note (W7)", async () => {
    const stored = { id: "ps_9", at: "2026-12-15T09:00:00.000Z", sender, senderRun, peer, address: "/reviewer", spawn: {} as never,
      needsLaunch: [], choice: null, status: "starting", result: null, lastError: null, noticeUndelivered: null } as PendingRemoteStartRecord;
    const h = harness({ stored: [stored] });
    await h.starts.load();
    expect(h.starts.get("ps_9")).toMatchObject({ status: "waiting",
      lastError: 'The last Start may have started the run on node "docker"; check its runs before starting again.' });
    expect(h.lines.map((line) => line.status)).toEqual(["waiting"]);
  });

  it("reads the peer's options live, and an unknown start is no longer waiting", async () => {
    const h = harness();
    await hold(h);
    expect(await h.starts.options("ps_1", "codex_app_server")).toEqual({ report: { runtimes: [] } });
    expect(h.availableAgentRuntimes).toHaveBeenCalledWith("node-docker", "codex_app_server");
    expect(await h.starts.options("ps_x")).toEqual({ error: "This delegation is no longer waiting." });
    expect(await h.starts.start("ps_x", [])).toEqual({ kind: "refused", reason: "This delegation is no longer waiting." });
  });
});
