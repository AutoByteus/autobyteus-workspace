import { describe, expect, it } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { AgentRunInputAdmissionState } from "../../../../../src/agent-execution/input/agent-run-input-admission-state.js";
import type { AgentRunInputLifecycle } from "../../../../../src/agent-execution/input/agent-run-input-contract.js";

const SUPPORTED = { activeTurnAppend: "supported" } as const;
const UNSUPPORTED = { activeTurnAppend: "unsupported" } as const;
const NONE = { kind: "NONE" } as const;
const turn = (turnId: string) => ({ kind: "IDENTIFIED", turnId }) as const;

const createState = () => {
  const state = new AgentRunInputAdmissionState();
  const facts = new Map<string, AgentRunInputLifecycle[]>();
  const admit = (content: string) => {
    const log: AgentRunInputLifecycle[] = [];
    facts.set(content, log);
    const admission = state.admit(new AgentInputUserMessage(content), (fact) => log.push(fact), true);
    if (!admission.accepted) throw new Error(admission.code);
    return admission.entrySequence;
  };
  /** start_turn A forwarded into `turnId` (the IMP-DI-001 precondition). */
  const startTurn = (content: string, turnId: string) => {
    admit(content);
    const claim = state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: SUPPORTED })!;
    expect(claim.dispatch.kind).toBe("start_turn");
    state.observeTurnStarted(turnId, "input");
    expect(state.applyDispatchResult(claim, { forwarded: true, turnId })).toEqual({ forwarded: true, turnId });
  };
  const kinds = (content: string) => facts.get(content)!.map((fact) => fact.kind);
  return { state, admit, startTurn, facts, kinds };
};

describe("AgentRunInputAdmissionState active-turn append claim (SR-011, AC-015)", () => {
  it("appends input posted while an earlier input's turn runs instead of waiting (IMP-DI-001 repro)", () => {
    const { state, admit, startTurn } = createState();
    startTurn("A", "turn-A");
    admit("B");

    const claim = state.claimNext({ activeTurn: turn("turn-A"), hasPendingTurnStart: false, capabilities: SUPPORTED });

    expect(claim?.dispatch).toEqual({
      kind: "append_to_active_turn",
      turnId: "turn-A",
      message: expect.objectContaining({ content: "B" }),
    });
  });

  it("appends B then C in order and resolves each exactly once at the turn terminal", () => {
    const { state, admit, startTurn, kinds } = createState();
    startTurn("A", "turn-A");
    admit("B");
    admit("C");
    const selection = { activeTurn: turn("turn-A"), hasPendingTurnStart: false, capabilities: SUPPORTED };

    const claimB = state.claimNext(selection)!;
    expect(state.claimNext(selection)).toBeNull(); // one active claim at a time
    state.applyDispatchResult(claimB, { forwarded: true, turnId: "turn-A" });
    const claimC = state.claimNext(selection)!;
    expect(claimC.dispatch.message.content).toBe("C");
    state.applyDispatchResult(claimC, { forwarded: true, turnId: "turn-A" });
    state.observeTurnTerminal({ kind: "completed", turnId: "turn-A" });
    state.observeTurnTerminal({ kind: "completed", turnId: "turn-A" });

    for (const content of ["A", "B", "C"]) {
      expect(kinds(content).filter((kind) => kind === "completed")).toHaveLength(1);
    }
    expect(kinds("B")).toEqual(["admitted", "forwarded", "turn_associated", "completed"]);
  });

  it("stops at a reservation ahead of the next queued input, preserving FIFO order", () => {
    const { state, admit, startTurn } = createState();
    startTurn("A", "turn-A");
    const reserved = state.reserve(new AgentInputUserMessage("reserved"), null, true);
    admit("B");

    expect(reserved.accepted).toBe(true);
    expect(state.claimNext({ activeTurn: turn("turn-A"), hasPendingTurnStart: false, capabilities: SUPPORTED })).toBeNull();
  });

  it("does not skip entries forwarded into a different turn, and blocks while a turn start is pending", () => {
    const { state, admit, startTurn } = createState();
    startTurn("A", "turn-A");
    admit("B");

    expect(state.claimNext({ activeTurn: turn("turn-provider"), hasPendingTurnStart: false, capabilities: SUPPORTED })).toBeNull();
    expect(state.claimNext({ activeTurn: turn("turn-A"), hasPendingTurnStart: true, capabilities: SUPPORTED })).toBeNull();
    expect(state.claimNext({ activeTurn: { kind: "ANONYMOUS" }, hasPendingTurnStart: false, capabilities: SUPPORTED })).toBeNull();
  });

  it("keeps runtimes without append support waiting until the turn terminal", () => {
    const { state, admit, startTurn } = createState();
    startTurn("A", "turn-A");
    admit("B");

    expect(state.claimNext({ activeTurn: turn("turn-A"), hasPendingTurnStart: false, capabilities: UNSUPPORTED })).toBeNull();
    state.observeTurnTerminal({ kind: "completed", turnId: "turn-A" });
    expect(state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: UNSUPPORTED })?.dispatch.kind).toBe("start_turn");
  });
});

