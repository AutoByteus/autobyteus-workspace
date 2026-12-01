import { handleAgentInputState } from './handlers/agentInputStateHandler';
import { handleUserMessageRow } from './handlers/userMessageProjection';
import { refreshConversationUpdatedAt } from '~/utils/conversation/conversationRowTimes';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { ServerMessage } from './protocol';
import type { AgentInputStateDto } from '@autobyteus/agent-presentation-contracts';
import type { AgentTeamAddress } from '~/types/agent/AgentTeamAddress';
import {
  handleSegmentStart,
  handleSegmentContent,
  handleSegmentEnd,
  handleMemberInputMessage,
  handleToolApprovalRequested,
  handleToolApproved,
  handleToolDenied,
  handleToolExecutionStarted,
  handleToolExecutionSucceeded,
  handleToolExecutionFailed,
  handleToolExecutionInterrupted,
  handleToolLog,
  handleAgentStatus,
  handleCompactionStatus,
  handleTokenUsageUpdated,
  handleAssistantComplete,
  handleTurnCompleted,
  handleTurnInterrupted,
  handleBackgroundTaskUpdated,
  handleError,
  handleInterAgentMessage,
  handleFileChange,
  handleSystemTaskNotification,
  handleSystemInstructionsSupplied,
} from './handlers';
import { handleBrowserToolExecutionSucceeded } from './browser/browserToolExecutionSucceededHandler';
import {
  NO_AGENT_STREAM_MUTATION,
  conversationMutationEffects,
  mergeAgentStreamMutationEffects,
  presentationMutationEffects,
  type AgentStreamMutationEffects,
  type RecentEventMonitorEffect,
} from './agentStreamMutationEffects';
import { commitRecentEventMonitorEffect } from '~/services/eventMonitor/recentEventMonitorMutationCoordinator';
import { useRunHistoryStore } from '~/stores/runHistoryStore';

export type AgentStreamProjectionTarget =
  | { kind: 'standalone'; context: AgentContext; runId: string }
  | {
      kind: 'team_member';
      context: AgentContext;
      teamRunId: string;
      agentRunId: string;
      memberAddress: AgentTeamAddress;
    }
  | {
      kind: 'agent_org_member';
      context: AgentContext;
      orgRunId: string;
      agentRunId: string;
      memberAddress: AgentTeamAddress;
    };

const conversationResult = (
  changed: boolean,
  eventMonitor: RecentEventMonitorEffect,
  occurredAt: string | null,
): AgentStreamMutationEffects => changed
  ? {
      ...conversationMutationEffects(eventMonitor === 'NONE' ? 'PRESENTATION' : eventMonitor, occurredAt),
      eventMonitor,
    }
  : NO_AGENT_STREAM_MUTATION;

/** The newest admission time among an input state's entries: the node's time of the input it shows (DEC-005). */
const newestAcceptedAt = (state: AgentInputStateDto): string | null => state.entries.reduce<string | null>(
  (newest, entry) => newest === null || Date.parse(entry.accepted_at) > Date.parse(newest) ? entry.accepted_at : newest, null);

/**
 * autobyteus-688, the web's fold: one frame folded into its run's own view (its rows, Activity, file changes, background
 * tasks, usage, status and pending tray), and nothing outside it. A snapshot's frames and every live frame fold the same
 * way; the effects that reach outside the run's view are `applyLiveAgentFrame`'s, on live frames only.
 */
