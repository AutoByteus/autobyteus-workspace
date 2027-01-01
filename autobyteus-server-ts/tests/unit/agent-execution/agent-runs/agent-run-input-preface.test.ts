import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { readPlatformInputPreface } from "autobyteus-ts/agent/message/platform-input-preface-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRun } from "../../../../src/agent-execution/domain/agent-run.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRunInputPreface, AgentRunPreface } from "../../../../src/agent-execution/domain/agent-run-input-preface.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../../src/agent-execution/domain/agent-runtime-lifecycle-snapshot.js";
import type { AgentRunBackendInputDispatch } from "../../../../src/agent-execution/input/agent-run-input-contract.js";
import { AgentRunPlatformNotices } from "../../../../src/agent-execution/domain/agent-run-platform-notices.js";
import { canCarryPreface, combinePrefaces } from "../../../../src/agent-execution/domain/agent-run-input-preface-dispatch.js";

// DEC-010 / DS-003: a pending platform notice is combined into the provider message of the run's
// next external input at dispatch (one dispatch, one turn); admission and the backend contract
// are unchanged.

const NOTICE = "[Platform notice — skill updated]\n\nYour skill package `code-review` has been updated (/s/code-review).\n\nChanged files:\n- SKILL.md (changed)";
const SENDER = "system.skill_update_notifier";

const event = (runId: string, eventType: AgentRunEventType, payload: Record<string, unknown>): AgentRunEvent =>
  ({ eventType, runId, payload, statusHint: null });

/** A port holding one pending notice: take moves it in flight, returned puts it back. */
const createPrefacePort = (text: string | null = NOTICE) => {
  let pending: AgentRunPreface | null = text
    ? { id: "preface-1", text, presentation: { senderId: SENDER, content: text } }
    : null;
  const port = {
    takePrefaces: vi.fn(async (): Promise<AgentRunPreface[]> => {
      const taken = pending;
      pending = null;
      return taken ? [taken] : [];
    }),
    prefaceDelivered: vi.fn(),
    prefaceReturned: vi.fn((_run: AgentRun, preface: AgentRunPreface) => { pending = preface; }),
  } satisfies AgentRunInputPreface;
  return port;
};

const createHarness = (options: {
  append?: "supported" | "unsupported";
  dispatchUserInput?: ReturnType<typeof vi.fn>;
  inputPreface?: AgentRunInputPreface;
  compactionRecovery?: unknown;
} = {}) => {
  const runId = "agent-run-preface";
  const context = new AgentRunContext({
    runId,
    config: new AgentRunConfig({
      runtimeKind: "codex_app_server", agentDefinitionId: "agent-def-1", llmModelIdentifier: "gpt-5.3-codex",
      autoExecuteTools: false, workspaceId: null, llmConfig: null,
    }),
    runtimeContext: null,
  });
  let snapshot: AgentRuntimeLifecycleSnapshot = { availability: "active", phase: "idle", currentTurn: { kind: "NONE" } };
  let sourceListener: ((events: readonly AgentRunEvent[]) => void | Promise<void>) | null = null;
  const backend = {
    runId,
    runtimeKind: context.config.runtimeKind,
    compactionRecovery: options.compactionRecovery ?? { kind: "unsupported" } as const,
    inputCapabilities: { activeTurnAppend: options.append ?? "unsupported" },
    getContext: () => context,
    getPlatformAgentRunId: () => "platform-run-1",
    isActive: () => snapshot.availability === "active",
    getLifecycleSnapshot: () => snapshot,
    backgroundTaskInspection: { kind: "unsupported" } as const,
    subscribeToSourceEventBatches: vi.fn().mockImplementation((next: typeof sourceListener) => {
      sourceListener = next;
      return () => { sourceListener = null; };
    }),
    dispatchUserInput: options.dispatchUserInput ?? vi.fn().mockResolvedValue({ forwarded: true, turnId: "turn-1" }),
    approveToolInvocation: vi.fn().mockResolvedValue({ accepted: true }),
    interrupt: vi.fn().mockResolvedValue({ accepted: true }),
    terminate: vi.fn().mockResolvedValue({ accepted: true }),
  };
  const run = new AgentRun({ executionProfileKind: "general",
    providerInputNormalizer: { normalizeForProvider: (dispatch: AgentRunBackendInputDispatch) => dispatch },
    context,
    backend: backend as never,
    inputPreface: options.inputPreface ?? null,
  });
  const published: AgentRunEvent[] = [];
  run.subscribeToEvents((value) => { published.push(value); });
  return {
    backend,
    run,
    published,
    emit: async (events: AgentRunEvent[]) => { await sourceListener?.(events); },
    setSnapshot: (value: AgentRuntimeLifecycleSnapshot) => { snapshot = value; },
  };
};

