import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRun } from "../../../../src/agent-execution/domain/agent-run.js";
import type { AgentOperationResult } from "../../../../src/agent-execution/domain/agent-operation-result.js";
import {
  AgentRunEventType,
  type AgentRunEvent,
} from "../../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../../src/agent-execution/domain/agent-runtime-lifecycle-snapshot.js";
import type {
  AgentRunBackendInputDispatch,
  AgentRunBackendInputDispatchResult,
  AgentRunInputLifecycle,
} from "../../../../src/agent-execution/input/agent-run-input-contract.js";

const createDeferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const event = (
  runId: string,
  eventType: AgentRunEventType,
  payload: Record<string, unknown>,
): AgentRunEvent => ({ eventType, runId, payload, statusHint: null });

const createHarness = (options: {
  runId?: string;
  snapshot?: AgentRuntimeLifecycleSnapshot;
  append?: "supported" | "unsupported";
  dispatchUserInput?: ReturnType<typeof vi.fn>;
  providerInputNormalizer?: { normalizeForProvider(dispatch: AgentRunBackendInputDispatch): AgentRunBackendInputDispatch };
  interrupt?: ReturnType<typeof vi.fn>;
  terminate?: ReturnType<typeof vi.fn>;
  runningBackgroundTasks?: boolean;
} = {}) => {
  const runId = options.runId ?? "agent-run-1";
  const context = new AgentRunContext({
    runId,
    config: new AgentRunConfig({
      runtimeKind: "codex_app_server",
      agentDefinitionId: "agent-def-1",
      llmModelIdentifier: "gpt-5.3-codex",
      autoExecuteTools: false,
      workspaceId: null,
      llmConfig: null,
    }),
    runtimeContext: null,
  });
  let snapshot: AgentRuntimeLifecycleSnapshot = options.snapshot ?? {
    availability: "active",
    phase: "idle",
    currentTurn: { kind: "NONE" },
  };
  let sourceListener:
    | ((events: readonly AgentRunEvent[]) => void | Promise<void>)
    | null = null;
  const backend = {
    runId,
    runtimeKind: context.config.runtimeKind,
    compactionRecovery: { kind: "unsupported" } as const,
    inputCapabilities: { activeTurnAppend: options.append ?? "unsupported" },
    getContext: () => context,
    getPlatformAgentRunId: () => "platform-run-1",
    isActive: () => snapshot.availability === "active",
    getLifecycleSnapshot: () => snapshot,
    // The quiet check counts the running tasks of the runtime's background-task view (autobyteus-448 part 2).
    backgroundTaskInspection: { kind: "event-stream" as const, current: vi.fn(() => (options.runningBackgroundTasks
      ? [{ taskId: "t1", kind: "shell", description: "build", command: "make", status: "running", summary: null, endReason: null, exitCode: null, startedAt: "2026-11-17T10:00:00.000Z" }]
      : []) as never) },
    subscribeToSourceEventBatches: vi.fn().mockImplementation(
      (next: (events: readonly AgentRunEvent[]) => void | Promise<void>) => {
        sourceListener = next;
        return () => { sourceListener = null; };
      },
    ),
    dispatchUserInput: options.dispatchUserInput ?? vi.fn().mockResolvedValue({
      forwarded: true,
      turnId: null,
    }),
    approveToolInvocation: vi.fn().mockResolvedValue({ accepted: true }),
    interrupt: options.interrupt ?? vi.fn().mockResolvedValue({ accepted: true }),
    terminate: options.terminate ?? vi.fn().mockResolvedValue({ accepted: true }),
  };
  const providerInputNormalizer = options.providerInputNormalizer ?? {
    normalizeForProvider: (dispatch: AgentRunBackendInputDispatch) => dispatch,
  };
  const run = new AgentRun({ executionProfileKind: "general",
    providerInputNormalizer,
    context,
    backend: backend as never,
  });
  return {
    backend,
    run,
    getSourceListener: () => sourceListener,
    setSnapshot: (value: AgentRuntimeLifecycleSnapshot) => { snapshot = value; },
  };
};