describe("AgentRunInputAdmissionState definitely-undelivered append (AC-016)", () => {
  it("requeues a proven-undelivered append without failing it and starts it after the terminal, with no retry loop", () => {
    const { state, admit, startTurn, kinds } = createState();
    startTurn("A", "turn-A");
    admit("B");
    admit("C");
    const selection = { activeTurn: turn("turn-A"), hasPendingTurnStart: false, capabilities: SUPPORTED };
    const claimB = state.claimNext(selection)!;

    expect(state.applyDispatchResult(claimB, {
      forwarded: false,
      code: "CLAUDE_APPEND_TURN_MISMATCH",
      turnId: null,
      undeliveredRetryAsStart: true,
    })).toEqual({ forwarded: false });

    expect(kinds("B")).toEqual(["admitted"]);
    expect(state.claimNext(selection)).toBeNull(); // B stays first and is never appended into turn-A again
    state.observeTurnTerminal({ kind: "completed", turnId: "turn-A" });
    const restart = state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: SUPPORTED })!;
    expect(restart.dispatch).toEqual({ kind: "start_turn", message: expect.objectContaining({ content: "B" }) });
  });

  it.each(["completed", "failed"] as const)(
    "does not carry the targeted turn's %s terminal, observed while the append was in flight, into the next turn (CR-001)",
    (terminalKind) => {
      const { state, admit, startTurn, kinds, facts } = createState();
      startTurn("A", "turn-A");
      admit("B");
      const claimB = state.claimNext({ activeTurn: turn("turn-A"), hasPendingTurnStart: false, capabilities: SUPPORTED })!;
      // Normal Claude ordering: the tracker settles turn-A, its terminal is observed, then the append is rejected.
      if (terminalKind === "completed") state.observeTurnTerminal({ kind: "completed", turnId: "turn-A" });
      else state.observeTurnFailure({ turnId: "turn-A", code: "RUNTIME_TURN_FAILED", message: "turn-A failed" });
      state.applyDispatchResult(claimB, { forwarded: false, turnId: null, undeliveredRetryAsStart: true });

      const restart = state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: SUPPORTED })!;
      expect(restart.dispatch.kind).toBe("start_turn");
      state.observeTurnStarted("turn-B", "input");
      state.applyDispatchResult(restart, { forwarded: true, turnId: "turn-B" });
      expect(kinds("B")).toEqual(["admitted", "forwarded", "turn_associated"]);

      state.observeTurnTerminal({ kind: "completed", turnId: "turn-B" });
      expect(facts.get("B")!.slice(-1)).toEqual([{ kind: "completed", turnId: "turn-B" }]);
      expect(kinds("B").filter((kind) => kind === "completed" || kind === "failed")).toHaveLength(1);
    },
  );

  it("may append a requeued input into a different later turn", () => {
    const { state, admit, startTurn } = createState();
    startTurn("A", "turn-A");
    admit("B");
    const claimB = state.claimNext({ activeTurn: turn("turn-A"), hasPendingTurnStart: false, capabilities: SUPPORTED })!;
    state.applyDispatchResult(claimB, { forwarded: false, turnId: null, undeliveredRetryAsStart: true });
    state.observeTurnTerminal({ kind: "completed", turnId: "turn-A" });

    const claim = state.claimNext({ activeTurn: turn("turn-provider"), hasPendingTurnStart: false, capabilities: SUPPORTED });

    expect(claim?.dispatch).toMatchObject({ kind: "append_to_active_turn", turnId: "turn-provider" });
  });

  it("still fails an ambiguous append rejection visibly", () => {
    const { state, admit, startTurn, facts } = createState();
    startTurn("A", "turn-A");
    admit("B");
    const claimB = state.claimNext({ activeTurn: turn("turn-A"), hasPendingTurnStart: false, capabilities: SUPPORTED })!;

    state.applyDispatchResult(claimB, { forwarded: false, code: "CODEX_TURN_STEER_REJECTED", message: "rejected", turnId: null });

    expect(facts.get("B")!.at(-1)).toMatchObject({ kind: "failed", code: "CODEX_TURN_STEER_REJECTED" });
  });

  // autobyteus-695: a start the runtime proves undelivered (its own turn runs) keeps the entry at its FIFO place.
  it("requeues an undelivered start_turn at its FIFO place, before a later input", () => {
    const { state, admit, kinds } = createState();
    admit("A");
    const claim = state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: SUPPORTED })!;

    expect(state.applyDispatchResult(claim, { forwarded: false, code: "X", message: "x", turnId: null, undeliveredRetryAsStart: true }))
      .toEqual({ forwarded: false });
    admit("B");

    expect(kinds("A")).toEqual(["admitted"]);
    expect(state.pendingSnapshot().map((entry) => [entry.content, entry.state])).toEqual([["A", "queued"], ["B", "queued"]]);
    expect(state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: SUPPORTED })!.dispatch.message.content).toBe("A");
  });
});

