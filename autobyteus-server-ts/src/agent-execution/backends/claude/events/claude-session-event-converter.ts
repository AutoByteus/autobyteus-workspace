import {
  AgentRunEventType,
  type AgentRunEvent,
} from "../../../domain/agent-run-event.js";
import { resolveAgentRunErrorEvidence } from "../../../domain/agent-run-error-evidence.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../domain/agent-runtime-lifecycle-snapshot.js";
import { serializePayload } from "../../../../services/agent-streaming/payload-serialization.js";
import type { ClaudeSessionEvent } from "../claude-runtime-shared.js";
import { asNonEmptyRawString, asObject, asString } from "../../../../runtime-management/claude/client/claude-sdk-values.js";
import { normalizeClaudeAgentToolsToolNameForEvent } from "../agent-tools-mcp/claude-agent-tools-mcp-tool-name.js";
import { normalizeClaudeBrowserToolResult } from "./claude-browser-tool-result-normalizer.js";
import { normalizeClaudeMediaToolResult } from "../media/claude-media-tool-result-normalizer.js";
import {
  projectMcpToolResultForApplication,
  type McpEffectiveResultSource,
} from "../../../../agent-tools/mcp/mcp-effective-tool-result-projector.js";
import {
  hasExplicitProviderMcpMarker,
  isMcpWireToolName,
} from "../../../../agent-tools/mcp/mcp-tool-source.js";
import { ClaudeSessionEventName } from "./claude-session-event-name.js";
import { buildClaudeCompactionStatusPayload } from "./claude-compaction-status-payload.js";
import { parseSystemInstructionsSuppliedPayload } from "../../../domain/system-instructions-supplied-event.js";
import { buildBackgroundTaskUpdatedPayload, parseBackgroundTaskUpdatedPayload } from "../../../domain/agent-background-task.js";
import { isAgentSegmentType } from "../../../domain/agent-segment.js";
import { RuntimeKind } from "../../../../runtime-management/runtime-kind-enum.js";
import {
  logProviderSegmentAdmissionRejection,
  type ProviderSegmentAdmissionRejectionReason,
} from "../../shared/provider-segment-admission-debug.js";

class ClaudeSegmentSourcePayloadRejected extends Error {
  constructor(readonly reasonCode: ProviderSegmentAdmissionRejectionReason) {
    super(reasonCode);
  }
}

const resolveSegmentId = (payload: Record<string, unknown>): string | null =>
  asString(payload.id);

const resolveInvocationId = (payload: Record<string, unknown>): string | null =>
  asString(payload.invocation_id);

const resolveTurnId = (payload: Record<string, unknown>): string | null =>
  asString(payload.turnId) ?? asString(payload.turn_id);

const normalizeToolNameForEvent = (value: string | null): string | null => {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  const agentToolsToolName = normalizeClaudeAgentToolsToolNameForEvent(trimmed);
  if (agentToolsToolName !== trimmed) {
    return agentToolsToolName;
  }
  return trimmed;
};

const resolveToolName = (payload: Record<string, unknown>): string | null =>
  normalizeToolNameForEvent(asString(payload.tool_name));

const normalizeSerializedToolName = (
  payload: Record<string, unknown>,
): Record<string, unknown> => {
  const toolName = normalizeToolNameForEvent(asString(payload.tool_name));
  return toolName ? { ...payload, tool_name: toolName } : payload;
};

const resolveToolArguments = (payload: Record<string, unknown>): Record<string, unknown> => {
  const argumentsPayload = asObject(payload.arguments);
  return argumentsPayload ? serializePayload(argumentsPayload) : {};
};

const resolveSegmentMetadata = (
  payload: Record<string, unknown>,
): Record<string, unknown> | undefined => {
  const metadata = asObject(payload.metadata);
  if (metadata) {
    return normalizeSerializedToolName(serializePayload(metadata));
  }
  const toolName = resolveToolName(payload);
  const argumentsPayload = resolveToolArguments(payload);
  if (!toolName && Object.keys(argumentsPayload).length === 0) {
    return undefined;
  }
  return {
    ...(toolName ? { tool_name: toolName } : {}),
    ...(Object.keys(argumentsPayload).length > 0 ? { arguments: argumentsPayload } : {}),
  };
};

