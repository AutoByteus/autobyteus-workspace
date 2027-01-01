import { useUserActionAnswersStore } from './userActionAnswersStore';
import { useUserActionRequestsStore } from './userActionRequestsStore';
import { requestOpenInChat } from '~/utils/userActionRequests/askedUserAction';
import { withAnswers } from '~/utils/userActionRequests/answerMessage';
import { partsToSend } from '~/utils/userActionRequests/requestAnswers';
import { useLocalization } from '~/composables/useLocalization';
import { draftMessage } from '~/services/runSubmission/draftMessage'
import type { OutgoingUserMessage } from '~/types/workspace/outgoingUserMessage'
import { defineStore } from 'pinia';
import { computed } from 'vue';
import { useWorkspaceStore } from './workspace';
import { useWindowNodeContextStore } from './windowNodeContextStore';
import type { WorkspaceMetadata } from '~/types/workspace/WorkspaceMetadata';
import { normalizeWorkspaceRootPath, workspaceMetadataFromWorkspaceInfo } from '~/utils/workspaceMetadata';
import { useRoute } from 'vue-router';
import { useAgentSelectionStore } from './agentSelectionStore';
import { useAgentContextsStore } from './agentContextsStore';
import { useAgentTeamContextsStore } from './agentTeamContextsStore';
import { useAgentRunStore } from './agentRunStore';
import { useAgentTeamRunStore } from './agentTeamRunStore';
import { useContextFileUploadStore } from './contextFileUploadStore';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { AgentRunConfig } from '~/types/agent/AgentRunConfig';
import type { ContextFilePath } from '~/types/conversation';
import type { ToolApprovalTarget } from '~/types/segments';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { hasSendableDraft, resolveAgentPrimaryAction } from '~/services/runSubmission/agentPrimaryAction';
import { useAgentOrgContextsStore } from './agentOrgContextsStore';
import { useAgentRunCollaborationStore } from './agentRunCollaborationStore';
import type { ActiveAgentWorkspaceTarget } from '~/types/workspace/activeAgentWorkspaceTarget';
import { teamCollaborationMessagesView } from '~/services/teamExecution/teamCollaborationMessagesView';
import { teamWorkspaceContextViewOf } from '~/services/teamExecution/teamWorkspaceContextView';
import { useDelegatedRunsStore } from './delegatedRunsStore';
import { runInterrupt } from '~/services/runInterrupt/runInterrupt';
import { targetDisplayName } from '~/utils/workspace/targetDisplayName';
import type { ContinueTurnSwitchTo } from '~/services/runContinuation/continueTurnTypes';
import { continueFailedTurn } from '~/services/runContinuation/continueFailedTurn';
import type { TurnFailureSegment } from '~/types/segments';
import { useApplicationRunOwner } from '~/composables/applications/useApplicationRunOwner';
import type { RunRoot } from '~/services/runContinuation/switchProposalReading';

/**
 * @store useActiveContextStore
 * @description Facade for interacting with the currently active agent context
 * (single agent or focused team member) based on selection.
 */
