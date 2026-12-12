import type { AgentStatusPayload } from "../../../agent-execution/domain/agent-status-payload.js";
import {
  createCollaborationAgentStatusSnapshot,
  type CollaborationAgentStatusSnapshot,
} from "../domain/collaboration-agent-execution-event.js";
import type { CollaborationMemberExecutionIdentity } from "../domain/root-execution-identity.js";
import { turnFailedOf } from "../../../agent-execution/turn-failures/turn-failure-records.js";

export class ConfiguredAgentStatusOverlay {
  private snapshot: CollaborationAgentStatusSnapshot | null = null;
  constructor(
    private readonly identity: CollaborationMemberExecutionIdentity,
    private readonly publish: (snapshot: CollaborationAgentStatusSnapshot) => void,
  ) {}

  set(status: "initializing" | "error", current: unknown, errorMessage?: string | null): boolean {
    if (status === "initializing" && current !== "offline" && current !== "idle") return false;
    const snapshot = createCollaborationAgentStatusSnapshot({
      execution: this.identity,
      status,
      backgroundTasksRunning: 0, // a member command overlay: no run activity yet
      // A live status repeats `status === "error"` (autobyteus-83 SR-006). This `error` is a command that failed to start
      // (DEC-011: no turn, no card); no reader looks at the flag unless the status is `offline`.
      lastTurnFailed: turnFailedOf(status, null),
      trigger: "member_command",
      errorMessage,
    });
    this.snapshot = snapshot;
    try { this.publish(snapshot); }
    catch (error) { if (this.snapshot === snapshot) this.snapshot = null; throw error; }
    return true;
  }

  get(fallback: () => AgentStatusPayload): CollaborationAgentStatusSnapshot {
    if (this.snapshot) return this.snapshot;
    const current = fallback();
    return createCollaborationAgentStatusSnapshot({
      execution: this.identity,
      status: current.status, backgroundTasksRunning: current.background_tasks_running,
      // Read when a client path asks: a member without a run reads its file (liveness readers ask for `status` only).
      lastTurnFailed: () => current.last_turn_failed,
      recoverableBlock: current.recoverableBlock ?? null,
    });
  }

  clear(): void { this.snapshot = null; }
}
