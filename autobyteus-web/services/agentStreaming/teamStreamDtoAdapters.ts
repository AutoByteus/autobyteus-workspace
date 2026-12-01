import { isCompactionPhase, type CompactionStatusPhase } from '~/types/activity/compactionPhase';
import type { JsonValue } from '@autobyteus/team-stream-contracts';
import type { AgentPresentationMessage } from '@autobyteus/agent-presentation-contracts';
import type { ServerMessage } from './protocol';
import type { TeamAgentStreamMessage } from '~/services/teamExecution/teamExecutionViewModels';

export type TeamAgentProjectionMessage = TeamAgentStreamMessage;

const jsonObject = (value: JsonValue | null): Record<string, JsonValue> | undefined => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  return Object.fromEntries(Object.entries(value));
};
const requiredJsonObject = (value: JsonValue, boundary: string): Record<string, JsonValue> => {
  const object = jsonObject(value);
  if (!object) throw new Error(`${boundary} requires one JSON object.`);
  return object;
};
const compactionPhase = (value: string | null): CompactionStatusPhase | null => {
  if (value === null || isCompactionPhase(value)) return value;
  throw new Error(`Unsupported Team Agent compaction phase '${value}'.`);
};

const segmentType = (value: string): 'text' | 'tool_call' | 'write_file' | 'run_bash' | 'reasoning' | 'edit_file' | 'media' => {
  if (value === 'text' || value === 'tool_call' || value === 'write_file' || value === 'run_bash'
    || value === 'reasoning' || value === 'edit_file' || value === 'media') return value;
  throw new Error(`Unsupported Team Agent segment type '${value}'.`);
};

const artifactType = (value: string): 'file' | 'image' | 'audio' | 'video' | 'pdf' | 'csv' | 'excel' | 'other' => {
  if (value === 'file' || value === 'image' || value === 'audio' || value === 'video'
    || value === 'pdf' || value === 'csv' || value === 'excel' || value === 'other') return value;
  throw new Error(`Unsupported Team Agent artifact type '${value}'.`);
};

const fileStatus = (value: string): 'streaming' | 'pending' | 'available' | 'failed' => {
  if (value === 'streaming' || value === 'pending' || value === 'available' || value === 'failed') return value;
  throw new Error(`Unsupported Team Agent file status '${value}'.`);
};

const fileSourceTool = (value: string): 'write_file' | 'edit_file' | 'generated_output' => {
  if (value === 'write_file' || value === 'edit_file' || value === 'generated_output') return value;
  throw new Error(`Unsupported Team Agent file source '${value}'.`);
};

