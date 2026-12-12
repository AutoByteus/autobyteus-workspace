import {
  buildAgentStatusPayload,
  type AgentApiStatus,
  type AgentStatusPayload,
} from "../domain/agent-status-payload.js";
import { turnFailedOf } from "../turn-failures/turn-failure-records.js";

export type AgentRunCommandStatusOverlay = {
  runId: string;
  messageId: string | null;
  status: "initializing" | "error";
  statusPayload: AgentStatusPayload;
  updatedAt: string;
  errorMessage?: string | null;
};

const nowIso = (): string => new Date().toISOString();

export class AgentRunCommandStatusOverlayStore {
  private readonly overlaysByRunId = new Map<string, AgentRunCommandStatusOverlay>();

  publishInitializing(input: {
    runId: string;
    messageId: string;
  }): AgentStatusPayload {
    return this.upsert({
      runId: input.runId,
      messageId: input.messageId,
      status: "initializing",
      errorMessage: null,
    }).statusPayload;
  }

  publishError(input: {
    runId: string;
    messageId: string | null;
    errorMessage?: string | null;
  }): AgentStatusPayload {
    return this.upsert({
      runId: input.runId,
      messageId: input.messageId,
      status: "error",
      errorMessage: input.errorMessage ?? null,
    }).statusPayload;
  }

  getOverlay(runId: string): AgentRunCommandStatusOverlay | null {
    return this.overlaysByRunId.get(runId) ?? null;
  }

  clear(runId: string): boolean {
    return this.overlaysByRunId.delete(runId);
  }

  clearAll(): void {
    this.overlaysByRunId.clear();
  }

  private upsert(input: {
    runId: string;
    messageId: string | null;
    status: AgentApiStatus & ("initializing" | "error");
    errorMessage?: string | null;
  }): AgentRunCommandStatusOverlay {
    const payload = buildAgentStatusPayload({
      status: input.status,
      // Before the run is active (initializing) or after it failed to start: no run activity yet.
      backgroundTasksRunning: 0,
      // A live status repeats `status === "error"` (autobyteus-83 SR-006). This `error` is a command that failed to start
      // (DEC-011: no turn, no card); no reader looks at the flag unless the status is `offline`.
      lastTurnFailed: turnFailedOf(input.status, null),
      agentId: input.runId,
    });
    const overlay: AgentRunCommandStatusOverlay = {
      runId: input.runId,
      messageId: input.messageId,
      status: input.status,
      statusPayload: {
        ...payload,
        ...(input.errorMessage ? { error_message: input.errorMessage } : {}),
      } as AgentStatusPayload,
      updatedAt: nowIso(),
      errorMessage: input.errorMessage ?? null,
    };
    this.overlaysByRunId.set(input.runId, overlay);
    return overlay;
  }
}

let cachedAgentRunCommandStatusOverlayStore: AgentRunCommandStatusOverlayStore | null = null;

export const getAgentRunCommandStatusOverlayStore = (): AgentRunCommandStatusOverlayStore => {
  if (!cachedAgentRunCommandStatusOverlayStore) {
    cachedAgentRunCommandStatusOverlayStore = new AgentRunCommandStatusOverlayStore();
  }
  return cachedAgentRunCommandStatusOverlayStore;
};
