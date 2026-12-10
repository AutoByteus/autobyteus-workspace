import type { CompactionRecoveryBlockDto } from "@autobyteus/agent-presentation-contracts";
import type { AgentRunStatusHint } from "../../agent-execution/domain/agent-run-event.js";
import {
  backgroundTasksRunningOf,
  normalizeAgentApiStatus,
  type AgentApiStatus,
} from "../../agent-execution/domain/agent-status-payload.js";
import type { TeamAgentExecutionBinding } from "./team-agent-execution-binding.js";
import { TeamRunEventSourceType, type TeamRunEvent } from "./team-run-event.js";

export type TeamAgentStatusDetails = Readonly<{
  status: AgentApiStatus;
  /** Background tasks the member has running (autobyteus-448); 0 when it has none or its runtime cannot say. */
  backgroundTasksRunning: number;
  /** The member's latest turn failed and the failure is open (`AgentStatusPayload.last_turn_failed`, autobyteus-83). */
  lastTurnFailed: boolean;
  trigger: string | null;
  toolName: string | null;
  errorMessage: string | null;
  errorDetails: string | null;
  recoverableBlock: CompactionRecoveryBlockDto | null;
}>;

export type TeamAgentStatusSnapshot = Readonly<{
  execution: TeamAgentExecutionBinding;
  details: TeamAgentStatusDetails;
  statusHint: AgentRunStatusHint;
}>;

const nullableText = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

export const deriveTeamAgentStatusHint = (status: AgentApiStatus): AgentRunStatusHint => {
  if (status === "error") return "ERROR";
  if (status === "running" || status === "initializing") return "ACTIVE";
  if (status === "idle" || status === "offline") return "IDLE";
  return null;
};

export const createTeamAgentStatusDetails = (input: {
  status: unknown;
  /** Required: every producer says how many background tasks the member has running. */
  backgroundTasksRunning: number;
  /** Required: every producer says whether the member's latest turn failed and its failure is open. */
  lastTurnFailed: boolean;
  trigger?: unknown;
  toolName?: unknown;
  errorMessage?: unknown;
  errorDetails?: unknown;
  recoverableBlock?: CompactionRecoveryBlockDto | null;
}): TeamAgentStatusDetails => Object.freeze({
  status: normalizeAgentApiStatus(input.status),
  backgroundTasksRunning: backgroundTasksRunningOf(input.backgroundTasksRunning),
  lastTurnFailed: input.lastTurnFailed,
  trigger: nullableText(input.trigger),
  toolName: nullableText(input.toolName),
  errorMessage: nullableText(input.errorMessage),
  errorDetails: nullableText(input.errorDetails),
  recoverableBlock: input.recoverableBlock ?? null,
});

export const createTeamAgentStatusSnapshot = (input: {
  execution: TeamAgentExecutionBinding;
  details: TeamAgentStatusDetails;
  statusHint?: AgentRunStatusHint;
}): TeamAgentStatusSnapshot => Object.freeze({
  execution: input.execution,
  details: input.details,
  statusHint: input.statusHint === undefined
    ? deriveTeamAgentStatusHint(input.details.status)
    : input.statusHint,
});

export const createTeamAgentStatusEvent = (snapshot: TeamAgentStatusSnapshot): TeamRunEvent => Object.freeze({
  eventSourceType: TeamRunEventSourceType.AGENT,
  execution: snapshot.execution,
  payload: Object.freeze({
    eventType: "AGENT_STATUS" as const,
    details: snapshot.details,
    statusHint: snapshot.statusHint,
    occurredAt: Date.now(),
  }),
});