describe("AgentRun input admission", () => {
  // autobyteus-285 SR-005: the restart notice is admitted only as the run instance's first input.
  it("admits an onlyAsFirstInput input as the first input; refuses it once the instance reserved or admitted any input", async () => {
    const fresh = createHarness();
    await expect(fresh.run.postUserMessage(new AgentInputUserMessage("notice"), { onlyAsFirstInput: true })).resolves.toMatchObject({ accepted: true });
    await expect(fresh.run.postUserMessage(new AgentInputUserMessage("notice again"), { onlyAsFirstInput: true }))
      .resolves.toMatchObject({ accepted: false, code: "AGENT_RUN_INPUT_NOT_FIRST" });
    // A user message after the first-input notice is admitted as usual (queued after it).
    await expect(fresh.run.postUserMessage(new AgentInputUserMessage("user message"))).resolves.toMatchObject({ accepted: true });

    const userFirst = createHarness();
    await expect(userFirst.run.postUserMessage(new AgentInputUserMessage("user message"))).resolves.toMatchObject({ accepted: true });
    await expect(userFirst.run.postUserMessage(new AgentInputUserMessage("notice"), { onlyAsFirstInput: true }))
      .resolves.toMatchObject({ accepted: false, code: "AGENT_RUN_INPUT_NOT_FIRST" });
    expect(userFirst.backend.dispatchUserInput).toHaveBeenCalledOnce();
  });

  it("counts a reserved input (a teammate's delivery) as earlier input; an invalid input does not", async () => {
    const reserved = createHarness();
    await expect(reserved.run.reserveUserMessage(new AgentInputUserMessage("teammate message"))).resolves.toMatchObject({ reserved: true });
    await expect(reserved.run.postUserMessage(new AgentInputUserMessage("notice"), { onlyAsFirstInput: true }))
      .resolves.toMatchObject({ accepted: false, code: "AGENT_RUN_INPUT_NOT_FIRST" });
    await expect(reserved.run.reserveUserMessage(new AgentInputUserMessage("notice"), { onlyAsFirstInput: true }))
      .resolves.toMatchObject({ reserved: false, code: "AGENT_RUN_INPUT_NOT_FIRST" });

    const invalidFirst = createHarness();
    await expect(invalidFirst.run.postUserMessage(new AgentInputUserMessage(" "))).resolves.toMatchObject({ accepted: false, code: "AGENT_RUN_INPUT_INVALID" });
    await expect(invalidFirst.run.postUserMessage(new AgentInputUserMessage("notice"), { onlyAsFirstInput: true })).resolves.toMatchObject({ accepted: true });
  });

  it("decides concurrent inputs in the run's dispatch queue: whichever is admitted first wins", async () => {
    const h = createHarness();
    const [user, notice] = await Promise.all([
      h.run.postUserMessage(new AgentInputUserMessage("user message")),
      h.run.postUserMessage(new AgentInputUserMessage("notice"), { onlyAsFirstInput: true }),
    ]);
    expect(user).toMatchObject({ accepted: true });
    expect(notice).toMatchObject({ accepted: false, code: "AGENT_RUN_INPUT_NOT_FIRST" });
  });

  it("normalizes only the private provider dispatch while the input's row keeps the admitted message (C-3)", async () => {
    const admittedMessage = new AgentInputUserMessage("logical input");
    const normalizedMessage = new AgentInputUserMessage("provider input");
    const normalizeForProvider = vi.fn((dispatch: AgentRunBackendInputDispatch) => ({
      ...dispatch,
      message: normalizedMessage,
    }));
    const harness = createHarness({ providerInputNormalizer: { normalizeForProvider } });
    const rows: AgentRunEvent[] = [];
    harness.run.subscribeToEvents((item) => { if (item.eventType === AgentRunEventType.USER_MESSAGE) rows.push(item); });

    await harness.run.postUserMessage(admittedMessage);

    await vi.waitFor(() => expect(harness.backend.dispatchUserInput).toHaveBeenCalledOnce());
    expect(normalizeForProvider).toHaveBeenCalledWith({
      kind: "start_turn",
      message: admittedMessage,
    });
    expect(harness.backend.dispatchUserInput).toHaveBeenCalledWith({
      kind: "start_turn",
      message: normalizedMessage,
    });
    await harness.getSourceListener()?.([{ eventType: AgentRunEventType.TURN_STARTED, runId: harness.run.runId, statusHint: null,
      payload: { turnId: "turn-1", turn_id: "turn-1", origin: "input" } }]);
    await vi.waitFor(() => expect(rows).toHaveLength(1));
    expect(rows[0]!.payload).toMatchObject({ turn_id: "turn-1", content: "logical input" });
  });

  it("returns admission before an idle start dispatch settles and records forwarding once", async () => {
    const deferred = createDeferred<AgentRunBackendInputDispatchResult>();
    const harness = createHarness({
      dispatchUserInput: vi.fn().mockReturnValue(deferred.promise),
    });
    const lifecycle: AgentRunInputLifecycle[] = [];

    const result = await harness.run.postUserMessage(
      new AgentInputUserMessage("start"),
      { lifecycleObserver: (fact) => lifecycle.push(fact) },
    );

    expect(result).toEqual({ accepted: true, turnId: null });
    expect(harness.backend.dispatchUserInput).toHaveBeenCalledWith({
      kind: "start_turn",
      message: expect.objectContaining({ content: "start" }),
    });
    expect(lifecycle).toEqual([{ kind: "admitted" }]);
    expect(harness.run.getStatusSnapshot().status).toBe("initializing");

    deferred.resolve({ forwarded: true, turnId: "turn-1" });
    await vi.waitFor(() => expect(lifecycle).toContainEqual({
      kind: "turn_associated",
      turnId: "turn-1",
    }));
    expect(lifecycle).toEqual([
      { kind: "admitted" },
      { kind: "forwarded", dispatchKind: "start_turn", turnId: "turn-1", acceptedAt: expect.any(String) },
      { kind: "turn_associated", turnId: "turn-1" },
    ]);
  });

  // autobyteus-628 SR-006: the input's admission time is the one the input state shows, not the later time the provider
  // took it.
  it("tells the input's forwarded fact and its input state the admission time, not the time it was forwarded", async () => {
    const admittedAt = Date.parse("2026-11-23T16:55:09.000Z");
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(admittedAt);
      const deferred = createDeferred<AgentRunBackendInputDispatchResult>();
      const harness = createHarness({ dispatchUserInput: vi.fn().mockReturnValue(deferred.promise) });
      const lifecycle: AgentRunInputLifecycle[] = [];
      const inputStates: AgentRunEvent[] = [];
      harness.run.subscribeToEvents((item) => { if (item.eventType === AgentRunEventType.AGENT_INPUT_STATE) inputStates.push(item); });

      await harness.run.postUserMessage(new AgentInputUserMessage("start"), { lifecycleObserver: (fact) => lifecycle.push(fact) });
      vi.setSystemTime(admittedAt + 5_000);
      deferred.resolve({ forwarded: true, turnId: "turn-1" });
      const iso = new Date(admittedAt).toISOString();
      await vi.waitFor(() => expect(lifecycle.some((fact) => fact.kind === "forwarded")).toBe(true));
      expect(lifecycle).toContainEqual({ kind: "forwarded", dispatchKind: "start_turn", turnId: "turn-1", acceptedAt: iso });
      const entries = (inputStates.at(-1)?.payload as { entries: Array<{ accepted_at: string }> }).entries;
      expect(entries.map((entry) => entry.accepted_at)).toEqual([iso]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("claims exact active Codex append and exposes only that atomic turn id", async () => {
    const harness = createHarness({
      append: "supported",
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-active" },
      },
    });

    const result = await harness.run.postUserMessage(new AgentInputUserMessage("steer"));

    expect(result).toEqual({ accepted: true, turnId: "turn-active" });
    expect(harness.backend.dispatchUserInput).toHaveBeenCalledWith({
      kind: "append_to_active_turn",
      turnId: "turn-active",
      message: expect.objectContaining({ content: "steer" }),
    });
  });

  it("appends input posted while an earlier input's turn is running (IMP-DI-001, AC-015)", async () => {
    const dispatchUserInput = vi.fn()
      .mockResolvedValueOnce({ forwarded: true, turnId: "turn-A" })
      .mockResolvedValueOnce({ forwarded: true, turnId: "turn-A" });
    const harness = createHarness({ append: "supported", dispatchUserInput });
    const lifecycleB: string[] = [];

    await harness.run.postUserMessage(new AgentInputUserMessage("A"));
    await harness.getSourceListener()?.([event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-A", origin: "input" })]);
    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenCalledTimes(1));
    harness.setSnapshot({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: "turn-A" } });
    await harness.run.postUserMessage(new AgentInputUserMessage("B"), {
      lifecycleObserver: (fact) => lifecycleB.push(fact.kind),
    });

    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenNthCalledWith(2, {
      kind: "append_to_active_turn",
      turnId: "turn-A",
      message: expect.objectContaining({ content: "B" }),
    }));
    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-A" })]);
    await vi.waitFor(() => expect(lifecycleB).toContain("completed"));
    expect(lifecycleB.filter((kind) => kind === "completed")).toHaveLength(1);
    expect(dispatchUserInput).toHaveBeenCalledTimes(2);
  });

  it("starts a definitely-undelivered append as the next turn instead of failing it (AC-016)", async () => {
    const dispatchUserInput = vi.fn()
      .mockResolvedValueOnce({ forwarded: true, turnId: "turn-A" })
      .mockResolvedValueOnce({ forwarded: false, code: "CLAUDE_APPEND_TURN_MISMATCH", turnId: null, undeliveredRetryAsStart: true })
      .mockResolvedValueOnce({ forwarded: true, turnId: "turn-B" });
    const harness = createHarness({ append: "supported", dispatchUserInput });
    const lifecycleB: string[] = [];

    await harness.run.postUserMessage(new AgentInputUserMessage("A"));
    await harness.getSourceListener()?.([event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-A", origin: "input" })]);
    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenCalledTimes(1));
    harness.setSnapshot({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: "turn-A" } });
    await harness.run.postUserMessage(new AgentInputUserMessage("B"), {
      lifecycleObserver: (fact) => lifecycleB.push(fact.kind),
    });
    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(dispatchUserInput).toHaveBeenCalledTimes(2); // no retry loop against turn-A

    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-A" })]);

    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenNthCalledWith(3, {
      kind: "start_turn",
      message: expect.objectContaining({ content: "B" }),
    }));
    expect(lifecycleB).not.toContain("failed");
  });

  it("resolves a requeued append only at the next turn's terminal when the old turn ended mid-dispatch (CR-001)", async () => {
    let releaseAppend!: (value: unknown) => void;
    const dispatchUserInput = vi.fn()
      .mockResolvedValueOnce({ forwarded: true, turnId: "turn-A" })
      .mockImplementationOnce(() => new Promise((resolve) => { releaseAppend = resolve; }))
      .mockResolvedValueOnce({ forwarded: true, turnId: "turn-B" });
    const harness = createHarness({ append: "supported", dispatchUserInput });
    const lifecycleB: Array<{ kind: string; turnId?: string | null }> = [];

    await harness.run.postUserMessage(new AgentInputUserMessage("A"));
    await harness.getSourceListener()?.([event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-A", origin: "input" })]);
    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenCalledTimes(1));
    harness.setSnapshot({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: "turn-A" } });
    await harness.run.postUserMessage(new AgentInputUserMessage("B"), {
      lifecycleObserver: (fact) => lifecycleB.push(fact as { kind: string; turnId?: string | null }),
    });
    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenCalledTimes(2));

    // turn-A ends while the append into it is in flight, then the backend proves B undelivered.
    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-A" })]);
    releaseAppend({ forwarded: false, code: "CLAUDE_APPEND_TURN_MISMATCH", turnId: null, undeliveredRetryAsStart: true });

    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenNthCalledWith(3, {
      kind: "start_turn",
      message: expect.objectContaining({ content: "B" }),
    }));
    await harness.getSourceListener()?.([event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-B", origin: "input" })]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(lifecycleB.map((fact) => fact.kind)).not.toContain("completed");

    await harness.getSourceListener()?.([event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-B" })]);
    await vi.waitFor(() => expect(lifecycleB.map((fact) => fact.kind)).toContain("completed"));
    expect(lifecycleB.filter((fact) => fact.kind === "completed")).toEqual([{ kind: "completed", turnId: "turn-B" }]);
    expect(lifecycleB.map((fact) => fact.kind)).not.toContain("failed");
  });

  it("admits Claude/AutoByteus input while active and starts it only after terminal", async () => {
    const harness = createHarness({
      append: "unsupported",
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-active" },
      },
    });

    await expect(harness.run.postUserMessage(new AgentInputUserMessage("reply"))).resolves.toEqual({
      accepted: true,
      turnId: null,
    });
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();

    harness.setSnapshot({
      availability: "active",
      phase: "idle",
      currentTurn: { kind: "NONE" },
    });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-active" }),
    ]);

    await vi.waitFor(() => expect(harness.backend.dispatchUserInput).toHaveBeenCalledWith({
      kind: "start_turn",
      message: expect.objectContaining({ content: "reply" }),
    }));
  });

  it("retains anonymous-turn input until the canonical terminal instead of guessing", async () => {
    const harness = createHarness({
      append: "supported",
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "ANONYMOUS" },
      },
    });

    await expect(harness.run.postUserMessage(new AgentInputUserMessage("wait"))).resolves.toEqual({
      accepted: true,
      turnId: null,
    });
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();

    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, {}),
    ]);
    await vi.waitFor(() => expect(harness.backend.dispatchUserInput).toHaveBeenCalledWith({
      kind: "start_turn",
      message: expect.objectContaining({ content: "wait" }),
    }));
  });

  it("keeps several next-turn inputs FIFO and one provider invocation at a time", async () => {
    const first = createDeferred<AgentRunBackendInputDispatchResult>();
    const second = createDeferred<AgentRunBackendInputDispatchResult>();
    const dispatch = vi.fn()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const harness = createHarness({ dispatchUserInput: dispatch });

    await harness.run.postUserMessage(new AgentInputUserMessage("first"));
    await harness.run.postUserMessage(new AgentInputUserMessage("second"));
    expect(dispatch).toHaveBeenCalledTimes(1);

    first.resolve({ forwarded: true, turnId: "turn-1" });
    await vi.waitFor(() => expect(harness.run.getStatusSnapshot().status).toBe("running"));
    expect(dispatch).toHaveBeenCalledTimes(1);

    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-1" }),
    ]);
    await vi.waitFor(() => expect(dispatch).toHaveBeenCalledTimes(2));
    expect((dispatch.mock.calls[1]?.[0] as AgentRunBackendInputDispatch).message.content).toBe("second");
    second.resolve({ forwarded: true, turnId: "turn-2" });
  });

  it("orders synchronous start and terminal facts behind forwarding result", async () => {
    const lifecycle: AgentRunInputLifecycle[] = [];
    let harness: ReturnType<typeof createHarness>;
    const dispatch = vi.fn().mockImplementation(async () => {
      harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
      await harness.getSourceListener()?.([
        event("agent-run-sync", AgentRunEventType.TURN_STARTED, { turn_id: "turn-sync", origin: "input" }),
        event("agent-run-sync", AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-sync" }),
      ]);
      return { forwarded: true, turnId: "turn-sync" };
    });
    harness = createHarness({ runId: "agent-run-sync", dispatchUserInput: dispatch });

    await harness.run.postUserMessage(new AgentInputUserMessage("sync"), {
      lifecycleObserver: (fact) => lifecycle.push(fact),
    });

    await vi.waitFor(() => expect(lifecycle.at(-1)).toEqual({
      kind: "completed",
      turnId: "turn-sync",
    }));
    expect(lifecycle).toEqual([
      { kind: "admitted" },
      { kind: "forwarded", dispatchKind: "start_turn", turnId: "turn-sync", acceptedAt: expect.any(String) },
      { kind: "turn_associated", turnId: "turn-sync" },
      { kind: "completed", turnId: "turn-sync" },
    ]);
  });

  it("does not retry or convert a rejected append", async () => {
    const lifecycle: AgentRunInputLifecycle[] = [];
    const harness = createHarness({
      append: "supported",
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-active" },
      },
      dispatchUserInput: vi.fn().mockResolvedValue({
        forwarded: false,
        code: "STEER_REJECTED",
        message: "no",
        turnId: null,
      }),
    });

    await harness.run.postUserMessage(new AgentInputUserMessage("append"), {
      lifecycleObserver: (fact) => lifecycle.push(fact),
    });
    await vi.waitFor(() => expect(lifecycle.at(-1)).toMatchObject({ kind: "failed" }));
    expect(harness.backend.dispatchUserInput).toHaveBeenCalledTimes(1);
    expect(harness.backend.dispatchUserInput.mock.calls[0]?.[0]).toMatchObject({
      kind: "append_to_active_turn",
    });
  });

  it("settles reject-after-start as one protocol failure without retry", async () => {
    const lifecycle: AgentRunInputLifecycle[] = [];
    let harness: ReturnType<typeof createHarness>;
    const dispatch = vi.fn().mockImplementation(async () => {
      harness.setSnapshot({
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-observed" },
      });
      await harness.getSourceListener()?.([
        event("agent-run-protocol", AgentRunEventType.TURN_STARTED, { turn_id: "turn-observed", origin: "input" }),
      ]);
      return {
        forwarded: false,
        code: "PROVIDER_REJECTED",
        message: "late rejection",
        turnId: null,
      };
    });
    harness = createHarness({ runId: "agent-run-protocol", dispatchUserInput: dispatch });

    await harness.run.postUserMessage(new AgentInputUserMessage("start"), {
      lifecycleObserver: (fact) => lifecycle.push(fact),
    });

    await vi.waitFor(() => expect(lifecycle.at(-1)).toEqual({
      kind: "failed",
      code: "AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION",
      message: "Provider rejected input after publishing a canonical turn start.",
      turnId: "turn-observed",
    }));
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(lifecycle.filter((fact) => fact.kind === "failed")).toHaveLength(1);
  });

  it("keeps append-capable input FIFO-owned through interrupt acceptance until terminal", async () => {
    const interruptResult = createDeferred<AgentOperationResult>();
    const harness = createHarness({
      append: "supported",
      interrupt: vi.fn().mockReturnValue(interruptResult.promise),
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-active" },
      },
    });

    const stop = harness.run.interrupt();
    await vi.waitFor(() => expect(harness.backend.interrupt).toHaveBeenCalledOnce());
    await expect(harness.run.postUserMessage(
      new AgentInputUserMessage("after interrupt"),
    )).resolves.toEqual({ accepted: true, turnId: null });
    expect(harness.backend.interrupt).toHaveBeenCalledWith("turn-active");
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();

    interruptResult.resolve({ accepted: true, turnId: "turn-active" });
    await expect(stop).resolves.toEqual({ accepted: true, turnId: "turn-active" });
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();

    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_INTERRUPTED, { turn_id: "turn-active" }),
    ]);
    await vi.waitFor(() => expect(harness.backend.dispatchUserInput).toHaveBeenCalledWith({
      kind: "start_turn",
      message: expect.objectContaining({ content: "after interrupt" }),
    }));
  });

  it("resumes exact active-turn append after interrupt rejection", async () => {
    const interruptResult = createDeferred<AgentOperationResult>();
    const harness = createHarness({
      append: "supported",
      interrupt: vi.fn().mockReturnValue(interruptResult.promise),
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-active" },
      },
    });

    const stop = harness.run.interrupt();
    await vi.waitFor(() => expect(harness.backend.interrupt).toHaveBeenCalledOnce());
    await harness.run.postUserMessage(new AgentInputUserMessage("append after rejection"));
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();

    interruptResult.resolve({ accepted: false, code: "INTERRUPT_REJECTED" });
    await expect(stop).resolves.toEqual({ accepted: false, code: "INTERRUPT_REJECTED" });
    await vi.waitFor(() => expect(harness.backend.dispatchUserInput).toHaveBeenCalledWith({
      kind: "append_to_active_turn",
      turnId: "turn-active",
      message: expect.objectContaining({ content: "append after rejection" }),
    }));
    expect(harness.backend.interrupt).toHaveBeenCalledOnce();
    expect(harness.backend.dispatchUserInput).toHaveBeenCalledOnce();
  });

  it("resumes exact active-turn append after interrupt failure", async () => {
    const interruptResult = createDeferred<AgentOperationResult>();
    const harness = createHarness({
      append: "supported",
      interrupt: vi.fn().mockReturnValue(interruptResult.promise),
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-active" },
      },
    });

    const stop = harness.run.interrupt();
    const stopFailure = expect(stop).rejects.toThrow("interrupt failed");
    await vi.waitFor(() => expect(harness.backend.interrupt).toHaveBeenCalledOnce());
    await harness.run.postUserMessage(new AgentInputUserMessage("append after failure"));
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();

    interruptResult.reject(new Error("interrupt failed"));
    await stopFailure;
    await vi.waitFor(() => expect(harness.backend.dispatchUserInput).toHaveBeenCalledWith({
      kind: "append_to_active_turn",
      turnId: "turn-active",
      message: expect.objectContaining({ content: "append after failure" }),
    }));
    expect(harness.backend.interrupt).toHaveBeenCalledOnce();
    expect(harness.backend.dispatchUserInput).toHaveBeenCalledOnce();
  });

  it("reserves one no-id interrupt and lets a canonical terminal win provider-result ordering", async () => {
    const deferred = createDeferred<AgentOperationResult>();
    const interrupt = vi.fn().mockReturnValue(deferred.promise);
    const harness = createHarness({
      append: "supported",
      interrupt,
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-active" },
      },
    });

    const standaloneStop = harness.run.interrupt(null);
    const teamStop = harness.run.interrupt();
    await vi.waitFor(() => expect(interrupt).toHaveBeenCalledOnce());
    expect(interrupt).toHaveBeenCalledWith("turn-active");
    await expect(harness.run.postUserMessage(
      new AgentInputUserMessage("after terminal"),
    )).resolves.toEqual({ accepted: true, turnId: null });
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();

    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_INTERRUPTED, { turn_id: "turn-active" }),
    ]);
    await vi.waitFor(() => expect(harness.backend.dispatchUserInput).toHaveBeenCalledWith({
      kind: "start_turn",
      message: expect.objectContaining({ content: "after terminal" }),
    }));

    deferred.resolve({ accepted: true, turnId: "turn-active" });
    await expect(Promise.all([standaloneStop, teamStop])).resolves.toEqual([
      { accepted: true, turnId: "turn-active" },
      { accepted: true, turnId: "turn-active" },
    ]);
    expect(interrupt).toHaveBeenCalledOnce();
    expect(harness.backend.dispatchUserInput).toHaveBeenCalledOnce();
  });

  it("rejects an interrupt target mismatch before provider I/O", async () => {
    const harness = createHarness({
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-active" },
      },
    });

    await expect(harness.run.interrupt("turn-foreign")).resolves.toMatchObject({
      accepted: false,
      code: "TURN_MISMATCH",
    });
    expect(harness.backend.interrupt).not.toHaveBeenCalled();
  });

  it("passes an anonymous canonical active turn as exact null provider mechanics", async () => {
    const harness = createHarness({
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "ANONYMOUS" },
      },
    });

    await expect(harness.run.interrupt()).resolves.toEqual({ accepted: true });
    expect(harness.backend.interrupt).toHaveBeenCalledWith(null);
  });

  it("keeps an earlier reservation intact until its owner commits and the released input terminates", async () => {
    const dispatch = createDeferred<AgentRunBackendInputDispatchResult>();
    const lifecycle: AgentRunInputLifecycle[] = [];
    const harness = createHarness({
      dispatchUserInput: vi.fn().mockReturnValue(dispatch.promise),
    });
    const reservationResult = await harness.run.reserveUserMessage(new AgentInputUserMessage("reserved"), {
      lifecycleObserver: (fact) => lifecycle.push(fact),
    });
    if (!reservationResult.reserved) throw new Error("Expected reservation.");

    const preparation = harness.run.prepareTermination();
    await Promise.resolve();
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();
    expect(harness.backend.terminate).not.toHaveBeenCalled();

    reservationResult.reservation.commit().release();
    await vi.waitFor(() => expect(harness.backend.dispatchUserInput).toHaveBeenCalledOnce());
    dispatch.resolve({ forwarded: true, turnId: "turn-reserved" });
    await vi.waitFor(() => expect(lifecycle).toContainEqual({
      kind: "forwarded", dispatchKind: "start_turn", turnId: "turn-reserved", acceptedAt: expect.any(String),
    }));
    harness.setSnapshot({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: "turn-reserved" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-reserved", origin: "input" }),
    ]);
    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-reserved" }),
    ]);

    const prepared = await preparation;
    expect(lifecycle).toContainEqual({ kind: "completed", turnId: "turn-reserved" });
    expect(lifecycle.some((fact) => fact.kind === "cancelled")).toBe(false);
    expect(harness.backend.terminate).not.toHaveBeenCalled();
    prepared.cancel();
    await expect(harness.run.postUserMessage(new AgentInputUserMessage("after cancel"))).resolves.toMatchObject({ accepted: true });
  });

  it("keeps quiescence pending until an earlier reservation owner cancels", async () => {
    const harness = createHarness();
    const reservationResult = await harness.run.reserveUserMessage(
      new AgentInputUserMessage("reserved then cancelled"),
    );
    if (!reservationResult.reserved) throw new Error("Expected reservation.");

    const preparation = harness.run.prepareTermination();
    await Promise.resolve();
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();
    expect(harness.backend.terminate).not.toHaveBeenCalled();

    reservationResult.reservation.cancel();
    const prepared = await preparation;
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();
    prepared.cancel();
    await expect(harness.run.postUserMessage(new AgentInputUserMessage("after cancellation")))
      .resolves.toMatchObject({ accepted: true });
  });

  it("keeps admission closed after committed provider termination rejects", async () => {
    const terminate = vi.fn().mockResolvedValue({ accepted: false, code: "BUSY" });
    const harness = createHarness({ terminate });
    await expect(harness.run.terminate()).resolves.toEqual({ accepted: false, code: "BUSY" });
    await expect(harness.run.postUserMessage(new AgentInputUserMessage("second"))).resolves.toMatchObject({
      accepted: false,
      code: "AGENT_RUN_NOT_ACCEPTING_INPUT",
    });
    expect(terminate).toHaveBeenCalledOnce();
  });

  it("retries the same prepared AgentRun after a nonterminal provider termination result", async () => {
    const terminate = vi.fn()
      .mockResolvedValueOnce({ accepted: false, code: "BUSY" })
      .mockResolvedValueOnce({ accepted: true });
    const harness = createHarness({ terminate });

    await expect(harness.run.terminate()).resolves.toEqual({ accepted: false, code: "BUSY" });
    await expect(harness.run.terminate()).resolves.toEqual({ accepted: true });

    expect(terminate).toHaveBeenCalledTimes(2);
  });

  it("drains claimed and queued inputs in FIFO order before provider termination", async () => {
    const firstDispatch = createDeferred<AgentRunBackendInputDispatchResult>();
    const secondDispatch = createDeferred<AgentRunBackendInputDispatchResult>();
    const firstLifecycle: AgentRunInputLifecycle[] = [];
    const secondLifecycle: AgentRunInputLifecycle[] = [];
    const terminate = vi.fn().mockResolvedValue({ accepted: true });
    const dispatchUserInput = vi.fn()
      .mockReturnValueOnce(firstDispatch.promise)
      .mockReturnValueOnce(secondDispatch.promise);
    const harness = createHarness({
      dispatchUserInput,
      terminate,
    });
    await harness.run.postUserMessage(new AgentInputUserMessage("claimed"), {
      lifecycleObserver: (fact) => firstLifecycle.push(fact),
    });
    await harness.run.postUserMessage(new AgentInputUserMessage("queued"), {
      lifecycleObserver: (fact) => secondLifecycle.push(fact),
    });

    const termination = harness.run.terminate();
    await Promise.resolve();
    expect(terminate).not.toHaveBeenCalled();
    firstDispatch.resolve({ forwarded: true, turnId: "turn-1" });
    await vi.waitFor(() => expect(firstLifecycle).toContainEqual({
      kind: "forwarded", dispatchKind: "start_turn", turnId: "turn-1", acceptedAt: expect.any(String),
    }));
    harness.setSnapshot({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: "turn-1" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-1", origin: "input" }),
    ]);
    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-1" }),
    ]);
    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenCalledTimes(2));
    secondDispatch.resolve({ forwarded: true, turnId: "turn-2" });
    await vi.waitFor(() => expect(secondLifecycle).toContainEqual({
      kind: "forwarded", dispatchKind: "start_turn", turnId: "turn-2", acceptedAt: expect.any(String),
    }));
    harness.setSnapshot({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: "turn-2" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-2", origin: "input" }),
    ]);
    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-2" }),
    ]);
    await expect(termination).resolves.toEqual({ accepted: true });

    expect(terminate).toHaveBeenCalledOnce();
    expect(firstLifecycle).toContainEqual({ kind: "completed", turnId: "turn-1" });
    expect(secondLifecycle).toContainEqual({ kind: "completed", turnId: "turn-2" });
    expect([...firstLifecycle, ...secondLifecycle].some((fact) => fact.kind === "cancelled")).toBe(false);
  });

  it("returns null without side effects when quiescent preparation sees an active turn", async () => {
    const harness = createHarness({
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-active" },
      },
    });

    await expect(harness.run.tryPrepareTerminationIfQuiescent()).resolves.toBeNull();
    await expect(harness.run.postUserMessage(new AgentInputUserMessage("still admitted")))
      .resolves.toMatchObject({ accepted: true });
    expect(harness.backend.terminate).not.toHaveBeenCalled();
  });

  it("prepares an already-quiescent run and ordinary cancellation reopens admission", async () => {
    const harness = createHarness();

    const prepared = await harness.run.tryPrepareTerminationIfQuiescent();
    expect(prepared).not.toBeNull();
    expect(harness.backend.terminate).not.toHaveBeenCalled();
    prepared!.cancel();

    await expect(harness.run.postUserMessage(new AgentInputUserMessage("after cancel")))
      .resolves.toMatchObject({ accepted: true });
  });

  it("root shutdown silently invalidates reservations and cancels admitted pre-forward input once", async () => {
    const harness = createHarness();
    const lifecycle: AgentRunInputLifecycle[] = [];
    const reserved = await harness.run.reserveUserMessage(new AgentInputUserMessage("reserved"));
    const admitted = await harness.run.reserveUserMessage(
      new AgentInputUserMessage("admitted"),
      { lifecycleObserver: (fact) => lifecycle.push(fact) },
    );
    if (!reserved.reserved || !admitted.reserved) throw new Error("Expected reservations.");
    const committed = admitted.reservation.commit();

    await expect(harness.run.fenceInputAndInterruptForRootShutdown()).resolves.toEqual({ accepted: true });
    expect(lifecycle).toEqual([
      { kind: "admitted" },
      { kind: "cancelled", code: "AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD" },
    ]);
    expect(() => reserved.reservation.cancel()).toThrow("cannot be cancelled");
    expect(() => committed.release()).toThrow("cannot be released");
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();
    await expect(harness.run.postUserMessage(new AgentInputUserMessage("late"))).resolves.toMatchObject({
      accepted: false,
      code: "AGENT_RUN_NOT_ACCEPTING_INPUT",
    });
  });

  it("tracks provider-started pre-turn work through canonical interruption before completing the root fence", async () => {
    const dispatch = createDeferred<AgentRunBackendInputDispatchResult>();
    const lifecycle: AgentRunInputLifecycle[] = [];
    const harness = createHarness({
      dispatchUserInput: vi.fn().mockReturnValue(dispatch.promise),
      interrupt: vi.fn().mockResolvedValue({ accepted: true, turnId: "turn-fenced" }),
    });
    await harness.run.postUserMessage(new AgentInputUserMessage("task input"), {
      lifecycleObserver: (fact) => lifecycle.push(fact),
    });

    let fenceSettled = false;
    const fence = harness.run.fenceInputAndInterruptForRootShutdown()
      .then((result) => { fenceSettled = true; return result; });
    await Promise.resolve();
    expect(fenceSettled).toBe(false);

    harness.setSnapshot({
      availability: "active",
      phase: "running",
      currentTurn: { kind: "IDENTIFIED", turnId: "turn-fenced" },
    });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-fenced", origin: "input" }),
    ]);
    await vi.waitFor(() => expect(harness.backend.interrupt).toHaveBeenCalledWith("turn-fenced"));
    dispatch.resolve({ forwarded: true, turnId: "turn-fenced" });
    await vi.waitFor(() => expect(lifecycle).toContainEqual({
      kind: "forwarded", dispatchKind: "start_turn", turnId: "turn-fenced", acceptedAt: expect.any(String),
    }));

    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_INTERRUPTED, { turn_id: "turn-fenced" }),
    ]);
    await expect(fence).resolves.toEqual({ accepted: true });
    expect(lifecycle).toContainEqual({ kind: "interrupted", turnId: "turn-fenced" });
    expect(lifecycle.some((fact) => fact.kind === "cancelled")).toBe(false);

    await harness.run.fenceInputAndInterruptForRootShutdown();
    await expect(harness.run.postUserMessage(new AgentInputUserMessage("after fence")))
      .resolves.toMatchObject({ accepted: false });
    expect(harness.backend.dispatchUserInput).toHaveBeenCalledOnce();
  });

  it("interrupts an already-active approval-wait turn before the root fence completes", async () => {
    const interrupt = vi.fn().mockResolvedValue({ accepted: true, turnId: "turn-approval" });
    const harness = createHarness({
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-approval" },
      },
      interrupt,
    });

    let settled = false;
    const fence = harness.run.fenceInputAndInterruptForRootShutdown()
      .then((result) => { settled = true; return result; });
    await vi.waitFor(() => expect(interrupt).toHaveBeenCalledWith("turn-approval"));
    expect(settled).toBe(false);

    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_INTERRUPTED, { turn_id: "turn-approval" }),
    ]);
    await expect(fence).resolves.toEqual({ accepted: true });
  });

  it("waits for the provider interrupt request even when canonical terminal truth arrives first", async () => {
    const providerInterrupt = createDeferred<AgentOperationResult>();
    const harness = createHarness({
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-terminal-first" },
      },
      interrupt: vi.fn().mockReturnValue(providerInterrupt.promise),
    });
    let settled = false;
    const fence = harness.run.fenceInputAndInterruptForRootShutdown()
      .then((result) => { settled = true; return result; });
    await vi.waitFor(() => expect(harness.backend.interrupt).toHaveBeenCalledOnce());

    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.TURN_INTERRUPTED, { turn_id: "turn-terminal-first" }),
    ]);
    expect(settled).toBe(false);

    providerInterrupt.resolve({ accepted: true, turnId: "turn-terminal-first" });
    await expect(fence).resolves.toEqual({ accepted: true });
  });

  it("is not quiescent for idle shutdown while the runtime reports a running background task, and admission stays open", async () => {
    const harness = createHarness({ runningBackgroundTasks: true });

    await expect(harness.run.tryPrepareTerminationIfQuiescent()).resolves.toBeNull();
    expect(harness.backend.backgroundTaskInspection.current).toHaveBeenCalled();
    await expect(harness.run.postUserMessage(new AgentInputUserMessage("background task finished")))
      .resolves.toMatchObject({ accepted: true });
    expect(harness.backend.terminate).not.toHaveBeenCalled();
  });

  it("prepares an idle run once its background task has ended", async () => {
    let running = true;
    const harness = createHarness({ runningBackgroundTasks: true });
    const runningTask = harness.backend.backgroundTaskInspection.current();
    harness.backend.backgroundTaskInspection.current.mockImplementation(() => (running ? runningTask : []) as never);
    await expect(harness.run.tryPrepareTerminationIfQuiescent()).resolves.toBeNull();
    running = false;
    const prepared = await harness.run.tryPrepareTerminationIfQuiescent();
    expect(prepared).not.toBeNull();
    prepared!.cancel();
  });

  it("explicit termination and the root-shutdown fence never wait for a running background task (AC-007)", async () => {
    const stopped = createHarness({ runningBackgroundTasks: true });
    await expect(stopped.run.terminate()).resolves.toEqual({ accepted: true });
    expect(stopped.backend.terminate).toHaveBeenCalledOnce();
    expect(stopped.backend.terminate).toHaveBeenCalledOnce();

    const fenced = createHarness({ runningBackgroundTasks: true });
    await expect(fenced.run.fenceInputAndInterruptForRootShutdown()).resolves.toEqual({ accepted: true });
    expect(fenced.backend.terminate).not.toHaveBeenCalled();
  });

  it("does not reopen root-fenced admission when an earlier prepared termination is cancelled", async () => {
    const harness = createHarness();
    const prepared = await harness.run.tryPrepareTerminationIfQuiescent();
    if (!prepared) throw new Error("Expected preparation.");

    await expect(harness.run.fenceInputAndInterruptForRootShutdown()).resolves.toEqual({ accepted: true });
    prepared.cancel();

    await expect(harness.run.postUserMessage(new AgentInputUserMessage("cannot reopen")))
      .resolves.toMatchObject({ accepted: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT" });
  });

  it("fails retained input once and closes admission on a runtime-global terminal error", async () => {
    const lifecycle: AgentRunInputLifecycle[] = [];
    const harness = createHarness({
      snapshot: {
        availability: "active",
        phase: "running",
        currentTurn: { kind: "IDENTIFIED", turnId: "turn-active" },
      },
    });
    await harness.run.postUserMessage(new AgentInputUserMessage("queued"), {
      lifecycleObserver: (fact) => lifecycle.push(fact),
    });

    harness.setSnapshot({ availability: "offline", phase: "error", currentTurn: { kind: "NONE" } });
    await harness.getSourceListener()?.([
      event(harness.run.runId, AgentRunEventType.ERROR, {
        code: "CLAUDE_SESSION_FAILED",
        message: "session failed",
        error_scope: "runtime",
        error_effect: "terminal",
      }),
    ]);

    expect(lifecycle).toEqual([
      { kind: "admitted" },
      {
        kind: "failed",
        code: "RUNTIME_GLOBAL_FAILURE",
        message: "session failed",
        turnId: null,
      },
    ]);
    await expect(harness.run.postUserMessage(new AgentInputUserMessage("late"))).resolves.toMatchObject({
      accepted: false,
      code: "AGENT_RUN_NOT_ACCEPTING_INPUT",
    });
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();
  });

  it("rejects input while the runtime is offline", async () => {
    const harness = createHarness({
      snapshot: {
        availability: "offline",
        phase: "idle",
        currentTurn: { kind: "NONE" },
      },
    });
    await expect(harness.run.postUserMessage(new AgentInputUserMessage("offline"))).resolves.toMatchObject({
      accepted: false,
      code: "AGENT_RUN_NOT_ACCEPTING_INPUT",
    });
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();
  });

  it("rejects invalid typed input without provider effect", async () => {
    const harness = createHarness();
    await expect(harness.run.postUserMessage({ content: "" } as AgentInputUserMessage)).resolves.toEqual({
      accepted: false,
      code: "AGENT_RUN_INPUT_INVALID",
      message: "AgentRun input content must be a non-empty string.",
    });
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();
  });

  it("preserves source callback order and rejects cross-run publication", async () => {
    const harness = createHarness({ runId: "agent-run-events" });
    const observed: AgentRunEvent[] = [];
    harness.run.subscribeToEvents((item) => observed.push(item));
    const source = harness.getSourceListener();
    const started = source?.([
      event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-1", origin: "input" }),
    ]);
    const completed = source?.([
      event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-1" }),
    ]);
    await Promise.all([started, completed]);
    expect(observed.filter(item => item.eventType !== AgentRunEventType.AGENT_INPUT_STATE).map((item) => item.eventType)).toEqual([
      AgentRunEventType.AGENT_STATUS,
      AgentRunEventType.TURN_STARTED,
      AgentRunEventType.TURN_COMPLETED,
      AgentRunEventType.AGENT_STATUS,
    ]);
    await expect(harness.run.publishEvent(
      event("another-run", AgentRunEventType.SEGMENT_CONTENT, { delta: "nope" }),
    )).rejects.toThrow("another-run");
  });
});