export const toAgentPresentationProjectionMessage = (
  message: AgentPresentationMessage,
  agentRunId: string,
): ServerMessage => {
  const runId = agentRunId.trim();
  if (!runId) throw new Error('Agent presentation projection requires the exact AgentRun ID.');
  switch (message.type) {
    case 'SYSTEM_INSTRUCTIONS_SUPPLIED': return { type: message.type, payload: { ...message.payload } };
    case 'TURN_STARTED': return { type: message.type, payload: { ...message.payload } };
    case 'TURN_COMPLETED': return { type: message.type, payload: { ...message.payload } };
    case 'TURN_INTERRUPTED': return { type: message.type, payload: { ...message.payload } };
    case 'SEGMENT_START': return { type: message.type, payload: { id: message.payload.segment_id, turn_id: message.payload.turn_id, segment_type: segmentType(message.payload.segment_type), metadata: message.payload.metadata, occurred_at: message.payload.occurred_at } };
    case 'SEGMENT_CONTENT': return { type: message.type, payload: { id: message.payload.segment_id, turn_id: message.payload.turn_id, segment_type: segmentType(message.payload.segment_type), delta: message.payload.delta, occurred_at: message.payload.occurred_at } };
    case 'SEGMENT_END': return { type: message.type, payload: { id: message.payload.segment_id, turn_id: message.payload.turn_id, metadata: message.payload.metadata, interrupted: message.payload.interrupted, reason: message.payload.reason, failed: message.payload.failed, error: message.payload.error } };
    case 'AGENT_STATUS': return { type: message.type, payload: { ...message.payload } };
    case 'AGENT_INPUT_STATE': {
      const { run_instance_id, revision, entries, recoverableBlock } = message.payload;
      return { type: 'AGENT_INPUT_STATE', payload: { run_instance_id, revision, entries, recoverableBlock } };
    }
    case 'COMPACTION_BLOCKED':
    case 'COMPACTION_RESUMED': return { type: message.type, payload: { block: message.payload.block, recovery: message.payload.recovery } };
    case 'COMPACTION_STATUS': return { type: message.type, payload: { ...message.payload, phase: compactionPhase(message.payload.phase) } };
    case 'TOKEN_USAGE_UPDATED': return {
      type: message.type,
      payload: {
        ...message.payload,
        run_id: runId,
        run_summary_after_event: message.payload.run_summary_after_event
          ? { ...message.payload.run_summary_after_event, root_team_run_id: null }
          : null,
      },
    };
    case 'ASSISTANT_COMPLETE': return { type: message.type, payload: { ...message.payload, usage: jsonObject(message.payload.usage) } };
    case 'TOOL_APPROVAL_REQUESTED': return { type: message.type, payload: { ...message.payload, arguments: requiredJsonObject(message.payload.arguments, 'Tool approval arguments') } };
    case 'TOOL_APPROVED': return { type: message.type, payload: { ...message.payload } };
    case 'TOOL_DENIED': return { type: message.type, payload: { ...message.payload, arguments: jsonObject(message.payload.arguments) } };
    case 'TOOL_EXECUTION_STARTED': return { type: message.type, payload: { ...message.payload, arguments: jsonObject(message.payload.arguments) } };
    case 'TOOL_EXECUTION_SUCCEEDED': return { type: message.type, payload: { ...message.payload, arguments: jsonObject(message.payload.arguments), result: message.payload.result ?? undefined } };
    case 'TOOL_EXECUTION_FAILED': return { type: message.type, payload: { ...message.payload, arguments: jsonObject(message.payload.arguments) } };
    case 'TOOL_EXECUTION_INTERRUPTED': return { type: message.type, payload: { ...message.payload, arguments: jsonObject(message.payload.arguments) } };
    case 'TOOL_LOG': return { type: message.type, payload: { ...message.payload } };
    case 'BACKGROUND_TASK_UPDATED': return { type: message.type, payload: { ...message.payload } };
    case 'SYSTEM_TASK_NOTIFICATION': return { type: message.type, payload: { sender_id: message.payload.sender.kind === 'system' ? message.payload.sender.sender_id ?? 'system' : message.payload.sender.identity.member_address, content: message.payload.content, message_id: message.payload.message_id, occurred_at: message.payload.occurred_at } };
    case 'ARTIFACT_PERSISTED': return { type: message.type, payload: { id: message.payload.artifact_id, runId, path: message.payload.path, type: artifactType(message.payload.artifact_type), status: message.payload.status, description: message.payload.description, revisionId: message.payload.revision_id, createdAt: message.payload.created_at, updatedAt: message.payload.updated_at } };
    case 'FILE_CHANGE': return { type: message.type, payload: { id: message.payload.file_change_id, runId, path: message.payload.path, type: artifactType(message.payload.file_type), status: fileStatus(message.payload.status), sourceTool: fileSourceTool(message.payload.source_tool), sourceInvocationId: message.payload.source_invocation_id, content: message.payload.content, createdAt: message.payload.created_at, updatedAt: message.payload.updated_at } };
    case 'MEMBER_INPUT_MESSAGE': return { type: message.type, payload: { ...message.payload, recipient_agent_run_id: runId } };
    case 'ERROR': {
      if (message.payload.error_scope === null) return { type: message.type, payload: { ...message.payload, error_scope: null, error_effect: null, turn_id: null } };
      if (message.payload.error_scope === 'turn') return { type: message.type, payload: { ...message.payload, error_scope: 'turn', error_effect: message.payload.error_effect, turn_id: message.payload.turn_id } };
      return { type: message.type, payload: { ...message.payload, error_scope: 'runtime', error_effect: 'terminal', turn_id: null } };
    }
  }
};

