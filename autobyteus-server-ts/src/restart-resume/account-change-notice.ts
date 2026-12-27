import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { presentAsNoticeMetadata } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY } from "autobyteus-ts/agent/message/system-task-notification-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { ACCOUNT_CHANGE_NOTICE_SENDER_ID } from "../agent-execution/domain/system-task-notification-senders.js";
import type { TurnFailureClaims } from "../agent-execution/turn-failures/turn-failure-claims.js";
import type { ClaimedWakeNotice, WakeNotices, WakeTarget } from "./run-waker.js";

/** A run to continue after an account change. */
export type AccountChangeTarget = WakeTarget & Readonly<{
  /** Its turn did not finish: it was in one when it was stopped, or its last one failed and is continued here. */
  interruptedTurn: boolean;
  /**
   * The failed turn this wake continues (a usage limit; for the agent that asked for the change, any failure); `null` for
   * a run that was working when it was stopped.
   */
  failure: Readonly<{ turnId: string; memoryDir: string }> | null;
}>;

/**
 * The text of the account change notice (autobyteus-959 REQ-002). It names no account, email, organization or folder
 * (QR-002): only that the account changed. It is true too when the same person signed in again and the run goes on in
 * its old conversation.
 */
export const buildAccountChangeNoticeText = (input: Readonly<{ interruptedTurn: boolean; continuedDelegated: readonly string[] }>): string => {
  const lines = [
    "[Platform notice — account change]",
    "",
    "The account this agent runs on was switched or signed in again. You were stopped for it and now continue.",
  ];
  if (input.interruptedTurn) {
    lines.push("Your previous turn did not finish; check the results of any tool calls that were running before you repeat them.");
  }
  lines.push("If you started any background tasks, they were stopped. Check what you still need: restart it, or continue your work.");
  if (input.continuedDelegated.length) {
    lines.push(`These runs you delegated continue too and are working: ${input.continuedDelegated.join(", ")}.`);
  }
  return lines.join("\n");
};

/**
 * The notice as the run's input: a SYSTEM message shown as a notice and recorded with its sender. Unlike the restart
 * notice it can carry the hand-over in front of it, which the run needs when its conversation is a new one.
 */
export const buildAccountChangeNotice = (input: Readonly<{
  agentRunId: string;
  /** ISO time of the account change; with the run it is the notice's one id. */
  changedAt: string;
  interruptedTurn: boolean;
  continuedDelegated: readonly string[];
}>): AgentInputUserMessage =>
  new AgentInputUserMessage(buildAccountChangeNoticeText(input), SenderType.SYSTEM, null, {
    sender_id: ACCOUNT_CHANGE_NOTICE_SENDER_ID,
    message_id: `account-change:${input.changedAt}:${input.agentRunId}`,
    [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true,
    ...presentAsNoticeMetadata({ senderId: ACCOUNT_CHANGE_NOTICE_SENDER_ID }),
  });

/**
 * The notices of one account change. A failed turn is continued once, by whichever of the user's Continue, Model Routing
 * or the change claims it first; a run that was working has nothing to claim.
 */
export class AccountChangeNotices implements WakeNotices<AccountChangeTarget> {
  readonly skipReasons = {
    unclaimed: "its failed turn is no longer open",
    notFirst: "the run already had input",
  } as const;

  constructor(private readonly dependencies: Readonly<{
    claims: Pick<TurnFailureClaims, "claim" | "markContinued" | "release">;
    changedAt: string;
  }>) {}

  async claim(target: AccountChangeTarget): Promise<ClaimedWakeNotice | null> {
    const { claims, changedAt } = this.dependencies;
    const { agentRunId, failure, interruptedTurn } = target;
    if (failure && (await claims.claim(agentRunId, failure.turnId, failure.memoryDir)).kind !== "claimed") return null;
    return {
      message: (continuedDelegated) => buildAccountChangeNotice({ agentRunId, changedAt, interruptedTurn, continuedDelegated }),
      settle: (delivered) => {
        if (!failure) return;
        if (delivered) claims.markContinued(agentRunId, failure.turnId);
        else claims.release(agentRunId, failure.turnId);
      },
    };
  }
}
