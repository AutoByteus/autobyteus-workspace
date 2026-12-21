import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { defineStore } from 'pinia';
import { getApolloClient } from '~/utils/apolloClient';
import { CreateAgentTeamRun, TerminateAgentTeamRun, StopTeamRunMember } from '~/graphql/mutations/agentTeamRunMutations';
import { useAgentTeamContextsStore } from '~/stores/agentTeamContextsStore';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import { useContextFileUploadStore } from '~/stores/contextFileUploadStore';
import { useTeamRunConfigStore } from '~/stores/teamRunConfigStore';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import { ConnectionState, TeamStreamingService } from '~/services/agentStreaming';
import { carryAgentContextPageState } from '~/types/agent/AgentContext';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { useTeamStreamRecoveryStore } from '~/stores/teamStreamRecoveryStore';
import type { ContextAttachment } from '~/types/conversation';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { ToolApprovalTarget } from '~/types/segments';
import { planContextAttachmentSubmission } from '~/utils/contextFiles/contextAttachmentSend';
import {
  buildTeamMemberDraftContextFileOwner,
  buildTeamMemberFinalContextFileOwner,
  type DraftContextFileOwnerDescriptor,
} from '~/utils/contextFiles/contextFileOwner';
import { buildTeamMemberTreeFromDefinition } from '~/utils/teamDefinitionMembers';
import { projectTeamRunLaunchRecords } from '~/utils/teamRunLaunchHierarchy';
import { applyOfflineOrTerminalCleanup } from '~/services/runStatus/agentRuntimeStatusState';
import {
  acceptLocalSubmission,
  beginLocalUserSubmission,
  failLocalSubmission,
  finalizeLocalSubmissionAttachments,
  retargetLocalUserSubmissionContext,
  type LocalUserSubmissionHandle,
} from '~/services/runSubmission/localUserSubmission';
import { buildClientInterruptCommandId, buildClientMessageId } from '~/services/agentStreaming/teamRunCommandIds';
import { INTERRUPT_NOT_SENT } from '~/services/agentStreaming/interruptCommandAdmission';
import type { InterruptOutcome } from '~/services/agentStreaming/protocol/agentCommandTypes';
import { MessageNotDeliveredError } from '~/services/runSubmission/messageNotDelivered';
import {
  hydrateLiveTeamRunContext,
  type TeamRunHydrationCandidate,
} from '~/services/runHydration/teamRunContextHydrationService';
import { markCommittedTeamRunHydrationAuthority } from '~/services/runHydration/teamRunHydrationCommit';
import { ensureRunHistoryWorkspaceByRootPath, resolveRunHistoryWorkspaceMetadataByRootPath } from '~/stores/runHistoryLoadActions';
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore';
import { useWorkspaceStore } from '~/stores/workspace';
import { TeamLaunchRepairRequiredError, type TeamLaunchDraft } from '~/types/agent/TeamLaunchDraft';
import type { AgentTeamContext } from '~/types/agent/AgentTeamContext';
import { findConfiguredAgentByAddress } from '~/services/teamExecution/teamExecutionTreeSelectors';
import { createWorkspaceMetadata } from '~/utils/workspaceMetadata';
import { useRightSideTabs } from '~/composables/useRightSideTabs';
import { mentionsPresentInText, toCollaboratorMentionDtos, type RequestedCollaboratorMention } from '~/utils/collaborators/collaboratorMentionText';
import { sameRunInstance } from '~/utils/runInstanceOwnership';
import type { ContinueTurnSwitchTo } from '~/services/runContinuation/continueTurnTypes';

const teamStreamingServices = new Map<string, TeamStreamingService>();
const inputDedupeKey = (rootTeamRunId: string, agentRunId: string, messageId: string) =>
  `member_input:${rootTeamRunId}:${agentRunId}:${messageId}`;
type CreatePayload = { createAgentTeamRun?: { success?: boolean; message?: string; teamRunId?: string | null } | null };
type TerminatePayload = { terminateAgentTeamRun?: { success?: boolean; message?: string } | null };
export interface FocusedTeamMemberInterruptTarget { teamRunId: string; agentRunId: string }