describe("AgentRunInputAdmissionState undelivered input under a root shutdown (autobyteus-90 AR-002)", () => {
  const undelivered = { forwarded: false, code: "AUTOBYTEUS_TURN_NOT_ACCEPTING_INPUT", message: "ended",
    turnId: null, undeliveredRetryAsStart: true as const };

  it("cancels an append the turn refused after the fence: no next turn starts with it", async () => {
    const { state, admit, startTurn, facts } = createState();
    startTurn("A", "turn-A");
    admit("B");
    const claimB = state.claimNext({ activeTurn: turn("turn-A"), hasPendingTurnStart: false, capabilities: SUPPORTED })!;
    state.fenceForRootShutdown();
    state.observeTurnTerminal({ kind: "interrupted", turnId: "turn-A" });

    expect(state.applyDispatchResult(claimB, undelivered)).toEqual({ forwarded: false });
    expect(facts.get("B")!.at(-1)).toEqual({ kind: "cancelled", code: "AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD" });
    expect(state.pendingSnapshot()).toEqual([]);
    expect(state.isQuiescentNow).toBe(true);
    await expect(state.waitForQuiescence()).resolves.toBeUndefined();
  });

  it("cancels an undelivered start_turn after the fence too", () => {
    const { state, admit, facts } = createState();
    admit("A");
    const claim = state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: SUPPORTED })!;
    state.fenceForRootShutdown();

    state.applyDispatchResult(claim, undelivered);

    expect(facts.get("A")!.at(-1)).toEqual({ kind: "cancelled", code: "AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD" });
    expect(state.isQuiescentNow).toBe(true);
  });

  it("without the fence (graceful quiesce) the refused append is requeued, so it is still delivered", () => {
    const { state, admit, startTurn, kinds } = createState();
    startTurn("A", "turn-A");
    admit("B");
    const claimB = state.claimNext({ activeTurn: turn("turn-A"), hasPendingTurnStart: false, capabilities: SUPPORTED })!;

    state.applyDispatchResult(claimB, undelivered);

    expect(kinds("B")).toEqual(["admitted"]);
    expect(state.pendingSnapshot().map((entry) => [entry.content, entry.state])).toEqual([["A", "forwarded"], ["B", "queued"]]);
  });
});

/**
 * autobyteus-695: a turn the runtime started on its own is no message's turn (REQ-001); a start the message caused must
 * still match (REQ-002, AC-004); a refused start is requeued only when the claim saw no start of its own (R-1).
 */
