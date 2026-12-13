import type {
  ApplicationAgentTargetAddress,
  ApplicationExecutionProducer,
} from "./application-agent-bindings.js";

/** How a tool call ended: it ran and succeeded or failed, it was interrupted, or its approval was denied. */
export type ApplicationAgentToolOutcome = "SUCCEEDED" | "FAILED" | "INTERRUPTED" | "DENIED";

/**
 * One event of an agent conversation, live. `TOOL_STARTED` / `TOOL_FINISHED` tell the agent's activity: `toolName` is the
 * tool's name as the application declared it (its own tools) or as the runtime names it (built-in tools); `arguments` is
 * `null` when they are larger than the event size limit. A tool's result is not forwarded: the application receives its
 * results through its own tools.
 */
export type ApplicationAgentStreamEvent =
  | { type: "TURN_STARTED" }
  | { type: "TEXT_DELTA"; delta: string }
  | { type: "TURN_COMPLETED" }
  | { type: "TURN_INTERRUPTED" }
  | { type: "ERROR"; message: string }
  | { type: "TOOL_STARTED"; invocationId: string; toolName: string; arguments: Record<string, unknown> | null }
  | {
      type: "TOOL_FINISHED";
      invocationId: string;
      toolName: string;
      outcome: ApplicationAgentToolOutcome;
      error: string | null;
    };

export type ApplicationAgentEvent = {
  sequence: number;
  observedAt: string;
  applicationId: string;
  address: ApplicationAgentTargetAddress;
  runtimeSubject: "AGENT_RUN" | "TEAM_RUN";
  producer: ApplicationExecutionProducer;
  event: ApplicationAgentStreamEvent;
};
