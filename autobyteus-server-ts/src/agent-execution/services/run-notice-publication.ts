import { AgentRunEventType } from "../domain/agent-run-event.js";
import type { ForwardedNotice, ForwardedNoticePublisher } from "../input/post-as-notice.js";
import { AgentRunManager } from "./agent-run-manager.js";

/**
 * Shows a notice in a live run's conversation: the run publishes it as its `SYSTEM_TASK_NOTIFICATION`, so every stream of
 * the run (its own, its Team's or Org's) shows it and memory records it by its sender. A run that is no longer live shows
 * nothing.
 */
export const publishRunNotice = async (agentRunId: string, notice: ForwardedNotice): Promise<void> => {
  const run = AgentRunManager.getInstance().getActiveRun(agentRunId);
  if (!run) return;
  await run.publishEvent({ eventType: AgentRunEventType.SYSTEM_TASK_NOTIFICATION, runId: agentRunId, statusHint: null,
    payload: { sender_id: notice.senderId, content: notice.content, message_id: notice.messageId,
      ...(notice.turnId ? { turn_id: notice.turnId } : {}) } });
};

/** The publisher of one run's forwarded notices. */
export const runNoticePublisher = (agentRunId: string): ForwardedNoticePublisher => (notice) => publishRunNotice(agentRunId, notice);