export const foldAgentFrame = (
  message: ServerMessage,
  context: AgentContext,
): AgentStreamMutationEffects => {
  switch (message.type) {
    case 'SYSTEM_INSTRUCTIONS_SUPPLIED':
      return handleSystemInstructionsSupplied(message.payload, context)
        ? presentationMutationEffects()
        : NO_AGENT_STREAM_MUTATION;
    case 'SEGMENT_START': {
      const effect = handleSegmentStart(message.payload, context);
      return conversationResult(effect !== 'NONE', effect, message.payload.occurred_at);
    }
    case 'SEGMENT_CONTENT': {
      const effect = handleSegmentContent(message.payload, context);
      return conversationResult(effect !== 'NONE', effect, message.payload.occurred_at);
    }
    case 'SEGMENT_END': {
      const effect = handleSegmentEnd(message.payload, context);
      return conversationResult(effect !== 'NONE', effect, null);
    }
    case 'MEMBER_INPUT_MESSAGE':
      return conversationResult(handleMemberInputMessage(message.payload, context), 'STRUCTURAL', message.payload.received_at);
    case 'TOOL_APPROVAL_REQUESTED':
    case 'TOOL_APPROVED':
    case 'TOOL_DENIED':
    case 'TOOL_EXECUTION_STARTED':
    case 'TOOL_EXECUTION_SUCCEEDED':
    case 'TOOL_EXECUTION_FAILED':
    case 'TOOL_EXECUTION_INTERRUPTED':
    case 'TOOL_LOG': {
      const result = message.type === 'TOOL_APPROVAL_REQUESTED'
        ? handleToolApprovalRequested(message.payload, context)
        : message.type === 'TOOL_APPROVED'
          ? handleToolApproved(message.payload, context)
          : message.type === 'TOOL_DENIED'
            ? handleToolDenied(message.payload, context)
            : message.type === 'TOOL_EXECUTION_STARTED'
              ? handleToolExecutionStarted(message.payload, context)
              : message.type === 'TOOL_EXECUTION_SUCCEEDED'
                ? handleToolExecutionSucceeded(message.payload, context)
                : message.type === 'TOOL_EXECUTION_FAILED'
                  ? handleToolExecutionFailed(message.payload, context)
                  : message.type === 'TOOL_EXECUTION_INTERRUPTED'
                    ? handleToolExecutionInterrupted(message.payload, context)
                    : handleToolLog(message.payload, context);
      return conversationResult(result.conversationChanged, result.eventMonitor, message.payload.occurred_at);
    }
    case 'AGENT_STATUS': {
      const result = handleAgentStatus(message.payload, context);
      return mergeAgentStreamMutationEffects(
        result.statusChanged ? presentationMutationEffects() : NO_AGENT_STREAM_MUTATION,
        conversationResult(result.conversationEffect !== 'NONE', result.conversationEffect, null),
      );
    }
    case 'AGENT_COMMAND_ACK': {
      if (message.payload.command_type !== 'SEND_MESSAGE') return NO_AGENT_STREAM_MUTATION;
      context.submissionPending = false;
      let effects = presentationMutationEffects();
      if (message.payload.status) {
        const result = handleAgentStatus(message.payload.status, context);
        effects = mergeAgentStreamMutationEffects(
          effects,
          result.statusChanged ? presentationMutationEffects() : NO_AGENT_STREAM_MUTATION,
        );
        effects = mergeAgentStreamMutationEffects(
          effects,
          conversationResult(result.conversationEffect !== 'NONE', result.conversationEffect, message.payload.occurred_at),
        );
      }
      // A rejected add posted nothing: the notice above the composer reports it, not the conversation.
      if (!message.payload.accepted && message.payload.code !== 'COLLABORATOR_ADD_FAILED') {
        const eventMonitor = handleError({
          code: message.payload.code ?? 'AGENT_COMMAND_REJECTED',
          message: message.payload.message ?? 'Agent command was not accepted.',
          error_scope: null,
          error_effect: null,
          turn_id: null,
          occurred_at: message.payload.occurred_at,
        }, context);
        effects = mergeAgentStreamMutationEffects(
          effects,
          conversationResult(eventMonitor !== 'NONE', eventMonitor, message.payload.occurred_at),
        );
      }
      return effects;
    }
    case 'AGENT_INPUT_STATE':
      return conversationResult(handleAgentInputState(message.payload, context), 'STRUCTURAL', newestAcceptedAt(message.payload));
    case 'COMPACTION_BLOCKED':
    case 'COMPACTION_RESUMED':
      // The revisioned input state reconciles recovery; diagnostic facts cannot clear a newer epoch.
      return NO_AGENT_STREAM_MUTATION;
    case 'COMPACTION_STATUS': {
      const result = handleCompactionStatus(message.payload, context);
      return {
        ...(result.conversationChanged
          ? conversationMutationEffects('STRUCTURAL', message.payload.occurred_at)
          : NO_AGENT_STREAM_MUTATION),
        eventMonitor: result.eventMonitor,
      };
    }
    case 'TOKEN_USAGE_UPDATED':
      return handleTokenUsageUpdated(message.payload, context)
        ? { ...NO_AGENT_STREAM_MUTATION, eventMonitor: 'PRESENTATION' }
        : NO_AGENT_STREAM_MUTATION;
    case 'TURN_COMPLETED': {
      const effect = handleTurnCompleted(message.payload, context);
      return conversationResult(effect !== 'NONE', effect, null);
    }
    case 'TURN_INTERRUPTED': {
      const effect = handleTurnInterrupted(message.payload, context);
      return conversationResult(effect !== 'NONE', effect, null);
    }
    case 'ASSISTANT_COMPLETE': {
      const effect = handleAssistantComplete(message.payload, context);
      return conversationResult(effect !== 'NONE', effect, null);
    }
    case 'ERROR': {
      const effect = handleError(message.payload, context);
      return conversationResult(effect !== 'NONE', effect, message.payload.occurred_at);
    }
    case 'USER_MESSAGE':
      return conversationResult(handleUserMessageRow(message.payload, context), 'STRUCTURAL', message.payload.occurred_at);
    case 'INTER_AGENT_MESSAGE':
      return conversationResult(handleInterAgentMessage(message.payload, context), 'STRUCTURAL', message.payload.occurred_at);
    case 'SYSTEM_TASK_NOTIFICATION':
      return conversationResult(handleSystemTaskNotification(message.payload, context), 'STRUCTURAL', message.payload.occurred_at);
    case 'BACKGROUND_TASK_UPDATED':
      handleBackgroundTaskUpdated(message.payload, context);
      return NO_AGENT_STREAM_MUTATION;
    case 'FILE_CHANGE':
      handleFileChange(message.payload, context);
      return NO_AGENT_STREAM_MUTATION;
    case 'TURN_STARTED':
    case 'CONNECTED':
    case 'ARTIFACT_PERSISTED':
      return NO_AGENT_STREAM_MUTATION;
    default:
      console.warn('Unhandled agent stream message type:', (message as { type: string }).type);
      return NO_AGENT_STREAM_MUTATION;
  }
};