export const useActiveContextStore = defineStore('activeContext', () => {
  const selectionStore = useAgentSelectionStore();
  const agentContextsStore = useAgentContextsStore();
  const agentTeamContextsStore = useAgentTeamContextsStore();
  const agentRunStore = useAgentRunStore();
  const agentTeamRunStore = useAgentTeamRunStore();
  const contextFileUploadStore = useContextFileUploadStore();
  const agentOrgContextsStore = useAgentOrgContextsStore();
  const agentRunCollaborationStore = useAgentRunCollaborationStore();
  const delegatedRunsStore = useDelegatedRunsStore();
  const route = useRoute();
  const workspaceStore = useWorkspaceStore();
  const windowNodeContextStore = useWindowNodeContextStore();

  const openOrgRunId = computed<string | null>(() => (route?.query.rootSubjectKind === 'agent_org'
    && (route.query.mode === 'active' || route.query.mode === 'history') ? String(route.query.orgRunId || '') : null));
  /** A Team or an Org is open, with one of its agents shown or none. */
  const isGroupRunOpen = computed(() => openOrgRunId.value !== null || selectionStore.selectedType === 'team');

  const activeWorkspaceTarget = computed<ActiveAgentWorkspaceTarget | null>(() => {
    if (openOrgRunId.value !== null) return agentOrgContextsStore.activeTargetFor(openOrgRunId.value);
    if (selectionStore.selectedType === 'agent') {
      const context = agentContextsStore.activeRun || null;
      if (!context) return null;
      // A task child selected under this run is the target; the run row selects the run's own agent.
      const childTarget = agentRunCollaborationStore.childTargetFor(context.state.runId);
      if (childTarget) return childTarget;
      // A selected delegated run still opening: no target yet, never this run's own (CR-461-057).
      if (agentRunCollaborationStore.isSelectedChildOpening(context.state.runId)) return null;
      const collaborationMessages = agentRunCollaborationStore.runMessagesView(context.state.runId);
      return Object.freeze({
        kind: 'standalone_agent', access: 'live', context,
        workspaceRootPath: context.config.workspaceMetadata?.workspaceRootPath
          || (context.config.workspaceId
            ? workspaceStore.workspaceMetadataById[context.config.workspaceId]?.workspaceRootPath
              || workspaceMetadataFromWorkspaceInfo(workspaceStore.workspaces[context.config.workspaceId] ?? { workspaceId: context.config.workspaceId })?.workspaceRootPath
            : null) || null,
        ...(collaborationMessages ? { collaborationMessages } : {}),
        interaction: Object.freeze({
          send: (message: OutgoingUserMessage) => agentRunStore.sendUserInputAndSubscribe(message),
          interrupt: () => agentRunStore.interruptGeneration(context.state.runId),
          decideTool: async (invocationId: string, approved: boolean, reason: string | null) => {
            await agentRunStore.postToolExecutionApproval(context.state.runId, invocationId, approved, reason);
          },
          continueTurn: (turnId: string, switchTo: ContinueTurnSwitchTo | null) =>
            agentRunStore.continueTurn(context.state.runId, turnId, switchTo),
        }),
        browse: Object.freeze({ kind: 'run', runId: context.state.runId }),
      });
    }
    if (selectionStore.selectedType === 'team') {
      const team = agentTeamContextsStore.activeTeamContext;
      const context = team?.view.getFocusedAgentContext() ?? null;
      if (!team || !context) return null;
      const teamView = teamWorkspaceContextViewOf(team);
      // A run this Team delegated, selected in its tree: its own run's context, stream and reads (autobyteus-461 rule 2).
      const delegated = agentTeamContextsStore.delegatedFocusOf(team.view.getRootTeamRunId());
      if (delegated) {
        const binding = delegatedRunsStore.bindingOf(delegated.subject);
        return binding ? Object.freeze({
          kind: 'standalone_team_member' as const, team: teamView, collaborationMessages: teamCollaborationMessagesView(team, delegated),
          access: 'live' as const, ...binding,
        }) : null;
      }
      const target = {
        kind: 'standalone_team_member' as const, context, team: teamView,
        workspaceRootPath: team.view.getAgentWorkspaceRootPath(context.state.runId),
        collaborationMessages: teamCollaborationMessagesView(team),
        browse: Object.freeze({
          kind: 'teamMember' as const, teamRunId: team.view.getRootTeamRunId(),
          memberAddress: team.view.getFocusedMemberAddress(), agentRunId: context.state.runId,
        }),
      };
      return team.view.getFocusedAgentAccess() === 'read_only'
        ? Object.freeze({ ...target, access: 'read_only' })
        : Object.freeze({ ...target, access: 'live',
          interaction: Object.freeze({
            send: (message: OutgoingUserMessage) => agentTeamRunStore.sendMessageToFocusedMember(message),
            interrupt: () => agentTeamRunStore.interruptFocusedMemberGeneration({
              teamRunId: team.view.getRootTeamRunId(), agentRunId: context.state.runId,
            }),
            decideTool: async (
              invocationId: string,
              approved: boolean,
              reason: string | null,
              target?: ToolApprovalTarget | null,
            ) => {
              // The decision names the member whose view shows the card (autobyteus-688 C-6).
              await agentTeamRunStore.postToolExecutionApproval(invocationId, approved, reason, target ?? { agentRunId: context.state.runId });
            },
            continueTurn: (turnId: string, switchTo: ContinueTurnSwitchTo | null) => agentTeamRunStore.continueMemberTurn({
              teamRunId: team.view.getRootTeamRunId(), agentRunId: context.state.runId,
            }, turnId, switchTo),
          }),
        });
    }
    return null;
  });

  const resolveWorkspaceMetadataForTarget = async (
    target: ActiveAgentWorkspaceTarget,
  ): Promise<WorkspaceMetadata | null> => {
    const rootPath = normalizeWorkspaceRootPath(target.workspaceRootPath);
    const runId = target.context.state.runId;
    const bindingRevision = windowNodeContextStore.bindingRevision;
    const isCurrent = () => {
      const current = activeWorkspaceTarget.value;
      return windowNodeContextStore.bindingRevision === bindingRevision
        && current?.context === target.context && current.context.state.runId === runId
        && normalizeWorkspaceRootPath(current.workspaceRootPath) === rootPath;
    };
    if (!rootPath || !isCurrent()) return null;
    const projected = target.context.config.workspaceMetadata;
    const metadata = projected && normalizeWorkspaceRootPath(projected.workspaceRootPath) === rootPath
      ? projected : await workspaceStore.resolveWorkspaceMetadataByRootPath(rootPath);
    if (!isCurrent() || !metadata?.workspaceId
      || normalizeWorkspaceRootPath(metadata.workspaceRootPath) !== rootPath
      || (target.context.config.workspaceId && target.context.config.workspaceId !== metadata.workspaceId)) return null;
    target.context.config = {
      ...target.context.config, workspaceId: metadata.workspaceId, workspaceMetadata: metadata,
    };
    return metadata;
  };

  const activeAgentContext = computed<AgentContext | null>(() => {
    return activeWorkspaceTarget.value?.context ?? null;
  });

  const inspectAgentOrg = (orgRunId: string) => agentOrgContextsStore.openForInspection(orgRunId);
  const selectAgentOrg = agentOrgContextsStore.select;
  const agentOrgContextFor = (orgRunId: string) => agentOrgContextsStore.contextFor(orgRunId);
  const agentOrgErrorFor = (orgRunId: string): string | null => agentOrgContextsStore.errorFor(orgRunId);

  const submissionPending = computed<boolean>(() => activeAgentContext.value?.submissionPending ?? false);
  const currentStatus = computed<AgentStatus>(
    () => activeAgentContext.value?.state.currentStatus ?? AgentStatus.Offline,
  );
  const currentRequirement = computed<string>(() => activeAgentContext.value?.requirement ?? '');
  const currentContextPaths = computed<ContextFilePath[]>(() => activeAgentContext.value?.contextFilePaths ?? []);
  const activeConfig = computed<AgentRunConfig | null>(() => activeAgentContext.value?.config ?? null);

  function _assertContext(context: AgentContext | null): asserts context is AgentContext {
    if (!context) {
      throw new Error('Operation failed: No active agent context.');
    }
  }

  const updateRequirementForContext = (context: AgentContext | null, text: string) => {
    if (context) {
      context.requirement = text;
    }
  };

  const updateRequirement = (text: string) => {
    updateRequirementForContext(activeAgentContext.value, text);
  };

  const addContextFilePathForContext = (context: AgentContext | null, filePath: ContextFilePath) => {
    if (context) {
      context.contextFilePaths.push(filePath);
    }
  };

  const addContextFilePath = (filePath: ContextFilePath) => {
    addContextFilePathForContext(activeAgentContext.value, filePath);
  };

  const removeContextFilePathForContext = (context: AgentContext | null, index: number) => {
    if (context && index >= 0) {
      context.contextFilePaths.splice(index, 1);
    }
  };

  const removeContextFilePath = (index: number) => {
    removeContextFilePathForContext(activeAgentContext.value, index);
  };

  const clearContextFilePathsForContext = (context: AgentContext | null) => {
    if (context) {
      context.contextFilePaths = [];
    }
  };

  const clearContextFilePaths = () => {
    clearContextFilePathsForContext(activeAgentContext.value);
  };

  /** The user's Continue on a failed turn's card of the shown run, through the run's own stream (autobyteus-83). */
  const continueFailedTurnOf = (card: TurnFailureSegment, switchTo: ContinueTurnSwitchTo | null): Promise<void> => {
    const target = activeWorkspaceTarget.value;
    const port = target?.access === 'live' ? target.interaction : target?.access === 'continuable' ? target.continuation : null;
    return continueFailedTurn(card, switchTo, port ? (turnId, picked) => port.continueTurn(turnId, picked) : null);
  };

  // The binding that supplies Continue also names the run being read. A task's enclosing view
  // (an Agent, Team or Org) is not the delegated run's execution root.
  const activeRunRoot = computed<RunRoot | null>(() => {
    const subject = activeWorkspaceTarget.value?.browse;
    if (!subject) return null;
    switch (subject.kind) {
      case 'run': return { kind: 'agent', runId: subject.runId };
      case 'teamMember': return { kind: 'agent_team', runId: subject.teamRunId };
      case 'agentOrgMember': return { kind: 'agent_org', runId: subject.orgRunId };
      case 'peerRun': return null;
    }
  });

  const { applicationOwnerOfRun } = useApplicationRunOwner();
  /**
   * Whether the shown run takes a Continue on its failed turn (autobyteus-83): it is the run the card belongs to, it is not
   * read-only, not a run of another node (DEC-014) and not an installed application's run.
   */
  const canContinueFailedTurn = (runId: string): boolean => {
    const target = activeWorkspaceTarget.value;
    if (!target || target.context.state.runId !== runId) return false;
    const root = activeRunRoot.value;
    return target.access !== 'read_only' && root !== null && !applicationOwnerOfRun(root.runId);
  };

  const postToolExecutionApproval = async (
    invocationId: string,
    isApproved: boolean,
    reason: string | null = null,
    approvalTarget: ToolApprovalTarget | null = null,
  ) => {
    const target = activeWorkspaceTarget.value;
    if (!target || target.access !== 'live') throw new Error('Cannot approve tool: No active workspace target.');
    await target.interaction.decideTool(invocationId, isApproved, reason, approvalTarget);
  };

  const { t } = useLocalization();
  const answers = useUserActionAnswersStore();
  const requests = useUserActionRequestsStore();
  const peer = computed(() => activeWorkspaceTarget.value?.browse.kind === 'peerRun');
  const peerRequest = computed(() => peer.value ? requestOpenInChat(activeWorkspaceTarget.value!.context.state) : null);
  const openRequestId = computed(() => {
    const target = activeWorkspaceTarget.value;
    if (!target) return null;
    if (peer.value) return peerRequest.value && !requests.answeredHere.has(peerRequest.value) ? peerRequest.value : null;
    return requests.requests.find(r => r.agentRunId === target.context.state.runId)?.requestId ?? null;
  });

  const deliver = async (target: ActiveAgentWorkspaceTarget, message: OutgoingUserMessage, id: string | null) => {
    if (target.access === 'read_only') throw new Error('Cannot send: No active workspace target.');
    const revision = windowNodeContextStore.bindingRevision;
    const port = target.access === 'continuable' ? target.continuation : target.interaction;
    const draft = id ? answers.entries.get(id)?.draft : null;
    if (draft) draft.sending = message.draft ? 'message' : 'answer';
    let delivered = false;
    try {
      const outcome = await port.send(message);
      delivered = outcome === 'delivered';
      return outcome;
    } finally {
      if (id && revision === windowNodeContextStore.bindingRevision) {
        const remote = target.browse.kind === 'peerRun';
        const listed = requests.requests.find(r => r.agentRunId === target.context.state.runId);
        if (delivered && (remote || listed?.requestId === id)) requests.markAnswered(id);
        if (delivered || (!remote && !listed)) answers.end(id);
      }
      if (draft) draft.sending = null;
    }
  };

  const sendAnswer = async (agentRunId: string, text: string) => {
    const target = activeWorkspaceTarget.value;
    if (!target || target.context.state.runId !== agentRunId || !openRequestId.value || submissionPending.value) {
      return 'not_delivered' as const;
    }
    return deliver(target, { text, attachments: [], draft: null }, openRequestId.value);
  };

  const send = async () => {
    const context = activeAgentContext.value;
    _assertContext(context);

    const action = resolveAgentPrimaryAction({
      hasContext: true,
      status: context.state.currentStatus,
      submissionPending: context.submissionPending,
      interruptPending: context.interruptPending,
      isUploading: contextFileUploadStore.isUploading,
      hasDraft: hasSendableDraft(context),
    });
    if (action.kind !== 'send') {
      console.warn(`Send action aborted: Primary action is '${action.kind}'.`);
      return;
    }

    try {
      const target = activeWorkspaceTarget.value;
      if (!target || target.access === 'read_only') throw new Error('Cannot send: No active workspace target.');
      const id = openRequestId.value;
      const entry = id && answers.entries.get(id);
      const message = draftMessage(context);
      const text = entry ? withAnswers(message.text, partsToSend(entry.request, entry.draft, t, 'own')) : message.text;
      await deliver(target, { ...message, text }, id);
    } catch (error) {
      console.error('Failed to send message via activeContextStore:', error);
      throw error;
    }
  };

  /** The composer's Stop: one Stop for the active target's run, through `runInterrupt` (a press while Stopping sends nothing). */
  const interruptGeneration = async (): Promise<void> => {
    const context = activeAgentContext.value;
    _assertContext(context);

    // A Stop depends on the run working, not on what the box holds (autobyteus-925: with a draft its button is Send).
    if (context.state.currentStatus !== AgentStatus.Running) {
      console.warn(`Interrupt action aborted: the run is '${context.state.currentStatus}'.`);
      return;
    }

    const target = activeWorkspaceTarget.value;
    if (!target || target.access !== 'live' || target.context !== context) {
      throw new Error('Cannot interrupt generation: Active workspace target is stale.');
    }
    const { interaction } = target;
    await runInterrupt({ context, interrupt: () => interaction.interrupt(), agentName: targetDisplayName(target) });
  };

  return {
    activeAgentContext,
    activeWorkspaceTarget,
    isGroupRunOpen,
    resolveWorkspaceMetadataForTarget,
    submissionPending,
    currentStatus,
    currentRequirement,
    currentContextPaths,
    activeConfig,
    inspectAgentOrg,
    selectAgentOrg,
    agentOrgContextFor,
    agentOrgErrorFor,
    updateRequirementForContext,
    updateRequirement,
    addContextFilePathForContext,
    addContextFilePath,
    removeContextFilePathForContext,
    removeContextFilePath,
    clearContextFilePathsForContext,
    clearContextFilePaths,
    postToolExecutionApproval,
    continueFailedTurnOf,
    canContinueFailedTurn,
    activeRunRoot,
    send,
    sendAnswer,
    openRequestId,
    peer,
    interruptGeneration,
  };
});
