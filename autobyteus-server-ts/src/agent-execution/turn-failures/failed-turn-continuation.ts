import type { LiveAgentRoots } from "../../agent-collaboration/execution/services/live-agent-roots.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import { buildContinueNotice } from "./continue-notice.js";
import { readTurnFailures, type TurnFailureRecord } from "./turn-failure-records.js";
import type { TurnFailureStore } from "./turn-failure-store.js";

/** The model a user picked for "Switch and continue": the runtime and the model. */
export type ContinueSwitchTo = Readonly<{ runtimeKind: string; llmModelIdentifier: string }>;

/**
 * How one Continue ended (autobyteus-83 CONTINUE_TURN_RESULT's `outcome`, `reason`):
 * - `accepted`: the continue notice was taken (after the switch, when one was asked): the failure is continued;
 * - `already_continued`: another click, another client or Model Routing took this failure first;
 * - `not_continuable`: the turn has no failure to continue, or a newer turn started since;
 * - `already_switched`: the run is no longer on the failed launch, or a switch is pending: nothing changed;
 * - `switch_refused`: the switch was refused before anything changed, in the node's words;
 * - `not_accepted`: the agent was busy or did not take the notice: nothing changed, try again;
 * - `switched_not_continued`: the model was switched but the notice was not taken; Continue again (DEC-017).
 */
export type ContinueOutcome =
  | Readonly<{ outcome: "accepted" }>
  | Readonly<{ outcome: "already_continued" }>
  | Readonly<{ outcome: "not_continuable" }>
  | Readonly<{ outcome: "already_switched" }>
  | Readonly<{ outcome: "switch_refused"; reason: string }>
  | Readonly<{ outcome: "not_accepted" }>
  | Readonly<{ outcome: "switched_not_continued" }>;

/**
 * The user's Continue on a failed turn (autobyteus-83 DS-007, REQ-005, REQ-007): the sequence from the click to the agent
 * taking the notice. It claims the failure first (one continue per failure, shared with Model Routing, DEC-016); then, with
 * a model chosen, the agent's root switches it in place and posts the continue notice as one action, otherwise the root posts
 * the notice. It marks the failure continued only when the notice was taken, and gives the claim back on every refusal.
 * The platform runs no tool and reads no failed request: the agent continues from its own record.
 * Does not own: admission and restore (the stream handlers), the switch itself (the roots), the notice text (`continue-notice.ts`).
 */
export class FailedTurnContinuation {
  constructor(private readonly dependencies: Readonly<{
    store: Pick<TurnFailureStore, "claim" | "markContinued" | "release">;
    roots: Pick<LiveAgentRoots, "switchAgentRuntime" | "postNotice">;
    /** A run's failure by turn (default: the run's file). */
    failureOf?: (memoryDir: string, turnId: string) => TurnFailureRecord | null;
  }>) {}

  async continueTurn(input: Readonly<{
    agentRunId: string;
    /** The run's memory directory: where its failed turns are kept (from its restored run or member handle). */
    memoryDir: string;
    turnId: string;
    switchTo: ContinueSwitchTo | null;
  }>): Promise<ContinueOutcome> {
    const { store } = this.dependencies;
    const claimed = await store.claim(input.agentRunId, input.turnId);
    if (claimed.kind !== "claimed") return { outcome: claimed.kind };
    let continued = false;
    try {
      const result = await this.act(input);
      continued = result.outcome === "accepted";
      return result;
    } finally {
      // Accepted: `markContinued` below drops the claim with its line. Anything else gives it back, so Continue works again.
      if (continued) await store.markContinued(input.agentRunId, input.turnId);
      else store.release(input.agentRunId, input.turnId);
    }
  }

  private async act(input: Parameters<FailedTurnContinuation["continueTurn"]>[0]): Promise<ContinueOutcome> {
    const { notice, postOptions } = buildContinueNotice();
    const { roots } = this.dependencies;
    if (!input.switchTo) {
      const posted = await roots.postNotice(input.agentRunId, notice);
      return posted.accepted ? { outcome: "accepted" } : { outcome: "not_accepted" };
    }
    const failure = (this.dependencies.failureOf ?? failureOfFile)(input.memoryDir, input.turnId);
    if (!failure) return { outcome: "not_continuable" };
    const switched = await roots.switchAgentRuntime(input.agentRunId, {
      from: { runtimeKind: failure.runtimeKind, llmModelIdentifier: failure.llmModelIdentifier },
      launch: { runtimeKind: input.switchTo.runtimeKind as RuntimeKind, llmModelIdentifier: input.switchTo.llmModelIdentifier, llmConfig: null },
      cause: null,
      notice,
      postOptions,
    });
    switch (switched.kind) {
      case "switched": return { outcome: "accepted" };
      case "already_switched": return { outcome: "already_switched" };
      case "not_quiet": return { outcome: "not_accepted" };
      case "switched_not_posted": return { outcome: "switched_not_continued" };
      case "failed": return { outcome: "switch_refused", reason: switched.reason };
    }
  }
}

const failureOfFile = (memoryDir: string, turnId: string): TurnFailureRecord | null =>
  readTurnFailures(memoryDir).find((record) => record.turnId === turnId) ?? null;
