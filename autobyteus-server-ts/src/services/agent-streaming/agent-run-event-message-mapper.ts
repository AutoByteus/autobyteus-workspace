import { compactionRecoveryBlockSchema, compactionRecoveryEventSchema, agentInputStateSchema } from "@autobyteus/agent-presentation-contracts";
import {
  AgentRunEventType,
  serverTimeOf,
  type AgentRunEvent,
} from "../../agent-execution/domain/agent-run-event.js";
import { ServerMessage, ServerMessageType } from "./models.js";
import { backgroundTasksRunningOf, buildAgentStatusPayload } from "../../agent-execution/domain/agent-status-payload.js";
import { serializePayload } from "./payload-serialization.js";
import { resolveAgentRunErrorEvidence } from "../../agent-execution/domain/agent-run-error-evidence.js";
import { parseSystemInstructionsSuppliedPayload } from "../../agent-execution/domain/system-instructions-supplied-event.js";
import { readSwitchProposalPayload } from "../../agent-execution/domain/switch-proposal-payload.js";
import { tokenUsageUpdateOf } from "../../agent-execution/domain/token-usage-update.js";
import { readTurnFailedPayload } from "../../agent-execution/domain/turn-failure-payload.js";

const normalizeStatusPayload = (payload: Record<string, unknown>): Record<string, unknown> => {
  return buildAgentStatusPayload({
    status: payload.status,
    backgroundTasksRunning: backgroundTasksRunningOf(payload.background_tasks_running),
    // Computed where the status was made (`turnFailedOf`); a payload that lacks it reads as "no open failure".
    lastTurnFailed: payload.last_turn_failed === true,
    recoverableBlock: compactionRecoveryBlockSchema.nullable().parse(payload.recoverableBlock ?? null),
    agentId: typeof payload.agent_id === "string" ? payload.agent_id : null,
    agentName: typeof payload.agent_name === "string" ? payload.agent_name : null,
  });
};



const normalizeCompactionPayload = (payload: Record<string, unknown>): Record<string, unknown> => {
  const turnId =
    typeof payload.turn_id === "string"
      ? payload.turn_id.trim()
      : typeof payload.turnId === "string"
        ? payload.turnId.trim()
        : payload.turn_id === null || payload.turnId === null
          ? null
          : undefined;

  return {
    ...payload,
    ...(turnId !== undefined ? { turn_id: turnId } : {}),
  };
};

const normalizeTurnPayload = (payload: Record<string, unknown>): Record<string, unknown> => {
  const turnId =
    typeof payload.turn_id === "string"
      ? payload.turn_id.trim()
      : typeof payload.turnId === "string"
        ? payload.turnId.trim()
        : payload.turn_id === null || payload.turnId === null
          ? null
          : null;

  return {
    ...payload,
    turn_id: turnId,
  };
};

const projectErrorEvidence = (event: AgentRunEvent) => {
  switch (resolveAgentRunErrorEvidence(event)?.kind) {
    case "TURN_DIAGNOSTIC": return { error_scope: "turn", error_effect: "diagnostic", turn_id: event.payload.turn_id };
    case "TURN_TERMINAL": return { error_scope: "turn", error_effect: "terminal", turn_id: event.payload.turn_id };
    case "RUNTIME_GLOBAL": return { error_scope: "runtime", error_effect: "terminal", turn_id: null };
    default: return { error_scope: null, error_effect: null, turn_id: null };
  }
};

const projectProviderErrorEvidence = (payload: Record<string, unknown>): Record<string, unknown> => ({
  ...(typeof payload.details === "string" ? { details: payload.details } : {}),
  ...(typeof payload.provider_status === "number" || typeof payload.provider_status === "string" || payload.provider_status === null
    ? { provider_status: payload.provider_status }
    : {}),
  ...(typeof payload.provider_code === "string" || payload.provider_code === null
    ? { provider_code: payload.provider_code }
    : {}),
  ...(typeof payload.provider_request_id === "string" || payload.provider_request_id === null
    ? { provider_request_id: payload.provider_request_id }
    : {}),
});