describe("AgentRunInputAdmissionState turn origin and refused starts (autobyteus-695)", () => {
  const claimStart = (state: AgentRunInputAdmissionState) => {
    const claim = state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: UNSUPPORTED })!;
    expect(claim.dispatch.kind).toBe("start_turn");
    return claim;
  };
  const refused = { forwarded: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT", message: "own turn",
    turnId: null, undeliveredRetryAsStart: true as const };

  it("never takes a provider-origin start as the claim's turn: the backend's result decides", () => {
    const { state, admit, kinds, facts } = createState();
    admit("A");
    const claim = claimStart(state);
    state.observeTurnStarted("own-1", "provider");
    state.observeTurnTerminal({ kind: "completed", turnId: "own-1" });
    state.observeTurnStarted("own-2", "provider");

    expect(state.applyDispatchResult(claim, { forwarded: true, turnId: "turn-A" })).toEqual({ forwarded: true, turnId: "turn-A" });
    expect(kinds("A")).toEqual(["admitted", "forwarded", "turn_associated"]);
    state.observeTurnTerminal({ kind: "completed", turnId: "turn-A" });
    expect(facts.get("A")!.at(-1)).toEqual({ kind: "completed", turnId: "turn-A" });
  });

  it("does not associate a forwarded, unassociated entry with a provider-origin start", () => {
    const { state, admit, kinds } = createState();
    admit("A");
    state.applyDispatchResult(claimStart(state), { forwarded: true, turnId: null });
    state.observeTurnStarted("own-1", "provider");
    expect(kinds("A")).toEqual(["admitted", "forwarded"]);
    state.observeTurnStarted("turn-A", "input");
    expect(kinds("A")).toEqual(["admitted", "forwarded", "turn_associated"]);
  });

  it("still fails an input-origin start that differs from the backend's result (AC-004)", () => {
    const { state, admit, facts } = createState();
    admit("A");
    const claim = claimStart(state);
    state.observeTurnStarted("turn-A", "input");

    expect(state.applyDispatchResult(claim, { forwarded: true, turnId: "turn-B" })).toEqual({ forwarded: false });
    expect(facts.get("A")!.at(-1)).toEqual({ kind: "failed", code: "AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION",
      message: "Provider input result conflicted with the canonical turn identity.", turnId: "turn-A" });
  });

  it("still fails two input-origin starts during one claim (AC-004 alternate)", () => {
    const { state, admit, facts } = createState();
    admit("A");
    const claim = claimStart(state);
    state.observeTurnStarted("turn-A", "input");
    state.observeTurnStarted("turn-B", "input");
    state.applyDispatchResult(claim, { forwarded: true, turnId: "turn-A" });
    expect(facts.get("A")!.at(-1)).toMatchObject({ kind: "failed", code: "AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION",
      message: "Provider published conflicting canonical turn-start identities." });
  });

  it("takes the refusal path only when the claim saw no start of its own (R-1)", () => {
    const { state, admit, facts } = createState();
    admit("A");
    const claim = claimStart(state);
    state.observeTurnStarted("turn-A", "input");
    state.applyDispatchResult(claim, refused);
    expect(facts.get("A")!.at(-1)).toMatchObject({ kind: "failed", code: "AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION",
      message: "Provider rejected input after publishing a canonical turn start.", turnId: "turn-A" });
  });
});

