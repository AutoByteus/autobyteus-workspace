import { reactive } from 'vue';
import { refreshConversationUpdatedAt } from '~/utils/conversation/conversationRowTimes';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { ContextAttachment, UserMessage } from '~/types/conversation';
import type { RequestedCollaboratorMention } from '~/utils/collaborators/collaboratorMentionText';
import {
  commitRecentEventMonitorEffect,
} from '~/services/eventMonitor/recentEventMonitorMutationCoordinator';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import { resolveRunTitleSummary } from '~/utils/runTreeSummary';
import { showFailedSend, showOwnSend, withdrawOwnSend } from '~/services/agentStreaming/pendingTray';
import { CollaboratorAddRejection } from '~/services/collaborators/collaboratorAddFailures';
import { MessageNotDeliveredError, type MessageNotDeliveredCertainty } from './messageNotDelivered';
import { applyOfflineOrTerminalCleanup } from '~/services/runStatus/agentRuntimeStatusState';
import { AgentStatus } from '~/types/agent/AgentStatus';

export interface BeginLocalUserSubmissionOptions {
  text: string;
  identity?: { messageId: string; dedupeKey: string };
  attachments: ContextAttachment[];
  // Null keeps local composer/conversation effects without optimistic history navigation.
  navigationTarget: LocalUserSubmissionNavigationTarget | null;
  /** `@` mentions sent with this message; their names render as inline chips. */
  mentions?: readonly RequestedCollaboratorMention[];
  /**
   * The draft as the user typed it, when `text` is composed from it (a skill tag's instruction): what comes back to the
   * message box if the message is not delivered. Defaults to `text` with no skill tags.
   */
  draft?: Readonly<{ requirement: string; requestedSkillNames: readonly string[] }>;
}

/** What a not-delivered send puts back in the message box (autobyteus-540 D-4); attachments are the message's own. */
export type ReturnableDraft = Readonly<{
  requirement: string;
  requestedSkillNames: readonly string[];
  requestedMentions: readonly RequestedCollaboratorMention[];
}>;

export type LocalUserSubmissionNavigationTarget =
  | { kind: 'standalone'; runId: string }
  | {
      kind: 'team_member';
      teamRunId: string;
      agentRunId: string;
    };

export interface LocalUserSubmissionHandle {
  context: AgentContext;
  message: UserMessage;
  /**
   * A send with `@` mentions is held (AR-007): the composer keeps the draft and the message is
   * not shown until the root accepts it, because admission may reject the whole send.
   */
  held: boolean;
  // Null keeps local composer/conversation effects without optimistic history navigation.
  navigationTarget: LocalUserSubmissionNavigationTarget | null;
  /** The draft to put back if the message is not delivered. */
  readonly draft: ReturnableDraft;
}


const toErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'An unexpected error occurred.';
};

/** The run list row's status and title; its time is its node's (autobyteus-688 C-8), never the viewer's clock. */
const applyLocalSubmissionNavigation = (
  context: AgentContext,
  target: LocalUserSubmissionNavigationTarget | null,
): void => {
  if (!target) return;
  const currentStatus = context.state.currentStatus;
  const summary = resolveRunTitleSummary(context.state) ?? undefined;
  useRunHistoryStore().applyRunNavigationEffect(
    { ...target, currentStatus, summary },
    { kind: 'PRESENTATION' },
  );
};

const attachmentsEqual = (
  left: readonly ContextAttachment[] | undefined,
  right: readonly ContextAttachment[],
): boolean => JSON.stringify(left ?? []) === JSON.stringify(right);

export const beginLocalUserSubmission = (
  context: AgentContext,
  options: BeginLocalUserSubmissionOptions,
): LocalUserSubmissionHandle => {
  const submittedMessage = reactive<UserMessage>({
    type: 'user',
    ...options.identity,
    text: options.text,
    // No time until the node confirms the send (its `received_at` or `accepted_at`): the app never stamps one itself.
    timestamp: null,
    contextFilePaths: [...options.attachments],
    ...(options.mentions?.length ? { mentionNames: options.mentions.map((mention) => mention.name) } : {}),
  });
  const handle: LocalUserSubmissionHandle = {
    context,
    message: submittedMessage,
    navigationTarget: options.navigationTarget,
    held: Boolean(options.mentions?.length),
    draft: Object.freeze({
      requirement: options.draft?.requirement ?? options.text,
      requestedSkillNames: [...(options.draft?.requestedSkillNames ?? [])],
      requestedMentions: [...(options.mentions ?? [])],
    }),
  };
  // A new send replaces the notice of the previous one.
  context.collaboratorAddFailure = null;
  context.messageNotDelivered = null;
  context.submissionPending = true;
  if (!handle.held) showSubmittedMessage(handle);
  return handle;
};

/**
 * Shows the submitted message in the pending tray, after the rows (autobyteus-688 C-3), and clears the composer
 * (immediately, or on acceptance when held). Its row comes with its turn.
 */
const showSubmittedMessage = (handle: LocalUserSubmissionHandle): void => {
  const { context } = handle;
  // The accepted echo of a held send may already be shown (same identity): it takes the send's mentions.
  const shown = showOwnSend(context.state, handle.message);
  if (shown !== handle.message && handle.message.mentionNames) shown.mentionNames = handle.message.mentionNames;
  commitRecentEventMonitorEffect(context, 'STRUCTURAL');
  refreshConversationUpdatedAt(context.state.conversation);
  context.requirement = '';
  context.contextFilePaths = [];
  context.requestedSkillNames = [];
  context.requestedMentions = [];
  applyLocalSubmissionNavigation(context, handle.navigationTarget);
};