const buildErrorPayload = (payload: Record<string, unknown>): Record<string, unknown> => ({
  code: asString(payload.code) ?? "RUNTIME_ERROR",
  message: asString(payload.message) ?? "Claude runtime emitted an error.",
  ...(asString(payload.details) ? { details: asString(payload.details) } : {}),
  ...(asString(payload.error_scope) ? { error_scope: asString(payload.error_scope) } : {}),
  ...(asString(payload.error_effect) ? { error_effect: asString(payload.error_effect) } : {}),
  ...(resolveTurnId(payload) ? { turn_id: resolveTurnId(payload) } : {}),
});

type ClaudeProjectedToolResult = {
  result: unknown;
  mcpErrorMessage: string | null;
};

const omitResultField = (
  payload: Record<string, unknown>,
): Record<string, unknown> => {
  const { result: _result, ...rest } = payload;
  return rest;
};

const resolveClaudeMcpResultSource = (
  payload: Record<string, unknown>,
  rawToolName: string | null,
  canonicalToolName: string | null,
): McpEffectiveResultSource | null => {
  if (isMcpWireToolName(rawToolName)) {
    return {
      kind: "mcp_tool_result",
      provider: "claude",
      evidence: "provider_mcp_wire_tool_name",
      rawToolName,
      canonicalToolName,
    };
  }
  if (hasExplicitProviderMcpMarker(payload)) {
    return {
      kind: "mcp_tool_result",
      provider: "claude",
      evidence: "explicit_provider_mcp_marker",
      rawToolName,
      canonicalToolName,
    };
  }
  return null;
};

const resolveClaudeProjectedToolResult = (
  payload: Record<string, unknown>,
  rawToolName: string | null,
  canonicalToolName: string | null,
): ClaudeProjectedToolResult => {
  const rawResult = payload.result ?? null;
  const source = resolveClaudeMcpResultSource(payload, rawToolName, canonicalToolName);
  const projection = source
    ? projectMcpToolResultForApplication(rawResult, source)
    : null;
  const effectiveResult = projection?.matched ? projection.result : rawResult;
  const browserNormalizedResult = normalizeClaudeBrowserToolResult(
    canonicalToolName,
    effectiveResult,
  );
  const mediaNormalizedResult = normalizeClaudeMediaToolResult(
    canonicalToolName,
    browserNormalizedResult,
  );
  return {
    result: mediaNormalizedResult,
    mcpErrorMessage: projection?.isError ? projection.errorMessage : null,
  };
};

export const deriveClaudeAgentRunStatusHint = (
  claudeEventName: string,
): "ACTIVE" | "IDLE" | "ERROR" | null => {
  if (claudeEventName === ClaudeSessionEventName.TURN_STARTED) {
    return "ACTIVE";
  }
  if (
    claudeEventName === ClaudeSessionEventName.TURN_COMPLETED ||
    claudeEventName === ClaudeSessionEventName.TURN_INTERRUPTED ||
    claudeEventName === ClaudeSessionEventName.SESSION_TERMINATED
  ) {
    return "IDLE";
  }
  if (claudeEventName === ClaudeSessionEventName.ERROR) {
    return "ERROR";
  }
  return null;
};

export class ClaudeSessionEventConverter {
  constructor(
    private readonly runId: string,
    private readonly getLifecycleSnapshot: () => AgentRuntimeLifecycleSnapshot = () => ({
      availability: "offline",
      phase: "idle",
      currentTurn: { kind: "NONE" },
    }),
  ) {}

  convert(event: ClaudeSessionEvent): AgentRunEvent[] {
    try {
      return this.convertExact(event);
    } catch (error) {
      if (error instanceof ClaudeSegmentSourcePayloadRejected) {
        logProviderSegmentAdmissionRejection({
          runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
          runId: this.runId,
          nativeEventName: event.method.trim(),
          reasonCode: error.reasonCode,
        });
        return [];
      }
      throw error;
    }
  }