/**
 * A root-sent frame of a Team member's conversation (autobyteus-688 step 3, until the node's last activity, C-8): the
 * member's own stream folds its conversation, so this frame only moves the run list's row by its node time.
 */
export const applyMemberActivityOnly = (message: ServerMessage, target: AgentStreamProjectionTarget): void => {
  const occurredAt = (message.payload as { occurred_at?: unknown }).occurred_at;
  if (typeof occurredAt !== 'string' || target.kind !== 'team_member') return;
  useRunHistoryStore().applyRunNavigationEffect({ kind: 'team_member', teamRunId: target.teamRunId, agentRunId: target.agentRunId,
    currentStatus: target.context.state.currentStatus }, { kind: 'ACTIVITY', occurredAt });
};

/** Folds frames in their order into a view (a snapshot's `frames`, an earlier page): the fold alone, no live effect. */
export const foldAgentFrames = (context: AgentContext, frames: readonly ServerMessage[]): void => {
  let changed = false;
  for (const frame of frames) changed = foldAgentFrame(frame, context).conversationChanged || changed;
  if (changed) refreshConversationUpdatedAt(context.conversation);
};

/**
 * A live frame (numbered, after the snapshot's base): the fold, then the effects that reach outside the run's view: the
 * browser focus on an `open_tab` success, the conversation view's render bookkeeping, and the run list's row.
 */
export const applyLiveAgentFrame = (
  message: ServerMessage,
  target: AgentStreamProjectionTarget,
): AgentStreamMutationEffects => {
  const effects = foldAgentFrame(message, target.context);
  if (message.type === 'TOOL_EXECUTION_SUCCEEDED') void handleBrowserToolExecutionSucceeded(message.payload);
  // The conversation's time is its latest row's server time (autobyteus-628 D-3), never the viewer's clock.
  if (effects.conversationChanged) refreshConversationUpdatedAt(target.context.conversation);
  commitRecentEventMonitorEffect(target.context, effects.eventMonitor);
  if (effects.navigation.kind !== 'NONE') {
    const currentStatus = target.context.state.currentStatus;
    // Root views (Org, Agent collaboration) own their own tree rows.
    if (target.kind === 'agent_org_member') return effects;
    useRunHistoryStore().applyRunNavigationEffect(
      target.kind === 'standalone'
        ? { kind: 'standalone', runId: target.runId, currentStatus }
        : {
            kind: 'team_member',
            teamRunId: target.teamRunId,
            agentRunId: target.agentRunId,
            currentStatus,
          },
      effects.navigation,
    );
  }
  return effects;
};