/**
 * The root has the message. A working agent takes it into its turn and may send no further status for hours
 * (autobyteus-925), so "sending" ends here; otherwise the status that follows ends it. A held send is shown now and
 * clears the composer.
 */
export const acceptLocalSubmission = (handle: LocalUserSubmissionHandle): void => {
  if (handle.context.state.currentStatus === AgentStatus.Running) handle.context.submissionPending = false;
  if (!handle.held) return;
  handle.held = false;
  showSubmittedMessage(handle);
};

export const retargetLocalUserSubmission = (
  handle: LocalUserSubmissionHandle,
  navigationTarget: LocalUserSubmissionNavigationTarget,
): void => {
  handle.navigationTarget = navigationTarget;
};

/**
 * The member's context was replaced while this send was in flight (a Team stream's recovery, autobyteus-541 D-A7): the
 * send goes on for the context the user now sees. A shown message moves into its conversation unless the node's echo
 * (same message ID) is already there; a held one (D-A7a) shows nothing until the root accepts it, then shows there.
 */
export const retargetLocalUserSubmissionContext = (handle: LocalUserSubmissionHandle, context: AgentContext): void => {
  if (handle.context === context) return;
  handle.context = context;
  if (handle.held) return;
  if (showOwnSend(context.state, handle.message) !== handle.message) return;
  commitRecentEventMonitorEffect(context, 'STRUCTURAL');
  refreshConversationUpdatedAt(context.state.conversation);
};

export const finalizeLocalSubmissionAttachments = (
  handle: LocalUserSubmissionHandle,
  attachments: ContextAttachment[],
): boolean => {
  if (attachmentsEqual(handle.message.contextFilePaths, attachments)) return false;
  handle.message.contextFilePaths = [...attachments];
  if (handle.held) return true;
  commitRecentEventMonitorEffect(handle.context, 'PRESENTATION');
  applyLocalSubmissionNavigation(handle.context, handle.navigationTarget);
  return true;
};

/** Shows the not-delivered notice above the message box (autobyteus-540 D-6); a new send or its dismiss clears it. */
export const showMessageNotDelivered = (context: AgentContext, certainty: MessageNotDeliveredCertainty): void => {
  context.messageNotDelivered = certainty;
};

/**
 * A message that did not reach the node, or may not have: the shown message leaves the tray when the node does not have it
 * (`not_sent`; for `unknown` the next snapshot shows the truth), the draft comes back when the message box is empty
 * (a draft typed meanwhile is kept), the notice shows, and the run's status is left alone.
 */
const returnDraft = (handle: LocalUserSubmissionHandle, error: MessageNotDeliveredError): void => {
  const { context, message, draft } = handle;
  console.warn(`Message not delivered (${error.certainty}): ${error.message}`);
  context.submissionPending = false;
  if (!handle.held && error.certainty === 'not_sent' && withdrawOwnSend(context.state, message)) {
    commitRecentEventMonitorEffect(context, 'STRUCTURAL');
  }
  // A held send never cleared the box; any other: only an empty box takes the draft back.
  if (!handle.held && !context.requirement.trim() && !context.contextFilePaths.length && !context.requestedSkillNames.length) {
    context.requirement = draft.requirement;
    context.contextFilePaths = (message.contextFilePaths ?? []).map((attachment) => ({ ...attachment }));
    context.requestedSkillNames = [...draft.requestedSkillNames];
    context.requestedMentions = [...draft.requestedMentions];
  }
  showMessageNotDelivered(context, error.certainty);
};

/**
 * A failed send. A held send rejected because a mentioned unit could not be involved shows the
 * notice and keeps the draft as typed (nothing was posted); returns `'kept_draft'` then.
 * A message that did not reach the node returns its draft with the not-delivered notice; returns `'returned_draft'`.
 * Neither changes the run's status. Any other failure shows the message with an error and sets the run's status to
 * `failedStatus` when given (so the navigation effect carries it), unless the agent is working: a failed send says
 * nothing about its turn (autobyteus-925).
 */
export const failLocalSubmission = (
  handle: LocalUserSubmissionHandle,
  error: unknown,
  options: Readonly<{ failedStatus?: AgentStatus }> = {},
): 'kept_draft' | 'returned_draft' | 'failed' => {
  if (handle.held && error instanceof CollaboratorAddRejection) {
    handle.context.submissionPending = false;
    handle.context.collaboratorAddFailure = error.failure;
    return 'kept_draft';
  }
  if (error instanceof MessageNotDeliveredError) {
    returnDraft(handle, error);
    return 'returned_draft';
  }
  acceptLocalSubmission(handle);
  handle.context.submissionPending = false;
  showFailedSend(handle.context.state, handle.message, {
    code: 'LOCAL_SUBMISSION_ERROR',
    message: toErrorMessage(error),
    details: error instanceof Error ? error.toString() : String(error),
    // A failure the node never saw: it has no recorded time (autobyteus-628 D-3).
  }, null);
  // Only now that the message is a row: this cleanup drops the tray entries the node listed as waiting.
  if (options.failedStatus && handle.context.state.currentStatus !== AgentStatus.Running) {
    applyOfflineOrTerminalCleanup(handle.context, options.failedStatus);
  }
  commitRecentEventMonitorEffect(handle.context, 'STRUCTURAL');
  applyLocalSubmissionNavigation(handle.context, handle.navigationTarget);
  return 'failed';
};