describe("AgentRunInputAdmissionState messages waiting in the running turn (autobyteus-925)", () => {
  const running = { activeTurn: turn("turn-A"), hasPendingTurnStart: false, capabilities: SUPPORTED };
  const idle = { activeTurn: NONE, hasPendingTurnStart: false, capabilities: SUPPORTED };
  const taken = { forwarded: true, turnId: "turn-A" } as const;
  const refused = { forwarded: false, code: "AUTOBYTEUS_TURN_NOT_ACCEPTING_INPUT", message: "ended",
    turnId: null, undeliveredRetryAsStart: true as const };

  /** A runs turn-A; B and C are offered to it and wait there. */
  const twoWaiting = () => {
    const harness = createState();
    harness.startTurn("A", "turn-A");
    harness.admit("B");
    harness.admit("C");
    const offer = () => {
      const claim = harness.state.claimNext(running)!;
      expect(harness.state.keepWaitingInTurn(claim)).toBe(true);
      return claim;
    };
    const claimB = offer();
    const claimC = offer();
    const pending = () => harness.state.pendingSnapshot().map((entry) => [entry.content, entry.state]);
    return { ...harness, claimB, claimC, pending };
  };

  it("frees the claim, so the next message is offered to the same turn; both show as queued", () => {
    const { state, claimB, claimC, pending } = twoWaiting();

    expect([claimB.dispatch.message.content, claimC.dispatch.message.content]).toEqual(["B", "C"]);
    expect(claimC.dispatch.kind).toBe("append_to_active_turn");
    expect(pending()).toEqual([["A", "forwarded"], ["B", "queued"], ["C", "queued"]]);
    expect([state.awaitsResult(claimB), state.awaitsResult(claimC)]).toEqual([true, true]);
    expect(state.claimNext(running)).toBeNull(); // nothing left to offer
  });

  it("finishes each taken message once at the turn's terminal", () => {
    const { state, claimB, claimC, kinds } = twoWaiting();

    state.applyDispatchResult(claimB, taken);
    state.applyDispatchResult(claimC, taken);
    state.observeTurnTerminal({ kind: "completed", turnId: "turn-A" });

    for (const content of ["B", "C"]) {
      expect(kinds(content)).toEqual(["admitted", "forwarded", "turn_associated", "completed"]);
    }
    expect([state.awaitsResult(claimB), state.awaitsResult(claimC)]).toEqual([false, false]);
    expect(state.isQuiescentNow).toBe(true);
  });

  it("gives a message taken before the turn ended its end, though the result comes after the terminal", () => {
    const { state, claimB, claimC, kinds } = twoWaiting();

    state.observeTurnTerminal({ kind: "completed", turnId: "turn-A" });
    expect(kinds("B")).toEqual(["admitted"]);
    state.applyDispatchResult(claimB, taken);
    state.applyDispatchResult(claimC, taken);

    expect(kinds("B")).toEqual(["admitted", "forwarded", "turn_associated", "completed"]);
    expect(kinds("C")).toEqual(["admitted", "forwarded", "turn_associated", "completed"]);
  });

  it("queues refused messages again in their order, whichever answer comes first, and drops the old turn's terminal", () => {
    const { state, claimB, claimC, kinds, pending } = twoWaiting();
    state.observeTurnTerminal({ kind: "interrupted", turnId: "turn-A" });

    state.applyDispatchResult(claimC, refused);
    state.applyDispatchResult(claimB, refused);

    expect(pending()).toEqual([["B", "queued"], ["C", "queued"]]);
    expect([kinds("B"), kinds("C")]).toEqual([["admitted"], ["admitted"]]);
    const restart = state.claimNext(idle)!;
    expect(restart.dispatch.kind).toBe("start_turn");
    expect(restart.dispatch.message.content).toBe("B");
  });

  it("fails a taken message of a turn that failed while it waited, and queues a refused one again", () => {
    const { state, claimB, claimC, facts, kinds } = twoWaiting();
    state.observeTurnFailure({ turnId: "turn-A", code: "TURN_FAILED", message: "boom" });
    expect([kinds("B"), kinds("C")]).toEqual([["admitted"], ["admitted"]]);

    state.applyDispatchResult(claimB, taken);
    state.applyDispatchResult(claimC, refused);

    expect(facts.get("B")!.at(-1)).toMatchObject({ kind: "failed", code: "TURN_FAILED" });
    expect(state.pendingSnapshot().map((entry) => entry.content)).toEqual(["C"]);
  });

  it("fails a waiting message whose dispatch failed", () => {
    const { state, claimB, facts } = twoWaiting();

    state.applyDispatchFailure(claimB, new Error("intake broke"));

    expect(facts.get("B")!.at(-1)).toMatchObject({ kind: "failed", code: "RUNTIME_COMMAND_FAILED" });
  });

  it("fails every waiting message at a runtime failure and ignores the later answers", () => {
    const { state, claimB, claimC, facts, kinds } = twoWaiting();

    state.observeRuntimeFailure({ code: "RUNTIME_GONE", message: "gone" });

    for (const content of ["B", "C"]) expect(facts.get(content)!.at(-1)).toMatchObject({ kind: "failed", code: "RUNTIME_GONE" });
    expect([state.awaitsResult(claimB), state.awaitsResult(claimC)]).toEqual([false, false]);
    expect(state.keepWaitingInTurn(claimB)).toBe(false);
    expect(state.applyDispatchResult(claimB, taken)).toEqual({ forwarded: false });
    expect(kinds("B")).toEqual(["admitted", "failed"]);
    expect(state.isQuiescentNow).toBe(true);
  });

  it("keeps waiting messages through a root shutdown fence and cancels the refused ones", async () => {
    const { state, claimB, claimC, facts } = twoWaiting();
    state.fenceForRootShutdown();
    state.observeTurnTerminal({ kind: "interrupted", turnId: "turn-A" });
    expect(state.isQuiescentNow).toBe(false);

    state.applyDispatchResult(claimB, refused);
    state.applyDispatchResult(claimC, refused);

    for (const content of ["B", "C"]) {
      expect(facts.get(content)!.at(-1)).toEqual({ kind: "cancelled", code: "AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD" });
    }
    await expect(state.waitForQuiescence()).resolves.toBeUndefined();
  });

  it("is not quiescent while a message waits in a turn", () => {
    const { state, claimB, claimC } = twoWaiting();
    state.observeTurnTerminal({ kind: "completed", turnId: "turn-A" });

    expect(state.tryQuiesceIfAlreadyQuiescent()).toBe(false);
    state.applyDispatchResult(claimB, taken);
    expect(state.isQuiescentNow).toBe(false);
    state.applyDispatchResult(claimC, taken);
    expect(state.tryQuiesceIfAlreadyQuiescent()).toBe(true);
  });
});
