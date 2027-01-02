import { builderPages } from '~/utils/builder/builderPages';
import type { OutgoingUserMessage, SendOutcome } from '~/types/workspace/outgoingUserMessage'
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { useAgentRunCollaborationStore } from '~/stores/agentRunCollaborationStore';
import { defineStore } from 'pinia';
import { skillRequestInstruction } from '~/utils/skills/skillRequestInstruction';
import { toCollaboratorMentionDtos } from '~/utils/collaborators/collaboratorMentionText';
import { getApolloClient } from '~/utils/apolloClient'
import { CancelPreparedAgentRun, PrepareAgentRun, TerminateAgentRun } from '~/graphql/mutations/agentMutations';
import { useAgentContextsStore } from '~/stores/agentContextsStore';
import { useBuilderRunsStore } from '~/stores/builderRunsStore';
import {
  AgentStreamingService,
  type InterruptOutcome,
  type SendMessageCommandAckPayload,
} from '~/services/agentStreaming';
import { INTERRUPT_NOT_SENT } from '~/services/agentStreaming/interruptCommandAdmission';
import { createAgentRunStream, type AgentRunStream } from '~/services/agentStreaming/agentRunStreamReconnection';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { useWorkspaceStore } from '~/stores/workspace';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import { useLLMProviderConfigStore } from '~/stores/llmProviderConfig';
import { useContextFileUploadStore } from '~/stores/contextFileUploadStore';
import { resolveRunnableModelIdentifier } from '~/utils/runLaunchPolicy';
import { planContextAttachmentSubmission } from '~/utils/contextFiles/contextAttachmentSend';
import {
  type DraftContextFileOwnerDescriptor,
  buildAgentDraftContextFileOwner,
  buildAgentFinalContextFileOwner,
} from '~/utils/contextFiles/contextFileOwner';
import { DEFAULT_AGENT_RUNTIME_KIND } from '~/types/agent/AgentRunConfig';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { ConnectionState } from '~/services/agentStreaming';
import { applyOfflineOrTerminalCleanup } from '~/services/runStatus/agentRuntimeStatusState';
import { MessageNotDeliveredError } from '~/services/runSubmission/messageNotDelivered';
import {
  acceptLocalSubmission,
  beginLocalUserSubmission,
  failLocalSubmission,
  finalizeLocalSubmissionAttachments,
  retargetLocalUserSubmission,
} from '~/services/runSubmission/localUserSubmission';
import { createRandomId } from '~/utils/randomId';
import { sameRunInstance } from '~/utils/runInstanceOwnership';
import type { ContinueTurnSwitchTo } from '~/services/runContinuation/continueTurnTypes';

interface PrepareAgentRunMutationResultPayload {
  prepareAgentRun: {
    success: boolean;
    message: string;
    runId?: string | null;
    activationState?: string | null;
    preparedExpiresAt?: string | null;
  };
}

const createClientMessageId = (): string => `client_${createRandomId()}`;

const createClientInterruptCommandId = (): string =>
  createClientMessageId().replace(/^client_/, 'client_interrupt_');

// Each agent run's stream: its streaming service and its reconnection (autobyteus-434)
const streamingServices = new Map<string, AgentRunStream>();

/**
 * Runs this client sent to while it did not consider them live (a first send or a resume of an
 * Offline/Error run), until the server confirms activation. History reconcile must not tear such
 * a run down on a snapshot taken before activation (D-14). Live AGENT_STATUS events never clear
 * the marker: the server reports `offline` as soon as the stream connects, before SEND_MESSAGE.
 */
const activationPendingRunIds = new Set<string>();

const NOT_LIVE_STATUSES = new Set<string>([AgentStatus.Offline, AgentStatus.Error]);

/**
 * @store agentRun
 * @description This store orchestrates single-agent lifecycle and streaming.
 * GraphQL creates new runs; WebSocket handles the first and subsequent messages.
 */