/** The messages whose web reader creates or times a conversation row: each carries the node's `occurred_at` (D-3). */
const TIMED_MESSAGE_TYPES: ReadonlySet<ServerMessageType> = new Set([
  ServerMessageType.SEGMENT_START, ServerMessageType.SEGMENT_CONTENT,
  ServerMessageType.TOOL_APPROVAL_REQUESTED, ServerMessageType.TOOL_APPROVED, ServerMessageType.TOOL_DENIED,
  ServerMessageType.TOOL_EXECUTION_STARTED, ServerMessageType.TOOL_EXECUTION_SUCCEEDED,
  ServerMessageType.TOOL_EXECUTION_FAILED, ServerMessageType.TOOL_EXECUTION_INTERRUPTED, ServerMessageType.TOOL_LOG,
  ServerMessageType.SYSTEM_TASK_NOTIFICATION, ServerMessageType.INTER_AGENT_MESSAGE, ServerMessageType.USER_MESSAGE,
  ServerMessageType.ERROR, ServerMessageType.COMPACTION_STATUS, ServerMessageType.TURN_FAILED,
]);

/**
 * Whether a run event is sent to clients at all. autobyteus-646 R-16: `ERROR_CLASSIFIED` (a late error classification,
 * read only by the usage-limit detector) is dropped here, before mapping, never shown as an "Unmapped" error.
 */
export const isClientRunEvent = (event: AgentRunEvent): boolean => event.eventType !== AgentRunEventType.ERROR_CLASSIFIED;

export class AgentRunEventMessageMapper {
  map(event: AgentRunEvent): ServerMessage {
    const message = this.mapPayload(event);
    return TIMED_MESSAGE_TYPES.has(message.type)
      ? new ServerMessage(message.type, { ...message.payload, occurred_at: serverTimeOf(event) })
      : message;
  }

