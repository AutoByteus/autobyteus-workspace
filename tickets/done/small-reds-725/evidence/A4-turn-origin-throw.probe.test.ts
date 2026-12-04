/**
 * TEMPORARY probe (autobyteus-725 A4, never committed): what `resolveAgentRunTurnStartOrigin`'s throw does inside
 * `onCanonicalEventsDispatched` when a backend batch carries a TURN_STARTED without `origin`. The same steps run with
 * and without `origin`; the probe prints what each side observes and asserts nothing about the product's choice.
 */
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRun } from "../../../src/agent-execution/domain/agent-run.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../src/agent-execution/domain/agent-runtime-lifecycle-snapshot.js";
import type { AgentRunBackendInputDispatch } from "../../../src/agent-execution/input/agent-run-input-contract.js";

const runId = "agent-run-origin-probe";
const event = (eventType: AgentRunEventType, payload: Record<string, unknown>): AgentRunEvent => ({ eventType, runId, payload, statusHint: null });

const harness = () => {
  const context = new AgentRunContext({ runId, config: new AgentRunConfig({ runtimeKind: "codex_app_server", agentDefinitionId: "def",
    llmModelIdentifier: "gpt-5.3-codex", autoExecuteTools: false, workspaceId: null, llmConfig: null }), runtimeContext: null });
  let snapshot: AgentRuntimeLifecycleSnapshot = { availability: "active", phase: "idle", currentTurn: { kind: "NONE" } };
  let source: ((events: readonly AgentRunEvent[]) => void | Promise<void>) | null = null;
  let turns = 0;
  const dispatchUserInput = vi.fn(async (_dispatch: AgentRunBackendInputDispatch) => {
    const turnId = `turn-${++turns}`;
    snapshot = { availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId } };
    return { forwarded: true as const, turnId };
  });
  const backend = { runId, runtimeKind: context.config.runtimeKind, compactionRecovery: { kind: "unsupported" } as const,
    inputCapabilities: { activeTurnAppend: "unsupported" as const }, getContext: () => context, getPlatformAgentRunId: () => "p-1",
    isActive: () => true, getLifecycleSnapshot: () => snapshot, backgroundTaskInspection: { kind: "unsupported" } as const,
    subscribeToSourceEventBatches: (next: typeof source) => { source = next; return () => { source = null; }; },
    dispatchUserInput, approveToolInvocation: vi.fn(), interrupt: vi.fn(), terminate: vi.fn() };
  const forwarded = vi.fn();
  const run = new AgentRun({ providerInputNormalizer: { normalizeForProvider: (d: AgentRunBackendInputDispatch) => d }, context,
    backend: backend as never, commandObservers: [{ onUserMessageForwarded: forwarded }], inputPreface: null });
  const published: AgentRunEvent[] = [];
  run.subscribeToEvents((value) => { published.push(value); });
  return { run, published, dispatchUserInput, forwarded,
    emit: async (events: AgentRunEvent[]) => { await source?.(events); },
    idle: () => { snapshot = { availability: "active", phase: "idle", currentTurn: { kind: "NONE" } }; } };
};

const scenario = async (origin: Record<string, unknown>) => {
  const h = harness();
  const logged: string[] = [];
  const spy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => { logged.push(args.map(String).join(" ").slice(0, 160)); });
  await h.run.postUserMessage(new AgentInputUserMessage("first"));
  await vi.waitFor(() => expect(h.dispatchUserInput).toHaveBeenCalledTimes(1));
  // One backend batch: the turn starts and completes (a short answer).
  h.idle();
  await h.emit([event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-1", ...origin }), event(AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-1" })]);
  await h.run.postUserMessage(new AgentInputUserMessage("second"));
  await new Promise((resolve) => setTimeout(resolve, 300));
  const publishEvent = await h.run.publishEvent(event(AgentRunEventType.TURN_STARTED, { turn_id: "turn-x", ...origin }))
    .then(() => "resolved", (error: Error) => `rejected: ${error.message}`);
  spy.mockRestore();
  return {
    deliveredTypes: h.published.map((value) => value.eventType).filter((type) => type !== AgentRunEventType.AGENT_INPUT_STATE),
    inputStates: h.published.filter((value) => value.eventType === AgentRunEventType.AGENT_INPUT_STATE).map((value) => JSON.stringify(value.payload).slice(0, 300)),
    dispatches: h.dispatchUserInput.mock.calls.length,
    status: h.run.getStatusSnapshot(),
    publishEvent,
    logged,
  };
};

describe("725 A4 probe: TURN_STARTED without origin in a backend batch", () => {
  it("prints both sides", async () => {
    const withOrigin = await scenario({ origin: "input" });
    const withoutOrigin = await scenario({});
    console.log(`PROBE-725-A4 WITH-ORIGIN ${JSON.stringify(withOrigin, null, 1)}`);
    console.log(`PROBE-725-A4 WITHOUT-ORIGIN ${JSON.stringify(withoutOrigin, null, 1)}`);
  });
});
