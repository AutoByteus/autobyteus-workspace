import type { CompactionRecoveryBlockDto } from "@autobyteus/agent-presentation-contracts";
export type AgentApiStatus = "offline" | "initializing" | "idle" | "running" | "error";

export type AgentStatusPayload = {
  status: AgentApiStatus;
  /** Background tasks the run has running (autobyteus-448): work beyond its turn; 0 when it has none or cannot say. */
  background_tasks_running: number;
  /**
   * The agent's latest turn failed and the failure is still open (autobyteus-83 REQ-004): it was not continued and no newer
   * turn has started. It is the one carrier of that fact: `status` keeps its meaning (`offline` = not live), and a reader
   * that shows the status word looks at this only when `status` is `offline`; for a live agent it repeats
   * `status === "error"`. Produced by `turnFailedOf` (`turn-failure-records.ts`).
   */
  last_turn_failed: boolean;
  recoverableBlock?: CompactionRecoveryBlockDto | null;
  agent_id?: string;
  agent_name?: string;
};

const normalizeStatusToken = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase().replace(/[-\s]+/g, "_");
  return normalized || null;
};

export const isAgentApiStatus = (value: unknown): value is AgentApiStatus =>
  value === "offline" || value === "initializing" || value === "idle" ||
  value === "running" || value === "error";

export const normalizeAgentApiStatus = (
  value: unknown,
  fallback: AgentApiStatus = "offline",
): AgentApiStatus => {
  const token = normalizeStatusToken(value);
  if (!token) return fallback;
  if (isAgentApiStatus(token)) return token;
  if (token === "active") return "running";
  if (token === "terminated") return "offline";
  return fallback;
};

const normalized = (value: string | null | undefined): string | null => {
  const result = value?.trim();
  return result || null;
};

/** A status payload's running background task count: a positive safe integer, else 0. */
export const backgroundTasksRunningOf = (value: unknown): number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : 0;

export const buildAgentStatusPayload = (input: {
  status: unknown;
  /** Required: every producer says how many background tasks the run has running. */
  backgroundTasksRunning: number;
  /** Required: every producer says whether the agent's latest turn failed and its failure is open (`turnFailedOf`). */
  lastTurnFailed: boolean;
  recoverableBlock?: CompactionRecoveryBlockDto | null;
  agentId?: string | null;
  agentName?: string | null;
}): AgentStatusPayload => ({
  status: normalizeAgentApiStatus(input.status),
  background_tasks_running: backgroundTasksRunningOf(input.backgroundTasksRunning),
  last_turn_failed: input.lastTurnFailed,
  recoverableBlock: input.recoverableBlock ?? null,
  ...(normalized(input.agentId) ? { agent_id: normalized(input.agentId)! } : {}),
  ...(normalized(input.agentName) ? { agent_name: normalized(input.agentName)! } : {}),
});

export const agentStatusHint = (status: AgentApiStatus) => {
  if (status === "running") return "ACTIVE" as const;
  if (status === "idle" || status === "offline") return "IDLE" as const;
  if (status === "error") return "ERROR" as const;
  return null;
};