  private mapPayload(event: AgentRunEvent): ServerMessage {
    const payload = serializePayload(event.payload);

    switch (event.eventType) {
      case AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED: {
        const systemPayload = parseSystemInstructionsSuppliedPayload(payload);
        if (!systemPayload) throw new Error('Invalid system instruction event payload.');
        return new ServerMessage(ServerMessageType.SYSTEM_INSTRUCTIONS_SUPPLIED, systemPayload);
      }
      case AgentRunEventType.TURN_STARTED:
        return new ServerMessage(ServerMessageType.TURN_STARTED, normalizeTurnPayload(payload));
      case AgentRunEventType.TURN_COMPLETED:
        return new ServerMessage(ServerMessageType.TURN_COMPLETED, normalizeTurnPayload(payload));
      case AgentRunEventType.TURN_INTERRUPTED:
        return new ServerMessage(ServerMessageType.TURN_INTERRUPTED, normalizeTurnPayload(payload));
      case AgentRunEventType.SWITCH_PROPOSAL_UPDATED:
        return new ServerMessage(ServerMessageType.SWITCH_PROPOSAL_UPDATED, readSwitchProposalPayload(event.payload));
      case AgentRunEventType.TURN_FAILED: {
        const failed = readTurnFailedPayload(event);
        if (!failed) throw new Error('Invalid turn failure event payload.');
        return new ServerMessage(ServerMessageType.TURN_FAILED, { ...failed });
      }
      case AgentRunEventType.SEGMENT_START:
        return new ServerMessage(ServerMessageType.SEGMENT_START, { id: payload.id, turn_id: payload.turn_id, segment_type: payload.segment_type, metadata: payload.metadata ?? null });
      case AgentRunEventType.SEGMENT_CONTENT:
        return new ServerMessage(ServerMessageType.SEGMENT_CONTENT, { id: payload.id, turn_id: payload.turn_id, segment_type: payload.segment_type, delta: payload.delta });
      case AgentRunEventType.SEGMENT_END:
        return new ServerMessage(ServerMessageType.SEGMENT_END, { id: payload.id, turn_id: payload.turn_id, metadata: payload.metadata ?? null, interrupted: payload.interrupted ?? false, reason: payload.reason ?? null, failed: payload.failed ?? false, error: payload.error ?? null });
      case AgentRunEventType.AGENT_STATUS:
        return new ServerMessage(ServerMessageType.AGENT_STATUS, normalizeStatusPayload(payload));
      case AgentRunEventType.AGENT_INPUT_STATE:
        return new ServerMessage(ServerMessageType.AGENT_INPUT_STATE, agentInputStateSchema.parse(payload));
      case AgentRunEventType.COMPACTION_BLOCKED:
        return new ServerMessage(ServerMessageType.COMPACTION_BLOCKED, compactionRecoveryEventSchema.parse(payload));
      case AgentRunEventType.COMPACTION_RESUMED:
        return new ServerMessage(ServerMessageType.COMPACTION_RESUMED, compactionRecoveryEventSchema.parse(payload));
      case AgentRunEventType.COMPACTION_STATUS:
        return new ServerMessage(ServerMessageType.COMPACTION_STATUS, normalizeCompactionPayload(payload));
      case AgentRunEventType.TOKEN_USAGE_UPDATED:
        return new ServerMessage(ServerMessageType.TOKEN_USAGE_UPDATED, tokenUsageUpdateOf(event.payload));
      case AgentRunEventType.ASSISTANT_COMPLETE:
        return new ServerMessage(ServerMessageType.ASSISTANT_COMPLETE, payload);
      case AgentRunEventType.TOOL_APPROVAL_REQUESTED:
        return new ServerMessage(ServerMessageType.TOOL_APPROVAL_REQUESTED, payload);
      case AgentRunEventType.TOOL_APPROVED:
        return new ServerMessage(ServerMessageType.TOOL_APPROVED, payload);
      case AgentRunEventType.TOOL_DENIED:
        return new ServerMessage(ServerMessageType.TOOL_DENIED, payload);
      case AgentRunEventType.TOOL_EXECUTION_STARTED:
        return new ServerMessage(ServerMessageType.TOOL_EXECUTION_STARTED, payload);
      case AgentRunEventType.TOOL_EXECUTION_SUCCEEDED:
        return new ServerMessage(ServerMessageType.TOOL_EXECUTION_SUCCEEDED, payload);
      case AgentRunEventType.TOOL_EXECUTION_FAILED:
        return new ServerMessage(ServerMessageType.TOOL_EXECUTION_FAILED, payload);
      case AgentRunEventType.TOOL_EXECUTION_INTERRUPTED:
        return new ServerMessage(ServerMessageType.TOOL_EXECUTION_INTERRUPTED, payload);
      case AgentRunEventType.TOOL_LOG:
        return new ServerMessage(ServerMessageType.TOOL_LOG, payload);
      case AgentRunEventType.BACKGROUND_TASK_UPDATED:
        return new ServerMessage(ServerMessageType.BACKGROUND_TASK_UPDATED, payload);
      case AgentRunEventType.USER_MESSAGE:
        return new ServerMessage(ServerMessageType.USER_MESSAGE, payload);
      case AgentRunEventType.INTER_AGENT_MESSAGE: {
        // `recorded_content` (what the runtime read) is the memory recorder's; the row shows `content` (C-3, V-3).
        const { recorded_content: _recorded, ...row } = payload;
        return new ServerMessage(ServerMessageType.INTER_AGENT_MESSAGE, row);
      }
      case AgentRunEventType.SYSTEM_TASK_NOTIFICATION:
        // The notice's one id on every copy (autobyteus-526); null for a notice that has none.
        return new ServerMessage(ServerMessageType.SYSTEM_TASK_NOTIFICATION, {
          ...payload,
          message_id: typeof payload.message_id === "string" && payload.message_id.trim() ? payload.message_id : null,
        });
      case AgentRunEventType.ARTIFACT_PERSISTED:
        return new ServerMessage(ServerMessageType.ARTIFACT_PERSISTED, payload);
      case AgentRunEventType.FILE_CHANGE:
        return new ServerMessage(ServerMessageType.FILE_CHANGE, payload);
      case AgentRunEventType.ERROR:
        return new ServerMessage(ServerMessageType.ERROR, {
          code: payload.code,
          message: payload.message,
          ...(payload.key_problem ? { key_problem: payload.key_problem } : {}),
          ...projectProviderErrorEvidence(payload),
          ...projectErrorEvidence(event),
        });
      default:
        return new ServerMessage(ServerMessageType.ERROR, {
          code: "UNKNOWN_AGENT_RUN_EVENT",
          message: `Unmapped AgentRunEvent: ${String(event.eventType)}`,
          error_scope: null,
          error_effect: null,
          turn_id: null,
        });
    }
  }
}

let cachedAgentRunEventMessageMapper: AgentRunEventMessageMapper | null = null;

export const getAgentRunEventMessageMapper = (): AgentRunEventMessageMapper => {
  if (!cachedAgentRunEventMessageMapper) {
    cachedAgentRunEventMessageMapper = new AgentRunEventMessageMapper();
  }
  return cachedAgentRunEventMessageMapper;
};
