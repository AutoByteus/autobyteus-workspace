import { describe, expect, it, vi } from "vitest";
import type { ApplicationAgentTargetAddress } from "@autobyteus/application-sdk-contracts";
import { AgentRunEventType, type AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import { ApplicationAgentStreamSubscription } from "../../../src/application-agent-streaming/services/application-agent-stream-subscription.js";
import { ApplicationAgentEventMapper } from "../../../src/application-agent-streaming/services/application-agent-stream-event-mapper.js";
import { APPLICATION_AGENT_EVENT_QUEUE_LIMIT } from "../../../src/application-communication-limits.js";

const address = { bindingId: "binding-1", memberAddress: null };
const producer = { agentRunId: "run-1", displayName: "Root" };
const event = (eventType: AgentRunEventType, payload: Record<string, unknown>): AgentRunEvent => ({ eventType, payload, runId: "run-1", statusHint: null });
const flush = async () => { await new Promise((resolve) => setTimeout(resolve, 0)); };

const setup = (addresses: {
  input?: ApplicationAgentTargetAddress;
  descriptor?: ApplicationAgentTargetAddress;
  runtime?: Record<string, unknown>;
} = {}) => {
  const inputAddress = addresses.input ?? address;
  const descriptorAddress = addresses.descriptor ?? inputAddress;
  let sourceListener!: (source: never) => void;
  let terminal!: () => void;
  const released = vi.fn();
  const sourceReleased = vi.fn();
  const preReadyFailure = vi.fn();
  const emitted: Array<{ kind: string; value: unknown }> = [];
  const subscription = new ApplicationAgentStreamSubscription({
    applicationId: "app-1",
    address: inputAddress,
    orchestration: {
      openAgentEventStreamLease: vi.fn(async (_app, _address, onTerminal) => {
        terminal = onTerminal;
        return {
          descriptor: {
            applicationId: "app-1", address: descriptorAddress, binding: {},
            runtime: addresses.runtime ?? { subject: "AGENT_RUN", agentRunId: "run-1", producer },
          },
          release: released,
        };
      }),
    } as never,
    runtimeSource: {
      whenSettled: vi.fn(async () => undefined),
      attach: vi.fn((_descriptor, listener) => { sourceListener = listener; return sourceReleased; }),
    } as never,
    mapper: new ApplicationAgentEventMapper(),
    emitter: {
      emitEvent: async (value) => { emitted.push({ kind: "event", value }); },
      emitError: async (value) => { emitted.push({ kind: "error", value }); },
      emitClosed: async (value) => { emitted.push({ kind: "closed", value }); },
    },
    onPreReadyTerminal: vi.fn(),
    onPreReadyFailure: preReadyFailure,
    onFinalized: vi.fn(),
  });
  return { subscription, emit: (source: unknown) => sourceListener(source as never), terminal: () => terminal(), emitted, released, sourceReleased, preReadyFailure };
};

describe("ApplicationAgentStreamSubscription", () => {
  it("uses descriptor-owned address evidence after authorization even if the caller address changes", async () => {
    const callerAddress = { bindingId: " binding-1 ", memberAddress: null };
    const descriptorAddress = Object.freeze({ bindingId: "binding-1", memberAddress: null });
    const harness = setup({ input: callerAddress, descriptor: descriptorAddress });

    await harness.subscription.establishPaused();
    callerAddress.bindingId = "mutated-after-authorization";
    harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.TURN_STARTED, { turnId: "turn-1", origin: "input" }) });
    expect(harness.subscription.beginReadyCommit()).toBe(true);
    expect(harness.subscription.enableDrain()).toBe(true);
    await flush();

    expect(harness.emitted[0]?.value).toMatchObject({ address: descriptorAddress });
    expect(harness.emitted[0]?.value).not.toMatchObject({ address: callerAddress });
  });

  it("retains accepted events while paused, drops excluded events without sequence, then drains FIFO", async () => {
    const harness = setup();
    await harness.subscription.establishPaused();
    harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.ARTIFACT_PERSISTED, {}) });
    harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.TURN_STARTED, { turnId: "turn-1", providerSecret: "drop", origin: "input" }) });
    expect(harness.emitted).toEqual([]);
    expect(harness.subscription.beginReadyCommit()).toBe(true);
    expect(harness.subscription.enableDrain()).toBe(true);
    await flush();
    expect(harness.emitted).toHaveLength(1);
    expect(harness.emitted[0]?.kind).toBe("event");
    expect(harness.emitted[0]?.value).toMatchObject({ sequence: 1, applicationId: "app-1", producer, event: { type: "TURN_STARTED" } });
    expect(JSON.stringify(harness.emitted[0]?.value)).not.toContain("providerSecret");
  });

  it("lets terminal-before-ready discard the paused FIFO and release source only once", async () => {
    const harness = setup();
    await harness.subscription.establishPaused();
    harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.TURN_STARTED, { turnId: "turn-1", origin: "input" }) });
    harness.terminal();
    expect(harness.subscription.enableDrain()).toBe(false);
    harness.subscription.cancelPreReady();
    await flush();
    expect(harness.emitted).toEqual([]);
    expect(harness.sourceReleased).toHaveBeenCalledOnce();
    expect(harness.released).toHaveBeenCalledOnce();
  });

  it("isolates mapping failures as a safe error followed by STREAM_FAILED", async () => {
    const harness = setup();
    await harness.subscription.establishPaused();
    expect(harness.subscription.beginReadyCommit()).toBe(true);
    expect(harness.subscription.enableDrain()).toBe(true);
    harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.SEGMENT_CONTENT, { segment_type: "text" }) });
    await flush();
    expect(harness.emitted).toEqual([
      { kind: "error", value: { code: "EVENT_MAPPING_FAILED", message: "The application agent event could not be projected safely.", recoverable: false } },
      { kind: "closed", value: { reason: "STREAM_FAILED" } },
    ]);
  });

  const active = async (harness: ReturnType<typeof setup>) => {
    await harness.subscription.establishPaused();
    expect(harness.subscription.beginReadyCommit()).toBe(true);
    expect(harness.subscription.enableDrain()).toBe(true);
  };
  const types = (emitted: ReturnType<typeof setup>["emitted"]) =>
    emitted.map((entry) => (entry.value as { event?: { type: string } }).event?.type ?? entry.kind);

  it("tells a changed conversation as a turn end of the target, past the one-end-per-turn rule (autobyteus-98)", async () => {
    const harness = setup();
    await active(harness);
    harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.TURN_STARTED, { turnId: "turn-1", origin: "input" }) });
    harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.TURN_COMPLETED, { turnId: "turn-1" }) });
    harness.subscription.conversationChanged();
    harness.subscription.conversationChanged();
    await flush();
    expect(types(harness.emitted)).toEqual(["TURN_STARTED", "TURN_COMPLETED", "TURN_COMPLETED", "TURN_COMPLETED"]);
    expect(harness.emitted.at(-1)?.value).toMatchObject({ sequence: 4, producer, address, event: { type: "TURN_COMPLETED" } });
  });

  it("says nothing while a turn is open on the stream; an error is its end (autobyteus-98)", async () => {
    const harness = setup();
    await active(harness);
    harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.TURN_STARTED, { turnId: "turn-1", origin: "input" }) });
    harness.subscription.conversationChanged();
    await flush();
    expect(types(harness.emitted)).toEqual(["TURN_STARTED"]);

    harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.TURN_FAILED, { turn_id: "turn-1", code: "RATE_LIMITED", message: "no", error_kind: null, runtime_kind: "autobyteus", llm_model_identifier: "m" }) });
    harness.subscription.conversationChanged();
    await flush();
    expect(types(harness.emitted)).toEqual(["TURN_STARTED", "ERROR", "TURN_COMPLETED"]);
  });

  it("names a team's target member, and waits for its open turn only (autobyteus-98)", async () => {
    const lead = { agentRunId: "run-lead", displayName: "lead" };
    const writer = { agentRunId: "run-writer", displayName: "writer" };
    const harness = setup({
      input: { bindingId: "binding-1", memberAddress: "/writer" },
      runtime: { subject: "TEAM_RUN", teamRunId: "team-1", targetAgentRunId: "run-writer" },
    });
    await active(harness);
    harness.emit({ source: "AGENT", producer: lead, event: event(AgentRunEventType.TURN_STARTED, { turnId: "turn-1", origin: "input" }) });
    harness.subscription.conversationChanged();
    await flush();
    expect(harness.emitted.at(-1)?.value).toMatchObject({ producer: writer, event: { type: "TURN_COMPLETED" } });
    expect(harness.emitted).toHaveLength(2);
  });

  it("says nothing on a stream that is not live (autobyteus-98)", async () => {
    const harness = setup();
    harness.subscription.conversationChanged();
    await active(harness);
    harness.terminal();
    harness.subscription.conversationChanged();
    await flush();
    expect(types(harness.emitted)).toEqual(["closed"]);
  });

  it("retains assigned sequence values when terminal follows the READY commit start", async () => {
    const harness = setup();
    await harness.subscription.establishPaused();
    harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.TURN_STARTED, { turnId: "turn-1", origin: "input" }) });
    expect(harness.subscription.beginReadyCommit()).toBe(true);
    harness.terminal();
    expect(harness.subscription.enableDrain()).toBe(true);
    await flush();
    expect(harness.emitted.map((entry) => entry.kind)).toEqual(["event", "closed"]);
    expect(harness.emitted[0]?.value).toMatchObject({ sequence: 1, event: { type: "TURN_STARTED" } });
    expect(harness.emitted[1]?.value).toEqual({ reason: "BINDING_ENDED" });
  });

  it("accepts exactly the configured event queue limit with contiguous sequence", async () => {
    const harness = setup();
    await harness.subscription.establishPaused();
    for (let index = 0; index < APPLICATION_AGENT_EVENT_QUEUE_LIMIT; index += 1) {
      harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.TURN_STARTED, { turnId: `turn-${index}`, origin: "input" }) });
    }
    expect(harness.preReadyFailure).not.toHaveBeenCalled();
    expect(harness.subscription.beginReadyCommit()).toBe(true);
    expect(harness.subscription.enableDrain()).toBe(true);
    await flush();
    expect(harness.emitted).toHaveLength(APPLICATION_AGENT_EVENT_QUEUE_LIMIT);
    expect((harness.emitted.at(-1)?.value as { sequence: number }).sequence).toBe(APPLICATION_AGENT_EVENT_QUEUE_LIMIT);
  });

  it("fails only the consumer when one event exceeds the configured queue limit", async () => {
    const harness = setup();
    await harness.subscription.establishPaused();
    for (let index = 0; index <= APPLICATION_AGENT_EVENT_QUEUE_LIMIT; index += 1) {
      harness.emit({ source: "AGENT", producer, event: event(AgentRunEventType.TURN_STARTED, { turnId: `turn-${index}`, origin: "input" }) });
    }
    expect(harness.preReadyFailure).toHaveBeenCalledOnce();
    expect(harness.preReadyFailure).toHaveBeenCalledWith({
      code: "BACKPRESSURE_LIMIT",
      message: "The application agent event stream exceeded its backpressure limit.",
      recoverable: true,
    });
    expect(harness.subscription.beginReadyCommit()).toBe(false);
    expect(harness.released).toHaveBeenCalledOnce();
  });

  it("sends one end per turn: a native failed turn's trailing completion and a repeated failure are dropped", async () => {
    const harness = setup();
    await harness.subscription.establishPaused();
    const failed = (turnId: string, message: string) => event(AgentRunEventType.TURN_FAILED, {
      turn_id: turnId, code: "LLM_ERROR", message, error_kind: null, runtime_kind: "autobyteus", llm_model_identifier: "m",
    });
    for (const source of [
      event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-1" }),
      failed("turn-1", "The provider failed."),
      event(AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-1" }),
      failed("turn-1", "The provider failed (usage limit)."),
      event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-2" }),
      event(AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-2" }),
    ]) harness.emit({ source: "AGENT", producer, event: source });
    expect(harness.subscription.beginReadyCommit()).toBe(true);
    expect(harness.subscription.enableDrain()).toBe(true);
    await flush();

    expect(harness.emitted.map(({ value }) => (value as { event: unknown }).event)).toEqual([
      { type: "TURN_STARTED" },
      { type: "ERROR", message: "The provider failed." },
      { type: "TURN_STARTED" },
      { type: "TURN_COMPLETED" },
    ]);
    expect(harness.emitted.map(({ value }) => (value as { sequence: number }).sequence)).toEqual([1, 2, 3, 4]);
  });
});