const dispatchedMessage = (harness: ReturnType<typeof createHarness>, call = 0): AgentInputUserMessage =>
  (harness.backend.dispatchUserInput.mock.calls[call]![0] as AgentRunBackendInputDispatch).message;

describe("AgentRun input preface (DS-003)", () => {
  it("combines the notice into one start_turn dispatch of an idle run's next input, delivered with the turn id", async () => {
    const port = createPrefacePort();
    const harness = createHarness({ inputPreface: port });
    const input = new AgentInputUserMessage("Please review PR 12.", SenderType.AGENT, null, { input_origin: "inter_agent_delivery" });

    await harness.run.postUserMessage(input);

    await vi.waitFor(() => expect(port.prefaceDelivered).toHaveBeenCalledOnce());
    expect(harness.backend.dispatchUserInput).toHaveBeenCalledOnce();
    const dispatch = harness.backend.dispatchUserInput.mock.calls[0]![0] as AgentRunBackendInputDispatch;
    expect(dispatch.kind).toBe("start_turn");
    expect(dispatch.message.content).toBe(`${NOTICE}\n\nPlease review PR 12.`);
    expect(dispatch.message.senderType).toBe(SenderType.AGENT);
    expect(dispatch.message.metadata.input_origin).toBe("inter_agent_delivery");
    expect(readPlatformInputPreface(dispatch.message.metadata)).toEqual({
      // autobyteus-526: the notice's one id is the preface's: on the message, and on the published notice below.
      originalContent: "Please review PR 12.", notices: [{ content: NOTICE, senderId: SENDER, noticeId: "preface-1", recordAsNotice: true }],
    });
    expect(port.prefaceDelivered).toHaveBeenCalledWith(harness.run, expect.objectContaining({ id: "preface-1" }), "turn-1");
    expect(port.prefaceReturned).not.toHaveBeenCalled();
    // The turn starts: the input's row (the admitted input, unchanged), then the notice it carried (autobyteus-688 C-3).
    await harness.emit([{ eventType: AgentRunEventType.TURN_STARTED, runId: harness.run.runId, statusHint: null, payload: { turnId: "turn-1", turn_id: "turn-1", origin: "input" } }]);
    await vi.waitFor(() => expect(harness.published.some((value) => value.eventType === AgentRunEventType.SYSTEM_TASK_NOTIFICATION)).toBe(true));
    // The run's status (no row, not the turn's output) may come between; the order is of the turn's own events.
    const turn = harness.published.slice(harness.published.findIndex((value) => value.eventType === AgentRunEventType.TURN_STARTED))
      .filter((value) => value.eventType !== AgentRunEventType.AGENT_STATUS);
    expect(turn.slice(0, 3).map((value) => value.eventType)).toEqual([AgentRunEventType.TURN_STARTED,
      AgentRunEventType.INTER_AGENT_MESSAGE, AgentRunEventType.SYSTEM_TASK_NOTIFICATION]);
    expect(turn[1]!.payload).toMatchObject({ turn_id: "turn-1", content: "Please review PR 12." });
    expect(turn[2]!.payload).toEqual({ sender_id: SENDER, content: NOTICE, message_id: "preface-1", turn_id: "turn-1" });
  });

  it("combines the notice into an append when the next input arrives mid-turn on an append-capable runtime", async () => {
    const port = createPrefacePort(null);
    const dispatchUserInput = vi.fn()
      .mockResolvedValueOnce({ forwarded: true, turnId: "turn-A" })
      .mockResolvedValueOnce({ forwarded: true, turnId: "turn-A" });
    const harness = createHarness({ append: "supported", dispatchUserInput, inputPreface: port });
    await harness.run.postUserMessage(new AgentInputUserMessage("A"));
    await harness.emit([event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-A", origin: "input" })]);
    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenCalledTimes(1));
    harness.setSnapshot({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: "turn-A" } });
    port.takePrefaces.mockResolvedValueOnce([{ id: "preface-2", text: NOTICE, presentation: { senderId: SENDER, content: NOTICE } }]);

    await harness.run.postUserMessage(new AgentInputUserMessage("B"));

    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenCalledTimes(2));
    expect(dispatchUserInput.mock.calls[1]![0]).toMatchObject({ kind: "append_to_active_turn", turnId: "turn-A" });
    expect(dispatchedMessage(harness, 1).content).toBe(`${NOTICE}\n\nB`);
    await vi.waitFor(() => expect(port.prefaceDelivered).toHaveBeenCalledWith(harness.run, expect.objectContaining({ id: "preface-2" }), "turn-A"));
  });

  const source = (id: string) => {
    const notice = { id, text: id, presentation: { senderId: "system." + id, content: id } };
    let pending = true;
    return {
      notice, runPublished: vi.fn(), runReleased: vi.fn(),
      takePreface: vi.fn(async () => {
        if (!pending) return null;
        pending = false;
        return notice;
      }),
      prefaceDelivered: vi.fn(),
      prefaceReturned: vi.fn(() => { pending = true; }),
    };
  };

  it("takes all six sources exactly once and settles each notice only with its own source", async () => {
    const names = ["hand-over", "reminder", "tools", "skills", "background", "team"];
    const sources = names.map(source);
    const harness = createHarness({ inputPreface: new AgentRunPlatformNotices(sources) });
    await harness.run.postUserMessage(new AgentInputUserMessage("Continue."));
    await vi.waitFor(() => expect(sources.at(-1)!.prefaceDelivered).toHaveBeenCalledOnce());
    expect(harness.backend.dispatchUserInput).toHaveBeenCalledOnce();
    const message = dispatchedMessage(harness);
    expect(message.content).toBe([...names, "Continue."].join("\n\n"));
    expect(readPlatformInputPreface(message.metadata)?.notices.map((n) => [n.noticeId, n.senderId]))
      .toEqual(names.map((name) => [name, "system." + name]));
    for (const owner of sources) {
      expect(owner.takePreface).toHaveBeenCalledOnce();
      expect(owner.prefaceDelivered.mock.calls).toEqual([[harness.run, owner.notice, "turn-1"]]);
      expect(owner.prefaceReturned).not.toHaveBeenCalled();
    }
  });

  it.each(["take", "settle"])("one source failing to %s does not block delivery to the others", async (failure) => {
    const tools = source("tools"), skills = source("skills");
    const error = new Error("source unavailable");
    if (failure === "take") tools.takePreface.mockRejectedValueOnce(error);
    else tools.prefaceDelivered.mockImplementationOnce(() => { throw error; });
    const harness = createHarness({ inputPreface: new AgentRunPlatformNotices([tools, skills]) });
    await harness.run.postUserMessage(new AgentInputUserMessage("Go."));
    await vi.waitFor(() => expect(skills.prefaceDelivered).toHaveBeenCalledOnce());
    expect(dispatchedMessage(harness).content).toBe(failure === "take" ? "skills\n\nGo." : "tools\n\nskills\n\nGo.");
  });

  it("returns both undelivered notices and retries both on the next input", async () => {
    const tools = source("tools"), skills = source("skills");
    const dispatchUserInput = vi.fn()
      .mockResolvedValueOnce({ forwarded: false, code: "REJECTED", message: "no", turnId: null })
      .mockResolvedValueOnce({ forwarded: true, turnId: "turn-2" });
    const harness = createHarness({ dispatchUserInput, inputPreface: new AgentRunPlatformNotices([tools, skills]) });
    await harness.run.postUserMessage(new AgentInputUserMessage("first"));
    await vi.waitFor(() => expect(skills.prefaceReturned).toHaveBeenCalledOnce());
    expect(dispatchedMessage(harness).content).toBe("tools\n\nskills\n\nfirst");
    for (const owner of [tools, skills]) {
      expect(owner.prefaceReturned.mock.calls).toEqual([[harness.run, owner.notice]]);
      expect(owner.prefaceDelivered).not.toHaveBeenCalled();
    }
    expect(harness.published.some((value) => value.eventType === AgentRunEventType.SYSTEM_TASK_NOTIFICATION)).toBe(false);

    await harness.run.postUserMessage(new AgentInputUserMessage("second"));
    await vi.waitFor(() => expect(skills.prefaceDelivered).toHaveBeenCalledOnce());
    expect(dispatchedMessage(harness, 1).content).toBe("tools\n\nskills\n\nsecond");
    for (const owner of [tools, skills]) {
      expect(owner.prefaceDelivered.mock.calls).toEqual([[harness.run, owner.notice, "turn-2"]]);
    }
  });

  it("returns the notice when the dispatch fails, and an undelivered append retried as a start carries it again", async () => {
    const failing = createPrefacePort();
    const failingHarness = createHarness({
      dispatchUserInput: vi.fn().mockRejectedValueOnce(new Error("socket closed")),
      inputPreface: failing,
    });
    await failingHarness.run.postUserMessage(new AgentInputUserMessage("lost"));
    await vi.waitFor(() => expect(failing.prefaceReturned).toHaveBeenCalledOnce());
    expect(failing.prefaceDelivered).not.toHaveBeenCalled();

    const port = createPrefacePort(null);
    const dispatchUserInput = vi.fn()
      .mockResolvedValueOnce({ forwarded: true, turnId: "turn-A" })
      .mockResolvedValueOnce({ forwarded: false, code: "CLAUDE_APPEND_TURN_MISMATCH", turnId: null, undeliveredRetryAsStart: true })
      .mockResolvedValueOnce({ forwarded: true, turnId: "turn-B" });
    const harness = createHarness({ append: "supported", dispatchUserInput, inputPreface: port });
    await harness.run.postUserMessage(new AgentInputUserMessage("A"));
    await harness.emit([event(harness.run.runId, AgentRunEventType.TURN_STARTED, { turn_id: "turn-A", origin: "input" })]);
    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenCalledTimes(1));
    harness.setSnapshot({ availability: "active", phase: "running", currentTurn: { kind: "IDENTIFIED", turnId: "turn-A" } });
    port.takePrefaces.mockResolvedValueOnce([{ id: "preface-3", text: NOTICE, presentation: { senderId: SENDER, content: NOTICE } }]);
    await harness.run.postUserMessage(new AgentInputUserMessage("B"));
    await vi.waitFor(() => expect(port.prefaceReturned).toHaveBeenCalledOnce());

    harness.setSnapshot({ availability: "active", phase: "idle", currentTurn: { kind: "NONE" } });
    await harness.emit([event(harness.run.runId, AgentRunEventType.TURN_COMPLETED, { turn_id: "turn-A" })]);
    await vi.waitFor(() => expect(dispatchUserInput).toHaveBeenCalledTimes(3));
    expect(dispatchUserInput.mock.calls[2]![0]).toMatchObject({ kind: "start_turn" });
    expect(dispatchedMessage(harness, 2).content).toBe(`${NOTICE}\n\nB`);
    await vi.waitFor(() => expect(port.prefaceDelivered).toHaveBeenCalledWith(harness.run, expect.objectContaining({ id: "preface-3" }), "turn-B"));
  });

  it("carries the notice on a reserved input once its reservation is committed", async () => {
    const port = createPrefacePort();
    const harness = createHarness({ inputPreface: port });
    const reservation = await harness.run.reserveUserMessage(new AgentInputUserMessage("reserved task"));
    if (!reservation.reserved) throw new Error("Expected reservation.");
    expect(port.takePrefaces).not.toHaveBeenCalled();

    reservation.reservation.commit().release();

    await vi.waitFor(() => expect(port.prefaceDelivered).toHaveBeenCalledOnce());
    expect(dispatchedMessage(harness).content).toBe(`${NOTICE}\n\nreserved task`);
  });

  // autobyteus-654 I1: a preface the conversation shows another way (the runtime hand-over) travels tagged so memory keeps
  // no notice row for it; other prefaces keep the default.
  it("combinePrefaces carries the preface's recordAsNotice: false on the message; absent stays absent", () => {
    const dispatch = { kind: "start_turn", message: new AgentInputUserMessage("Carry on.", SenderType.USER, null, {}) } as AgentRunBackendInputDispatch;
    const handover = { id: "h-1", text: "[System: runtime hand-over] …", presentation: { senderId: "system.runtime_handover", content: "Runtime changed" }, recordAsNotice: false };
    const skill = { id: "s-1", text: NOTICE, presentation: { senderId: SENDER, content: NOTICE } };
    const combined = combinePrefaces(dispatch, [handover, skill]).message;
    expect(readPlatformInputPreface(combined.metadata)?.notices.map((n) => n.recordAsNotice)).toEqual([false, true]);
    expect(combined.metadata.platform_input_preface).toMatchObject({ notices: [
      expect.objectContaining({ record_as_notice: false }), expect.not.objectContaining({ record_as_notice: expect.anything() }),
    ] });
    expect(canCarryPreface(combined)).toBe(false);
  });

  it("does not preface tool continuations", () => {
    expect(canCarryPreface(new AgentInputUserMessage("result", SenderType.TOOL))).toBe(false);
  });

  it("dispatches the input unchanged when the port fails (REQ-013)", async () => {
    const port = createPrefacePort();
    port.takePrefaces.mockRejectedValueOnce(new Error("store unavailable"));
    const harness = createHarness({ inputPreface: port });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    await harness.run.postUserMessage(new AgentInputUserMessage("still delivered"));

    await vi.waitFor(() => expect(harness.backend.dispatchUserInput).toHaveBeenCalledOnce());
    expect(dispatchedMessage(harness).content).toBe("still delivered");
    expect(port.prefaceDelivered).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("dispatches nothing and takes no notice while a compaction block holds the turn", async () => {
    const port = createPrefacePort();
    let block = {
      operationId: "op-1", failureEpoch: 1, heldTurnId: "turn-0",
      state: "awaiting_user", code: "COMPACTION_FAILED", message: "Compaction failed.",
    };
    const compactionRecovery = {
      kind: "supported" as const,
      getSnapshot: () => block,
      authorize: vi.fn(async () => { block = { ...block, state: "authorized" }; return "accepted"; }),
    };
    const harness = createHarness({ inputPreface: port, compactionRecovery });

    await harness.run.postUserMessage(new AgentInputUserMessage("retry the compaction"));

    await vi.waitFor(() => expect(compactionRecovery.authorize).toHaveBeenCalledOnce());
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(harness.backend.dispatchUserInput).not.toHaveBeenCalled();
    expect(port.takePrefaces).not.toHaveBeenCalled();
  });
});
