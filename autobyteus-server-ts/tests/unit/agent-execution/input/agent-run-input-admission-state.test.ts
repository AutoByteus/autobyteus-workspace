import { describe, expect, it } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { AgentRunInputAdmissionState } from "../../../../src/agent-execution/input/agent-run-input-admission-state.js";
import type { AgentRunInputLifecycle } from "../../../../src/agent-execution/input/agent-run-input-contract.js";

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

  // autobyteus-695: an undelivered start must name the runtime turn it waits for; without one it is a backend bug.
  it("fails an undelivered start_turn without a blocking turn loudly", () => {
    const { state, admit, facts } = createState();
    admit("A");
    const claim = state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: SUPPORTED })!;

    state.applyDispatchResult(claim, { forwarded: false, code: "X", message: "x", turnId: null, undeliveredRetryAsStart: true });

    expect(facts.get("A")!.at(-1)).toEqual({ kind: "failed", code: "AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION",
      message: "Runtime refused a turn start without naming the turn it waits for.", turnId: null });
    expect(state.isQuiescentNow).toBe(true);
  });
});

/**
 * autobyteus-695: a turn the runtime started on its own is no message's turn (REQ-001); a start the message caused must
 * still match (REQ-002, AC-004); a start refused while the runtime runs its own turn waits for that turn's end at its
 * FIFO place (REQ-003, AC-005 at the admission; SR-002, ARCH-REV-001 AR-001, R-1).
 */
describe("AgentRunInputAdmissionState turn origin and refused starts (autobyteus-695)", () => {
  const claimStart = (state: AgentRunInputAdmissionState) => {
    const claim = state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: UNSUPPORTED })!;
    expect(claim.dispatch.kind).toBe("start_turn");
    return claim;
  };
  const refusedFor = (turnId: string) => ({ forwarded: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT", message: "own turn",
    turnId: null, undeliveredRetryAsStart: true as const, blockingTurnId: turnId });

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

  it("keeps a refused start at its FIFO place, not claimable until its blocking turn ended; nothing overtakes it", () => {
    const { state, admit, kinds } = createState();
    admit("A");
    expect(state.applyDispatchResult(claimStart(state), refusedFor("own-1"))).toEqual({ forwarded: false });
    admit("B");
    expect(kinds("A")).toEqual(["admitted"]);
    // AgentRun has not seen the agent's turn: it believes the run is idle, and still claims nothing.
    expect(state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: UNSUPPORTED })).toBeNull();
    expect(state.queuedEntryCount).toBe(2);
    // Another turn's end does not release it.
    state.observeTurnTerminal({ kind: "completed", turnId: "other" });
    expect(state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: UNSUPPORTED })).toBeNull();

    state.observeTurnTerminal({ kind: "completed", turnId: "own-1" });
    const next = claimStart(state);
    expect(next.dispatch.message.content).toBe("A");
    expect(state.applyDispatchResult(next, { forwarded: true, turnId: "turn-A" })).toEqual({ forwarded: true, turnId: "turn-A" });
    expect(kinds("A")).toEqual(["admitted", "forwarded", "turn_associated"]);
  });

  it.each([
    ["interrupted", (state: AgentRunInputAdmissionState) => state.observeTurnTerminal({ kind: "interrupted", turnId: "own-1" })],
    ["failed", (state: AgentRunInputAdmissionState) => state.observeTurnFailure({ turnId: "own-1", code: "RUNTIME_TURN_FAILED", message: "x" })],
  ] as const)("releases a waiting start when its blocking turn ends %s", (_kind, end) => {
    const { state, admit } = createState();
    admit("A");
    state.applyDispatchResult(claimStart(state), refusedFor("own-1"));
    end(state);
    expect(claimStart(state).dispatch.message.content).toBe("A");
  });

  it("does not wait when the blocking turn ended while the claim was in flight", () => {
    const { state, admit } = createState();
    admit("A");
    const claim = claimStart(state);
    state.observeTurnStarted("own-1", "provider");
    state.observeTurnTerminal({ kind: "completed", turnId: "own-1" });
    state.applyDispatchResult(claim, refusedFor("own-1"));
    expect(claimStart(state).dispatch.message.content).toBe("A");
  });

  it("forgets the ends seen by an earlier claim: a later refusal naming that turn waits", () => {
    const { state, admit } = createState();
    admit("A");
    const first = claimStart(state);
    state.observeTurnTerminal({ kind: "completed", turnId: "own-1" });
    state.applyDispatchResult(first, { forwarded: true, turnId: "turn-A" });
    state.observeTurnTerminal({ kind: "completed", turnId: "turn-A" });
    admit("B");
    state.applyDispatchResult(claimStart(state), refusedFor("own-2"));
    expect(state.claimNext({ activeTurn: NONE, hasPendingTurnStart: false, capabilities: UNSUPPORTED })).toBeNull();
  });

  it("takes the refusal path only when the claim saw no start of its own (R-1)", () => {
    const { state, admit, facts } = createState();
    admit("A");
    const claim = claimStart(state);
    state.observeTurnStarted("turn-A", "input");
    state.applyDispatchResult(claim, refusedFor("own-1"));
    expect(facts.get("A")!.at(-1)).toMatchObject({ kind: "failed", code: "AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION",
      message: "Provider rejected input after publishing a canonical turn start.", turnId: "turn-A" });
  });

  it("fails a waiting start when the runtime fails", () => {
    const { state, admit, facts } = createState();
    admit("A");
    state.applyDispatchResult(claimStart(state), refusedFor("own-1"));
    state.observeRuntimeFailure({ code: "RUNTIME_GLOBAL_FAILURE", message: "gone" });
    expect(facts.get("A")!.at(-1)).toMatchObject({ kind: "failed", code: "RUNTIME_GLOBAL_FAILURE" });
    expect(state.isQuiescentNow).toBe(true);
  });
});
