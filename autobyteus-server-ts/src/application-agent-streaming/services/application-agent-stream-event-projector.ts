import type { ApplicationAgentStreamEvent, ApplicationAgentToolOutcome } from "@autobyteus/application-sdk-contracts";
import { AgentRunEventType, type AgentRunEvent } from "../../agent-execution/domain/agent-run-event.js";
import { APPLICATION_AGENT_EVENT_TEXT_LIMIT } from "../domain/application-agent-streaming-models.js";
import type { TeamAgentEvent } from "../../agent-team-execution/domain/team-agent-event.js";
import { resolveAgentRunErrorEvidence } from "../../agent-execution/domain/agent-run-error-evidence.js";
import { toApplicationToolArguments, toApplicationToolError } from "../domain/application-agent-tool-call-fields.js";

const AGENT_TOOL_OUTCOMES: Partial<Record<AgentRunEventType, ApplicationAgentToolOutcome>> = {
  [AgentRunEventType.TOOL_EXECUTION_SUCCEEDED]: "SUCCEEDED",
  [AgentRunEventType.TOOL_EXECUTION_FAILED]: "FAILED",
  [AgentRunEventType.TOOL_EXECUTION_INTERRUPTED]: "INTERRUPTED",
  [AgentRunEventType.TOOL_DENIED]: "DENIED",
};
const TEAM_TOOL_OUTCOMES: Readonly<Record<string, ApplicationAgentToolOutcome>> = {
  TOOL_EXECUTION_SUCCEEDED: "SUCCEEDED",
  TOOL_EXECUTION_FAILED: "FAILED",
  TOOL_EXECUTION_INTERRUPTED: "INTERRUPTED",
  TOOL_DENIED: "DENIED",
};

type ToolCallFields = { invocationId: unknown; toolName: unknown; arguments?: unknown; error?: unknown; reason?: unknown };

export class ApplicationAgentStreamProjectionError extends Error {}

export class ApplicationAgentStreamEventProjector {
  project(event: AgentRunEvent): ApplicationAgentStreamEvent | null {
    switch (event.eventType) {
      case AgentRunEventType.TURN_STARTED:
        return { type: "TURN_STARTED" };
      case AgentRunEventType.SEGMENT_CONTENT:
        return this.projectTextDelta(event.payload);
      case AgentRunEventType.TURN_COMPLETED:
        return { type: "TURN_COMPLETED" };
      case AgentRunEventType.TURN_INTERRUPTED:
        return { type: "TURN_INTERRUPTED" };
      case AgentRunEventType.TOOL_EXECUTION_STARTED:
        return this.projectToolStarted(this.agentToolFields(event.payload));
      case AgentRunEventType.TOOL_EXECUTION_SUCCEEDED:
      case AgentRunEventType.TOOL_EXECUTION_FAILED:
      case AgentRunEventType.TOOL_EXECUTION_INTERRUPTED:
      case AgentRunEventType.TOOL_DENIED:
        return this.projectToolFinished(this.agentToolFields(event.payload), AGENT_TOOL_OUTCOMES[event.eventType]!);
      case AgentRunEventType.ERROR: {
        if (this.isDiagnostic(resolveAgentRunErrorEvidence(event)?.kind)) return null;
        const message = this.requiredErrorMessage(event.payload.message);
        return { type: "ERROR", message };
      }
      default:
        return null;
    }
  }

  projectTeam(event: TeamAgentEvent): ApplicationAgentStreamEvent | null {
    switch (event.eventType) {
      case "TURN_STARTED": return { type: "TURN_STARTED" };
      case "SEGMENT_CONTENT": return event.details.segmentType === "text"
        ? this.projectTextDelta({ delta: event.details.delta, segment_type: "text" })
        : null;
      case "TURN_COMPLETED": return { type: "TURN_COMPLETED" };
      case "TURN_INTERRUPTED": return { type: "TURN_INTERRUPTED" };
      case "TOOL_EXECUTION_STARTED": return this.projectToolStarted(event.details);
      case "TOOL_EXECUTION_SUCCEEDED":
      case "TOOL_EXECUTION_FAILED":
      case "TOOL_EXECUTION_INTERRUPTED":
      case "TOOL_DENIED":
        return this.projectToolFinished(event.details, TEAM_TOOL_OUTCOMES[event.eventType]!);
      case "ERROR": {
        if (event.details.errorEffect === "diagnostic") return null;
        return { type: "ERROR", message: this.requiredErrorMessage(event.details.message) };
      }
      default: return null;
    }
  }

  private projectTextDelta(payload: Record<string, unknown>): ApplicationAgentStreamEvent | null {
    if (payload.segment_type !== "text") return null;
    const delta = payload.delta;
    if (typeof delta !== "string" || Buffer.byteLength(delta, "utf8") > APPLICATION_AGENT_EVENT_TEXT_LIMIT) {
      throw new ApplicationAgentStreamProjectionError("Invalid text delta.");
    }
    return delta.length > 0 ? { type: "TEXT_DELTA", delta } : null;
  }

  private agentToolFields(payload: Record<string, unknown>): ToolCallFields {
    return { invocationId: payload.invocation_id, toolName: payload.tool_name, arguments: payload.arguments,
      error: payload.error, reason: payload.reason };
  }

  /** A tool call without its invocation ID or name cannot be paired or named, so the application is not told of it. */
  private projectToolStarted(fields: ToolCallFields): ApplicationAgentStreamEvent | null {
    if (typeof fields.invocationId !== "string" || typeof fields.toolName !== "string") return null;
    return { type: "TOOL_STARTED", invocationId: fields.invocationId, toolName: fields.toolName,
      arguments: toApplicationToolArguments(fields.arguments) };
  }

  /** `error`: a failure's text, or a denial's (its error, else its reason); `null` for a success or an interruption. */
  private projectToolFinished(fields: ToolCallFields, outcome: ApplicationAgentToolOutcome): ApplicationAgentStreamEvent | null {
    if (typeof fields.invocationId !== "string" || typeof fields.toolName !== "string") return null;
    const error = outcome === "FAILED" ? fields.error : outcome === "DENIED" ? fields.error ?? fields.reason : null;
    return { type: "TOOL_FINISHED", invocationId: fields.invocationId, toolName: fields.toolName, outcome,
      error: toApplicationToolError(error) };
  }

  private isDiagnostic(kind: string | undefined): boolean {
    return kind === "TURN_DIAGNOSTIC";
  }

  private requiredErrorMessage(value: unknown): string {
    if (typeof value === "string" && value.trim()) return value;
    throw new ApplicationAgentStreamProjectionError("Invalid error message.");
  }
}