const cloneContextAttachment = (attachment: ContextAttachment): ContextAttachment => ({ ...attachment });
/** Every Team stream publishes its failure for the recovery owner (autobyteus-541 D-A1). */
const createTeamStreamingService = (): TeamStreamingService => new TeamStreamingService(useWindowNodeContextStore().getBoundEndpoints().teamWs, {
  onStreamRecoveryRequired: ({ rootTeamRunId }) => useTeamStreamRecoveryStore().publishRequired(rootTeamRunId),
});
/** A send follows its member into the context a stream recovery committed meanwhile (autobyteus-541 D-A7). */
const followCurrentMember = (handle: LocalUserSubmissionHandle, rootTeamRunId: string, agentRunId: string): void => {
  const current = useAgentTeamContextsStore().getTeamContextById(rootTeamRunId)?.view.getAgentContext(agentRunId);
  if (current) retargetLocalUserSubmissionContext(handle, current);
};

const transferDraftPendingInputs = (
  draft: TeamLaunchDraft,
  context: AgentTeamContext,
): void => {
  const transfers = Object.entries(draft.pendingInputsByMemberAddress).map(([memberAddress, input]) => {
    const execution = findConfiguredAgentByAddress(context.view.getExecutionTree(), memberAddress);
    const memberContext = execution ? context.view.getAgentContext(execution.agent_run_id) : null;
    if (!memberContext) throw new Error(`Draft input target '${memberAddress}' is not an exact launched Agent execution.`);
    if (memberContext.requirement || memberContext.contextFilePaths.length > 0 || memberContext.submissionPending) {
      throw new Error(`Launched Agent execution '${memberAddress}' already owns composer state.`);
    }
    return {
      memberContext,
      text: input.text,
      attachments: input.attachments.map(cloneContextAttachment),
    };
  });
  transfers.forEach(({ memberContext, text, attachments }) => {
    memberContext.requirement = text;
    memberContext.contextFilePaths = attachments;
  });
};

