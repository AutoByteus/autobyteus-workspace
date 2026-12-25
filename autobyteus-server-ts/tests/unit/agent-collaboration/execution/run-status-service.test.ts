import { AgentRunEventType } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RunStatusServerMessage } from "@autobyteus/collaboration-stream-contracts";
import { RunStatusService, type RunStatusSources } from "../../../../src/agent-collaboration/execution/run-status-service.js";
import type { RootExecutionIdentity } from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { RunTraceFixture } from "../../../helpers/turn-failure-fakes.js";

/**
 * autobyteus-461 SR-082, SR-083 (FU-026, AC-017): each run's statuses by run ID, from the run itself; one connection serves
 * many runs; a subscription is exact; an answer and a peer observation are held while subscribed, by count.
 */
type Presentation = (agentRunId: string, message: { type: string; payload: unknown }) => void;
const frame = (status: string, backgroundTasksRunning = 0, lastTurnFailed = false) => ({ type: "AGENT_STATUS",
  payload: { status, background_tasks_running: backgroundTasksRunning, last_turn_failed: lastTurnFailed } });
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const changes = (sent: readonly RunStatusServerMessage[]) => sent.filter((message) => message.type === "RUN_STATUS_CHANGED");
const states = (sent: readonly RunStatusServerMessage[]) => sent.filter((message) => message.type === "RUN_STATE_CHANGED");
const ok = (status: string, backgroundTasksRunning = 0, lastActivityAt: string | null = null, lastTurnFailed = false) =>
  ({ answer: "ok", node: null, status, backgroundTasksRunning, lastTurnFailed, lastActivityAt });

const harness = (input: Readonly<{ agents?: Record<string, string[]>; live?: Record<string, Record<string, string>>; peer?: string[];
  summary?: (runId: string) => unknown; applicationRuns?: string[];
  /** Where each agent keeps its memory (autobyteus-83): an offline agent's open failure is read there. */
  memoryDirs?: Record<string, string> }> = {}) => {
  /** The followed application agent runs' listeners (autobyteus-80 UC-020), by run ID. */
  const applicationListeners = new Map<string, (status: Readonly<Record<string, unknown>> | null) => void>();
  const listeners = new Map<string, Presentation>();
  const ended = new Map<string, () => void>();
  const live = new Map(Object.entries(input.live ?? {}));
  const registration = new Map<string, Set<(registered: boolean) => void>>();
  const observe = vi.fn(async (runId: string, onPresentation: Presentation, onEnded: () => void) => {
    listeners.set(runId, onPresentation);
    ended.set(runId, onEnded);
    return { close: vi.fn(() => { listeners.delete(runId); }) };
  });
  const access = {
    observeRunAgents: observe,
    runAgentStatuses: (runId: string) => Object.entries(live.get(runId) ?? {}).map(([agentRunId, status]) => ({ agentRunId, status, backgroundTasksRunning: 0, lastTurnFailed: false })),
  };
  const peerClose = vi.fn();
  type PeerObserver = { onFrame(agentRunId: string, message: unknown): void; onEnd(): void };
  let peerObserver: PeerObserver | null = null;
  const peerObservers = new Map<string, PeerObserver>();
  const observeOf = (id: string) => vi.fn((observer: PeerObserver) => { peerObserver = observer; peerObservers.set(id, observer); return { close: peerClose }; });
  const peerObserves = new Map<string, ReturnType<typeof observeOf>>();
  const peerObserve = observeOf("peer-team");
  peerObserves.set("peer-team", peerObserve);
  const summaryChanged = vi.fn();
  const activity = new Set<Parameters<RunStatusSources["activity"]["subscribe"]>[0]>();
  /** Each ask of a peer run's node, by the run's ID. */
  const peerSummary = vi.fn(async (peer: unknown) => (input.summary?.((peer as { link: { teamRunId: string } }).link.teamRunId) ?? null) as never);
  const sources: RunStatusSources = {
    summaryChanged,
    activity: { subscribe: (listener) => { activity.add(listener); return () => activity.delete(listener); } },
    followApplicationAgentRun: async (agentRunId, listener) => {
      if (!input.applicationRuns?.includes(agentRunId)) return null;
      applicationListeners.set(agentRunId, listener);
      return () => applicationListeners.delete(agentRunId);
    },
    peerNodeName: async (nodeId) => `${nodeId}-node`,
    peerSummary,
    agents: () => access as never,
    registrations: {
      resolve: (run: RootExecutionIdentity) => (live.has(run.rootRunId) ? ({} as never) : null),
      onRegistrationChanged: (run: RootExecutionIdentity, listener: (registered: boolean) => void) => {
        const set = registration.get(run.rootRunId) ?? new Set();
        set.add(listener);
        registration.set(run.rootRunId, set);
        return () => set.delete(listener);
      },
    },
    agentsOf: async (run) => (input.agents?.[run.rootRunId] ?? [run.rootRunId]).map((agentRunId) => ({ agentRunId, memoryDir: input.memoryDirs?.[agentRunId] ?? null })),
    peerRunOf: (id) => {
      if (!input.peer?.includes(id)) return null;
      if (!peerObserves.has(id)) peerObserves.set(id, observeOf(id));
      return { link: { kind: "agent_team", nodeId: id.startsWith("office-") ? "office" : "beta", teamRunId: id, members: [{ agentRunId: `${id}-lead` }] },
        observe: peerObserves.get(id)! } as never;
    },
  };
  const service = new RunStatusService(sources);
  const client = () => {
    const sent: RunStatusServerMessage[] = [];
    return { sent, connection: service.connect((message) => sent.push(message)) };
  };
  const register = (runId: string, registered: boolean) => { for (const listener of registration.get(runId) ?? []) listener(registered); };
  /** An agent run's event on this node, at its time (C-8). */
  const active = (agentRunId: string, occurredAt: number) => { for (const listener of activity) listener(agentRunId, occurredAt, AgentRunEventType.SEGMENT_CONTENT); };
  return { service, client, listeners, ended, live, register, observe, peerSummary, summaryChanged, active, applicationListeners, peer: { close: peerClose, observe: peerObserve, observer: () => peerObserver,
    observerOf: (id: string) => peerObservers.get(id)!, observeOf: (id: string) => peerObserves.get(id)! } };
};

