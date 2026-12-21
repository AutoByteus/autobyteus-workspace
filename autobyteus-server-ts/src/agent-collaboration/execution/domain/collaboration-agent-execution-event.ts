import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { CompactionRecoveryBlockDto } from "@autobyteus/agent-presentation-contracts";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { AgentRunEvent, AgentRunStatusHint } from "../../../agent-execution/domain/agent-run-event.js";
import {
  backgroundTasksRunningOf,
  normalizeAgentApiStatus,
  type AgentApiStatus,
} from "../../../agent-execution/domain/agent-status-payload.js";
import {
  cloneCollaborationMemberExecutionIdentity,
  type CollaborationMemberExecutionIdentity,
} from "./root-execution-identity.js";
import { flagOnFirstRead } from "../../../agent-execution/turn-failures/turn-failure-records.js";

export type CollaborationAgentStatusDetails = Readonly<{
  status: AgentApiStatus;
  /** Background tasks the agent has running (autobyteus-448); 0 when it has none or its runtime cannot say. */
  backgroundTasksRunning: number;
  /** The agent's latest turn failed and the failure is open (`AgentStatusPayload.last_turn_failed`, autobyteus-83). */
  lastTurnFailed: boolean;
  trigger: string | null;
  errorMessage: string | null;
  recoverableBlock: CompactionRecoveryBlockDto | null;
}>;

export type CollaborationAgentStatusSnapshot = Readonly<{
  execution: CollaborationMemberExecutionIdentity;
  details: CollaborationAgentStatusDetails;
  statusHint: AgentRunStatusHint;
}>;

export type CollaborationAgentExecutionEvent =
  | Readonly<{ kind: "agent_run"; event: AgentRunEvent }>
  | Readonly<{ kind: "member_input"; message: AgentInputUserMessage; receivedAt?: string | null }>
  | Readonly<{ kind: "status_overlay"; snapshot: CollaborationAgentStatusSnapshot }>
  /** A member could not start; shown as an error card in that member's conversation. */
  | Readonly<{ kind: "readiness_failure"; code: string; message: string; keyProblem?: KeyProblem }>;

export const createCollaborationAgentStatusSnapshot = (input: {
  execution: CollaborationMemberExecutionIdentity;
  status: unknown;
  /** Required: every producer says how many background tasks the agent has running. */
  backgroundTasksRunning: number;
  /** Required: every producer says whether the agent's latest turn failed and its failure is open. A function is read on first use. */
  lastTurnFailed: boolean | (() => boolean);
  trigger?: string | null;
  errorMessage?: string | null;
  recoverableBlock?: CompactionRecoveryBlockDto | null;
}): CollaborationAgentStatusSnapshot => {
  const status = normalizeAgentApiStatus(input.status);
  const lastTurnFailed = flagOnFirstRead(input.lastTurnFailed);
  return Object.freeze({
    execution: cloneCollaborationMemberExecutionIdentity(input.execution),
    details: Object.freeze({
      status, backgroundTasksRunning: backgroundTasksRunningOf(input.backgroundTasksRunning),
      get lastTurnFailed() { return lastTurnFailed(); },
      recoverableBlock: input.recoverableBlock ?? null,
      trigger: input.trigger?.trim() || null,
      errorMessage: input.errorMessage?.trim() || null,
    }),
    statusHint: status === "error"
      ? "ERROR"
      : status === "running" || status === "initializing"
        ? "ACTIVE"
        : status === "idle" || status === "offline"
          ? "IDLE"
          : null,
  });
};
