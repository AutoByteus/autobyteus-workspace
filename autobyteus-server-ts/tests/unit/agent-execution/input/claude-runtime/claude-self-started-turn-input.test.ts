// autobyteus-695 (AC-001..AC-003): a user message whose start_turn dispatch is in flight while Claude starts and
// ends a turn on its own. Real ClaudeTurnTracker + real AgentRunInputAdmissionState, wired as AgentRun wires them:
// TURN_STARTED{turnId, origin} -> observeTurnStarted(turnId, origin). The Solution Designer's reproduction
// (ticket probe/), red on the base 45d6be03be (2 of 3), where TURN_STARTED carried no origin.
import { describe, expect, it } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { AgentRunInputAdmissionState } from "../../../../../src/agent-execution/input/agent-run-input-admission-state.js";
import type { AgentRunInputLifecycle } from "../../../../../src/agent-execution/input/agent-run-input-contract.js";
import { ClaudeTurnTracker } from "../../../../../src/agent-execution/backends/claude/session/claude-turn-tracker.js";
import { ClaudeBackgroundTaskRegistry } from "../../../../../src/agent-execution/backends/claude/session/claude-background-task-registry.js";

const setup = () => {
  const state = new AgentRunInputAdmissionState();
  const facts: AgentRunInputLifecycle[] = [];
  let n = 0;
  const tracker = new ClaudeTurnTracker({
    runId: "run",
    registry: new ClaudeBackgroundTaskRegistry(() => {}),
    createTurnId: () => `turn-${++n}`,
    listener: {
      turnStarted: (turnId, origin) => state.observeTurnStarted(turnId, origin),
      turnSettled: (turnId, settlement) => {
        if (settlement.kind === "completed") state.observeTurnTerminal({ kind: "completed", turnId });
      },
      notice: () => {}, turnContent: () => {}, turnResult: () => {}, anomaly: () => {},
    },
  });
  const admission = state.admit(new AgentInputUserMessage("Can you tell me the workflow?"), (f) => facts.push(f), true);
  if (!admission.accepted) throw new Error(admission.code);
  const claim = state.claimNext({ activeTurn: { kind: "NONE" }, hasPendingTurnStart: false, capabilities: { activeTurnAppend: "supported" } })!;
  expect(claim.dispatch.kind).toBe("start_turn");
  return { state, tracker, claim, facts };
};
const selfStartedTurnOpens = (t: ClaudeTurnTracker) => t.observe({ type: "system", subtype: "init" });
const selfStartedTurnEnds = (t: ClaudeTurnTracker) =>
  t.observe({ type: "result", subtype: "success", origin: { kind: "task-notification" } });

describe("autobyteus-695: a message sent while Claude starts a turn on its own", () => {
  it("is delivered when the self-started turn ends before the message reaches Claude", () => {
    const { state, tracker, claim, facts } = setup();
    selfStartedTurnOpens(tracker);   // "Claude started a turn on its own." (turn-1)
    selfStartedTurnEnds(tracker);    // turn-1 settles while the message is still on its way (preface await)
    const registration = tracker.registerInput({ kind: "start_turn" }); // the message opens turn-2
    expect(registration).toMatchObject({ accepted: true, turnId: "turn-2" });
    const result = state.applyDispatchResult(claim, { forwarded: true, turnId: "turn-2" });
    expect(facts.find((f) => f.kind === "failed")).toBeUndefined();
    expect(result).toEqual({ forwarded: true, turnId: "turn-2" });
  });

  it("is delivered into the self-started turn when that turn is still open", () => {
    const { state, tracker, claim, facts } = setup();
    selfStartedTurnOpens(tracker);
    const registration = tracker.registerInput({ kind: "start_turn" }); // joins turn-1
    expect(registration).toMatchObject({ accepted: true, turnId: "turn-1" });
    expect(state.applyDispatchResult(claim, { forwarded: true, turnId: "turn-1" })).toEqual({ forwarded: true, turnId: "turn-1" });
    expect(facts.find((f) => f.kind === "failed")).toBeUndefined();
  });

  it("is delivered when a second self-started turn is open by then (Monitor events)", () => {
    const { state, tracker, claim, facts } = setup();
    selfStartedTurnOpens(tracker); selfStartedTurnEnds(tracker);   // turn-1
    selfStartedTurnOpens(tracker);                                // turn-2, still open
    const registration = tracker.registerInput({ kind: "start_turn" });
    expect(registration).toMatchObject({ accepted: true, turnId: "turn-2" });
    state.applyDispatchResult(claim, { forwarded: true, turnId: "turn-2" });
    expect(facts.find((f) => f.kind === "failed")).toBeUndefined();
  });
});
