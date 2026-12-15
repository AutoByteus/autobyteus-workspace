import { randomUUID } from "node:crypto";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { presentAsNoticeMetadata } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY } from "autobyteus-ts/agent/message/system-task-notification-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { DELEGATION_NOTICE_SENDER_ID } from "../../../agent-execution/domain/system-task-notification-senders.js";
import type { NoticePostOutcome } from "../domain/agent-runtime-switch-request.js";
import type { RootExecutionIdentity } from "../domain/root-execution-identity.js";
import type { DelegatedRunRestorability } from "../task/delegated-run-restorability.js";

/** One agent of a root, restored as a message restores it, that takes a notice (implemented per root kind by the composition). */
export type DelegationNoticeTarget = Readonly<{ postNotice(notice: AgentInputUserMessage): Promise<NoticePostOutcome> }>;

/** Whether the notice reached the delegating agent, or why not (the card says so; no retry, AR-016). */
export type DelegationNoticeDelivery = Readonly<{ delivered: true }> | Readonly<{ delivered: false; reason: string }>;

/**
 * Tells a delegating agent what became of its delegation that waited at the delegation card (autobyteus-771 AR-016, UC-007):
 * a platform notice from `system.delegation`, delivered as a message wakes a run, so a stopped delegating run is restored
 * and its agent starts its next turn with the text. A run that cannot be restored (refused, deleted, or no target) is not
 * told; the caller keeps the reason. Both collaborators are ports this module declares; the composition implements them
 * per root kind (`resolveOrRestore`, then the agent's input target).
 */
export class DelegationNotices {
  constructor(private readonly dependencies: Readonly<{
    restorability: Pick<DelegatedRunRestorability, "refusal">;
    noticeTargetOf(run: RootExecutionIdentity, agentRunId: string): Promise<DelegationNoticeTarget | null>;
  }>) {}

  async tell(run: RootExecutionIdentity, agentRunId: string, text: string): Promise<DelegationNoticeDelivery> {
    try {
      const refused = await this.dependencies.restorability.refusal(run);
      if (refused) return { delivered: false, reason: refused.message };
      const target = await this.dependencies.noticeTargetOf(run, agentRunId);
      if (!target) return { delivered: false, reason: "the delegating run no longer exists" };
      const notice = new AgentInputUserMessage(text, SenderType.SYSTEM, null, {
        sender_id: DELEGATION_NOTICE_SENDER_ID,
        message_id: randomUUID(),
        [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true,
        ...presentAsNoticeMetadata({ senderId: DELEGATION_NOTICE_SENDER_ID }),
      });
      const posted = await target.postNotice(notice);
      return posted.accepted ? { delivered: true } : { delivered: false, reason: posted.reason };
    } catch (error) {
      return { delivered: false, reason: error instanceof Error ? error.message : String(error) };
    }
  }
}
