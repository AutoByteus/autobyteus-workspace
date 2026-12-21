import { AgentRunEventType, type AgentRunEvent } from "../../agent-execution/domain/agent-run-event.js";
import { detailsOf, interAgentMessageRowPayload, prefaceOf, userMessageRowPayload } from "../../agent-execution/input/agent-run-input-row-payloads.js";
import { TOOL_EXECUTION_INTERRUPTED_TEXT } from "../../agent-memory/domain/tool-result-interruption.js";
import { turnIdOfReplayTurnGroup } from "./historical-replay-event-identity.js";
import type { HistoricalReplayEvent } from "./historical-replay-event-types.js";

/**
 * autobyteus-688 C-2: a run's stored history as the run's own events, in its stored order (the replay already places a
 * preface notice after its input: the one display rule). The node's one live mapper turns them into frames, so a
 * reloaded conversation and a live one are the same frames folded by the same handlers. Each stored turn is opened
 * with `TURN_STARTED` and closed with `TURN_COMPLETED`; a row with no turn is its own unit. `occurredAt` is the
 * trace's `ts`.
 */
export const historyRunEvents = (runId: string, replay: readonly HistoricalReplayEvent[]): AgentRunEvent[] => {
  const events: AgentRunEvent[] = [];
  let openTurn: string | null = null;
  let lastAt = 0;
  const push = (eventType: AgentRunEventType, payload: Record<string, unknown>, at: number) => {
    events.push({ eventType, runId, payload, statusHint: null, occurredAt: at });
  };
  const closeTurn = (at: number) => {
    if (openTurn) push(AgentRunEventType.TURN_COMPLETED, { turnId: openTurn, turn_id: openTurn }, at);
    openTurn = null;
  };
  const segment = (id: string, turnId: string | null, segmentType: string, content: string, at: number,
    metadata: Record<string, unknown> | null = null) => {
    push(AgentRunEventType.SEGMENT_START, { id, turn_id: turnId, segment_type: segmentType, metadata }, at);
    if (content) push(AgentRunEventType.SEGMENT_CONTENT, { id, turn_id: turnId, segment_type: segmentType, delta: content }, at);
    push(AgentRunEventType.SEGMENT_END, { id, turn_id: turnId }, at);
  };

  for (const item of replay) {
    const at = item.ts === null ? lastAt : Math.round(item.ts * 1000);
    lastAt = at;
    if (item.kind === "system_instruction") {
      push(AgentRunEventType.SYSTEM_INSTRUCTIONS_SUPPLIED, { trace_id: item.activityId, content: item.content, ts: item.ts }, at);
      continue;
    }
    const turnId = turnIdOfReplayTurnGroup(item.turnGroupId);
    if (turnId !== openTurn) {
      closeTurn(at);
      if (turnId) {
        openTurn = turnId;
        push(AgentRunEventType.TURN_STARTED, { turnId, turn_id: turnId }, at);
      }
    }
    switch (item.kind) {
      case "message": {
        if (item.role === "user" && item.senderId) {
          push(AgentRunEventType.INTER_AGENT_MESSAGE, interAgentMessageRowPayload({ turnId, messageId: item.messageId ?? item.eventId,
            senderAgentRunId: item.senderId, senderAgentName: null, senderRuntimeKind: null, receiverRunId: runId,
            content: item.content ?? "", messageType: null, createdAt: new Date(at).toISOString(), preface: item.preface }), at);
        } else if (item.role === "user") {
          push(AgentRunEventType.USER_MESSAGE, userMessageRowPayload({ turnId, messageId: item.messageId ?? item.eventId,
            dedupeKey: item.dedupeKey ?? null, content: item.content ?? "", fileAttachments: item.fileAttachments ?? [],
            media: item.media, senderPeerNode: item.peerOwnerNode ?? null, preface: item.preface }), at);
        } else {
          if (item.content) segment(item.eventId, turnId, "text", item.content, at);
          for (const [mediaType, urls] of [["image", item.media?.images], ["audio", item.media?.audio], ["video", item.media?.video]] as const) {
            if (urls?.length) segment(`${item.eventId}:${mediaType}`, turnId, "media", "", at, { media_type: mediaType, urls: [...urls] });
          }
        }
        break;
      }
      case "reasoning":
        if (item.content) segment(item.eventId, turnId, "reasoning", item.content, at);
        break;
      case "tool": {
        const base = { turnId, turn_id: turnId, invocation_id: item.invocationId, tool_name: item.toolName };
        push(AgentRunEventType.TOOL_EXECUTION_STARTED, { ...base, arguments: item.toolArgs ?? {} }, at);
        for (const log of item.logs) push(AgentRunEventType.TOOL_LOG, { ...base, log_entry: log }, at);
        // An outcome's frame carries what its live frame carried and the row stored (C-2, V-1): the call's arguments, its
        // result (a failed or denied call's too) and the provider's state where the result holds one.
        const providerState = (item.toolResult as { provider_state?: unknown } | null)?.provider_state;
        const outcome = { ...base, arguments: item.toolArgs ?? {},
          ...(item.toolResult != null ? { result: item.toolResult } : {}),
          ...(typeof providerState === "string" ? { provider_state: providerState } : {}) };
        if (item.status === "success") push(AgentRunEventType.TOOL_EXECUTION_SUCCEEDED, { ...outcome, result: item.toolResult }, at);
        else if (item.status === "error") push(AgentRunEventType.TOOL_EXECUTION_FAILED, { ...outcome, error: item.toolError ?? "" }, at);
        else if (item.status === "denied") push(AgentRunEventType.TOOL_DENIED, { ...outcome, reason: item.toolError ?? null }, at);
        else if (item.status === "interrupted") push(AgentRunEventType.TOOL_EXECUTION_INTERRUPTED, { ...outcome,
          reason: item.toolError ?? TOOL_EXECUTION_INTERRUPTED_TEXT }, at);
        // Any other stored status is a call with no stored outcome (V-6): it shows as it is stored, started.
        break;
      }
      case "system_task_notification":
        push(AgentRunEventType.SYSTEM_TASK_NOTIFICATION, { sender_id: item.senderId, content: item.content, message_id: item.messageId,
          ...prefaceOf(item.preface), ...detailsOf(item.details), ...(turnId ? { turn_id: turnId } : {}) }, at);
        break;
      case "turn_failure":
        push(AgentRunEventType.TURN_FAILED, { turn_id: item.turnId, code: item.code, message: item.message, error_kind: item.errorKind,
          runtime_kind: item.runtimeKind, llm_model_identifier: item.llmModelIdentifier,
          ...(item.accountLabel ? { account_label: item.accountLabel } : {}), ...(item.accountId ? { account_id: item.accountId } : {}), ...(item.keyProblem ? { key_problem: item.keyProblem } : {}) }, at);
        break;
      case "compaction":
        push(AgentRunEventType.COMPACTION_STATUS, {
          phase: item.phase, turn_id: item.turnId, compaction_operation_id: item.compactionOperationId,
          requested_turn_id: item.requestedTurnId, execution_turn_id: item.executionTurnId, raw_trace_count: item.rawTraceCount,
          ...(item.boundaryKey ? {
            kind: "provider_compaction_boundary", status: item.phase === "completed" ? "compacted" : item.phase, provider: item.provider,
            source_surface: item.sourceSurface, boundary_key: item.boundaryKey, provider_event_id: item.providerEventId,
            provider_session_id: item.providerSessionId, trigger: item.trigger, pre_tokens: item.preTokens,
            rotation_eligible: item.rotationEligible ?? false, semantic_compaction: false,
          } : {}),
        }, at);
        break;
    }
  }
  closeTurn(lastAt);
  return events;
};