export const toAgentProjectionMessage = (message: TeamAgentProjectionMessage, agentRunId: string): ServerMessage => {
  const exactAgentRunId = agentRunId.trim();
  if (!exactAgentRunId) throw new Error('Team Agent projection requires the exact AgentRun ID.');
  switch (message.type) {
    case 'SYSTEM_INSTRUCTIONS_SUPPLIED': return { type: message.type, payload: { trace_id: message.payload.trace_id, content: message.payload.content, ts: message.payload.ts } };
    case 'SEGMENT_START': return { type: message.type, payload: { id: message.payload.segment_id, turn_id: message.payload.turn_id, segment_type: segmentType(message.payload.segment_type), metadata: message.payload.metadata, occurred_at: message.payload.occurred_at } };
    case 'SEGMENT_CONTENT': return { type: message.type, payload: { id: message.payload.segment_id, turn_id: message.payload.turn_id, segment_type: segmentType(message.payload.segment_type), delta: message.payload.delta, occurred_at: message.payload.occurred_at } };
    case 'SEGMENT_END': return { type: message.type, payload: { id: message.payload.segment_id, turn_id: message.payload.turn_id, metadata: message.payload.metadata, interrupted: message.payload.interrupted, reason: message.payload.reason, failed: message.payload.failed, error: message.payload.error } };
    case 'ARTIFACT_PERSISTED': return { type: message.type, payload: { id: message.payload.artifact_id, runId: exactAgentRunId, path: message.payload.path, type: artifactType(message.payload.artifact_type), status: message.payload.status, description: message.payload.description, revisionId: message.payload.revision_id, createdAt: message.payload.created_at, updatedAt: message.payload.updated_at } };
    case 'FILE_CHANGE': return { type: message.type, payload: { id: message.payload.file_change_id, runId: exactAgentRunId, path: message.payload.path, type: artifactType(message.payload.file_type), status: fileStatus(message.payload.status), sourceTool: fileSourceTool(message.payload.source_tool), sourceInvocationId: message.payload.source_invocation_id, content: message.payload.content, createdAt: message.payload.created_at, updatedAt: message.payload.updated_at } };
    case 'SYSTEM_TASK_NOTIFICATION': return { type: message.type, payload: { sender_id: message.payload.sender.kind === 'system' ? message.payload.sender.sender_id ?? 'system' : message.payload.sender.identity.member_address, content: message.payload.content, message_id: message.payload.message_id, occurred_at: message.payload.occurred_at } };
    case 'MEMBER_INPUT_MESSAGE': return { type: message.type, payload: { message_id: message.payload.message_id, dedupe_key: message.payload.dedupe_key, content: message.payload.content, input_origin: message.payload.input_origin, received_at: message.payload.received_at, context_file_paths: message.payload.context_file_paths, sender_agent_run_id: message.payload.sender_agent_run_id, recipient_agent_run_id: message.payload.recipient_agent_run_id, parent_communication_message_id: message.payload.parent_communication_message_id, sender_peer_node: message.payload.sender_peer_node ?? null } };
    case 'ERROR': {
      const common = {
        code: message.payload.code,
        message: message.payload.message,
        ...(message.payload.details !== undefined ? { details: message.payload.details } : {}),
        ...(message.payload.provider_status !== undefined ? { provider_status: message.payload.provider_status } : {}),
        ...(message.payload.provider_code !== undefined ? { provider_code: message.payload.provider_code } : {}),
        ...(message.payload.provider_request_id !== undefined ? { provider_request_id: message.payload.provider_request_id } : {}),
        occurred_at: message.payload.occurred_at,
      };
      if (message.payload.error_scope === null) {
        return { type: message.type, payload: { ...common, error_scope: null, error_effect: null, turn_id: null } };
      }
      if (message.payload.error_scope === 'turn') {
        const effect = message.payload.error_effect;
        const turnId = message.payload.turn_id;
        if ((effect !== 'diagnostic' && effect !== 'terminal') || typeof turnId !== 'string') {
          throw new Error('Invalid Team Agent turn error projection.');
        }
        return { type: message.type, payload: {
          ...common,
          error_scope: 'turn',
          error_effect: effect,
          turn_id: turnId,
        } };
      }
      return { type: message.type, payload: { ...common, error_scope: 'runtime', error_effect: 'terminal', turn_id: null } };
    }
    case 'TURN_STARTED': return { type: message.type, payload: { turn_id: message.payload.turn_id } };
    case 'TURN_COMPLETED': return { type: message.type, payload: { turn_id: message.payload.turn_id, reason: message.payload.reason } };
    case 'TURN_INTERRUPTED': return { type: message.type, payload: { turn_id: message.payload.turn_id, reason: message.payload.reason } };
    case 'AGENT_STATUS': return { type: message.type, payload: { status: message.payload.status, background_tasks_running: message.payload.background_tasks_running, trigger: message.payload.trigger, tool_name: message.payload.tool_name, error_message: message.payload.error_message, error_details: message.payload.error_details, recoverableBlock: message.payload.recoverableBlock } };
    case 'TOKEN_USAGE_UPDATED': {
      const { change_sequence: _sequence, agent_run_id: _run, ...payload } = message.payload;
      return { type: message.type, payload: { ...payload, run_id: exactAgentRunId } };
    }
    case 'AGENT_INPUT_STATE': {
      const { run_instance_id, revision, entries, recoverableBlock } = message.payload;
      return { type: 'AGENT_INPUT_STATE', payload: { run_instance_id, revision, entries, recoverableBlock } };
    }
    case 'COMPACTION_BLOCKED':
    case 'COMPACTION_RESUMED': return { type: message.type, payload: { block: message.payload.block, recovery: message.payload.recovery } };
    case 'COMPACTION_STATUS': return { type: message.type, payload: { phase: compactionPhase(message.payload.phase), kind: message.payload.kind, status: message.payload.status, turn_id: message.payload.turn_id, compaction_operation_id: message.payload.compaction_operation_id, requested_turn_id: message.payload.requested_turn_id, execution_turn_id: message.payload.execution_turn_id, selected_block_count: message.payload.selected_block_count, compacted_block_count: message.payload.compacted_block_count, raw_trace_count: message.payload.raw_trace_count, summary_char_count: message.payload.summary_char_count, compaction_invocation_id: message.payload.compaction_invocation_id, summarizer_provider: message.payload.summarizer_provider, completion_status: message.payload.completion_status, compaction_model_identifier: message.payload.compaction_model_identifier, completion_reason: message.payload.completion_reason, summary_token_count: message.payload.summary_token_count, error_message: message.payload.error_message, provider: message.payload.provider, source_surface: message.payload.source_surface, boundary_key: message.payload.boundary_key, provider_event_id: message.payload.provider_event_id, provider_session_id: message.payload.provider_session_id, provider_thread_id: message.payload.provider_thread_id, provider_timestamp: message.payload.provider_timestamp, trigger: message.payload.trigger, pre_tokens: message.payload.pre_tokens, rotation_eligible: message.payload.rotation_eligible, occurred_at: message.payload.occurred_at } };
    case 'ASSISTANT_COMPLETE': return { type: message.type, payload: { content: message.payload.content, reasoning: message.payload.reasoning, usage: jsonObject(message.payload.usage), image_urls: [...message.payload.image_urls], audio_urls: [...message.payload.audio_urls], video_urls: [...message.payload.video_urls] } };
    case 'TOOL_APPROVAL_REQUESTED': return { type: message.type, payload: { invocation_id: message.payload.invocation_id, tool_name: message.payload.tool_name, turn_id: message.payload.turn_id, arguments: requiredJsonObject(message.payload.arguments, 'Tool approval arguments'), occurred_at: message.payload.occurred_at } };
    case 'TOOL_APPROVED': return { type: message.type, payload: { invocation_id: message.payload.invocation_id, tool_name: message.payload.tool_name, turn_id: message.payload.turn_id, reason: message.payload.reason, occurred_at: message.payload.occurred_at } };
    case 'TOOL_DENIED': return { type: message.type, payload: { invocation_id: message.payload.invocation_id, tool_name: message.payload.tool_name, turn_id: message.payload.turn_id, arguments: jsonObject(message.payload.arguments), reason: message.payload.reason, error: message.payload.error, occurred_at: message.payload.occurred_at } };
    case 'TOOL_EXECUTION_STARTED': return { type: message.type, payload: { invocation_id: message.payload.invocation_id, tool_name: message.payload.tool_name, turn_id: message.payload.turn_id, arguments: jsonObject(message.payload.arguments), occurred_at: message.payload.occurred_at } };
    case 'TOOL_EXECUTION_SUCCEEDED': return { type: message.type, payload: { invocation_id: message.payload.invocation_id, tool_name: message.payload.tool_name, turn_id: message.payload.turn_id, arguments: jsonObject(message.payload.arguments), result: message.payload.result ?? undefined, occurred_at: message.payload.occurred_at } };
    case 'TOOL_EXECUTION_FAILED': return { type: message.type, payload: { invocation_id: message.payload.invocation_id, tool_name: message.payload.tool_name, turn_id: message.payload.turn_id, arguments: jsonObject(message.payload.arguments), error: message.payload.error, occurred_at: message.payload.occurred_at } };
    case 'TOOL_EXECUTION_INTERRUPTED': return { type: message.type, payload: { invocation_id: message.payload.invocation_id, tool_name: message.payload.tool_name, turn_id: message.payload.turn_id, arguments: jsonObject(message.payload.arguments), reason: message.payload.reason, occurred_at: message.payload.occurred_at } };
    case 'TOOL_LOG': return { type: message.type, payload: { log_entry: message.payload.log_entry, tool_invocation_id: message.payload.tool_invocation_id, tool_name: message.payload.tool_name, turn_id: message.payload.turn_id, occurred_at: message.payload.occurred_at } };
    case 'BACKGROUND_TASK_UPDATED': return { type: message.type, payload: { task_id: message.payload.task_id, kind: message.payload.kind, description: message.payload.description, command: message.payload.command, status: message.payload.status, summary: message.payload.summary, end_reason: message.payload.end_reason, exit_code: message.payload.exit_code, started_at: message.payload.started_at } };
  }
};
