import { describe, expect, it } from "vitest";
import { AcpTurnPrompts, NO_CALLS_AFTER_ANSWER } from "../../../../../src/agent-execution/backends/acp/session/acp-turn-prompts.js";
import { buildGrokBuildTurnUsagePayload } from "../../../../../src/agent-execution/backends/grok/grok-build-usage.js";
import { createTokenUsageUpdatedPayload } from "../../../../../src/agent-execution/domain/agent-run-token-usage.js";
import { TokenCostCalculator } from "../../../../../src/token-usage/pricing/token-cost-calculator.js";
import { TokenUsageComponentBasisResolver } from "../../../../../src/token-usage/projections/token-usage-component-basis-resolver.js";
import { TokenUsageSnapshotDeltaNormalizer } from "../../../../../src/token-usage/projections/token-usage-snapshot-delta-normalizer.js";

/**
 * The model calls of a Grok 2 prompt that took a message (autobyteus-925). The orders of frames are those recorded on Grok
 * 2.0.25 with a scripted local model (the ticket's `grok-call-count.log`, `review-grok-call-count.log` and
 * `IMP-76-grok-stopped-turn-counts.log`).
 */
const steps = {
  chunk: (prompts: AcpTurnPrompts) => prompts.agentSent("agent_message_chunk"),
  tool: (prompts: AcpTurnPrompts) => prompts.agentSent("tool_call"),
  upd: (prompts: AcpTurnPrompts) => prompts.agentSent("tool_call_update"),
};

/** `send`: a message goes into the turn. `taken` and `next` settle the oldest one still open. */
const running = () => {
  const prompts = new AcpTurnPrompts();
  prompts.messageSent({ compactCommand: false });
  prompts.promptRuns({ promptId: "p", notice: null }, false);
  const open: string[] = [];
  let sent = 0;
  const replay = (order: string) => {
    for (const step of order.split(" ")) {
      if (step === "send") {
        open.push(`m-${++sent}`);
        prompts.messageJoining(open.at(-1)!);
      } else if (step === "taken" || step === "next") {
        prompts.messageSettled(open.shift()!, step === "taken" ? "taken" : "runs_next");
      } else {
        steps[step as keyof typeof steps](prompts);
      }
    }
  };
  return { prompts, replay };
};

const report = (prompts: AcpTurnPrompts, named: number | undefined, stopReason = "end_turn", input = 1_000) =>
  buildGrokBuildTurnUsagePayload(
    { inputTokens: input, outputTokens: 40, totalTokens: input + 40, cachedReadTokens: 0, modelCalls: named },
    { sessionId: "s", turnId: "t", hasCallUsage: false, callOrdinal: 0, model: "grok-4.7",
      callsAfterAnswer: prompts.callsAfterAnswer },
    { promptId: "p", stopReason },
  );