export const useAgentRunStore = defineStore('agentRun', {
  state: () => ({}),
  getters: {},

  actions: {
    /**
     * @action sendUserInputAndSubscribe
     * @description Creates a new agent run when needed, then sends the user's message over
     * WebSocket and keeps the stream connected for live updates. `runId` names a loaded run that is not the
     * selected one: a delegated run, reached by its own run ID from its delegator's view (autobyteus-461 rule 2).
     */
    async sendUserInputAndSubscribe(message: OutgoingUserMessage, runIdToSend?: string,
      options: { attachmentDraftOwner?: DraftContextFileOwnerDescriptor } = {}): Promise<SendOutcome> {
      const agentContextsStore = useAgentContextsStore();
      const runHistoryStore = useRunHistoryStore();
      const workspaceStore = useWorkspaceStore();
      const contextFileUploadStore = useContextFileUploadStore();
      const currentAgent = runIdToSend ? agentContextsStore.getRun(runIdToSend) : agentContextsStore.activeRun;

      if (!currentAgent) {
        throw new Error(runIdToSend ? `Agent run '${runIdToSend}' is not loaded.` : 'No active agent selected.');
      }

      const { config, state } = currentAgent;
      const runId = state.runId;
      const isNewAgent = runId.startsWith('temp-');
      const isResumeOfStoppedRun = !isNewAgent && !state.recoverableBlock && NOT_LIVE_STATUSES.has(String(state.currentStatus));
      const resumeConfig = !isNewAgent ? runHistoryStore.getResumeConfig(runId) : null;
      const workspaceId = config.workspaceId;
      const workspaceRootPath = config.workspaceMetadata?.workspaceRootPath || (workspaceId
        ? (
            workspaceStore.workspaces[workspaceId]?.absolutePath
            || workspaceStore.workspaces[workspaceId]?.workspaceConfig?.root_path
            || workspaceStore.workspaces[workspaceId]?.workspaceConfig?.rootPath
            || null
          )
        : (resumeConfig?.metadataConfig.workspaceRootPath || null));

      if (isNewAgent && !config.llmModelIdentifier) {
        const llmProviderConfigStore = useLLMProviderConfigStore();
        const modelRuntimeKind = config.runtimeKind ?? DEFAULT_AGENT_RUNTIME_KIND;
        config.llmModelIdentifier = await resolveRunnableModelIdentifier({
          candidateModels: [config.llmModelIdentifier],
          getKnownModels: () => llmProviderConfigStore.models(modelRuntimeKind),
          ensureModelsLoaded: async () => {
            await llmProviderConfigStore.fetchProvidersWithModels(modelRuntimeKind);
            await llmProviderConfigStore.ensureMissingDynamicProviders(modelRuntimeKind);
          },
        });
      }

      if (isNewAgent && !config.llmModelIdentifier) {
        throw new Error("Please select a model for the first message.");
      }
      if (isNewAgent && !workspaceRootPath) {
        throw new Error("A workspace root path is required for the first message.");
      }
      if (isNewAgent && !config.runtimeKind) {
        throw new Error("A runtime kind is required for the first message.");
      }

      if (isNewAgent) {
        state.conversation.llmModelIdentifier = config.llmModelIdentifier;
      }
      const userText = message.draft?.requirement ?? '';
      const messageContent = skillRequestInstruction.compose(message.draft?.requestedSkillNames ?? [], message.text);
      // The run summary reads from the user's own words; only a tags-only message uses the instruction. A run of the
      // Agent Builder is titled by who it is about, and by the message when it is about nobody (autobyteus-927).
      const initialSummary = config.builderStart?.title || (userText.trim() ? userText : messageContent);
      // Noted before it is listed anywhere, so it never stands in Workspaces (autobyteus-927): the temporary ID now, the
      // run's own when the node answers.
      if (isNewAgent && config.builderStart) useBuilderRunsStore().noteStarted(runId, config.builderStart.page);
      const draftAttachments = [...message.attachments];
      const draftOwner = options.attachmentDraftOwner ?? buildAgentDraftContextFileOwner(runId);
      const messageId = createClientMessageId();
      let dedupeKey = `agent_run_input:${runId}:${messageId}`;
      // `@` mentions still in the text, on the first message too (REQ-012); the server admits them.
      const mentions = message.draft?.requestedMentions ?? [];
      const localSubmission = beginLocalUserSubmission(currentAgent, {
        text: messageContent, identity: { messageId, dedupeKey },
        attachments: draftAttachments,
        navigationTarget: { kind: 'standalone', runId },
        draft: message.draft,
      });

      let preparedRunId: string | null = null;
      let activationPendingRunId: string | null = null;
      if (isResumeOfStoppedRun) {
        activationPendingRunId = runId;
        this.markActivationPending(runId);
      }
      try {
        let finalRunId = runId;
        if (isNewAgent) {
          const client = getApolloClient()
          const { data, errors } = await client.mutate<PrepareAgentRunMutationResultPayload>({
            mutation: PrepareAgentRun,
            variables: {
              input: {
                agentDefinitionId: state.conversation.agentDefinitionId,
                workspaceId: workspaceId ?? undefined,
                workspaceRootPath,
                llmModelIdentifier: config.llmModelIdentifier,
                autoExecuteTools: config.autoExecuteTools,
                llmConfig: config.llmConfig ?? null,
                runtimeKind: config.runtimeKind,
                initialSummary,
                projectId: config.projectId ?? undefined,
                builderPage: config.builderStart ? builderPages[config.builderStart.page].mark : undefined,
              }
            }
          });

          if (errors && errors.length > 0) {
            throw new Error(errors.map((e: { message: string }) => e.message).join(', '));
          }

          const result = data?.prepareAgentRun;
          if (!result) {
            throw new Error('Failed to prepare agent run: No response returned.');
          }

          if (!result.success) {
            throw new Error(result.message || 'Failed to prepare agent run.');
          }

          const permanentRunId = result.runId;
          if (!permanentRunId) {
            throw new Error('Failed to prepare agent run: No runId returned on success.');
          }

          finalRunId = permanentRunId;
          dedupeKey = `agent_run_input:${permanentRunId}:${messageId}`;
          localSubmission.message.dedupeKey = dedupeKey;
          preparedRunId = permanentRunId;
          if (config.builderStart) useBuilderRunsStore().noteStarted(permanentRunId, config.builderStart.page);
          agentContextsStore.promoteTemporaryId(runId, permanentRunId);
          activationPendingRunId = permanentRunId;
          this.markActivationPending(permanentRunId);
          retargetLocalUserSubmission(localSubmission, {
            kind: 'standalone',
            runId: permanentRunId,
          });
        }

        agentContextsStore.lockConfig(finalRunId);

        const finalizedAttachments = await contextFileUploadStore.finalizeDraftAttachments({
          draftOwner,
          finalOwner: buildAgentFinalContextFileOwner(finalRunId),
          attachments: draftAttachments,
        });

        const finalAgent = agentContextsStore.getRun(finalRunId);
        if (!finalAgent) {
          throw new Error(`Agent run '${finalRunId}' not found after startup.`);
        }
        const submissionPlan = planContextAttachmentSubmission(finalizedAttachments);
        finalizeLocalSubmissionAttachments(localSubmission, submissionPlan.retainedMessageAttachments);

        const service = await this.ensureAgentStreamConnected(finalRunId);
        const command = {
          messageId,
          dedupeKey,
          mentions: toCollaboratorMentionDtos(userText, mentions),
        };
        if (!message.draft) {
          await service.sendMessageAwaitingAdmission(messageContent, submissionPlan.executable.contextFilePaths, submissionPlan.executable.imageUrls, command, { refusalFor: 'sender' });
        } else if (localSubmission.held) {
          // A send with mentions is shown only once the run accepts it (AR-007).
          await service.sendMessageAwaitingAdmission(
            messageContent, submissionPlan.executable.contextFilePaths, submissionPlan.executable.imageUrls, command,
          );
          acceptLocalSubmission(localSubmission);
        } else {
          // Resolves at the node's answer; a message the node never took ends `MessageNotDeliveredError` (autobyteus-540).
          const result = await service.sendMessage(messageContent, submissionPlan.executable.contextFilePaths, submissionPlan.executable.imageUrls, command);
          if (result === 'refused') return 'not_delivered';
        }
        preparedRunId = null;
        runHistoryStore.refreshTreeQuietly();
        return 'delivered';
      } catch (error: any) {
        console.error('Error sending user input:', error);
        if (activationPendingRunId) this.clearActivationPending(activationPendingRunId);
        // A message that did not reach the node keeps its prepared run: the draft comes back to be sent again on it, and
        // an `unknown` one may already have started it (autobyteus-540 REQ-003).
        if (preparedRunId && !(error instanceof MessageNotDeliveredError)) {
          getApolloClient().mutate({
            mutation: CancelPreparedAgentRun,
            variables: { agentRunId: preparedRunId },
          }).catch((cancelError: unknown) => {
            console.warn(`Failed to cancel prepared agent run '${preparedRunId}'.`, cancelError);
          });
        }
        // A rejected add posted nothing (the draft stays as typed); a message that did not reach the node comes back to
        // the box with its notice (autobyteus-540). Neither changes the run's status.
        failLocalSubmission(localSubmission, error, { failedStatus: AgentStatus.Error });
        return 'not_delivered';
      }
    },

    /**
     * @action connectToAgentStream
     * @description Establishes a WebSocket connection to receive real-time events for a specific run.
     */
    connectToAgentStream(runId: string): AgentStreamingService | null {
      const agentContextsStore = useAgentContextsStore();
      const agent = agentContextsStore.getRun(runId);

      if (!agent) return null;

      // Every connection starts with the run's own stream snapshot (autobyteus-461 SR-087): it is the catch-up.
      const existing = streamingServices.get(runId);
      if (existing) {
        existing.service.attachContext(agent);
        // A stream in a loss streak connects only through its reconnection (the Agent Connect Rule).
        existing.reconnection.requestConnect();
        return existing.service;
      }

      const stream = createAgentRunStream(runId, useWindowNodeContextStore().getBoundEndpoints().agentWs, {
        onSendMessageCommandAck: (ack: SendMessageCommandAckPayload) => {
          // A rejected send never activates the run.
          if (!ack.accepted) this.clearActivationPending(ack.run_id || runId);
        },
      });
      streamingServices.set(runId, stream);
      stream.reconnection.requestConnect();
      return stream.service;
    },

    markActivationPending(runId: string): void {
      activationPendingRunIds.add(runId);
    },

    clearActivationPending(runId: string): void {
      activationPendingRunIds.delete(runId);
    },

    isActivationPending(runId: string): boolean {
      return activationPendingRunIds.has(runId);
    },

    isAgentStreamReady(runId: string): boolean {
      return streamingServices.get(runId)?.service.connectionState === ConnectionState.CONNECTED;
    },

    /** The run's stream, once bound (the node's `CONNECTED`): a send leaves only then (autobyteus-540 D-1). */
    async ensureAgentStreamConnected(runId: string): Promise<AgentStreamingService> {
      const service = this.connectToAgentStream(runId);
      if (!service) {
        throw new Error(`Unable to connect agent stream for run '${runId}'.`);
      }
      await service.whenBound(10_000);
      return service;
    },

    disconnectAgentStream(runId: string): void {
      const stream = streamingServices.get(runId);
      if (!stream) return;
      stream.reconnection.dispose();
      stream.service.disconnect();
      streamingServices.delete(runId);
    },

    /** Closes every agent stream this page holds: the phone's session ended (autobyteus-435 REQ-010). */
    disconnectAllAgentStreams(): void { for (const runId of [...streamingServices.keys()]) this.disconnectAgentStream(runId); },

    /**
     * @action postToolExecutionApproval
     * @description Sends the user's approval or denial for a tool call via WebSocket.
     */
    async postToolExecutionApproval(runId: string, invocationId: string, isApproved: boolean, _reason: string | null = null) {
      const service = streamingServices.get(runId)?.service;
      const agentContextsStore = useAgentContextsStore();
      const agent = agentContextsStore.getRun(runId);

      if (service) {
        if (isApproved) {
          service.approveTool(invocationId, _reason || undefined);
        } else {
          service.denyTool(invocationId, _reason || undefined);
        }
      }

      if (!agent) {
        return;
      }
    },

    /**
     * The user's Continue on the run's failed turn (autobyteus-83): the run's stream is connected as a message to a stopped
     * run connects it, then the command is sent. The answer is a frame folded into the card.
     */
    async continueTurn(runId: string, turnId: string, switchTo: ContinueTurnSwitchTo | null): Promise<void> {
      const service = await this.ensureAgentStreamConnected(runId);
      service.continueTurn(turnId, switchTo);
    },

    /** Sends one Stop to the run's stream; resolves with its outcome (`not_sent` without a stream). */
    interruptGeneration(runId?: string): Promise<InterruptOutcome> {
      const agentContextsStore = useAgentContextsStore();
      const resolvedRunId =
        (runId && runId.trim()) || agentContextsStore.activeRun?.state.runId;

      if (!resolvedRunId) {
        console.warn("Cannot interrupt generation: no active run ID.");
        return Promise.resolve(INTERRUPT_NOT_SENT);
      }

      const service = streamingServices.get(resolvedRunId)?.service;
      if (!service) {
        console.warn(`Cannot interrupt generation: no streaming service for run '${resolvedRunId}'.`);
        return Promise.resolve(INTERRUPT_NOT_SENT);
      }

      return service.interruptGeneration(createClientInterruptCommandId());
    },

    /**
     * @action terminateRun
     * @description Terminates a run while preserving its row in history view.
     * This action owns runtime lifecycle teardown + backend termination orchestration.
     */
    async terminateRun(runId: string): Promise<boolean> {
      const agentContextsStore = useAgentContextsStore();
      const runHistoryStore = useRunHistoryStore();
      const context = agentContextsStore.getRun(runId);
      const state = context?.state;
      const instance = state?.inputProjection?.runInstanceId;
      const service = streamingServices.get(runId)?.service;
      const binding = useWindowNodeContextStore().bindingRevision;
      const activities = useAgentActivityStore();
      const activityIds = activities.getNativeCompactionActivityIds(runId);
      const ownsRequest = () => agentContextsStore.getRun(runId) === context
        && context?.state === state && (!state || state.runId === runId) && streamingServices.get(runId)?.service === service
        && useWindowNodeContextStore().bindingRevision === binding
        && sameRunInstance(instance, state?.inputProjection?.runInstanceId);

      const teardownLocalRuntime = () => {
        this.clearActivationPending(runId);
        if (streamingServices.has(runId)) {
          this.disconnectAgentStream(runId);
        }

        if (context) {
          applyOfflineOrTerminalCleanup(context);
        }
      };

      if (runId.startsWith('temp-')) {
        teardownLocalRuntime();
        runHistoryStore.markRunAsInactive(runId);
        return true;
      }

      let runTermination: ReturnType<ReturnType<typeof useAgentRunCollaborationStore>['beginRunTermination']> | undefined;
      try {
        runTermination = useAgentRunCollaborationStore().beginRunTermination(runId);
        const client = getApolloClient();
        const { data, errors } = await client.mutate({
          mutation: TerminateAgentRun,
          variables: { agentRunId: runId },
        });

        if (errors && errors.length > 0) {
          throw new Error(errors.map((e: { message: string }) => e.message).join(', '));
        }

        const result = (data as any)?.terminateAgentRun;
        if (!result?.success) {
          throw new Error(result?.message || `Failed to terminate run '${runId}'.`);
        }

        if (!ownsRequest()) return false;
        runTermination.confirm();
        if (context?.config.runtimeKind === 'autobyteus' && state) {
          state.compactionStatus = activities.applyConfirmedNativeTermination(runId,
            [...activityIds, ...activities.getNativeCompactionActivityIds(runId)], state.compactionStatus);
        }
        teardownLocalRuntime();
        runHistoryStore.markRunAsInactive(runId);
        runHistoryStore.refreshTreeQuietly();
        return true;
      } catch (error) {
        console.error(`Error terminating run '${runId}':`, error);
        return false;
      } finally {
        runTermination?.finish();
      }
    },

    /**
     * @action closeAgent
     * @description Closes an agent run in the workspace, disconnects WebSocket, and optionally terminates the backend run.
     */
    async closeAgent(runIdToClose: string, options: { terminate: boolean }) {
      const agentContextsStore = useAgentContextsStore();
      const agentToClose = agentContextsStore.getRun(runIdToClose);

      if (!agentToClose) return;

      if (options.terminate) {
        const terminated = await this.terminateRun(runIdToClose);
        if (!terminated) {
          return;
        }
      } else {
        this.disconnectAgentStream(runIdToClose);
      }
      this.clearActivationPending(runIdToClose);

      agentContextsStore.removeRun(runIdToClose);
    },

  },
});
