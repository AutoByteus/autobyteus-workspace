import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { RuntimeKind } from "../../../runtime-management/runtime-kind-enum.js";
import { buildContinueNotice } from "../../../agent-execution/turn-failures/continue-notice.js";
import { turnFailureOf } from "../../../agent-execution/turn-failures/turn-failure-records.js";
import type { TurnFailureClaims } from "../../../agent-execution/turn-failures/turn-failure-claims.js";
import type { AgentRuntimeSwitchOutcome, AgentRuntimeSwitchRequest, NoticePostOutcome } from "../domain/agent-runtime-switch-request.js";
import type { RunRootRef } from "../../../model-routing/services/switch-proposals.js";

/** Records a person's committed switch from a failed turn's card (`PersonSwitchRecorder`, autobyteus-771 AR-009). */
export type PersonSwitchRecording = Readonly<{
  record(input: Readonly<{ root: RunRootRef; agentRunId: string; turnId: string;
    to: Readonly<{ runtimeKind: string; llmModelIdentifier: string; llmConfig: Readonly<Record<string, unknown>> }> }>): Promise<void>;
}>;

/**
 * One agent as a Continue on the same model acts on it: where its traces are (the claims read its failure there) and how
 * the notice reaches it. An agent of no root (an application's own agent run, autobyteus-844) is exactly this: its binding
 * switches its runtime itself, before the Continue.
 */
export type AgentNoticeTarget = Readonly<{
  agentRunId: string;
  /** Where the agent's raw traces, and so its failed turns, are kept: its stored folder, which holds before the agent is ready. */
  memoryDir: string;
  /** Posts `notice` to the agent as an input shown as a notice. */
  postNotice(notice: AgentInputUserMessage): Promise<NoticePostOutcome>;
}>;

/**
 * One agent of one root its handler admitted and restored, as the continuation acts on it (autobyteus-83 SR-014): a notice
 * target whose root also switches it. Built from the root the restore returned, by the one translation per root kind
 * (`agentInputTargetOf`), so it delivers through the root that holds the agent by construction: there is no second lookup
 * of a live root (Model Routing's `LiveAgentRoots`, whose premise, a run that is already live, a Continue on a stopped run
 * does not meet).
 */
export type AgentInputTarget = AgentNoticeTarget & Readonly<{
  /** Switches the agent's runtime in place and posts the request's notice, as the root's own action. */
  switchAgentRuntime(request: AgentRuntimeSwitchRequest): Promise<AgentRuntimeSwitchOutcome>;
}>;

/** The model a user picked for "Switch and continue": the runtime and the model. */
export type ContinueSwitchTo = Readonly<{ runtimeKind: string; llmModelIdentifier: string; llmConfig: Readonly<Record<string, unknown>> | null }>;

/**
 * How one Continue ended (autobyteus-83 CONTINUE_TURN_RESULT's `outcome`, `reason`):
 * - `accepted`: the continue notice was taken (after the switch, when one was asked): the failure is continued;
 * - `already_continued`: another click, another client or Model Routing took this failure first;
 * - `not_continuable`: the turn has no failure to continue, or a newer turn started since;
 * - `already_switched`: the run is no longer on the failed launch, or a switch is pending: nothing changed;
 * - `switch_refused`: the switch was refused before anything changed, in the node's words;
 * - `not_accepted`: the agent was busy or did not take the notice (`reason`: the post's words, when it gave them): nothing
 *   changed, try again;
 * - `switched_not_continued`: the model was switched but the notice was not taken; Continue again (DEC-017).
 */
export type ContinueOutcome =
  | Readonly<{ outcome: "accepted" }>
  | Readonly<{ outcome: "already_continued" }>
  | Readonly<{ outcome: "not_continuable" }>
  | Readonly<{ outcome: "already_switched" }>
  | Readonly<{ outcome: "switch_refused"; reason: string }>
  | Readonly<{ outcome: "not_accepted"; reason?: string }>
  | Readonly<{ outcome: "switched_not_continued" }>;