describe("RunStatusService (SR-082, SR-083)", () => {
  it("autobyteus-80 UC-020: an installed application's agent run, which has no root here, shows its own statuses; before, it read offline", async () => {
    const before = harness();
    const old = before.client();
    await old.connection.subscribe([{ kind: "agent", runId: "app-run" }]);
    expect(old.sent[0]).toMatchObject({ payload: { runs: [{ runId: "app-run", ...ok("offline") }] } });
    expect(before.applicationListeners.size).toBe(0);

    const h = harness({ applicationRuns: ["app-run"] });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent", runId: "app-run" }]);
    h.applicationListeners.get("app-run")!({ status: "running", background_tasks_running: 1, last_turn_failed: false });
    expect(changes(sent).at(-1)).toEqual({ type: "RUN_STATUS_CHANGED", payload: { kind: "agent", runId: "app-run", agentRunId: "app-run", status: "running", backgroundTasksRunning: 1, lastTurnFailed: false } });
    expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind: "agent", runId: "app-run", ...ok("running", 1) } });
    // It stops: offline. The last holder leaves: the run is no longer followed.
    h.applicationListeners.get("app-run")!(null);
    expect(changes(sent).at(-1)).toMatchObject({ payload: { agentRunId: "app-run", status: "offline", backgroundTasksRunning: 0, lastTurnFailed: false } });
    connection.close();
    expect(h.applicationListeners.size).toBe(0);
  });

  it("autobyteus-687 C-5a: a run whose usage changed tells its subscribers, with no figures, and nobody else", async () => {
    const h = harness({ agents: { team: ["lead"] } });
    const [watching, other] = [h.client(), h.client()];
    await watching.connection.subscribe([{ kind: "agent_team", runId: "team" }]);
    await other.connection.subscribe([{ kind: "agent", runId: "copy" }]);
    h.service.usageChanged({ rootSubjectKind: "agent_team", rootRunId: "team" });
    expect(watching.sent.at(-1)).toEqual({ type: "RUN_USAGE_CHANGED", payload: { kind: "agent_team", runId: "team" } });
    expect(other.sent.map(({ type }) => type)).toEqual(["RUN_STATUS_SNAPSHOT"]);
  });

  it("a local run's own status, and offline when it is not running; one connection serves many runs", async () => {
    const h = harness({ agents: { team: ["lead", "mate"] }, live: { copy: { copy: "idle" } } });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent", runId: "copy" }, { kind: "agent_team", runId: "team" }]);
    expect(sent).toEqual([{ type: "RUN_STATUS_SNAPSHOT", payload: { runs: [
      { kind: "agent", runId: "copy", ...ok("idle"), agents: [{ agentRunId: "copy", status: "idle", backgroundTasksRunning: 0, lastTurnFailed: false }] },
      { kind: "agent_team", runId: "team", ...ok("offline"), agents: [{ agentRunId: "lead", status: "offline", backgroundTasksRunning: 0, lastTurnFailed: false }, { agentRunId: "mate", status: "offline", backgroundTasksRunning: 0, lastTurnFailed: false }] },
    ] } }]);
    h.listeners.get("copy")!("copy", frame("running"));
    expect(changes(sent).at(-1)).toEqual({ type: "RUN_STATUS_CHANGED", payload: { kind: "agent", runId: "copy", agentRunId: "copy", status: "running", backgroundTasksRunning: 0, lastTurnFailed: false } });
    expect(sent.at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind: "agent", runId: "copy", ...ok("running") } });
    // The team starts later: its own root is observed then; it stops: its agents read offline.
    h.live.set("team", { lead: "idle" });
    h.register("team", true);
    await flush();
    expect(changes(sent).at(-1)).toEqual({ type: "RUN_STATUS_CHANGED", payload: { kind: "agent_team", runId: "team", agentRunId: "lead", status: "idle", backgroundTasksRunning: 0, lastTurnFailed: false } });
    h.register("team", false);
    expect(changes(sent).at(-1)).toMatchObject({ type: "RUN_STATUS_CHANGED", payload: { agentRunId: "lead", status: "offline", backgroundTasksRunning: 0, lastTurnFailed: false } });
  });

  it("a run's end sets its agents offline; a status the run's delegator would show is never read (no delegator here at all)", async () => {
    const h = harness({ live: { copy: { copy: "running" } } });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent", runId: "copy" }]);
    h.ended.get("copy")!();
    expect(changes(sent).at(-1)).toMatchObject({ type: "RUN_STATUS_CHANGED", payload: { agentRunId: "copy", status: "offline", backgroundTasksRunning: 0, lastTurnFailed: false } });
  });

  it("a subscription is exact: a change before the synchronous step is in the snapshot, one after it follows it, none is lost or repeated", async () => {
    const h = harness({ live: { copy: { copy: "idle" } } });
    const first = h.client();
    await first.connection.subscribe([{ kind: "agent", runId: "copy" }]);
    const second = h.client();
    const subscribing = second.connection.subscribe([{ kind: "agent", runId: "copy" }]);
    h.listeners.get("copy")!("copy", frame("running")); // before the second connection's synchronous step
    await subscribing;
    h.listeners.get("copy")!("copy", frame("idle")); // after it
    expect(second.sent).toEqual([
      { type: "RUN_STATUS_SNAPSHOT", payload: { runs: [{ kind: "agent", runId: "copy", ...ok("running"), agents: [{ agentRunId: "copy", status: "running", backgroundTasksRunning: 0, lastTurnFailed: false }] }] } },
      { type: "RUN_STATUS_CHANGED", payload: { kind: "agent", runId: "copy", agentRunId: "copy", status: "idle", backgroundTasksRunning: 0, lastTurnFailed: false } },
      { type: "RUN_STATE_CHANGED", payload: { kind: "agent", runId: "copy", ...ok("idle") } },
    ]);
    // One root observation serves both.
    expect(h.observe).toHaveBeenCalledTimes(1);
  });

  it("a peer run's status from its handle; its observation is shared and released with the last subscriber", async () => {
    const h = harness({ peer: ["peer-team"] });
    const a = h.client(), b = h.client();
    await a.connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    await b.connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    expect(h.peer.observe).toHaveBeenCalledTimes(1);
    h.peer.observer()!.onFrame("peer-team-lead", frame("running"));
    h.peer.observer()!.onFrame("someone-else", frame("running")); // not one of the run's own agents: dropped
    expect(changes(b.sent).at(-1)).toEqual({ type: "RUN_STATUS_CHANGED", payload: { kind: "agent_team", runId: "peer-team", agentRunId: "peer-team-lead", status: "running", backgroundTasksRunning: 0, lastTurnFailed: false } });
    expect(a.sent.filter((message) => message.type === "RUN_STATUS_CHANGED")).toHaveLength(1);
    a.connection.close();
    expect(h.peer.close).not.toHaveBeenCalled();
    b.connection.unsubscribe([{ kind: "agent_team", runId: "peer-team" }]);
    expect(h.peer.close).toHaveBeenCalledTimes(1);
    expect(h.service.heldRuns).toBe(0);
  });

  it("CR-461-085: a peer run whose link ended reads offline and its node is asked once (AR-403); Retry observes it again, asks again, and its status follows", async () => {
    const h = harness({ peer: ["peer-team"] });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    expect(h.peerSummary).toHaveBeenCalledTimes(1);
    h.peer.observer()!.onFrame("peer-team-lead", frame("running"));
    h.peer.observer()!.onEnd();
    expect(changes(sent).at(-1)).toMatchObject({ type: "RUN_STATUS_CHANGED", payload: { agentRunId: "peer-team-lead", status: "offline", backgroundTasksRunning: 0, lastTurnFailed: false } });
    expect(h.peerSummary).toHaveBeenCalledTimes(2);
    // Never observed again from there (a node that keeps refusing would loop).
    await flush();
    expect(h.peer.observe).toHaveBeenCalledTimes(1);
    // A frame of the ended link changes nothing; Retry observes the run again and asks its node, and its status follows.
    h.service.retryPeers(["peer-team"]);
    expect(h.peer.observe).toHaveBeenCalledTimes(2);
    expect(h.peerSummary).toHaveBeenCalledTimes(3);
    h.peer.observer()!.onFrame("peer-team-lead", frame("idle"));
    expect(changes(sent).at(-1)).toMatchObject({ type: "RUN_STATUS_CHANGED", payload: { agentRunId: "peer-team-lead", status: "idle", backgroundTasksRunning: 0, lastTurnFailed: false } });
    // A live observation is not opened twice.
    h.service.retryPeers(["peer-team"]);
    expect(h.peer.observe).toHaveBeenCalledTimes(2);
    connection.close();
  });

  it("CR-461-094: a Retry whose node answers brings that node back: every ended observation on it is observed again (its other runs too); another node's waits", async () => {
    const h = harness({ peer: ["peer-team", "peer-other", "office-team"], summary: (runId) => ({ nodeId: runId.startsWith("office-") ? "office" : "beta",
      runId, reachable: true, title: null, statuses: [], launches: [] }) });
    const { connection } = h.client();
    await connection.subscribe([{ kind: "agent_team", runId: "peer-team" }, { kind: "agent_team", runId: "peer-other" }, { kind: "agent_team", runId: "office-team" }]);
    await flush();
    for (const id of ["peer-team", "peer-other", "office-team"]) h.peer.observerOf(id).onEnd();
    await flush();
    // An unasked end's answer does not bring the node back (no loop).
    expect([h.peer.observeOf("peer-team"), h.peer.observeOf("peer-other"), h.peer.observeOf("office-team")].map((observe) => observe.mock.calls.length)).toEqual([1, 1, 1]);
    // A view that shows only "peer-team" asks for its Retry: its node answers, and is back for "peer-other" as well.
    h.service.retryPeers(["peer-team"]);
    await flush();
    expect([h.peer.observeOf("peer-team"), h.peer.observeOf("peer-other"), h.peer.observeOf("office-team")].map((observe) => observe.mock.calls.length)).toEqual([2, 2, 1]);
    connection.close();
  });

  it("SR-090: a Retry for a node that stays down settles: its state is told again, unchanged; concurrent Retries make one call", async () => {
    const h = harness({ peer: ["peer-team"], summary: (runId) => ({ nodeId: "beta", runId, reachable: false, title: null, statuses: [], launches: [] }) });
    const first = h.client();
    const second = h.client();
    await first.connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    await second.connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    await flush();
    const told = (sent: readonly RunStatusServerMessage[]) => states(sent).length;
    const before = [told(first.sent), told(second.sent)];
    const asked = h.peerSummary.mock.calls.length;
    // Two clients ask at once: one call to the node; both are told its (unchanged) state once it answered.
    await Promise.all([first.connection.retry(["peer-team"]), second.connection.retry(["peer-team"])]);
    expect(h.peerSummary.mock.calls.length).toBe(asked + 1);
    expect([told(first.sent), told(second.sent)]).toEqual([before[0]! + 1, before[1]! + 1]);
    expect(states(first.sent).at(-1)).toMatchObject({ payload: { runId: "peer-team", answer: "unreachable", node: "beta-node" } });
    // The next Retry is a new call.
    await first.connection.retry(["peer-team"]);
    expect(h.peerSummary.mock.calls.length).toBe(asked + 2);
    first.connection.close();
    second.connection.close();
  });

  it("SR-090: a Retry for a node that comes back settles with its answer; it opens the ended observation again", async () => {
    let reachable = false;
    const h = harness({ peer: ["peer-team"], summary: (runId) => ({ nodeId: "beta", runId, reachable, title: "Studio", statuses: [], launches: [] }) });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    h.peer.observer()!.onEnd();
    await flush();
    reachable = true;
    await connection.retry(["peer-team"]);
    expect(h.peer.observe).toHaveBeenCalledTimes(2);
    expect(states(sent).at(-1)).toMatchObject({ payload: { answer: "ok", node: null } });
    connection.close();
  });

  it("SR-090: a client retries only the peer runs it holds; a run it does not hold is not asked", async () => {
    const h = harness({ peer: ["peer-team"], summary: (runId) => ({ nodeId: "beta", runId, reachable: false, title: null, statuses: [], launches: [] }) });
    const holder = h.client();
    const other = h.client();
    await holder.connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    await flush();
    const asked = h.peerSummary.mock.calls.length;
    await other.connection.retry(["peer-team"]);
    expect(h.peerSummary.mock.calls.length).toBe(asked);
    holder.connection.close();
  });

  it("CR-461-107: a client that newly shows a peer run whose observation ended asks its node again once; a live observation is not asked", async () => {
    let reachable = true;
    const h = harness({ peer: ["peer-team"], summary: (runId) => ({ nodeId: "beta", runId, reachable, title: "Studio", statuses: [], launches: [] }) });
    const first = h.client();
    await first.connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    await flush();
    // A second client while the observation is open: nothing is asked.
    const asked = h.peerSummary.mock.calls.length;
    const live = h.client();
    await live.connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    expect(h.peerSummary.mock.calls.length).toBe(asked);
    // Its run stopped on its node: the observation ended, answered reachable (never observed again from there).
    h.peer.observer()!.onEnd();
    await flush();
    expect(h.peer.observe).toHaveBeenCalledTimes(1);
    // Its node went away since. A client that now shows the run (a reload) asks once, and learns it.
    reachable = false;
    const before = h.peerSummary.mock.calls.length;
    const reloaded = h.client();
    await reloaded.connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    await flush(); await flush();
    expect(h.peerSummary.mock.calls.length).toBe(before + 1);
    expect(h.peer.observe).toHaveBeenCalledTimes(1);
    expect(states(reloaded.sent).at(-1)).toMatchObject({ payload: { answer: "unreachable", node: "beta-node" } });
    for (const client of [first, live, reloaded]) client.connection.close();
  });

  it("RUN_TREE_CHANGED reaches the run's subscribers only", async () => {
    const h = harness({ agents: { org: ["planner"] } });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent_org", runId: "org" }]);
    expect(sent).toEqual([{ type: "RUN_STATUS_SNAPSHOT", payload: { runs: [{ kind: "agent_org", runId: "org", ...ok("offline"), agents: [{ agentRunId: "planner", status: "offline", backgroundTasksRunning: 0, lastTurnFailed: false }] }] } }]);
    h.service.treeChanged({ rootSubjectKind: "agent_org", rootRunId: "org" } as RootExecutionIdentity);
    h.service.treeChanged({ rootSubjectKind: "agent", rootRunId: "other" } as RootExecutionIdentity);
    expect(sent.slice(1)).toEqual([{ type: "RUN_TREE_CHANGED", payload: { kind: "agent_org", runId: "org" } }]);
    connection.close();
    h.service.treeChanged({ rootSubjectKind: "agent_org", rootRunId: "org" } as RootExecutionIdentity);
    expect(sent).toHaveLength(2);
  });

  describe("an offline agent's open failure (autobyteus-83)", () => {
    const failureIn = (dir: string) => new RunTraceFixture("run-status-failure-traces-", dir).user("turn-1").failure("turn-1");
    let dirs: string[] = [];
    const runDir = () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "run-status-failure-")); dirs.push(dir); return dir; };
    afterEach(() => { for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true }); dirs = []; });

    it("a stopped run reads offline with its failure open from its folder; its Team state carries it; liveness is untouched", async () => {
      const failed = runDir();
      failureIn(failed);
      const h = harness({ agents: { team: ["lead", "mate"] }, memoryDirs: { lead: failed, mate: runDir() } });
      const { sent, connection } = h.client();
      await connection.subscribe([{ kind: "agent_team", runId: "team" }]);
      expect(sent[0]).toMatchObject({ payload: { runs: [{ runId: "team", ...ok("offline", 0, null, true),
        agents: [{ agentRunId: "lead", status: "offline", lastTurnFailed: true }, { agentRunId: "mate", status: "offline", lastTurnFailed: false }] }] } });
    });

    it("a member that stops with its failure open tells it again; a live agent's error is in its status, never the state's flag", async () => {
      const failed = runDir();
      failureIn(failed);
      const h = harness({ agents: { team: ["lead", "mate"] }, live: { team: { lead: "idle", mate: "idle" } }, memoryDirs: { lead: failed, mate: runDir() } });
      const { sent, connection } = h.client();
      await connection.subscribe([{ kind: "agent_team", runId: "team" }]);
      expect(sent[0]).toMatchObject({ payload: { runs: [{ runId: "team", ...ok("idle") }] } });

      // The member's own live frame: error with the flag repeated. The run's state has no offline failed agent.
      h.listeners.get("team")!("lead", frame("error", 0, true));
      expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind: "agent_team", runId: "team", ...ok("error") } });

      // The root stops: every agent reads offline again, and the failed one's folder says its failure is open.
      h.register("team", false);
      expect(changes(sent).at(-1)).toMatchObject({ payload: { agentRunId: "mate", status: "offline", lastTurnFailed: false } });
      expect(changes(sent).filter((message) => (message.payload as { agentRunId: string }).agentRunId === "lead").at(-1))
        .toMatchObject({ payload: { status: "offline", lastTurnFailed: true } });
      expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind: "agent_team", runId: "team", ...ok("offline", 0, null, true) } });
    });

    it("a change of only the flag is told: an offline agent's failure cleared by its root's own frame", async () => {
      const failed = runDir();
      failureIn(failed);
      const h = harness({ agents: { team: ["lead"] }, memoryDirs: { lead: failed } });
      const { sent, connection } = h.client();
      await connection.subscribe([{ kind: "agent_team", runId: "team" }]);
      expect(sent[0]).toMatchObject({ payload: { runs: [{ runId: "team", ...ok("offline", 0, null, true) }] } });
      h.live.set("team", {});
      h.register("team", true);
      await new Promise((resolve) => setTimeout(resolve, 0));
      h.listeners.get("team")!("lead", frame("offline", 0, false));
      expect(changes(sent).at(-1)).toMatchObject({ payload: { agentRunId: "lead", status: "offline", lastTurnFailed: false } });
      // The Team is live, so its own status is idle, never offline (autobyteus-729 DEC-004); the flag change is told.
      expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind: "agent_team", runId: "team", ...ok("idle", 0, null, false) } });
    });
  });

  it("SR-086 G-A4: a team's and an org's own status is computed by their root's node from their own agents by the one team rule, never by a client", async () => {
    const h = harness({ agents: { team: ["lead", "mate"], org: ["planner", "writer"] }, live: { team: { lead: "idle" }, org: { planner: "idle" } } });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent_team", runId: "team" }, { kind: "agent_org", runId: "org" }]);
    expect(sent[0]).toMatchObject({ payload: { runs: [{ runId: "team", ...ok("idle") }, { runId: "org", ...ok("idle") }] } });
    h.listeners.get("team")!("mate", frame("running"));
    h.listeners.get("org")!("writer", frame("error"));
    expect(states(sent)).toEqual([
      { type: "RUN_STATE_CHANGED", payload: { kind: "agent_team", runId: "team", ...ok("running") } },
      { type: "RUN_STATE_CHANGED", payload: { kind: "agent_org", runId: "org", ...ok("error") } },
    ]);
    // A member's change that keeps the team's status tells no state change.
    h.listeners.get("team")!("lead", frame("running"));
    expect(states(sent)).toHaveLength(2);
  });

  it("autobyteus-448: each agent's background task count is answered and followed; a Team's run state sums its own agents' counts", async () => {
    const h = harness({ agents: { team: ["lead", "mate"] }, live: { team: { lead: "idle", mate: "idle" } } });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent_team", runId: "team" }]);
    h.listeners.get("team")!("mate", frame("idle", 2)); // a member idle with two background tasks: only the count changes
    expect(changes(sent).at(-1)).toEqual({ type: "RUN_STATUS_CHANGED",
      payload: { kind: "agent_team", runId: "team", agentRunId: "mate", status: "idle", backgroundTasksRunning: 2, lastTurnFailed: false } });
    expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind: "agent_team", runId: "team", ...ok("idle", 2) } });
    h.listeners.get("team")!("lead", frame("running", 1));
    expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind: "agent_team", runId: "team", ...ok("running", 3) } });
    // A repeated answer tells nothing; the run's end makes every agent offline with 0.
    const told = sent.length;
    h.listeners.get("team")!("lead", frame("running", 1));
    expect(sent).toHaveLength(told);
    h.register("team", false);
    expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind: "agent_team", runId: "team", ...ok("offline", 0) } });
  });

  it("SR-086 G-A2: a run the node does not know is answered not_found, with no status; it is answered when its root registers", async () => {
    const h = harness({ agents: { gone: [] } });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent", runId: "gone" }]);
    expect(sent).toEqual([{ type: "RUN_STATUS_SNAPSHOT", payload: { runs: [{ kind: "agent", runId: "gone", answer: "not_found", node: null, status: null, backgroundTasksRunning: 0, lastTurnFailed: false, lastActivityAt: null, agents: [] }] } }]);
    h.live.set("gone", { gone: "idle" });
    h.register("gone", true);
    await flush();
    expect(states(sent)[0]).toMatchObject({ payload: { answer: "ok" } });
  });

  it("SR-086 G-A3, G-B2: a peer run's node's answer is kept with its status: unreachable with the node's name; a changed answer tells its trees", async () => {
    let reachable = false;
    const h = harness({ peer: ["peer-team"], summary: (runId) => ({ nodeId: "beta", runId, reachable, title: "Studio", statuses: [], launches: [] }) });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    await flush();
    await flush();
    // Its node's answer comes before or after the snapshot: the latest state the subscriber was told is unreachable.
    const latest = states(sent).at(-1)?.payload ?? (sent[0] as Extract<RunStatusServerMessage, { type: "RUN_STATUS_SNAPSHOT" }>).payload.runs[0];
    expect(latest).toMatchObject({ kind: "agent_team", runId: "peer-team", answer: "unreachable", node: "beta-node", status: null });
    expect(h.service.peerSummaryOf("peer-team")).toMatchObject({ title: "Studio", reachable: false });
    expect(h.summaryChanged).toHaveBeenCalledWith({ rootSubjectKind: "agent_team", rootRunId: "peer-team" });
    // Retry brings the node back: answered, and its trees are told; the same answer again tells nothing.
    reachable = true;
    h.service.retryPeers(["peer-team"]);
    await flush();
    expect(states(sent).at(-1)).toMatchObject({ payload: { answer: "ok", node: null, status: "offline" } });
    expect(h.service.peerSummaryOf("peer-team")).toMatchObject({ reachable: true });
    expect(h.summaryChanged).toHaveBeenCalledTimes(2);
    h.service.retryPeers(["peer-team"]);
    await flush();
    expect(h.summaryChanged).toHaveBeenCalledTimes(2);
    // Released with its last subscriber: its answer is not kept.
    connection.close();
    expect(h.service.peerSummaryOf("peer-team")).toBeNull();
  });

  it("autobyteus-688 C-8: a run's last activity is its own agents' latest event, told once a minute and never back in time", async () => {
    const h = harness({ agents: { team: ["lead", "mate"] }, live: { team: { lead: "running" } } });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent_team", runId: "team" }]);
    expect(sent[0]).toMatchObject({ payload: { runs: [{ runId: "team", lastActivityAt: null }] } });
    const at = (iso: string) => Date.parse(iso);
    h.active("mate", at("2026-12-01T10:15:03.000Z"));
    expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind: "agent_team", runId: "team",
      ...ok("running", 0, "2026-12-01T10:15:03.000Z") } });
    // The same minute, an earlier minute, and another run's agent tell nothing.
    const told = sent.length;
    h.active("lead", at("2026-12-01T10:15:59.000Z"));
    h.active("lead", at("2026-12-01T10:14:00.000Z"));
    h.active("someone-else", at("2026-12-01T10:20:00.000Z"));
    expect(sent).toHaveLength(told);
    h.active("lead", at("2026-12-01T10:16:00.500Z"));
    expect(states(sent).at(-1)).toMatchObject({ payload: { lastActivityAt: "2026-12-01T10:16:00.500Z" } });
    // A client that subscribes later is answered the time in its snapshot.
    const later = h.client();
    await later.connection.subscribe([{ kind: "agent_team", runId: "team" }]);
    expect(later.sent[0]).toMatchObject({ payload: { runs: [{ runId: "team", lastActivityAt: "2026-12-01T10:16:00.500Z" }] } });
  });
});

