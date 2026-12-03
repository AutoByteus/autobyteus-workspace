import { AgentRunEventType } from "../domain/agent-run-event.js";
import { AgentRunManager } from "./agent-run-manager.js";

/** A notice shown in a run with no input: its sender, its text, its own id and, when in one, its turn. */
export type RunNotice = Readonly<{ senderId: string; content: string; messageId: string; turnId: string | null }>;

/**
 * Shows a notice in a live run's conversation: the run publishes it as its `SYSTEM_TASK_NOTIFICATION`, so every stream of
 * the run (its own, its Team's or Org's) shows it and memory records it by its sender. A run that is no longer live shows
 * nothing.
 */
export const publishRunNotice = async (agentRunId: string, notice: RunNotice): Promise<void> => {
  const run = AgentRunManager.getInstance().getActiveRun(agentRunId);
  if (!run) return;
  await run.publishEvent({ eventType: AgentRunEventType.SYSTEM_TASK_NOTIFICATION, runId: agentRunId, statusHint: null,
    payload: { sender_id: notice.senderId, content: notice.content, message_id: notice.messageId,
      ...(notice.turnId ? { turn_id: notice.turnId } : {}) } });
};