// Case, the frames of one prompt, how it ended, the calls Grok named, the calls the model got with tokens reported.
const recorded: Array<[string, string, string, number, number]> = [
  ["plain answer", "chunk", "end_turn", 1, 1],
  ["a tool", "tool upd upd chunk", "end_turn", 2, 2],
  ["a message during a command", "tool upd send upd taken chunk", "end_turn", 2, 2],
  ["a message before the tool call", "send tool upd upd taken chunk", "end_turn", 2, 2],
  ["a message during the answer", "chunk send chunk taken chunk", "end_turn", 1, 2],
  ["a message while the model thinks", "send chunk taken chunk", "end_turn", 1, 2],
  ["a message during the answer after a tool", "tool upd upd chunk send chunk taken chunk", "end_turn", 2, 3],
  ["two messages answered together", "chunk send send chunk taken taken chunk", "end_turn", 1, 2],
  ["two messages after two answers", "chunk send chunk taken chunk send chunk taken chunk", "end_turn", 1, 3],
  ["a tool after the message's answer", "chunk send chunk taken tool upd upd chunk", "end_turn", 2, 3],
  ["a message in a command, then one in the answer", "tool upd send upd taken chunk send chunk taken chunk", "end_turn", 2, 3],
  ["a command ends during an answer", "tool upd upd chunk send upd chunk taken chunk", "end_turn", 2, 3],
  ["Stop after a tool", "tool upd upd chunk", "cancelled", 1, 1],
  ["Stop cuts off the message's call", "chunk send chunk taken chunk", "cancelled", 1, 1],
  ["Stop after the message's call has ended", "chunk send chunk taken tool upd upd chunk", "cancelled", 1, 2],
  ["the message's call fails", "chunk send chunk taken", "error", 1, 1],
  ["a message that missed the turn", "chunk send next", "end_turn", 1, 1],
  ["text and a tool in one reply, a message during the command", "chunk tool upd upd send upd taken chunk", "end_turn", 2, 2],
  ["text and a tool in one reply, a message before the text", "send chunk tool upd upd taken chunk", "end_turn", 2, 2],
  ["text and a tool in one reply, a message during the text", "chunk send chunk tool upd upd taken chunk", "end_turn", 2, 2],
  ["text and two tools in one reply", "chunk tool upd tool upd upd send upd taken chunk", "end_turn", 2, 2],
  ["an empty reply to the message is asked again", "chunk send chunk taken chunk", "end_turn", 1, 2],
  ["messages in commands and in an answer",
    "chunk tool upd upd send upd taken chunk tool upd upd send upd taken chunk send chunk taken chunk tool upd upd chunk",
    "end_turn", 4, 5],
  // Stopped or failed: Grok names the tool rounds, at least 1, and none of the answers a message followed.
  ["Stop after a tool, a message taken before the answer", "tool upd upd send chunk taken chunk", "cancelled", 1, 2],
  ["Stop after a tool, a message taken during the answer", "tool upd upd chunk send chunk taken chunk", "cancelled", 1, 2],
  ["Stop after two tools and a message", "tool upd upd tool upd upd chunk send chunk taken chunk", "cancelled", 2, 3],
  ["Stop after a tool and two messages", "tool upd upd chunk send chunk taken chunk send chunk taken chunk", "cancelled", 1, 3],
  ["Stop after two messages, no tool", "chunk send chunk taken chunk send chunk taken chunk", "cancelled", 1, 2],
  ["Stop after a tool before and after the message",
    "tool upd upd chunk send chunk taken tool upd upd chunk", "cancelled", 2, 3],
  ["a failed call after a tool and a message", "tool upd upd chunk send chunk taken", "error", 1, 2],
  ["a failed call after two tools and a message", "tool upd upd tool upd upd chunk send chunk taken", "error", 2, 3],
  ["Stop during a command after the message", "chunk send chunk taken tool upd", "cancelled", 1, 2],
  ["Stop during a second command after the message", "tool upd upd chunk send chunk taken tool upd", "cancelled", 2, 3],
];

describe("the model calls of a Grok 2 prompt that took a message", () => {
  it.each(recorded)("%s", (_case, order, stopReason, named, made) => {
    const { prompts, replay } = running();
    replay(order);
    expect(report(prompts, named, stopReason)?.model_calls_in_total).toBe(made);
  });

  it("stays without a number when Grok names none", () => {
    const { prompts, replay } = running();
    replay("chunk send chunk taken chunk");
    expect(report(prompts, undefined)?.model_calls_in_total).toBeNull();
  });

  it("counts nothing for a prompt that has ended and only waits for its message to settle", () => {
    const { prompts, replay } = running();
    replay("chunk send chunk taken chunk send");
    expect(prompts.callsAfterAnswer.count).toBe(1);
    prompts.promptEnded("p", false);
    expect(prompts.callsAfterAnswer).toEqual(NO_CALLS_AFTER_ANSWER);
    replay("taken");
    expect(prompts.callsAfterAnswer).toEqual(NO_CALLS_AFTER_ANSWER);
  });

  it("starts the next prompt of the same turn from zero", () => {
    const { prompts, replay } = running();
    replay("chunk send chunk taken chunk send next");
    prompts.promptEnded("p", false);
    expect(prompts.promptRuns({ promptId: "resent", notice: null }, true)).toBe(true);
    expect(prompts.callsAfterAnswer).toEqual(NO_CALLS_AFTER_ANSWER);
    replay("chunk send chunk taken chunk");
    expect(prompts.callsAfterAnswer).toEqual({ count: 1, toolCalled: false });
  });

  it("chooses the price step by the average of all its calls", async () => {
    // Two calls with a conversation of 120,000 tokens each; Grok names one of them.
    const price = async (order: string) => {
      const { prompts, replay } = running();
      replay(order);
      const payload = report(prompts, 1, "end_turn", 240_000)!;
      const basis = new TokenUsageComponentBasisResolver().resolve(createTokenUsageUpdatedPayload({ runId: "r", payload }));
      const priced = await new TokenCostCalculator().enrichCost(
        await new TokenUsageSnapshotDeltaNormalizer().normalizeAccountingDelta(basis));
      return { calls: priced.model_calls_in_total, step: priced.selected_pricing_tier_id };
    };
    expect(await price("chunk send chunk taken chunk")).toEqual({ calls: 2, step: "standard_le_200k" });
    expect(await price("chunk")).toEqual({ calls: 1, step: "long_context_gt_200k" });
  });
});