describe("AgentRun last_turn_failed (autobyteus-83 SR-012)", () => {
  // The run's flag comes from its own lifecycle state (the failure it declared, or the one restored at attach from its
  // traces), not from a read of its files: `agent-execution/domain` does not import the traces reader.
  it("is false for a run with no open failure, live or offline", () => {
    const harness = createHarness();
    expect(harness.run.getStatusSnapshot()).toMatchObject({ status: "idle", last_turn_failed: false });
    harness.setSnapshot({ availability: "offline", phase: "idle", currentTurn: { kind: "NONE" } });
    expect(harness.run.getStatusSnapshot()).toMatchObject({ status: "offline", last_turn_failed: false });
  });

  it("a run restored with its latest failure open reads error with the flag, and keeps the flag when it goes offline", () => {
    const harness = createHarness();
    harness.run.restoreOpenTurnFailure("turn-9");
    expect(harness.run.getStatusSnapshot()).toMatchObject({ status: "error", last_turn_failed: true });
    // offline keeps meaning "not live"; the flag still says the failure is open (the ending frame of a stopped run)
    harness.setSnapshot({ availability: "offline", phase: "idle", currentTurn: { kind: "NONE" } });
    expect(harness.run.getStatusSnapshot()).toMatchObject({ status: "offline", last_turn_failed: true });
  });

  it("a failure the lifecycle declared is open until a newer turn starts, and then the flag is gone", async () => {
    const harness = createHarness();
    harness.run.restoreOpenTurnFailure("turn-9");
    harness.setSnapshot({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: "turn-10" } });
    harness.getSourceListener()?.([event("agent-run-1", AgentRunEventType.TURN_STARTED, { turnId: "turn-10" })]);
    await vi.waitFor(() => expect(harness.run.getStatusSnapshot()).toMatchObject({ status: "running", last_turn_failed: false }));
    harness.setSnapshot({ availability: "offline", phase: "idle", currentTurn: { kind: "NONE" } });
    expect(harness.run.getStatusSnapshot()).toMatchObject({ status: "offline", last_turn_failed: false });
  });
});