export const useAgentTeamRunStore = defineStore('agentTeamRun', {
  state: () => ({
    stopPendingTeamIds: {} as Record<string, boolean>,
  }),
  getters: {
    hasDraftLaunchInFlight: (): boolean => useTeamRunConfigStore().hasInFlightLaunch,
    isDraftLaunchPending: () => (draftId: TeamLaunchDraft['draftId'] | null): boolean => (
      useTeamRunConfigStore().isDraftLaunchInFlight(draftId)
    ),
  },
  actions: {
    connectToTeamStream(rootTeamRunId: string): TeamStreamingService | null {
      const context = useAgentTeamContextsStore().getTeamContextById(rootTeamRunId);
      if (!context || context.view.getRootTeamRunId() !== rootTeamRunId) return null;
      const existing = teamStreamingServices.get(rootTeamRunId);
      if (existing) {
        if (existing.isReopenRequired) return existing;
        existing.attachContext(context);
        if (existing.connectionState === ConnectionState.DISCONNECTED) existing.connect(rootTeamRunId, context);
        return existing;
      }
      const service = createTeamStreamingService();
      teamStreamingServices.set(rootTeamRunId, service);
      service.connect(rootTeamRunId, context);
      return service;
    },
    isTeamStreamReady(rootTeamRunId: string): boolean { return teamStreamingServices.get(rootTeamRunId)?.isReady ?? false; },
    /** autobyteus-278 Retry: the Team's stream asks its remote runs' nodes again; `false` without a ready stream. */
    isTeamStreamReopenRequired(rootTeamRunId: string): boolean {
      return teamStreamingServices.get(rootTeamRunId)?.isReopenRequired ?? false;
    },
    async ensureTeamStreamConnected(rootTeamRunId: string): Promise<TeamStreamingService> {
      if (!this.connectToTeamStream(rootTeamRunId)) throw new Error(`Unable to connect Team stream for '${rootTeamRunId}'.`);
      // A recovering stream is waited for as a connecting one: its replacement is the Team's current service (541 D-A4).
      const timeoutAt = Date.now() + 10_000;
      while (Date.now() < timeoutAt) {
        const service = teamStreamingServices.get(rootTeamRunId);
        if (!service) throw new MessageNotDeliveredError('not_sent', `Team stream for '${rootTeamRunId}' was closed.`);
        if (service.connectionState === ConnectionState.CONNECTED && service.isReady) return service;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      // Nothing was sent: the message comes back to the box (autobyteus-540 D-5).
      throw new MessageNotDeliveredError('not_sent', `Timed out waiting for Team stream handshake for '${rootTeamRunId}'.`);
    },
    async replaceFailedTeamStream(input: {
      rootTeamRunId: string;
      candidateContext: AgentTeamContext;
      expectedBaseChangeSequence: number;
      beforeContextCommit?: () => void;
    }): Promise<TeamStreamingService> {
      const previousService = teamStreamingServices.get(input.rootTeamRunId);
      const contexts = useAgentTeamContextsStore();
      const previousContext = contexts.getTeamContextById(input.rootTeamRunId);
      if (!previousService?.isReopenRequired || !previousContext) {
        throw new Error(`Team stream '${input.rootTeamRunId}' is not awaiting recovery.`);
      }
      if (input.candidateContext.view.getRootTeamRunId() !== input.rootTeamRunId) {
        throw new Error('Candidate Team context root identity mismatch.');
      }
      const candidate = createTeamStreamingService();
      let timeout: ReturnType<typeof setTimeout> | null = null;
      try {
        await Promise.race([
          candidate.connectCandidate(
            input.rootTeamRunId,
            input.candidateContext,
            input.expectedBaseChangeSequence,
          ),
          new Promise<never>((_resolve, reject) => {
            timeout = setTimeout(() => reject(new Error(`Timed out waiting for recovery snapshot for '${input.rootTeamRunId}'.`)), 10_000);
          }),
        ]);
        if (teamStreamingServices.get(input.rootTeamRunId) !== previousService
          || contexts.getTeamContextById(input.rootTeamRunId) !== previousContext
          || !previousService.isReopenRequired) {
          throw new Error(`Team stream '${input.rootTeamRunId}' changed before recovery commit.`);
        }
        input.beforeContextCommit?.();
        // In the same synchronous commit, each member's page state goes with it (541 D-A6); one gone loses it.
        previousContext.view.listAgentContextEntries().forEach(({ agentRunId, agentContext }) => {
          const next = input.candidateContext.view.getAgentContext(agentRunId);
          if (next) carryAgentContextPageState(agentContext, next);
        });
        contexts.replaceTeamContext(input.rootTeamRunId, previousContext, input.candidateContext);
        teamStreamingServices.set(input.rootTeamRunId, candidate);
        useTeamStreamRecoveryStore().clear(input.rootTeamRunId);
        previousService.disconnect();
        return candidate;
      } catch (error) {
        candidate.disconnect();
        throw error;
      } finally {
        if (timeout) clearTimeout(timeout);
      }
    },
    disconnectTeamStream(rootTeamRunId: string): void {
      const service = teamStreamingServices.get(rootTeamRunId);
      if (!service) return;
      service.disconnect(); teamStreamingServices.delete(rootTeamRunId);
      useTeamStreamRecoveryStore().clear(rootTeamRunId);
    },
    /** Closes every Team stream this page holds: the phone's session ended (autobyteus-435 REQ-010). */
    disconnectAllTeamStreams(): void { for (const rootTeamRunId of [...teamStreamingServices.keys()]) this.disconnectTeamStream(rootTeamRunId); },
    async stopTeamRunMember(teamRunId: string, memberRunId: string): Promise<void> {
      const { data, errors } = await getApolloClient().mutate<import('~/generated/graphql').StopTeamRunMemberMutation>({
        mutation: StopTeamRunMember, variables: { teamRunId, memberRunId },
      });
      if (errors?.length) throw new Error(errors.map(entry => entry.message).join(', '));
      if (!data?.stopTeamRunMember.success) throw new Error(data?.stopTeamRunMember.message || 'Member stop failed.');
    },
    async terminateTeamRun(rootTeamRunId: string, reportFailure?: (reason: string) => void): Promise<boolean> {
      const team = useAgentTeamContextsStore().getTeamContextById(rootTeamRunId);
      if (!rootTeamRunId.trim() || this.stopPendingTeamIds[rootTeamRunId] || (team && !team.view.isRootTeamActive())) return false;
      const view = team?.view;
      const service = teamStreamingServices.get(rootTeamRunId);
      const binding = useWindowNodeContextStore().bindingRevision;
      const activities = useAgentActivityStore();
      const members = new Map(view?.listAgentContextEntries().map((entry) => [entry.agentRunId, {
        ...entry, state: entry.agentContext.state,
        instance: entry.agentContext.state.inputProjection?.runInstanceId,
        ids: activities.getNativeCompactionActivityIds(entry.agentRunId),
      }]));
      this.stopPendingTeamIds = { ...this.stopPendingTeamIds, [rootTeamRunId]: true };
      try {
        const { data, errors } = await getApolloClient().mutate<TerminatePayload>({ mutation: TerminateAgentTeamRun, variables: { teamRunId: rootTeamRunId } });
        if (errors?.length) throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '));
        if (!data?.terminateAgentTeamRun?.success) throw new Error(data?.terminateAgentTeamRun?.message || 'Team termination failed.');
        if (useAgentTeamContextsStore().getTeamContextById(rootTeamRunId) !== team
          || team?.view !== view || teamStreamingServices.get(rootTeamRunId) !== service
          || useWindowNodeContextStore().bindingRevision !== binding) return false;
        const entries = view?.listAgentContextEntries() ?? [];
        if (entries.some((entry) => entry.agentContext.state.runId !== entry.agentRunId)) return false;
        if ([...members.values()].some((old) => !entries.some((entry) =>
          entry.agentRunId === old.agentRunId && entry.memberAddress === old.memberAddress
          && entry.agentContext === old.agentContext && entry.agentContext.state === old.state
          && sameRunInstance(old.instance, old.state.inputProjection?.runInstanceId)))) return false;
        for (const { agentRunId, agentContext } of entries) {
          if (agentContext.config.runtimeKind !== 'autobyteus') continue;
          agentContext.state.compactionStatus = activities.applyConfirmedNativeTermination(agentRunId,
            [...(members.get(agentRunId)?.ids ?? []), ...activities.getNativeCompactionActivityIds(agentRunId)],
            agentContext.state.compactionStatus);
        }
        // The view keeps its stream (its stored-mode snapshot follows); only the Team's own members stopped: its child
        // rows are runs of their own (autobyteus-461 SR-045).
        team?.view.setRootTeamActive(false);
        const own = new Set(team?.view.getExecutionTree().root_team.members.map((member) => member.agent_run_id));
        team?.view.listAgentContextEntries().forEach(({ agentRunId, agentContext }) => {
          if (own.has(agentRunId)) applyOfflineOrTerminalCleanup(agentContext);
        });
        const history = useRunHistoryStore();
        history.markTeamAsInactive(rootTeamRunId);
        void history.refreshTreeQuietly();
        return true;
      } catch (error) {
        console.error(`Error terminating Team '${rootTeamRunId}':`, error);
        reportFailure?.(error instanceof Error ? error.message : String(error));
        return false;
      }
      finally { const next = { ...this.stopPendingTeamIds }; delete next[rootTeamRunId]; this.stopPendingTeamIds = next; }
    },
    async terminateActiveTeam() {
      const team = useAgentTeamContextsStore().activeTeamContext;
      if (team) await this.terminateTeamRun(team.view.getRootTeamRunId());
    },
    /**
     * Send to the focused member of the selected Team run or launch draft.
     * `attachmentDraftOwner` names where the attachments were uploaded when that is not the
     * team member's own draft (a Team started from a New chat uploads under the chat draft).
     */
    async sendMessageToFocusedMember(
      text: string,
      contextAttachments: ContextAttachment[],
      options: {
        attachmentDraftOwner?: DraftContextFileOwnerDescriptor
        /** A launch draft's first message: the `@` mentions chosen before the run existed (REQ-012). */
        mentions?: readonly RequestedCollaboratorMention[]
        /**
         * A member of a loaded Team run that is not the selected one: a delegated Team, reached by its own run ID from
         * its delegator's view (autobyteus-461 rule 2).
         */
        member?: Readonly<{ teamRunId: string; agentRunId: string }>
      } = {},
    ) {
      const contexts = useAgentTeamContextsStore();
      const drafts = useTeamRunConfigStore();
      const selection = useAgentSelectionStore();
      let team = options.member ? contexts.getTeamContextById(options.member.teamRunId) : contexts.activeTeamContext;
      let draft = !options.member && selection.selectedType === 'team_draft' && selection.selectedDraftId === drafts.selectedDraft?.draftId
        ? drafts.selectedDraft
        : null;
      if (options.member && !team) throw new Error(`Team run '${options.member.teamRunId}' is not loaded.`);
      if (!team && !draft) throw new Error('No Team run or launch draft is selected.');
      if (draft) {
        const draftId = draft.draftId;
        drafts.setPendingInput(draft.focusedMemberAddress, { text, attachments: contextAttachments });
        draft = drafts.selectedDraft;
        if (!draft || draft.draftId !== draftId) throw new Error('Selected Team launch draft changed before launch.');
      }
      let rootTeamRunId: string | null = team?.view.getRootTeamRunId() ?? null;
      let targetAgentRunId = options.member?.agentRunId ?? team?.view.getFocusedAgentRunId() ?? null;
      let localSubmission: LocalUserSubmissionHandle | null = null;
      let retryAttachments = contextAttachments.map(cloneContextAttachment);
      let draftOwnerId = draft?.draftId ?? rootTeamRunId;
      // `@` mentions still in the text: a live run's composer records them on the focused member;
      // a launch draft's first message brings the ones chosen in New chat (REQ-012).
      const mentions = draft
        ? mentionsPresentInText(text, options.mentions ?? [])
        : team && targetAgentRunId
          ? mentionsPresentInText(text, team.view.getAgentContext(targetAgentRunId)?.requestedMentions ?? [])
          : [];
      try {
        if (draft) {
          const launched = await this.launchDraft(draft);
          rootTeamRunId = launched.rootTeamRunId;
          targetAgentRunId = launched.agentRunId;
          team = launched.context;
          draftOwnerId = draft.draftId;
        }
        // A stopped Team's message goes over its view's stream too (autobyteus-461 SR-045, SR-046): to a child row, the
        // child's own run takes it and the Team stays stopped; to one of its own members, the server starts the Team on
        // it and the stream continues with an in-band snapshot, which keeps this pending send.
        if (!team || !targetAgentRunId || !rootTeamRunId || !draftOwnerId) throw new Error('Canonical Team execution was not created.');
        const member = team.view.getAgentContext(targetAgentRunId);
        if (!member) throw new Error(`Focused Team AgentRun '${targetAgentRunId}' is not available.`);
        const location = team.view.getAgentExecutionLocation(targetAgentRunId);
        if (!location) throw new Error(`Focused Team AgentRun '${targetAgentRunId}' has no exact execution location.`);
        const messageId = buildClientMessageId();
        const dedupeKey = inputDedupeKey(rootTeamRunId, targetAgentRunId, messageId);
        localSubmission = beginLocalUserSubmission(member, {
          text, attachments: contextAttachments, identity: { messageId, dedupeKey },
          navigationTarget: { kind: 'team_member', teamRunId: rootTeamRunId, agentRunId: targetAgentRunId },
          mentions,
        });
        const draftOwner = options.attachmentDraftOwner
          ?? buildTeamMemberDraftContextFileOwner(draftOwnerId, location.memberAddress);
        const finalized = await useContextFileUploadStore().finalizeDraftAttachments({
          draftOwner,
          finalOwner: buildTeamMemberFinalContextFileOwner(
            location.containingTeamRunId,
            targetAgentRunId,
          ),
          attachments: contextAttachments,
        });
        const plan = planContextAttachmentSubmission(finalized);
        retryAttachments = plan.retainedMessageAttachments.map(cloneContextAttachment);
        finalizeLocalSubmissionAttachments(localSubmission, plan.retainedMessageAttachments);
        void useRunHistoryStore().refreshTreeQuietly();
        const service = await this.ensureTeamStreamConnected(rootTeamRunId);
        followCurrentMember(localSubmission, rootTeamRunId, targetAgentRunId);
        await service.sendMessage(text, targetAgentRunId, plan.executable.contextFilePaths, plan.executable.imageUrls, { messageId, dedupeKey, mentions: toCollaboratorMentionDtos(text, mentions) });
        followCurrentMember(localSubmission, rootTeamRunId, targetAgentRunId);
        acceptLocalSubmission(localSubmission);
      } catch (error) {
        if (localSubmission) {
          followCurrentMember(localSubmission, rootTeamRunId!, targetAgentRunId!);
          // A rejected add posted nothing: the notice shows and the draft stays as typed. A message that did not reach
          // the root comes back with its notice, the member's status unchanged (autobyteus-540 D-4, D-5).
          if (failLocalSubmission(localSubmission, error) !== 'failed') return;
          localSubmission.context.requirement = text;
          localSubmission.context.contextFilePaths = retryAttachments;
          localSubmission.context.requestedMentions = [...mentions];
          applyOfflineOrTerminalCleanup(localSubmission.context, AgentStatus.Error);
          return;
        }
        throw error;
      }
    },
    /** A tool decision on the selected Team run, or on the loaded Team run `teamRunId` (a delegated Team, rule 2). */
    async postToolExecutionApproval(invocationId: string, isApproved: boolean, reason: string | null, target: ToolApprovalTarget, teamRunId?: string) {
      const contexts = useAgentTeamContextsStore();
      const team = teamRunId ? contexts.getTeamContextById(teamRunId) : contexts.activeTeamContext;
      if (!team) return;
      const service = teamStreamingServices.get(team.view.getRootTeamRunId());
      if (!service) return;
      isApproved ? service.approveTool(invocationId, target, reason || undefined) : service.denyTool(invocationId, target, reason || undefined);
    },
    /**
     * The user's Continue on a member's failed turn through its Team's stream (autobyteus-83); the answer is a frame the
     * member's card takes. Throws when the Team has no stream that is ready for commands.
     */
    continueMemberTurn(target: FocusedTeamMemberInterruptTarget, turnId: string, switchTo: ContinueTurnSwitchTo | null): Promise<void> {
      const service = teamStreamingServices.get(target.teamRunId);
      if (!service) return Promise.reject(new Error(`The Team run '${target.teamRunId}' has no open stream.`));
      try { service.continueTurn({ agentRunId: target.agentRunId }, turnId, switchTo); } catch (error) { return Promise.reject(error); }
      return Promise.resolve();
    },
    /** Sends one Stop to a member through its Team's stream; resolves with its outcome (`not_sent` without one). */
    interruptFocusedMemberGeneration(target: FocusedTeamMemberInterruptTarget): Promise<InterruptOutcome> {
      const team = useAgentTeamContextsStore().getTeamContextById(target.teamRunId);
      const service = teamStreamingServices.get(target.teamRunId);
      if (!team?.view.hasAgentRun(target.agentRunId) || !service) return Promise.resolve(INTERRUPT_NOT_SENT);
      return service.interruptGeneration(buildClientInterruptCommandId(), { agentRunId: target.agentRunId });
    },
    async hydrateRun(
      rootTeamRunId: string,
      target: { agentRunId?: string | null; memberAddress?: string | null } = {},
    ): Promise<TeamRunHydrationCandidate> {
      const payload = await hydrateLiveTeamRunContext({
        teamRunId: rootTeamRunId,
        agentRunId: target.agentRunId,
        memberAddress: target.memberAddress,
        resolveWorkspaceMetadataByRootPath: resolveRunHistoryWorkspaceMetadataByRootPath,
        ensureWorkspaceByRootPath: ensureRunHistoryWorkspaceByRootPath,
      });
      return payload;
    },
    async launchDraft(draft: TeamLaunchDraft) {
      const drafts = useTeamRunConfigStore();
      const definitions = useAgentTeamDefinitionStore();
      const resolveMemberTree = () => {
        const definition = definitions.getCatalogAgentTeamDefinitionById(draft.config.teamDefinitionId);
        if (!definition) throw new Error(`Team definition '${draft.config.teamDefinitionId}' was not found.`);
        return buildTeamMemberTreeFromDefinition(definition);
      };
      const preparation = drafts.reconcileAndPlanSelectedDraftLaunch(draft, resolveMemberTree());
      if (preparation.status === 'repaired') {
        throw new TeamLaunchRepairRequiredError(preparation.addresses);
      }
      if (preparation.status === 'blocked') {
        throw new Error('Enter a workspace path to run this team.');
      }
      const plan = preparation.plan;
      let admittedDraft: TeamLaunchDraft | null = null;
      try {
        const workspaceStore = useWorkspaceStore();
        for (const request of plan.requests) {
          const authorization = drafts.authorizeWorkspacePreparationRequest(
            plan,
            resolveMemberTree(),
            request.teamAddresses,
          );
          if (authorization.status === 'repaired') {
            throw new TeamLaunchRepairRequiredError(authorization.addresses, true);
          }
          try {
            const workspaceId = await workspaceStore.createWorkspace({ root_path: request.rootPath });
            const workspace = workspaceStore.workspaces[workspaceId] ?? null;
            const workspaceMetadata = workspaceStore.workspaceMetadataById[workspaceId]
              ?? (workspace ? workspaceStore.registerWorkspaceInfoMetadata(workspace) : null)
              ?? createWorkspaceMetadata({ workspaceId, workspaceRootPath: request.rootPath });
            const completion = drafts.completeWorkspacePreparation(
              plan,
              resolveMemberTree(),
              request.teamAddresses,
              { workspaceId, workspaceMetadata },
            );
            if (completion.status === 'repaired') {
              throw new TeamLaunchRepairRequiredError(completion.addresses, true);
            }
          } catch (error) {
            if (drafts.isWorkspacePreparationActive(plan)) {
              const failure = drafts.failWorkspacePreparation(
                plan,
                resolveMemberTree(),
                request.teamAddresses,
                error instanceof Error ? error.message : 'Failed to load workspace',
              );
              if (failure.status === 'repaired') {
                throw new TeamLaunchRepairRequiredError(failure.addresses, true);
              }
            }
            throw error;
          }
        }
        if (plan.requests.length) useRightSideTabs().setActiveTab('files');
        const finalized = drafts.finalizeWorkspacePreparation(plan, resolveMemberTree());
        if (finalized.status === 'repaired') {
          throw new TeamLaunchRepairRequiredError(finalized.addresses, true);
        }
        const currentDraft = finalized.draft;
        const memberTree = resolveMemberTree();
        const readiness = drafts.launchReadiness;
        if (!readiness.canLaunch) throw new Error(readiness.blockingIssues[0]?.message || 'Team configuration is not launch-ready.');
        drafts.admitPreparedDraftLaunch(plan, currentDraft);
        admittedDraft = currentDraft;
        if (!memberTree.some((member) => member.address === currentDraft.focusedMemberAddress)) throw new Error(`Draft focus '${currentDraft.focusedMemberAddress}' is stale.`);
        const leafAddresses = new Set(memberTree.map((member) => member.address));
        const stalePendingAddress = Object.keys(currentDraft.pendingInputsByMemberAddress).find((address) => !leafAddresses.has(address));
        if (stalePendingAddress) throw new Error(`Draft input target '${stalePendingAddress}' is stale.`);
        const { teamConfigs, memberConfigs } = projectTeamRunLaunchRecords(currentDraft.config, memberTree);
        const { data, errors } = await getApolloClient().mutate<CreatePayload>({
          mutation: CreateAgentTeamRun,
          variables: { input: { teamDefinitionId: currentDraft.config.teamDefinitionId, teamConfigs, memberConfigs, projectId: currentDraft.config.projectId ?? undefined } },
        });
        if (errors?.length) throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '));
        const result = data?.createAgentTeamRun;
        if (!result?.success || !result.teamRunId) throw new Error(result?.message || 'Team launch failed without a real TeamRun ID.');
        const candidate = await this.hydrateRun(result.teamRunId, { memberAddress: currentDraft.focusedMemberAddress });
        const context = candidate.hydratedContext;
        const execution = findConfiguredAgentByAddress(context.view.getExecutionTree(), currentDraft.focusedMemberAddress);
        if (!execution || !context.view.hasAgentRun(execution.agent_run_id)) throw new Error(`Launched Team is missing '${currentDraft.focusedMemberAddress}'.`);
        const focusResult = context.view.focusAgent(execution.agent_run_id);
        if (focusResult.disposition === 'rejected') throw new Error(focusResult.message);
        transferDraftPendingInputs(currentDraft, context);
        const contexts = useAgentTeamContextsStore();
        if (contexts.getTeamContextById(result.teamRunId)) throw new Error(`TeamRun '${result.teamRunId}' is already registered.`);
        contexts.addTeamContext(context);
        markCommittedTeamRunHydrationAuthority(candidate);
        useAgentSelectionStore().promoteTeamDraftLaunch(currentDraft.draftId, result.teamRunId);
        drafts.completeDraftLaunch(currentDraft);
        return { rootTeamRunId: result.teamRunId, agentRunId: execution.agent_run_id, context };
      } finally {
        drafts.cancelWorkspacePreparation(plan);
        if (admittedDraft) drafts.releaseDraftLaunch(admittedDraft);
      }
    },
  },
});
