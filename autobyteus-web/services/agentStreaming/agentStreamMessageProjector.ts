import { handleAgentInputState } from './handlers/agentInputStateHandler';
import { handleUserMessageRow } from './handlers/userMessageProjection';
import { showFailedSend } from './pendingTray';
import { refreshConversationUpdatedAt } from '~/utils/conversation/conversationRowTimes';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { ServerMessage } from './protocol';
import type { AgentTeamAddress } from '~/types/agent/AgentTeamAddress';
import {
  handleSegmentStart,
  handleSegmentContent,
  handleSegmentEnd,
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
import { useActiveContextStore } from '~/stores/activeContextStore';
import { toRaw } from 'vue';
import { handleSwitchProposal } from './handlers/switchProposalHandler';
import { handleContinueTurnResult, handleTurnFailed } from './handlers/turnFailureHandler';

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
): AgentStreamMutationEffects => changed
  ? { ...conversationMutationEffects(eventMonitor === 'NONE' ? 'PRESENTATION' : eventMonitor), eventMonitor }
  : NO_AGENT_STREAM_MUTATION;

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
      return conversationResult(effect !== 'NONE', effect);
    }
    case 'SEGMENT_CONTENT': {
      const effect = handleSegmentContent(message.payload, context);
      return conversationResult(effect !== 'NONE', effect);
    }
    case 'SEGMENT_END': {
      const effect = handleSegmentEnd(message.payload, context);
      return conversationResult(effect !== 'NONE', effect);
    }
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
      return conversationResult(result.conversationChanged, result.eventMonitor);
    }
    case 'AGENT_STATUS': {
      const result = handleAgentStatus(message.payload, context);
      return mergeAgentStreamMutationEffects(
        result.statusChanged ? presentationMutationEffects() : NO_AGENT_STREAM_MUTATION,
        conversationResult(result.conversationEffect !== 'NONE', result.conversationEffect),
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
          conversationResult(result.conversationEffect !== 'NONE', result.conversationEffect),
        );
      }
      // A rejected add posted nothing: the notice above the composer reports it, not the conversation.
      if (!message.payload.accepted && message.payload.code !== 'COLLABORATOR_ADD_FAILED') {
        // The refusal is about this send alone, never about the run or its running turn (autobyteus-925).
        showFailedSend(context.state, { messageId: message.payload.message_id, dedupeKey: message.payload.dedupe_key }, {
          code: message.payload.code ?? 'AGENT_COMMAND_REJECTED',
          message: message.payload.message ?? 'Agent command was not accepted.',
        }, new Date(message.payload.occurred_at));
        effects = mergeAgentStreamMutationEffects(effects, conversationResult(true, 'STRUCTURAL'));
      }
      return effects;
    }
    case 'AGENT_INPUT_STATE':
      return conversationResult(handleAgentInputState(message.payload, context), 'STRUCTURAL');
    case 'COMPACTION_BLOCKED':
    case 'COMPACTION_RESUMED':
      // The revisioned input state reconciles recovery; diagnostic facts cannot clear a newer epoch.
      return NO_AGENT_STREAM_MUTATION;
    case 'COMPACTION_STATUS': {
      const result = handleCompactionStatus(message.payload, context);
      return {
        ...(result.conversationChanged
          ? conversationMutationEffects('STRUCTURAL')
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
      return conversationResult(effect !== 'NONE', effect);
    }
    case 'TURN_INTERRUPTED': {
      const effect = handleTurnInterrupted(message.payload, context);
      return conversationResult(effect !== 'NONE', effect);
    }
    case 'SWITCH_PROPOSAL_UPDATED':
      return conversationResult(handleSwitchProposal(message.payload, context), 'NONE');
    case 'TURN_FAILED': {
      const effect = handleTurnFailed(message.payload, context);
      return conversationResult(effect !== 'NONE', effect);
    }
    case 'CONTINUE_TURN_RESULT': {
      const effect = handleContinueTurnResult(message.payload, context);
      return conversationResult(effect !== 'NONE', effect);
    }
    case 'ASSISTANT_COMPLETE': {
      const effect = handleAssistantComplete(message.payload, context);
      return conversationResult(effect !== 'NONE', effect);
    }
    case 'ERROR': {
      const effect = handleError(message.payload, context);
      return conversationResult(effect !== 'NONE', effect);
    }
    case 'USER_MESSAGE':
      return conversationResult(handleUserMessageRow(message.payload, context), 'STRUCTURAL');
    case 'INTER_AGENT_MESSAGE':
      return conversationResult(handleInterAgentMessage(message.payload, context), 'STRUCTURAL');
    case 'SYSTEM_TASK_NOTIFICATION':
      return conversationResult(handleSystemTaskNotification(message.payload, context), 'STRUCTURAL');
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

/** Folds frames in their order into a view (a snapshot's `frames`, an earlier page): the fold alone, no live effect. */
export const foldAgentFrames = (context: AgentContext, frames: readonly ServerMessage[]): void => {
  let changed = false;
  for (const frame of frames) changed = foldAgentFrame(frame, context).conversationChanged || changed;
  if (changed) refreshConversationUpdatedAt(context.conversation);
};

/** DEC-009: browser focus on an `open_tab` success follows the shown agent only; a run working unseen keeps the panel. */
const isShownAgent = (context: AgentContext): boolean => toRaw(useActiveContextStore().activeAgentContext) === toRaw(context);

/**
 * A live frame (numbered, after the snapshot's base): the fold, then the effects that reach outside the run's view: the
 * browser focus on the shown agent's `open_tab` success, the conversation view's render bookkeeping, and the run list
 * row's status. The run list's time is the node's (`lastActivityAt` on `/ws/run-status`, autobyteus-688 C-8), never a
 * frame's.
 */
export const applyLiveAgentFrame = (
  message: ServerMessage,
  target: AgentStreamProjectionTarget,
): AgentStreamMutationEffects => {
  const effects = foldAgentFrame(message, target.context);
  if (message.type === 'TOOL_EXECUTION_SUCCEEDED' && isShownAgent(target.context)) void handleBrowserToolExecutionSucceeded(message.payload);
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