describe("AgentRun root shutdown attempts (SR-006, F-1–F-4)", () => {
  const busy: AgentRuntimeLifecycleSnapshot = { availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: "turn-busy" } };
  const idle: AgentRuntimeLifecycleSnapshot = { availability: "active", phase: "idle", currentTurn: { kind: "NONE" } };
  const rejected = { accepted: false, code: "AGENT_RUN_INTERRUPT_REJECTED", message: "no active turn" };
  const completeTurn = async (harness: ReturnType<typeof createHarness>) => {
    harness.setSnapshot(idle);
    await harness.getSourceListener()?.([event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-busy" })]);
  };

  it("settles accepted when the turn completes after a rejected interrupt, with no second interrupt (F-1)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const harness = createHarness({ snapshot: busy, interrupt: vi.fn().mockResolvedValue(rejected) });
    let settled = false;
    const fence = harness.run.fenceInputAndInterruptForRootShutdown().then((result) => { settled = true; return result; });
    await vi.waitFor(() => expect(console.warn).toHaveBeenCalledWith(expect.stringContaining(
      `root shutdown interrupt rejected; awaiting quiescence for run '${harness.run.runId}': activeTurn=IDENTIFIED(turn-busy)`,
    )));
    expect(settled).toBe(false);

    await completeTurn(harness);
    await expect(fence).resolves.toEqual({ accepted: true });
    expect(harness.backend.interrupt).toHaveBeenCalledOnce();
    vi.restoreAllMocks();
  });

  it("ends a failed attempt at the bound, keeps input fenced, and lets the next call start a new attempt (F-2, F-3)", async () => {
    vi.useFakeTimers();
    try {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const harness = createHarness({ snapshot: busy, interrupt: vi.fn().mockResolvedValue(rejected) });
      const first = harness.run.fenceInputAndInterruptForRootShutdown();
      await vi.advanceTimersByTimeAsync(0);
      expect(harness.backend.interrupt).toHaveBeenCalledOnce();
      await vi.advanceTimersByTimeAsync(5000);
      await expect(first).resolves.toEqual(rejected);
      expect(console.warn).toHaveBeenLastCalledWith(expect.stringContaining("quiescence wait expired"));
      expect(vi.getTimerCount()).toBe(0);

      await expect(harness.run.postUserMessage(new AgentInputUserMessage("between attempts")))
        .resolves.toMatchObject({ accepted: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT" });

      await completeTurn(harness);
      await expect(harness.run.fenceInputAndInterruptForRootShutdown()).resolves.toEqual({ accepted: true });
      expect(harness.backend.interrupt).toHaveBeenCalledOnce();
      expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
      vi.restoreAllMocks();
    }
  });

  it("shares one pending attempt between concurrent callers and keeps an accepted result latched (F-3)", async () => {
    const harness = createHarness({ snapshot: busy, interrupt: vi.fn().mockResolvedValue({ accepted: true, turnId: "turn-busy" }) });
    const first = harness.run.fenceInputAndInterruptForRootShutdown();
    const second = harness.run.fenceInputAndInterruptForRootShutdown();
    await vi.waitFor(() => expect(harness.backend.interrupt).toHaveBeenCalledOnce());
    await completeTurn(harness);
    await expect(Promise.all([first, second])).resolves.toEqual([{ accepted: true }, { accepted: true }]);
    harness.setSnapshot(busy);
    await expect(harness.run.fenceInputAndInterruptForRootShutdown()).resolves.toEqual({ accepted: true });
    expect(harness.backend.interrupt).toHaveBeenCalledOnce();
  });

  it("fails only the attempt whose interrupt throws; the next call interrupts again (F-3)", async () => {
    const interrupt = vi.fn()
      .mockRejectedValueOnce(new Error("transport closed"))
      .mockResolvedValue({ accepted: true, turnId: "turn-busy" });
    const harness = createHarness({ snapshot: busy, interrupt });
    await expect(harness.run.fenceInputAndInterruptForRootShutdown()).rejects.toThrow("transport closed");

    const retry = harness.run.fenceInputAndInterruptForRootShutdown();
    await vi.waitFor(() => expect(interrupt).toHaveBeenCalledTimes(2));
    await completeTurn(harness);
    await expect(retry).resolves.toEqual({ accepted: true });
  });
});

describe("AgentRun termination delegation keeps coalescing (agent-run-termination-extraction)", () => {
  it("shares one preparation promise, one try-if-quiescent promise and one backend termination", async () => {
    const terminate = createDeferred<AgentOperationResult>();
    const harness = createHarness({ terminate: vi.fn().mockReturnValue(terminate.promise) });

    // Concurrent tries while one is in flight share its promise (identity, not just its value).
    const try1 = harness.run.tryPrepareTerminationIfQuiescent();
    const try2 = harness.run.tryPrepareTerminationIfQuiescent();
    expect(try2).toBe(try1);
    const prepared = await try1;
    if (!prepared) throw new Error("Expected an idle run to prepare.");
    prepared.cancel();

    // Concurrent preparations share one promise.
    const prepare1 = harness.run.prepareTermination();
    const prepare2 = harness.run.prepareTermination();
    expect(prepare2).toBe(prepare1);
    await expect(prepare1).resolves.toBe(await prepare2);

    // A second terminate while the first is in flight reuses the same backend termination.
    const first = harness.run.terminate();
    const second = harness.run.terminate();
    await vi.waitFor(() => expect(harness.backend.terminate).toHaveBeenCalledOnce());
    terminate.resolve({ accepted: true });
    await expect(Promise.all([first, second])).resolves.toEqual([{ accepted: true }, { accepted: true }]);
    expect(harness.backend.terminate).toHaveBeenCalledOnce();
  });

  it("logs the current turn's pending segment rejection count once during termination (AC-005c)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const harness = createHarness();
      const runId = harness.run.runId;
      await harness.getSourceListener()?.([
        event(runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-t", origin: "input" }),
        ...[1, 2, 3].map(() => event(runId, AgentRunEventType.SEGMENT_CONTENT, { id: "never-started", turn_id: "turn-t", delta: "x" })),
      ]);
      const summaries = () => warn.mock.calls.filter(([tag]) => tag === "[AgentSegmentLifecycleRejectedSummary]").map(([, detail]) => detail);
      expect(summaries()).toEqual([]);

      await expect(harness.run.terminate()).resolves.toEqual({ accepted: true });

      expect(summaries()).toEqual([{ runtimeKind: "codex_app_server", runId, turnId: "turn-t", count: 2 }]);
      expect(warn.mock.calls.filter(([tag]) => tag === "[AgentSegmentLifecycleRejected]")).toHaveLength(1);
    } finally {
      warn.mockRestore();
    }
  });
});

describe("AgentRun knows that its own stop is under way (autobyteus-784)", () => {
  const ended: AgentRuntimeLifecycleSnapshot = { availability: "offline", phase: "idle", currentTurn: { kind: "NONE" } };

  it("is terminating from the start of the provider stop until its last events are sent", async () => {
    const terminate = createDeferred<AgentOperationResult>();
    const harness = createHarness({ terminate: vi.fn().mockReturnValue(terminate.promise) });
    const statusSentWhileTerminating: boolean[] = [];
    harness.run.subscribeToEvents((received) => {
      if (received.eventType === AgentRunEventType.AGENT_STATUS) statusSentWhileTerminating.push(harness.run.isTerminating());
    });
    expect(harness.run.isTerminating()).toBe(false);

    const stopped = harness.run.terminate();
    await vi.waitFor(() => expect(harness.backend.terminate).toHaveBeenCalledOnce());
    expect(harness.run.isTerminating()).toBe(true);
    harness.setSnapshot(ended);
    statusSentWhileTerminating.length = 0;
    terminate.resolve({ accepted: true });

    await expect(stopped).resolves.toEqual({ accepted: true });
    expect(statusSentWhileTerminating).toEqual([true]);
    expect(harness.run.isTerminating()).toBe(false);
  });

  it("is not terminating after a refused or a failed provider stop", async () => {
    const terminate = vi.fn()
      .mockResolvedValueOnce({ accepted: false, code: "BUSY" })
      .mockRejectedValueOnce(new Error("kill failed"));
    const harness = createHarness({ terminate });

    await expect(harness.run.terminate()).resolves.toEqual({ accepted: false, code: "BUSY" });
    expect(harness.run.isTerminating()).toBe(false);
    await expect(harness.run.terminate()).rejects.toThrow("kill failed");
    expect(harness.run.isTerminating()).toBe(false);
  });
});

describe("AgentRun input-state publication (agent-input-state-content-cadence)", () => {
  const runningTurn: AgentRuntimeLifecycleSnapshot = {
    availability: "active",
    phase: "running",
    currentTurn: { kind: "IDENTIFIED", turnId: "turn-1" },
  };
  type InputStateRecord = { listener: string; revision: number; entries: number };
  const recordInputStates = (log: InputStateRecord[], listener: string) => (item: AgentRunEvent) => {
    if (item.eventType !== AgentRunEventType.AGENT_INPUT_STATE) return;
    const payload = item.payload as { revision: number; entries: unknown[] };
    log.push({ listener, revision: payload.revision, entries: payload.entries.length });
  };
  const contentBatch = (runId: string, delta: string) => [
    event(runId, AgentRunEventType.SEGMENT_CONTENT, { id: "segment-1", turn_id: "turn-1", delta }),
  ];
  const queueWithoutPublish = async (harness: ReturnType<typeof createHarness>, content: string) => {
    const result = await harness.run.reserveUserMessage(new AgentInputUserMessage(content));
    if (!result.reserved) throw new Error("Expected reservation.");
    result.reservation.commit().release();
  };

  it("sends no already-delivered revision after content batches and broadcasts a queued input once (AC-002)", async () => {
    const harness = createHarness({ snapshot: runningTurn });
    const log: InputStateRecord[] = [];
    harness.run.subscribeToEvents(recordInputStates(log, "a"));
    await vi.waitFor(() => expect(log).toEqual([{ listener: "a", revision: 1, entries: 0 }]));

    const source = harness.getSourceListener();
    await source?.([event(harness.run.runId, AgentRunEventType.SEGMENT_START, {
      id: "segment-1", turn_id: "turn-1", segment_type: "text",
    })]);
    await source?.(contentBatch(harness.run.runId, "one"));
    await source?.(contentBatch(harness.run.runId, "two"));
    expect(log).toEqual([{ listener: "a", revision: 1, entries: 0 }]);

    await expect(harness.run.postUserMessage(new AgentInputUserMessage("queued while running")))
      .resolves.toEqual({ accepted: true, turnId: null });
    expect(log).toEqual([
      { listener: "a", revision: 1, entries: 0 },
      { listener: "a", revision: 2, entries: 1 },
    ]);

    await source?.(contentBatch(harness.run.runId, "three"));
    expect(log).toHaveLength(2);
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();
  });

  it("gives each new subscriber the current snapshot without repeating it to existing subscribers (AC-004a)", async () => {
    const harness = createHarness({ snapshot: runningTurn });
    const log: InputStateRecord[] = [];
    harness.run.subscribeToEvents(recordInputStates(log, "a"));
    harness.run.subscribeToEvents(recordInputStates(log, "b"));
    await vi.waitFor(() => expect(log).toHaveLength(2));
    expect(log).toEqual([
      { listener: "a", revision: 1, entries: 0 },
      { listener: "b", revision: 1, entries: 0 },
    ]);

    await harness.run.postUserMessage(new AgentInputUserMessage("queued"));
    const unsubscribeReconnect = harness.run.subscribeToEvents(recordInputStates(log, "reconnect"));
    await vi.waitFor(() => expect(log).toHaveLength(5));
    expect(log.slice(2)).toEqual([
      { listener: "a", revision: 2, entries: 1 },
      { listener: "b", revision: 2, entries: 1 },
      { listener: "reconnect", revision: 2, entries: 1 },
    ]);
    unsubscribeReconnect();
    await harness.getSourceListener()?.(contentBatch(harness.run.runId, "after reconnect"));
    expect(log).toHaveLength(5);
  });

  it("broadcasts a revision first produced by a pull read on the next publish (AC-004b)", async () => {
    const harness = createHarness({ snapshot: runningTurn });
    const log: InputStateRecord[] = [];
    harness.run.subscribeToEvents(recordInputStates(log, "a"));
    await vi.waitFor(() => expect(log).toHaveLength(1));

    await queueWithoutPublish(harness, "reserved then released");
    await Promise.resolve();
    expect(harness.run.getInputStateSnapshot()).toMatchObject({ revision: 2, entries: [{ content: "reserved then released" }] });
    expect(log).toHaveLength(1);

    await harness.getSourceListener()?.(contentBatch(harness.run.runId, "next batch"));
    expect(log).toEqual([
      { listener: "a", revision: 1, entries: 0 },
      { listener: "a", revision: 2, entries: 1 },
    ]);
    await harness.getSourceListener()?.(contentBatch(harness.run.runId, "later batch"));
    expect(log).toHaveLength(2);
  });

  it("broadcasts a revision first produced by a subscribe snapshot to existing subscribers before the new snapshot (AC-004b)", async () => {
    const harness = createHarness({ snapshot: runningTurn });
    const log: InputStateRecord[] = [];
    harness.run.subscribeToEvents(recordInputStates(log, "a"));
    await vi.waitFor(() => expect(log).toHaveLength(1));

    await queueWithoutPublish(harness, "reserved then released");
    harness.run.subscribeToEvents(recordInputStates(log, "b"));
    await vi.waitFor(() => expect(log).toHaveLength(3));
    expect(log).toEqual([
      { listener: "a", revision: 1, entries: 0 },
      { listener: "a", revision: 2, entries: 1 },
      { listener: "b", revision: 2, entries: 1 },
    ]);

    await harness.getSourceListener()?.(contentBatch(harness.run.runId, "next batch"));
    expect(log).toHaveLength(3);
  });
});

// autobyteus-473 DS-002: an event-stream run answers the background-task view with the tasks its runtime knows now.
describe("AgentRun background-task view", () => {
  const task = Object.freeze({ taskId: "bg-1", kind: "shell" as const, description: "pnpm build", command: "pnpm build",
    status: "running" as const, summary: null, endReason: null, exitCode: null, startedAt: "2026-11-12T10:00:00.000Z" });

  it("answers an event-stream run with its current tasks, read when asked", async () => {
    const { backend, run } = createHarness();
    const current = vi.fn(() => [task]);
    Object.assign(backend, { backgroundTaskInspection: { kind: "event-stream", current } });
    expect(current).not.toHaveBeenCalled();
    expect(await run.inspectBackgroundTasks()).toEqual({ kind: "event-stream", agentRunId: "agent-run-1", tasks: [task] });
    current.mockReturnValue([]);
    expect(await run.inspectBackgroundTasks()).toEqual({ kind: "event-stream", agentRunId: "agent-run-1", tasks: [] });
    expect(current).toHaveBeenCalledTimes(2);
  });

  it("keeps the unsupported answer for a runtime that reports no background tasks", async () => {
    const { backend, run } = createHarness();
    Object.assign(backend, { backgroundTaskInspection: { kind: "unsupported" } });
    expect(await run.inspectBackgroundTasks()).toEqual({ kind: "unsupported", agentRunId: "agent-run-1", reason: "unsupported" });
  });
});

describe("AgentRun messages waiting in the running turn (autobyteus-925)", () => {
  const taken = { forwarded: true, turnId: "turn-A" } as const;
  const refused = { forwarded: false, code: "AUTOBYTEUS_TURN_NOT_ACCEPTING_INPUT", message: "ended",
    turnId: null, undeliveredRetryAsStart: true as const };

  /** A runs turn-A, then B and C are sent into it: each append waits in the turn until the test answers it. */
  const createWaitingRun = async (options: { terminate?: ReturnType<typeof vi.fn> } = {}) => {
    const answers = new Map<string, (result: AgentRunBackendInputDispatchResult) => void>();
    const dispatchUserInput = vi.fn(async (dispatch: AgentRunBackendInputDispatch) => {
      if (dispatch.kind === "start_turn") return { forwarded: true, turnId: null };
      return { settled: new Promise<AgentRunBackendInputDispatchResult>((resolve) => answers.set(dispatch.message.content, resolve)) };
    });
    const harness = createHarness({ append: "supported", dispatchUserInput, ...options });
    const facts = new Map<string, AgentRunInputLifecycle[]>();
    let published: Array<[string, string]> = [];
    harness.run.subscribeToEvents((item) => {
      if (item.eventType !== AgentRunEventType.AGENT_INPUT_STATE) return;
      const entries = (item.payload as { entries: Array<{ content: string; state: string }> }).entries;
      published = entries.map((entry) => [entry.content, entry.state]);
    });
    const post = async (content: string) => {
      facts.set(content, []);
      await harness.run.postUserMessage(new AgentInputUserMessage(content), {
        lifecycleObserver: (fact) => facts.get(content)!.push(fact),
      });
    };
    const startTurn = async (turnId: string) => {
      harness.setSnapshot({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId } });
      await harness.getSourceListener()?.([event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: turnId, origin: "input" })]);
    };
    const endTurn = async (turnId: string, eventType = AgentRunEventType.TURN_COMPLETED) => {
      harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
      await harness.getSourceListener()?.([event(harness.run.runId, eventType, { turn_id: turnId })]);
    };
    const kinds = (content: string) => facts.get(content)!.map((fact) => fact.kind);
    const sent = () => dispatchUserInput.mock.calls.map(([dispatch]) => [dispatch.kind, dispatch.message.content]);

    await post("A");
    await startTurn("turn-A");
    await vi.waitFor(() => expect(facts.get("A")!.some((fact) => fact.kind === "forwarded")).toBe(true));
    await post("B");
    await post("C");
    await vi.waitFor(() => expect(answers.size).toBe(2));
    return { ...harness, answers, facts, kinds, sent, post, startTurn, endTurn, published: () => published };
  };

  it("offers the next message while one waits, shows both as queued, and finishes both taken ones once", async () => {
    const h = await createWaitingRun();

    expect(h.sent()).toEqual([["start_turn", "A"], ["append_to_active_turn", "B"], ["append_to_active_turn", "C"]]);
    const waiting = [["A", "forwarded"], ["B", "queued"], ["C", "queued"]];
    expect(h.published()).toEqual(waiting);
    expect(h.run.getInputStateSnapshot().entries.map((entry) => [entry.content, entry.state])).toEqual(waiting);

    h.answers.get("B")!(taken);
    h.answers.get("C")!(taken);
    await vi.waitFor(() => expect(h.published()).toEqual([["A", "forwarded"], ["B", "forwarded"], ["C", "forwarded"]]));
    await h.endTurn("turn-A");

    for (const content of ["B", "C"]) expect(h.kinds(content)).toEqual(["admitted", "forwarded", "turn_associated", "completed"]);
    expect(h.published()).toEqual([]);
  });

  it("starts refused messages as the next turn, in their order", async () => {
    const h = await createWaitingRun();

    await h.endTurn("turn-A");
    h.answers.get("B")!(refused);
    h.answers.get("C")!(refused);

    await vi.waitFor(() => expect(h.sent().at(-1)).toEqual(["start_turn", "B"]));
    await vi.waitFor(() => expect(h.published()).toEqual([["B", "forwarded"], ["C", "queued"]]));
    await h.startTurn("turn-B");
    await vi.waitFor(() => expect(h.sent().slice(3)).toEqual([["start_turn", "B"], ["append_to_active_turn", "C"]]));
    expect([...h.kinds("B"), ...h.kinds("C")]).not.toContain("failed");
  });

  it("starts the waiting messages after Stop", async () => {
    const h = await createWaitingRun();

    await expect(h.run.interrupt()).resolves.toMatchObject({ accepted: true });
    h.answers.get("B")!(refused);
    h.answers.get("C")!(refused);
    await h.endTurn("turn-A", AgentRunEventType.TURN_INTERRUPTED);

    await vi.waitFor(() => expect(h.sent().at(-1)).toEqual(["start_turn", "B"]));
    expect(h.published().map(([content]) => content)).toEqual(["B", "C"]);
  });

  it("cancels the waiting messages at a root shutdown once the turn refuses them", async () => {
    const h = await createWaitingRun();

    const fence = h.run.fenceInputAndInterruptForRootShutdown();
    await vi.waitFor(() => expect(h.backend.interrupt).toHaveBeenCalledWith("turn-A"));
    h.answers.get("B")!(refused);
    h.answers.get("C")!(refused);
    await h.endTurn("turn-A", AgentRunEventType.TURN_INTERRUPTED);

    await expect(fence).resolves.toEqual({ accepted: true });
    for (const content of ["B", "C"]) expect(h.kinds(content)).toEqual(["admitted", "cancelled"]);
    expect(h.published()).toEqual([]);
    expect(h.sent()).toHaveLength(3);
  });

  it("fails the waiting messages at a runtime failure and ignores their late answers", async () => {
    const h = await createWaitingRun();

    await h.getSourceListener()?.([event(h.run.runId, AgentRunEventType.ERROR,
      { error_scope: "runtime", error_effect: "terminal", message: "gone" })]);
    h.answers.get("B")!(taken);
    h.answers.get("C")!(refused);
    await new Promise((resolve) => setTimeout(resolve, 20));

    for (const content of ["B", "C"]) expect(h.kinds(content)).toEqual(["admitted", "failed"]);
    expect(h.published()).toEqual([]);
    expect(h.sent()).toHaveLength(3);
  });

  it("waits for the waiting messages before it terminates", async () => {
    const h = await createWaitingRun();
    let terminated = false;

    const termination = h.run.terminate().then((result) => { terminated = true; return result; });
    await h.endTurn("turn-A");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(terminated).toBe(false);
    h.answers.get("B")!(taken);
    h.answers.get("C")!(taken);

    await expect(termination).resolves.toEqual({ accepted: true });
    expect(h.backend.terminate).toHaveBeenCalledOnce();
  });

  it("force releases a run whose turn refuses the waiting messages while it stops", async () => {
    let h!: Awaited<ReturnType<typeof createWaitingRun>>;
    const terminate = vi.fn(async () => {
      h.answers.get("B")!(refused);
      h.answers.get("C")!(refused);
      // The native stop takes longer than its intake's close, and its turn's end arrives before it returns.
      await h.endTurn("turn-A", AgentRunEventType.TURN_INTERRUPTED);
      return { accepted: true };
    });
    h = await createWaitingRun({ terminate });

    await expect(h.run.forceReleaseRuntime()).resolves.toEqual({ accepted: true });

    for (const content of ["B", "C"]) expect(h.kinds(content)).toEqual(["admitted", "cancelled"]);
  });
});
