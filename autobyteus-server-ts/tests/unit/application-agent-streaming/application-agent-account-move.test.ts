import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentRun } from "../../../src/agent-execution/domain/agent-run.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import { AgentRunService } from "../../../src/agent-execution/services/agent-run-service.js";
import { ApplicationAgentStreamRuntimeSource } from "../../../src/application-agent-streaming/services/application-agent-stream-runtime-source.js";
import { ApplicationAgentStreamSubscription } from "../../../src/application-agent-streaming/services/application-agent-stream-subscription.js";
import { ApplicationAgentEventMapper } from "../../../src/application-agent-streaming/services/application-agent-stream-event-mapper.js";
import { NO_ELIGIBLE_STANDALONE_RUNS } from "../../helpers/explicit-host-collaborators.js";
import { NO_ROUTED_RUNS } from "../../helpers/run-routing-fakes.js";

const runId = "app-run";
const newRun = () => {
  const events = new Set<(event: AgentRunEvent) => void>();
  const emit = (eventType: AgentRunEventType, payload: Record<string, unknown>) => {
    for (const listener of events) listener({ runId, eventType, payload, statusHint: null });
  };
  return {
    runId, events, emit, isActive: vi.fn(() => true), getStatusSnapshot: () => ({ status: "idle" }),
    subscribeToEvents(listener: (event: AgentRunEvent) => void) {
      events.add(listener);
      return () => events.delete(listener);
    },
    turn(turnId: string) {
      emit(AgentRunEventType.AGENT_STATUS, { status: "running" });
      emit(AgentRunEventType.TURN_STARTED, { turnId, origin: "input" });
      emit(AgentRunEventType.TURN_COMPLETED, { turnId });
      emit(AgentRunEventType.AGENT_STATUS, { status: "idle" });
    },
  };
};

// Hold the lane between the quiet end and publication. Neither the binding nor its stream is reopened.
const setup = () => {
  const first = newRun();
  let active: typeof first | null = first;
  const followers = new Set<(run: AgentRun) => void>();
  const manager = {
    getActiveRun: () => active as unknown as AgentRun | null,
    followRun(id: string, follower: (run: AgentRun) => void) {
      expect(id).toBe(runId);
      followers.add(follower);
      if (active) follower(active as unknown as AgentRun);
      return () => followers.delete(follower);
    },
  };
  let settle: () => void;
  let lane = Promise.resolve();
  const whenSettled = vi.fn(() => lane);
  const beginMove = () => {
    active!.isActive.mockReturnValue(false);
    active = null;
    lane = new Promise<void>(resolve => { settle = resolve; });
  };
  const publish = () => {
    active = newRun();
    for (const follower of followers) follower(active as unknown as AgentRun);
    settle();
    return active;
  };
  const agentRuns = new AgentRunService("/unused", {
    ...NO_ROUTED_RUNS, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS, agentRunManager: manager as never,
    metadataService: {} as never, historyCatalogService: {} as never, workspaceManager: {} as never,
    provisioningService: {} as never, lifecycleService: { whenSettled } as never,
  });
  const runtimeSource = new ApplicationAgentStreamRuntimeSource({
    agentRunManager: manager, agentRuns, teamRunManager: { getActiveTeamRun: () => null },
  });
  const address = { bindingId: "binding", memberAddress: null };
  const runtime = { subject: "AGENT_RUN", agentRunId: runId, producer: { agentRunId: runId, displayName: "Agent" } };
  const events: unknown[] = [];
  const release = vi.fn();
  const subscription = new ApplicationAgentStreamSubscription({
    applicationId: "app", address, runtimeSource, mapper: new ApplicationAgentEventMapper(),
    orchestration: { openAgentEventStreamLease: async () => ({ descriptor: { address, runtime }, release }) } as never,
    emitter: {
      emitEvent: async value => { events.push(value); },
      emitClosed: vi.fn(), emitError: vi.fn(),
    },
    onPreReadyTerminal: vi.fn(), onPreReadyFailure: vi.fn(), onFinalized: vi.fn(),
  });
  const phases: string[] = [];
  const observe = () => agentRuns.observeAgentRunLifecycle(runId, e => phases.push(e.phase));
  return { first, followers, beginMove, publish, fail: () => settle(), whenSettled, phases, observe, subscription, events, release };
};

afterEach(() => { vi.useRealTimers(); });