/**
 * One Continue: the failed turn, the agent, and the model picked for "Switch and continue" (`null`: the same model). The
 * target's `memoryDir` is the one source along the continuation: the claim and the failure lookup both read it from here,
 * so a member or unit that has not started yet (no recorder attached) still continues. Only a switch needs a root.
 */
export type ContinueTurnInput = Readonly<{ turnId: string }> & (
  | Readonly<{ target: AgentNoticeTarget; switchTo: null }>
  | Readonly<{ target: AgentInputTarget; root: RunRootRef; switchTo: ContinueSwitchTo | null }>
);

/**
 * The user's Continue on a failed turn (autobyteus-83 DS-007, REQ-005, REQ-007): the sequence from the click to the agent
 * taking the notice. It claims the failure first (one continue per failure, shared with Model Routing, DEC-016); then, with
 * a model chosen, the target's root switches the agent in place and posts the continue notice as one action, otherwise the
 * root posts the notice. It marks the failure continued only when the notice was taken, and gives the claim back on every
 * refusal. The platform runs no tool and reads no failed request: the agent continues from its own record.
 * Does not own: admission and restore (the stream handlers, as for a message), the switch itself (the roots), the notice
 * text (`continue-notice.ts`).
 */
export class FailedTurnContinuation {
  constructor(private readonly dependencies: Readonly<{
    claims: Pick<TurnFailureClaims, "claim" | "markContinued" | "release">;
    /** After a committed switch: who proposed what the card preselected, and whether the person took it. */
    personSwitches: PersonSwitchRecording;
  }>) {}

  async continueTurn(input: ContinueTurnInput): Promise<ContinueOutcome> {
    const { claims } = this.dependencies;
    const { target } = input;
    const claimed = await claims.claim(target.agentRunId, input.turnId, target.memoryDir);
    if (claimed.kind !== "claimed") return { outcome: claimed.kind };
    let continued = false;
    try {
      const result = await this.act(input);
      continued = result.outcome === "accepted";
      return result;
    } finally {
      // Accepted: `markContinued` records the failure as continued and drops the claim. Anything else gives it back, so
      // Continue works again.
      if (continued) claims.markContinued(target.agentRunId, input.turnId);
      else claims.release(target.agentRunId, input.turnId);
    }
  }

  private async act(input: ContinueTurnInput): Promise<ContinueOutcome> {
    const { notice, postOptions } = buildContinueNotice();
    if (!input.switchTo) {
      const posted = await input.target.postNotice(notice);
      return posted.accepted ? { outcome: "accepted" } : { outcome: "not_accepted", reason: posted.reason };
    }
    const { target } = input;
    const failure = turnFailureOf(target.memoryDir, input.turnId);
    if (!failure) return { outcome: "not_continuable" };
    const switched = await target.switchAgentRuntime({
      from: { runtimeKind: failure.runtimeKind, llmModelIdentifier: failure.llmModelIdentifier },
      launch: { runtimeKind: input.switchTo.runtimeKind as RuntimeKind, llmModelIdentifier: input.switchTo.llmModelIdentifier, llmConfig: input.switchTo.llmConfig },
      cause: null,
      notice,
      postOptions,
    });
    if (switched.kind === "switched" || switched.kind === "switched_not_posted") {
      // The switch was committed: the person's tap is recorded (AR-009); a record that cannot be written changes nothing.
      await this.dependencies.personSwitches.record({ root: input.root, agentRunId: target.agentRunId, turnId: input.turnId,
        to: { runtimeKind: input.switchTo.runtimeKind, llmModelIdentifier: input.switchTo.llmModelIdentifier, llmConfig: input.switchTo.llmConfig ?? {} },
      }).catch((error: unknown) => console.warn(`Continue: the switch record of agent run '${target.agentRunId}' could not be written: ${String(error)}`));
    }
    switch (switched.kind) {
      case "switched": return { outcome: "accepted" };
      case "already_switched": return { outcome: "already_switched" };
      case "not_quiet": return { outcome: "not_accepted" };
      case "switched_not_posted": return { outcome: "switched_not_continued" };
      case "failed": return { outcome: "switch_refused", reason: switched.reason };
    }
  }
}