  private convertExact(event: ClaudeSessionEvent): AgentRunEvent[] {
    const claudeEventName = event.method.trim();
    const payload = asObject(event.params) ?? {};
    const turnId = resolveTurnId(payload);

    switch (claudeEventName) {
      case ClaudeSessionEventName.SYSTEM_INSTRUCTIONS_SUPPLIED: {
        const systemPayload = parseSystemInstructionsSuppliedPayload(payload);
        if (!systemPayload) {
          throw new Error('Claude system instruction event has an invalid payload.');
        }
        return [{
          eventType: AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED,
          runId: this.runId,
          payload: systemPayload,
          statusHint: null,
        }];
      }
      case ClaudeSessionEventName.TURN_STARTED:
        // The tracker's origin: whether a message opened the turn or Claude started it on its own (autobyteus-695).
        return this.createLifecycleEvents(claudeEventName, AgentRunEventType.TURN_STARTED, {
          ...(turnId ? { turnId } : {}),
          origin: payload.origin,
        });
      case ClaudeSessionEventName.TURN_COMPLETED:
        return this.createLifecycleEvents(claudeEventName, AgentRunEventType.TURN_COMPLETED, {
          ...(turnId ? { turnId } : {}),
        });
      case ClaudeSessionEventName.TURN_INTERRUPTED:
        return this.createLifecycleEvents(claudeEventName, AgentRunEventType.TURN_INTERRUPTED, {
          ...(turnId ? { turnId } : {}),
        });
      case ClaudeSessionEventName.SYSTEM_TASK_NOTIFICATION: {
        const senderId = asString(payload.sender_id);
        const content = asNonEmptyRawString(payload.content);
        if (!senderId || !content) {
          throw new Error("Claude system task notification event has an invalid payload.");
        }
        return [this.createEvent(claudeEventName, AgentRunEventType.SYSTEM_TASK_NOTIFICATION, {
          sender_id: senderId,
          content,
          message_id: asString(payload.message_id) ?? null,
          ...(turnId ? { turn_id: turnId } : {}),
        })];
      }
      case ClaudeSessionEventName.BACKGROUND_TASK_UPDATED: // not turn activity: statusHint stays null
        return [this.createEvent(claudeEventName, AgentRunEventType.BACKGROUND_TASK_UPDATED, buildBackgroundTaskUpdatedPayload(parseBackgroundTaskUpdatedPayload(payload)))];
      case ClaudeSessionEventName.SESSION_TERMINATED:
      case ClaudeSessionEventName.STATUS_CHANGED:
        return [this.createStatusEvent(claudeEventName)];
      case ClaudeSessionEventName.STATUS_COMPACTING:
        return [this.createEvent(
          claudeEventName,
          AgentRunEventType.COMPACTION_STATUS,
          buildClaudeCompactionStatusPayload(payload, "claude.status_compacting"),
        )];
      case ClaudeSessionEventName.TOKEN_USAGE_UPDATED:
        return [this.createEvent(
          claudeEventName,
          AgentRunEventType.TOKEN_USAGE_UPDATED,
          serializePayload(payload),
        )];
      case ClaudeSessionEventName.COMPACT_BOUNDARY:
        return [this.createEvent(
          claudeEventName,
          AgentRunEventType.COMPACTION_STATUS,
          buildClaudeCompactionStatusPayload(payload, "claude.compact_boundary"),
        )];
      case ClaudeSessionEventName.COMPACTION_FAILED:
        return [this.createEvent(
          claudeEventName,
          AgentRunEventType.COMPACTION_STATUS,
          buildClaudeCompactionStatusPayload(payload, "claude.compaction_failed"),
        )];
      case ClaudeSessionEventName.ITEM_OUTPUT_TEXT_DELTA: {
        const id = resolveSegmentId(payload);
        const delta = asNonEmptyRawString(payload.delta);
        return [this.createEvent(claudeEventName, AgentRunEventType.SEGMENT_CONTENT, {
          ...serializePayload(payload),
          id,
          delta,
        })];
      }
      case ClaudeSessionEventName.ITEM_OUTPUT_TEXT_COMPLETED: {
        const id = resolveSegmentId(payload);
        return [this.createEvent(claudeEventName, AgentRunEventType.SEGMENT_END, {
          ...serializePayload(payload),
          id,
        })];
      }
      case ClaudeSessionEventName.ITEM_ADDED: {
        const id = resolveSegmentId(payload);
        const segmentType = asString(payload.segment_type);
        const segmentMetadata = resolveSegmentMetadata(payload);
        return [this.createEvent(claudeEventName, AgentRunEventType.SEGMENT_START, {
          ...serializePayload(payload),
          id,
          segment_type: segmentType,
          ...(segmentMetadata ? { metadata: segmentMetadata } : {}),
        })];
      }
      case ClaudeSessionEventName.ITEM_COMPLETED: {
        const id = resolveSegmentId(payload);
        const segmentMetadata = resolveSegmentMetadata(payload);
        return [this.createEvent(claudeEventName, AgentRunEventType.SEGMENT_END, {
          ...serializePayload(payload),
          id,
          ...(segmentMetadata ? { metadata: segmentMetadata } : {}),
        })];
      }
      case ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_STARTED: {
        const invocationId = resolveInvocationId(payload);
        const toolName = resolveToolName(payload);
        return [this.createEvent(
          claudeEventName,
          AgentRunEventType.TOOL_EXECUTION_STARTED,
          {
            ...serializePayload(payload),
            ...(invocationId ? { invocation_id: invocationId } : {}),
            ...(toolName ? { tool_name: toolName } : {}),
            arguments: resolveToolArguments(payload),
          },
        )];
      }
      case ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_REQUEST_APPROVAL: {
        const invocationId = resolveInvocationId(payload);
        const toolName = resolveToolName(payload);
        return [this.createEvent(
          claudeEventName,
          AgentRunEventType.TOOL_APPROVAL_REQUESTED,
          {
            ...serializePayload(payload),
            ...(invocationId ? { invocation_id: invocationId } : {}),
            ...(toolName ? { tool_name: toolName } : {}),
            arguments: resolveToolArguments(payload),
          },
        )];
      }
      case ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_APPROVED: {
        const invocationId = resolveInvocationId(payload);
        const toolName = resolveToolName(payload);
        const reason = asString(payload.reason);
        return [this.createEvent(claudeEventName, AgentRunEventType.TOOL_APPROVED, {
          ...serializePayload(payload),
          ...(invocationId ? { invocation_id: invocationId } : {}),
          ...(toolName ? { tool_name: toolName } : {}),
          ...(reason ? { reason } : {}),
        })];
      }
      case ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_DENIED: {
        const invocationId = resolveInvocationId(payload);
        const toolName = resolveToolName(payload);
        const reason = asString(payload.reason) ?? "Tool execution denied.";
        return [this.createEvent(claudeEventName, AgentRunEventType.TOOL_DENIED, {
          ...serializePayload(payload),
          ...(invocationId ? { invocation_id: invocationId } : {}),
          ...(toolName ? { tool_name: toolName } : {}),
          arguments: resolveToolArguments(payload),
          reason,
          error: asString(payload.error) ?? reason,
        })];
      }
      case ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_COMPLETED: {
        const invocationId = resolveInvocationId(payload);
        const rawToolName = asString(payload.tool_name);
        const toolName = resolveToolName(payload);
        const error = asString(payload.error);
        const hasArguments = Object.prototype.hasOwnProperty.call(payload, "arguments");
        const projectedToolResult = resolveClaudeProjectedToolResult(
          payload,
          rawToolName,
          toolName,
        );
        const failureError = error ?? projectedToolResult.mcpErrorMessage;
        const serializedPayload = failureError
          ? omitResultField(serializePayload(payload))
          : serializePayload(payload);
        return [this.createEvent(
          claudeEventName,
          failureError
            ? AgentRunEventType.TOOL_EXECUTION_FAILED
            : AgentRunEventType.TOOL_EXECUTION_SUCCEEDED,
          {
            ...serializedPayload,
            ...(invocationId ? { invocation_id: invocationId } : {}),
            ...(toolName ? { tool_name: toolName } : {}),
            ...(failureError ? { error: failureError } : { result: projectedToolResult.result }),
            ...(hasArguments ? { arguments: resolveToolArguments(payload) } : {}),
          },
        )];
      }
      case ClaudeSessionEventName.ERROR: {
        const errorEvent = this.createEvent(
          claudeEventName,
          AgentRunEventType.ERROR,
          buildErrorPayload(payload),
        );
        return [errorEvent];
      }
      default:
        return [];
    }
  }