/**
 * autobyteus-729 DEC-004 (REQ-005, AC-007): while a Team or Org run is live on this node, its own status is never offline:
 * with no agent ranking higher it is idle. A stopped run is offline as before; an agent run and a peer Team are unchanged.
 */
describe("RunStatusService: a live Team's or Org's own status (autobyteus-729)", () => {
  it.each(["agent_team", "agent_org"] as const)("a live %s whose agents are all offline answers idle, also before its first message", async (kind) => {
    const h = harness({ agents: { run: ["a", "b", "c"] }, live: { run: {} } });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind, runId: "run" }]);
    expect(sent[0]).toMatchObject({ payload: { runs: [{ kind, runId: "run", ...ok("idle"),
      agents: ["a", "b", "c"].map((agentRunId) => ({ agentRunId, status: "offline", backgroundTasksRunning: 0 })) }] } });
    connection.close();
  });

  it.each(["agent_team", "agent_org"] as const)("%s: the only working agent going offline in a live run tells idle; the run's end tells offline; a restore tells idle", async (kind) => {
    const h = harness({ agents: { run: ["a", "b", "c"] }, live: { run: { a: "running" } } });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind, runId: "run" }]);
    expect(sent[0]).toMatchObject({ payload: { runs: [{ runId: "run", ...ok("running") }] } });
    h.listeners.get("run")!("a", frame("offline"));
    expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind, runId: "run", ...ok("idle") } });
    // Stopped: every agent was already offline, so no agent changes; the run's own state still says it stopped.
    const [statusesBefore, statesBefore] = [changes(sent).length, states(sent).length];
    h.register("run", false);
    expect(changes(sent)).toHaveLength(statusesBefore);
    expect(states(sent)).toHaveLength(statesBefore + 1);
    expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind, runId: "run", ...ok("offline") } });
    // Restored by a message: live again before any agent starts.
    h.live.set("run", {});
    h.register("run", true);
    await flush();
    expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind, runId: "run", ...ok("idle") } });
    connection.close();
  });

  it("a stopped Team reads offline; it reads idle once its root registers", async () => {
    const h = harness({ agents: { team: ["lead", "mate"] } });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent_team", runId: "team" }]);
    expect(sent[0]).toMatchObject({ payload: { runs: [{ runId: "team", ...ok("offline") }] } });
    h.live.set("team", {});
    h.register("team", true);
    await flush();
    expect(states(sent)).toEqual([{ type: "RUN_STATE_CHANGED", payload: { kind: "agent_team", runId: "team", ...ok("idle") } }]);
    connection.close();
  });

  it("an agent run's own status is its agent's: a live agent run whose agent is offline reads offline (unchanged)", async () => {
    const h = harness({ live: { solo: {} } });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent", runId: "solo" }]);
    expect(sent[0]).toMatchObject({ payload: { runs: [{ runId: "solo", ...ok("offline") }] } });
    h.listeners.get("solo")!("solo", frame("running"));
    h.listeners.get("solo")!("solo", frame("offline"));
    expect(states(sent).at(-1)).toEqual({ type: "RUN_STATE_CHANGED", payload: { kind: "agent", runId: "solo", ...ok("offline") } });
    connection.close();
  });

  it("a peer Team has no liveness signal here: all offline reads offline (unchanged, FU-729-01)", async () => {
    const h = harness({ peer: ["peer-team"], summary: (runId) => ({ nodeId: "beta", runId, reachable: true, title: null, statuses: [], launches: [] }) });
    const { sent, connection } = h.client();
    await connection.subscribe([{ kind: "agent_team", runId: "peer-team" }]);
    await flush();
    h.peer.observer()!.onFrame("peer-team-lead", frame("running"));
    h.peer.observer()!.onFrame("peer-team-lead", frame("offline"));
    expect(states(sent).at(-1)).toMatchObject({ payload: { runId: "peer-team", ...ok("offline") } });
    connection.close();
  });
});
