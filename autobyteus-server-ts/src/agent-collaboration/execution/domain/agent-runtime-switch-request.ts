import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { AgentRunInputOptions } from "../../../agent-execution/input/agent-run-input-contract.js";
import type { RuntimeSwitchCause } from "../../../run-history/store/agent-run-metadata-types.js";
import type { PendingSwitchRule } from "../../../run-history/domain/runtime-selection-rule.js";
import type { RuntimeKind } from "../../../runtime-management/runtime-kind-enum.js";

/**
 * An in-place runtime switch of one agent of a live run (autobyteus-646 R-1; autobyteus-83): the launch it continues on,
 * why (stored with its pending switch, R-7), and the continue message posted to it as a system input (C-5), if any. It is
 * automatic when it carries a cause (Model Routing's choice) and a person's when it carries none (the card's "Switch
 * and continue").
 */
export type AgentRuntimeSwitchRequest = Readonly<{
  /** The launch that failed (the event's runtime and model): the root acts only while the agent is still on it (R-12). */
  from: Readonly<{ runtimeKind: string; llmModelIdentifier: string }>;
  launch: Readonly<{ runtimeKind: RuntimeKind; llmModelIdentifier: string; llmConfig: Readonly<Record<string, unknown>> | null }>;
  /** Why Model Routing switched; `null` for a person's switch (its marker reads "Model changed …", its launch source is `settings`). */
  cause: RuntimeSwitchCause | null;
  /** Default `refuse`. With `re_edit` a pending switch is changed, while the agent's launch is still `from` (autobyteus-844). */
  pendingSwitch?: PendingSwitchRule;
  /** `null`: the switch alone, nothing posted; the agent's next input applies it (autobyteus-844). */
  notice: AgentInputUserMessage | null;
  /** Passed to the post unchanged: the observer that publishes the continue notice once forwarded (R-10). */
  postOptions?: AgentRunInputOptions;
}>;

/**
 * How a root's switch ended: switched (the continue message was posted); the agent was not quiet (nothing changed; the
 * caller may try again after its next idle status); or failed, with the reason (before the pending switch was written
 * the run is as it was; after, the switch applies at its next input).
 */
export type AgentRuntimeSwitchOutcome =
  | Readonly<{ kind: "switched" }>
  | Readonly<{ kind: "not_quiet" }>
  /** R-12: the agent is no longer on the failed launch, or a switch is already pending; nothing changed. */
  | Readonly<{ kind: "already_switched" }>
  /**
   * The switch was committed (the agent is stopped on its new launch with its pending switch) but the continue message was
   * not taken: the run's next input applies the switch (a person's "Continue" again; autobyteus-83 DEC-017).
   */
  | Readonly<{ kind: "switched_not_posted"; reason: string }>
  | Readonly<{ kind: "failed"; reason: string; keyProblem?: KeyProblem }>;

/** How a notice post to one agent of a live root ended (autobyteus-83): taken by the agent's run, or not, with the node's words. */
export type NoticePostOutcome = Readonly<{ accepted: true }> | Readonly<{ accepted: false; reason: string; keyProblem?: KeyProblem }>;

/** An input post's result as a notice post's outcome. */
export const noticePostOutcomeOf = (result: Readonly<{ accepted: boolean; message?: string | null; code?: string | null; keyProblem?: KeyProblem }>): NoticePostOutcome =>
  result.accepted ? { accepted: true } : {
    accepted: false, reason: result.message ?? result.code ?? "not accepted",
    ...(result.keyProblem ? { keyProblem: result.keyProblem } : {}),
  };