  private createLifecycleEvents(
    claudeEventName: string,
    lifecycleEventType:
      | AgentRunEventType.TURN_STARTED
      | AgentRunEventType.TURN_COMPLETED
      | AgentRunEventType.TURN_INTERRUPTED,
    lifecyclePayload: Record<string, unknown>,
  ): AgentRunEvent[] {
    return [
      this.createEvent(claudeEventName, lifecycleEventType, lifecyclePayload),
    ];
  }

  private createStatusEvent(claudeEventName: string): AgentRunEvent {
    const snapshot = this.getLifecycleSnapshot();
    return this.createEvent(claudeEventName, AgentRunEventType.AGENT_STATUS, {
      status: snapshot.availability === "offline" ? "offline" : snapshot.phase,
    });
  }

  private createEvent(
    claudeEventName: string,
    eventType: AgentRunEventType,
    payload: Record<string, unknown>,
  ): AgentRunEvent {
    const isSegmentEvent = eventType === AgentRunEventType.SEGMENT_START ||
      eventType === AgentRunEventType.SEGMENT_CONTENT ||
      eventType === AgentRunEventType.SEGMENT_END;
    const segmentId = isSegmentEvent ? resolveSegmentId(payload) : null;
    const segmentTurnId = isSegmentEvent ? resolveTurnId(payload) : null;
    if (isSegmentEvent && (!segmentId || !segmentTurnId)) {
      throw new ClaudeSegmentSourcePayloadRejected("CLAUDE_SEGMENT_IDENTITY_INVALID");
    }
    if (eventType === AgentRunEventType.SEGMENT_START && !isAgentSegmentType(payload.segment_type)) {
      throw new ClaudeSegmentSourcePayloadRejected("CLAUDE_SEGMENT_TYPE_INVALID");
    }
    if (eventType === AgentRunEventType.SEGMENT_CONTENT && typeof payload.delta !== "string") {
      throw new ClaudeSegmentSourcePayloadRejected("CLAUDE_SEGMENT_CONTENT_INVALID");
    }
    const normalizedPayload = eventType === AgentRunEventType.SEGMENT_START
      ? { id: segmentId, turn_id: segmentTurnId, segment_type: payload.segment_type,
          ...(payload.metadata !== undefined ? { metadata: payload.metadata } : {}) }
      : eventType === AgentRunEventType.SEGMENT_CONTENT
        ? { id: segmentId, turn_id: segmentTurnId, delta: payload.delta }
        : eventType === AgentRunEventType.SEGMENT_END
          ? { id: segmentId, turn_id: segmentTurnId,
              ...(payload.metadata !== undefined ? { metadata: payload.metadata } : {}),
              ...(payload.interrupted !== undefined ? { interrupted: payload.interrupted } : {}),
              ...(payload.reason !== undefined ? { reason: payload.reason } : {}),
              ...(payload.failed !== undefined ? { failed: payload.failed } : {}),
              ...(payload.error !== undefined ? { error: payload.error } : {}) }
          : payload;
    const event: AgentRunEvent = {
      eventType,
      runId: this.runId,
      payload: normalizedPayload,
      statusHint: null,
    };
    if (eventType !== AgentRunEventType.ERROR) {
      event.statusHint = deriveClaudeAgentRunStatusHint(claudeEventName);
      return event;
    }

    const evidence = resolveAgentRunErrorEvidence(event);
    event.statusHint = evidence?.kind === "TURN_TERMINAL" || evidence?.kind === "RUNTIME_GLOBAL"
      ? "ERROR"
      : null;
    return event;
  }
}
