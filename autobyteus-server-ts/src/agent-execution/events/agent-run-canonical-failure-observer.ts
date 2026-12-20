import { readKeyProblem, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import { resolveAgentRunErrorEvidence } from "../domain/agent-run-error-evidence.js";
import { AgentRunEventType, type AgentRunEvent } from "../domain/agent-run-event.js";
import { resolveAgentRunEventTurnId } from "../domain/agent-run-event-turn-id.js";
import { normalizeAgentApiStatus } from "../domain/agent-status-payload.js";

export type AgentRunFailureObservation = {
  message: string | null;
  keyProblem: KeyProblem | null;
};

export class AgentRunCanonicalFailureObserver {
  private failedTurn: { turnId: string; keyProblem: KeyProblem } | null = null;
  private pendingError: (AgentRunFailureObservation & { token: object }) | null = null;

  observe(event: AgentRunEvent): AgentRunFailureObservation | null {
    // A native turn is still running at TURN_FAILED. Its error status follows TURN_COMPLETED,
    // sometimes in another batch. Remember the problem for that turn only, not a diagnostic's text.
    if (event.eventType === AgentRunEventType.TURN_STARTED || event.eventType === AgentRunEventType.TURN_INTERRUPTED) {
      this.failedTurn = null;
    }
    if (event.eventType === AgentRunEventType.TURN_FAILED) {
      const turnId = resolveAgentRunEventTurnId(event);
      const keyProblem = readKeyProblem(event.payload.key_problem);
      this.failedTurn = turnId && keyProblem ? { turnId, keyProblem } : null;
    }
    if (event.eventType === AgentRunEventType.TURN_COMPLETED && this.failedTurn?.turnId === resolveAgentRunEventTurnId(event)) {
      this.remember(null, this.failedTurn.keyProblem);
      this.failedTurn = null;
      return null;
    }
    if (event.eventType === AgentRunEventType.ERROR) {
      const evidence = resolveAgentRunErrorEvidence(event);
      const keyProblem = readKeyProblem(event.payload.key_problem);
      if (keyProblem || evidence?.kind === "TURN_TERMINAL" || evidence?.kind === "RUNTIME_GLOBAL") {
        this.remember(this.extractMessage(event.payload), keyProblem);
      } else {
        this.pendingError = null;
      }
      return null;
    }

    if (event.eventType !== AgentRunEventType.AGENT_STATUS) {
      this.pendingError = null;
      return null;
    }
    const pending = this.pendingError;
    this.pendingError = null;
    return normalizeAgentApiStatus(event.payload.status) === "error"
      ? { message: this.extractMessage(event.payload) ?? pending?.message ?? null, keyProblem: pending?.keyProblem ?? null }
      : null;
  }

  private remember(message: string | null, keyProblem: KeyProblem | null): void {
    const token = {};
    this.pendingError = { token, message, keyProblem };
    queueMicrotask(() => {
      if (this.pendingError?.token === token) this.pendingError = null;
    });
  }

  private extractMessage(payload: Record<string, unknown>): string | null {
    return typeof payload.message === "string"
      ? payload.message
      : typeof payload.error === "string"
        ? payload.error
        : null;
  }
}