describe("an application binding across replacement of the run", () => {
  it("keeps its one attachment, status transitions and FIFO across Switch, back and re-sign-in", async () => {
    vi.useFakeTimers();
    const h = setup();
    const off = await h.observe();
    await h.subscription.establishPaused();
    expect(h.subscription.beginReadyCommit()).toBe(true);
    expect(h.subscription.enableDrain()).toBe(true);
    let live = h.first;
    live.turn("first");
    for (const turn of ["switch", "back", "again"]) {
      h.beginMove();
      const previous = live;
      live = h.publish();
      live.turn(turn); // the turn triggering the move, immediately on publication
      expect(previous.events.size).toBe(0);
    }
    await vi.advanceTimersByTimeAsync(2100);
    expect(h.phases).toEqual(["ATTACHED", ...Array(4).fill(["WORKING", "WAITING", "AGENT_AT_REST"]).flat()]);
    expect(h.events).toHaveLength(8);
    h.events.forEach((value, i) => expect(value).toMatchObject({
      sequence: i + 1, event: { type: i % 2 ? "TURN_COMPLETED" : "TURN_STARTED" },
    }));
    live.isActive.mockReturnValue(false);
    await vi.advanceTimersByTimeAsync(2100);
    expect(h.phases.slice(13)).toEqual(["TERMINATED"]);
    off?.();
    await h.subscription.unsubscribe();
    expect(live.events.size).toBe(0);
    expect(h.followers.size).toBe(0);
    expect(h.release).toHaveBeenCalledOnce();
  });

  it("reports on after FAILED: the replacement that continues is attached again, as the open stream follows it", async () => {
    vi.useFakeTimers();
    const h = setup();
    const off = await h.observe();
    await h.subscription.establishPaused();
    expect(h.subscription.beginReadyCommit()).toBe(true);
    expect(h.subscription.enableDrain()).toBe(true);
    h.beginMove();
    const live = h.publish();
    live.emit(AgentRunEventType.AGENT_STATUS, { status: "error", message: "failed" });
    h.beginMove();
    h.publish().turn("continue");
    await vi.advanceTimersByTimeAsync(2100);
    expect(live.events.size).toBe(0);
    expect(h.phases).toEqual(["ATTACHED", "FAILED", "ATTACHED", "WORKING", "WAITING", "AGENT_AT_REST"]);
    expect(h.events).toMatchObject([
      { sequence: 1, event: { type: "TURN_STARTED" } },
      { sequence: 2, event: { type: "TURN_COMPLETED" } },
    ]);
    off?.();
    await h.subscription.unsubscribe();
    expect(h.followers.size).toBe(0);
  });

  it.each(["restored", "failed", "unsubscribed"])("waits through a slow activation: %s", async outcome => {
    vi.useFakeTimers();
    const h = setup();
    const off = await h.observe();
    h.beginMove();
    await vi.advanceTimersByTimeAsync(4100);
    expect(h.phases).toEqual(["ATTACHED"]);
    expect(h.whenSettled).toHaveBeenCalledOnce();
    if (outcome === "unsubscribed") off?.();
    if (outcome === "restored") h.publish().turn("next");
    else h.fail();
    await vi.advanceTimersByTimeAsync(2100);
    const after = outcome === "restored" ? ["WORKING", "WAITING", "AGENT_AT_REST"] : outcome === "failed" ? ["TERMINATED"] : [];
    expect(h.phases).toEqual(["ATTACHED", ...after]);
    off?.();
    expect(h.followers.size).toBe(0);
  });

  it.each(["published", "cancelled", "failed"])("opens a subscription during a move: %s", async outcome => {
    const h = setup();
    h.beginMove();
    const opening = h.subscription.establishPaused();
    await Promise.resolve();
    expect(h.whenSettled).toHaveBeenCalledWith(runId);
    if (outcome === "cancelled") h.subscription.cancelPreReady();
    if (outcome === "failed") h.fail();
    else h.publish();
    if (outcome === "published") {
      await opening;
      expect(h.followers.size).toBe(1);
      h.subscription.cancelPreReady();
    } else {
      await expect(opening).rejects.toMatchObject({ code: outcome === "failed" ? "RUNTIME_NOT_ACTIVE" : "SUBSCRIPTION_ABORTED" });
    }
    expect(h.followers.size).toBe(0);
    expect(h.release).toHaveBeenCalledOnce();
  });
});
