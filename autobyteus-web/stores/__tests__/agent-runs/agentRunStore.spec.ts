import { draftMessage } from '~/services/runSubmission/draftMessage'
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useAgentRunStore } from '../../agentRunStore';
import { useAgentContextsStore } from '../../agentContextsStore';
import { useBuilderRunsStore } from '~/stores/builderRunsStore';
import { AgentStreamingService } from '~/services/agentStreaming/AgentStreamingService';
import { PrepareAgentRun } from '~/graphql/mutations/agentMutations';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { hydrateContextAttachment } from '~/utils/contextFiles/contextAttachmentModel';

const {
  mutateMock,
  llmProviderConfigStoreMock,
  runHistoryStoreMock,
  mockSendMessage,
  mockInterruptGeneration,
  mockConnect,
  mockDisconnect,
  mockAttachContext,
  mockConnectionState,
  contextFileUploadStoreMock,
  mockServiceOptions,
  addToastMock,
} = vi.hoisted(() => ({
  mutateMock: vi.fn().mockResolvedValue({
    data: {
      prepareAgentRun: {
        success: true,
        runId: 'perm-agent-id',
        activationState: 'PREPARED',
        preparedExpiresAt: '2026-01-02T00:00:00.000Z',
        message: 'Success',
      },
    },
    errors: [],
  }),
  llmProviderConfigStoreMock: {
    knownModels: ['gpt-4-fallback'],
    models: vi.fn(),
    fetchProvidersWithModels: vi.fn().mockResolvedValue(undefined),
  },
  runHistoryStoreMock: {
    getResumeConfig: vi.fn().mockReturnValue(null),
    markRunAsInactive: vi.fn(),
    refreshAgentResumeConfig: vi.fn().mockResolvedValue(undefined),
    refreshTreeQuietly: vi.fn(),
    refreshRunNavigationTopology: vi.fn(),
    applyRunNavigationEffect: vi.fn(),
  },
  mockSendMessage: vi.fn(),
  mockInterruptGeneration: vi.fn(),
  mockConnect: vi.fn(),
  mockDisconnect: vi.fn(),
  mockAttachContext: vi.fn(),
  mockConnectionState: { value: 'connected' as 'connected' | 'disconnected' | 'connecting' },
  contextFileUploadStoreMock: {
    finalizeDraftAttachments: vi.fn(async ({ attachments }: { attachments: any[] }) => attachments),
  },
  mockServiceOptions: { value: null as any },
  addToastMock: vi.fn(),
}));

// Mocks
vi.mock('~/utils/apolloClient', () => ({
  getApolloClient: vi.fn(() => ({
    mutate: mutateMock,
  })),
}));

// The store builds each run's stream through `createAgentRunStream`, which constructs the service from its own module.
vi.mock('~/services/agentStreaming/AgentStreamingService', async () => {
  const { MessageNotDeliveredError } = await import('~/services/runSubmission/messageNotDelivered');
  return {
  AgentStreamingService: vi.fn().mockImplementation((_endpoint, options) => {
    mockServiceOptions.value = options;
    return {
    get connectionState() {
      return mockConnectionState.value;
    },
    // Bound when the socket is 'connected' here; otherwise not within the wait (autobyteus-540 D-1).
    whenBound: vi.fn((timeoutMs: number) => mockConnectionState.value === 'connected' ? Promise.resolve()
      : new Promise<void>((_resolve, reject) => setTimeout(() => reject(new MessageNotDeliveredError('not_sent', 'not bound')), timeoutMs))),
    connect: mockConnect,
    disconnect: mockDisconnect,
    attachContext: mockAttachContext,
    sendMessage: mockSendMessage,
    sendMessageAwaitingAdmission: mockSendMessage,
    approveTool: vi.fn(),
    denyTool: vi.fn(),
    interruptGeneration: mockInterruptGeneration,
    onConnectionChange: vi.fn(() => () => undefined),
    dropConnection: vi.fn(),
    };
  }),
  };
});

vi.mock('~/composables/useToasts', () => ({
  useToasts: () => ({ addToast: addToastMock }),
}));

vi.mock('../../agentContextsStore', () => ({
  useAgentContextsStore: vi.fn(),
}));

vi.mock('~/stores/llmProviderConfig', () => ({
  useLLMProviderConfigStore: () => llmProviderConfigStoreMock,
}));

vi.mock('~/stores/runHistoryStore', () => ({
  useRunHistoryStore: () => runHistoryStoreMock,
}));

vi.mock('~/stores/contextFileUploadStore', () => ({
  useContextFileUploadStore: () => contextFileUploadStoreMock,
}));

vi.mock('~/stores/workspace', () => ({
  useWorkspaceStore: () => ({
    workspaces: {
      'ws-1': {
        absolutePath: '/tmp/workspace-one',
      },
    },
  }),
}));

describe('agentRunStore', () => {
    let mockAgentContext: any;
    let mockContextsStore: any;

    beforeEach(() => {
        setActivePinia(createPinia());
        vi.clearAllMocks();
        mockConnectionState.value = 'connected';
        mockSendMessage.mockReset();
        mockSendMessage.mockResolvedValue(undefined);
        mockInterruptGeneration.mockReset();
        mockInterruptGeneration.mockResolvedValue({ kind: 'accepted' });
        mockServiceOptions.value = null;
        addToastMock.mockReset();
        llmProviderConfigStoreMock.knownModels = ['gpt-4-fallback'];
        llmProviderConfigStoreMock.models.mockImplementation(() => llmProviderConfigStoreMock.knownModels);
        llmProviderConfigStoreMock.fetchProvidersWithModels.mockResolvedValue(undefined);
        contextFileUploadStoreMock.finalizeDraftAttachments.mockImplementation(async ({ attachments }: { attachments: any[] }) => attachments);
        mutateMock.mockResolvedValue({
          data: {
            prepareAgentRun: {
              success: true,
              runId: 'perm-agent-id',
              activationState: 'PREPARED',
              preparedExpiresAt: '2026-01-02T00:00:00.000Z',
              message: 'Success',
            },
          },
          errors: [],
        });

        mockAgentContext = {
            config: {
                agentDefinitionId: 'def-1',
                agentDefinitionName: 'Test Agent',
                workspaceId: 'ws-1',
                workspaceMetadata: {
                    workspaceId: 'ws-1',
                    workspaceRootPath: '/tmp/edited-workspace',
                    displayName: 'edited-workspace',
                    kind: 'filesystem',
                },
                llmModelIdentifier: 'edited-model',
                runtimeKind: 'codex_app_server',
                autoExecuteTools: true,
                llmConfig: { reasoning: { effort: 'xhigh' } },
                isLocked: false,
            },
            state: {
                runId: 'temp-1',
                currentStatus: 'idle',
                eventMonitorPresentationRevision: 0,
                markEventMonitorPresentationChanged() {
                    this.eventMonitorPresentationRevision += 1;
                },
                conversation: {
                    messages: [],
                    agentDefinitionId: 'def-1',
                    updatedAt: new Date().toISOString()
                },
                pendingMessages: [],
            },
            requirement: 'do something',
            contextFilePaths: [],
            requestedSkillNames: [],
            submissionPending: false,
            isSubscribed: false,
        };
        mockAgentContext.conversation = mockAgentContext.state.conversation;

        mockContextsStore = {
            activeRun: mockAgentContext, // Initial state
            promoteTemporaryId: vi.fn(),
            lockConfig: vi.fn(),
            getRun: vi.fn((id: string) => {
                if (id === 'perm-agent-id') return mockAgentContext; // mocking return after promotion
                return mockAgentContext; 
            }),
            removeRun: vi.fn(),
        };

        // @ts-ignore
        useAgentContextsStore.mockReturnValue(mockContextsStore);
    });

    it('sends an outside file from its own draft owner, without replacing unsent words', async () => {
        mockAgentContext.state.runId = 'run-with-draft';
        const attachment = hydrateContextAttachment({ locator: '/tmp/map.md', type: 'Markdown' });
        const { buildAgentDraftContextFileOwner } = await import('~/utils/contextFiles/contextFileOwner');
        const owner = buildAgentDraftContextFileOwner('temp-builder');
        await useAgentRunStore().sendUserInputAndSubscribe({
            draft: null, text: 'Add a map', attachments: [attachment],
        }, 'run-with-draft', { attachmentDraftOwner: owner });
        expect(contextFileUploadStoreMock.finalizeDraftAttachments).toHaveBeenCalledWith(expect.objectContaining({ draftOwner: owner }));
        expect(mockSendMessage).toHaveBeenCalledWith('Add a map', ['/tmp/map.md'], [], expect.anything(), { refusalFor: 'sender' });
        expect(mockAgentContext.requirement).toBe('do something');
    });

    it('sendUserInputAndSubscribe should handle new agent flow', async () => {
        const store = useAgentRunStore();
        
        await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

        // 1. Should add user message to state
        // The pending tray, until its row comes (autobyteus-688 C-3).
        expect(mockAgentContext.state.pendingMessages).toHaveLength(1);
        expect(mockAgentContext.state.pendingMessages[0].text).toBe('do something');
        
        // 2. Should prepare the exact edited launch configuration without starting/restoring runtime on the frontend
        expect(mutateMock).toHaveBeenCalledWith(
          expect.objectContaining({
            mutation: PrepareAgentRun,
            variables: {
              input: {
                agentDefinitionId: 'def-1',
                workspaceId: 'ws-1',
                workspaceRootPath: '/tmp/edited-workspace',
                llmModelIdentifier: 'edited-model',
                autoExecuteTools: true,
                llmConfig: { reasoning: { effort: 'xhigh' } },
                runtimeKind: 'codex_app_server',
                initialSummary: 'do something',
              },
            },
          }),
        );
        
        // 3. Should promote temp ID
        expect(mockContextsStore.promoteTemporaryId).toHaveBeenCalledWith('temp-1', 'perm-agent-id');

        // A run that was not started in the Agent Builder is not one of its conversations.
        expect(useBuilderRunsStore().runIds).toEqual({});

        // 4. Should lock config after first message
        expect(mockContextsStore.lockConfig).toHaveBeenCalledWith('perm-agent-id');
        
        // 5. Should clear requirement
        expect(mockAgentContext.requirement).toBe('');
        
        // 6. Should connect stream and send the first message over WebSocket
        expect(AgentStreamingService).toHaveBeenCalled(); 
        expect(mockSendMessage).toHaveBeenCalledWith(
          'do something',
          [],
          [],
          expect.objectContaining({
            messageId: expect.stringMatching(/^client_/),
            dedupeKey: expect.stringMatching(/^agent_run_input:perm-agent-id:client_/),
          }),
        );
    });

    it('records a run of the Agent Builder with its creation, titled by who it is about (autobyteus-927)', async () => {
        mockAgentContext.config.builderStart = { page: 'agentBuilder', title: 'Documentation Writer' };
        const runs = useBuilderRunsStore();
        let notedBeforeCreation = false;
        mutateMock.mockImplementationOnce(async () => {
          notedBeforeCreation = runs.pageOf('temp-1') === 'agentBuilder';
          return { data: { prepareAgentRun: { success: true, runId: 'perm-agent-id', message: 'Success' } }, errors: [] };
        });
        let notedBeforePromotion = false;
        mockContextsStore.promoteTemporaryId.mockImplementation(() => { notedBeforePromotion = runs.pageOf('perm-agent-id') === 'agentBuilder'; });

        await useAgentRunStore().sendUserInputAndSubscribe(draftMessage(mockAgentContext));

        expect(mutateMock).toHaveBeenCalledWith(expect.objectContaining({
          variables: { input: expect.objectContaining({ builderPage: 'AGENT_BUILDER' as const, initialSummary: 'Documentation Writer' }) },
        }));
        expect({ notedBeforeCreation, notedBeforePromotion }).toEqual({ notedBeforeCreation: true, notedBeforePromotion: true });
    });

    it('titles a run of the Agent Builder by the message when it is about nobody', async () => {
        mockAgentContext.config.builderStart = { page: 'agentBuilder', title: null };

        await useAgentRunStore().sendUserInputAndSubscribe(draftMessage(mockAgentContext));

        expect(mutateMock).toHaveBeenCalledWith(expect.objectContaining({
          variables: { input: expect.objectContaining({ builderPage: 'AGENT_BUILDER' as const, initialSummary: 'do something' }) },
        }));
    });

    it('composes skill tags into the sent content, keeps the summary on the user text and clears the tags', async () => {
        mockAgentContext.requestedSkillNames = ['skill-optimizer', 'writer'];
        const store = useAgentRunStore();

        await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

        const composed = 'Use these skills for this request: skill-optimizer, writer.\n\ndo something';
        expect(mockAgentContext.state.pendingMessages[0].text).toBe(composed);
        expect(mutateMock).toHaveBeenCalledWith(expect.objectContaining({
          variables: { input: expect.objectContaining({ initialSummary: 'do something' }) },
        }));
        expect(mockSendMessage).toHaveBeenCalledWith(composed, [], [], expect.anything());
        expect(mockAgentContext.requestedSkillNames).toEqual([]);
        expect(mockAgentContext.requirement).toBe('');
    });

    it('uses the instruction as the summary only for a tags-only message', async () => {
        mockAgentContext.requirement = '';
        mockAgentContext.requestedSkillNames = ['writer'];
        const store = useAgentRunStore();

        await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

        expect(mutateMock).toHaveBeenCalledWith(expect.objectContaining({
          variables: { input: expect.objectContaining({ initialSummary: 'Use the writer skill for this request.' }) },
        }));
        expect(mockSendMessage).toHaveBeenCalledWith('Use the writer skill for this request.', [], [], expect.anything());
    });

    it('publishes the authoritative Error status with exact navigation when preparation fails', async () => {
        mutateMock.mockResolvedValueOnce({
          data: {
            prepareAgentRun: {
              success: false,
              runId: null,
              message: 'preparation failed',
            },
          },
          errors: [],
        });
        const store = useAgentRunStore();

        await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

        expect(mockAgentContext.state.currentStatus).toBe(AgentStatus.Error);
        expect(mockAgentContext.state.conversation.messages).toHaveLength(2);
        expect(mockAgentContext.state.conversation.messages[1]).toMatchObject({
          type: 'ai',
          isComplete: true,
          segments: [expect.objectContaining({ type: 'error', message: 'preparation failed' })],
          // A failure the node never saw has no recorded time (autobyteus-628 D-3).
          timestamp: null,
        });
        expect(runHistoryStoreMock.applyRunNavigationEffect).toHaveBeenCalledTimes(2);
        expect(runHistoryStoreMock.applyRunNavigationEffect).toHaveBeenLastCalledWith({
          kind: 'standalone',
          runId: 'temp-1',
          currentStatus: AgentStatus.Error,
          summary: 'do something',
        }, {
          kind: 'PRESENTATION',
        });
        expect(runHistoryStoreMock.refreshRunNavigationTopology).not.toHaveBeenCalled();
        expect(runHistoryStoreMock.refreshTreeQuietly).not.toHaveBeenCalled();
        expect(mockSendMessage).not.toHaveBeenCalled();
    });

    it('retains mixed unsupported metadata locally while sending only executable agent attachments', async () => {
        const validFile = hydrateContextAttachment({ locator: '/tmp/spec.md', type: 'Markdown' });
        const validImage = hydrateContextAttachment({ locator: 'https://cdn.example/proof.png', type: 'Image' });
        const unsupportedImage = hydrateContextAttachment({
          locator: 'local-file://opaque/image.png',
          type: 'Image',
        });
        const unsupportedVideo = hydrateContextAttachment({
          locator: 'local-file://opaque/video.mp4',
          type: 'Video',
        });
        mockAgentContext.contextFilePaths = [validFile, unsupportedImage, validImage, unsupportedVideo];
        const store = useAgentRunStore();

        await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

        expect(mockAgentContext.state.pendingMessages[0].contextFilePaths).toEqual([
          validFile,
          unsupportedImage,
          validImage,
          unsupportedVideo,
        ]);
        expect(mockSendMessage).toHaveBeenCalledWith(
          'do something',
          ['/tmp/spec.md'],
          ['https://cdn.example/proof.png'],
          expect.objectContaining({ messageId: expect.stringMatching(/^client_/) }),
        );
    });

    it('acknowledges a new agent send locally before backend creation resolves', () => {
        let resolveCreate: (value: any) => void = () => {};
        mutateMock.mockReturnValueOnce(new Promise((resolve) => {
          resolveCreate = resolve;
        }));
        const store = useAgentRunStore();

        const sendPromise = store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

        // The own send shows in the pending tray until its row comes (autobyteus-688 C-3).
        expect(mockAgentContext.state.pendingMessages).toHaveLength(1);
        expect(mockAgentContext.state.pendingMessages[0]).toMatchObject({
          type: 'user',
          text: 'do something',
        });
        expect(mockAgentContext.requirement).toBe('');
        expect(mockAgentContext.contextFilePaths).toEqual([]);
        expect(mockAgentContext.submissionPending).toBe(true);
        expect(mockAgentContext.state.currentStatus).toBe(AgentStatus.Idle);

        resolveCreate({
          data: {
            prepareAgentRun: {
              success: true,
              runId: 'perm-agent-id',
              activationState: 'PREPARED',
              preparedExpiresAt: '2026-01-02T00:00:00.000Z',
              message: 'Success',
            },
          },
          errors: [],
        });
        return sendPromise;
    });

    it('sendUserInputAndSubscribe should apply fallback model for new agent when missing', async () => {
        mockAgentContext.config.llmModelIdentifier = '';
        const store = useAgentRunStore();

        await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

        expect(mockAgentContext.config.llmModelIdentifier).toBe('gpt-4-fallback');
        expect(mockContextsStore.promoteTemporaryId).toHaveBeenCalledWith('temp-1', 'perm-agent-id');
    });

    it('sendUserInputAndSubscribe should throw when no model is available anywhere', async () => {
        mockAgentContext.config.llmModelIdentifier = '';
        llmProviderConfigStoreMock.knownModels = [];
        llmProviderConfigStoreMock.fetchProvidersWithModels.mockResolvedValue(undefined);
        const store = useAgentRunStore();

        await expect(store.sendUserInputAndSubscribe(draftMessage(mockAgentContext))).rejects.toThrowError(
          'Please select a model for the first message.',
        );
    });

    it('sendUserInputAndSubscribe should throw if no agent selected', async () => {
        // @ts-ignore
        useAgentContextsStore.mockReturnValue({ activeRun: null });
        const store = useAgentRunStore();
        
        await expect(store.sendUserInputAndSubscribe(draftMessage(mockAgentContext))).rejects.toThrowError("No active agent selected");
    });

    it('sendUserInputAndSubscribe should send persisted inactive runs without frontend restore', async () => {
        mockAgentContext.state.runId = 'run-1';
        runHistoryStoreMock.getResumeConfig.mockReturnValue({
          isActive: false,
          metadataConfig: {
            workspaceRootPath: '/tmp/workspace-one',
          },
        });

        const store = useAgentRunStore();
        await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

        expect(mutateMock).not.toHaveBeenCalled();
        expect(mockContextsStore.promoteTemporaryId).not.toHaveBeenCalled();
        expect(mockContextsStore.lockConfig).toHaveBeenCalledWith('run-1');
        expect(mockSendMessage).toHaveBeenCalledWith(
          'do something',
          [],
          [],
          expect.objectContaining({
            messageId: expect.stringMatching(/^client_/),
            dedupeKey: expect.stringMatching(/^agent_run_input:run-1:client_/),
          }),
        );
    });
    
    it('closeAgent should disconnect and remove context', async () => {
        const store = useAgentRunStore();
        mockAgentContext.state.runId = 'agent-1';
        store.connectToAgentStream('agent-1');
        
        await store.closeAgent('agent-1', { terminate: false });
        
        expect(mockDisconnect).toHaveBeenCalled();
        expect(mockContextsStore.removeRun).toHaveBeenCalledWith('agent-1');
    });

    it('disconnectAgentStream tears down socket state without removing the context', () => {
        const store = useAgentRunStore();
        mockAgentContext.state.runId = 'agent-1';

        store.connectToAgentStream('agent-1');
        store.disconnectAgentStream('agent-1');

        expect(mockDisconnect).toHaveBeenCalledTimes(1);
        expect(mockAgentContext.unsubscribe).toBeUndefined();
        expect(mockContextsStore.removeRun).not.toHaveBeenCalled();
    });

    it('disconnectAllAgentStreams closes every agent stream the page holds (autobyteus-435 REQ-010 (b))', () => {
        const store = useAgentRunStore();
        store.disconnectAllAgentStreams();
        mockDisconnect.mockClear();
        vi.mocked(AgentStreamingService).mockClear();
        for (const runId of ['agent-a', 'agent-b']) {
            mockAgentContext.state.runId = runId;
            store.connectToAgentStream(runId);
        }

        store.disconnectAllAgentStreams();

        expect(mockDisconnect).toHaveBeenCalledTimes(2);
        expect(mockContextsStore.removeRun).not.toHaveBeenCalled();
        store.connectToAgentStream('agent-b');
        expect(AgentStreamingService).toHaveBeenCalledTimes(3);
        store.disconnectAllAgentStreams();
    });

    it('terminateRun should not teardown local runtime when persisted termination fails', async () => {
        const store = useAgentRunStore();
        mockAgentContext.isSubscribed = true;
        mockAgentContext.state.runId = 'run-1';
        store.connectToAgentStream('run-1');
        mockAgentContext.state.currentStatus = 'running';
        mutateMock.mockResolvedValueOnce({
            data: {
                terminateAgentRun: {
                    success: false,
                    message: 'failure'
                }
            },
            errors: [],
        });

        const result = await store.terminateRun('run-1');

        expect(result).toBe(false);
        expect(mockDisconnect).not.toHaveBeenCalled();
        expect(runHistoryStoreMock.markRunAsInactive).not.toHaveBeenCalled();
    });

    it('terminateRun should teardown local runtime and mark history inactive on success', async () => {
        const store = useAgentRunStore();
        mockAgentContext.isSubscribed = true;
        mockAgentContext.state.runId = 'run-1';
        store.connectToAgentStream('run-1');
        mutateMock.mockResolvedValueOnce({
            data: {
                terminateAgentRun: {
                    success: true,
                    message: 'ok'
                }
            },
            errors: [],
        });

        const result = await store.terminateRun('run-1');

        expect(result).toBe(true);
        expect(mockDisconnect).toHaveBeenCalled();
        expect(runHistoryStoreMock.markRunAsInactive).toHaveBeenCalledWith('run-1');
        expect(runHistoryStoreMock.refreshAgentResumeConfig).not.toHaveBeenCalled();
        expect(runHistoryStoreMock.refreshTreeQuietly).toHaveBeenCalled();
    });

    // autobyteus-458 REQ-011: an input instance unknown when the stop began is not another run.
    it('terminateRun: a stop that starts with no input instance and learns one before the node answers stops the run', async () => {
        const store = useAgentRunStore();
        mockAgentContext.isSubscribed = true;
        mockAgentContext.state.runId = 'run-1';
        mockAgentContext.state.inputProjection = null;
        store.connectToAgentStream('run-1');
        mutateMock.mockImplementationOnce(async () => {
            // The interrupt's input-state reaches the run before the node's answer.
            mockAgentContext.state.inputProjection = { runInstanceId: 'instance-1', revision: 1 };
            return { data: { terminateAgentRun: { success: true, message: 'ok' } }, errors: [] };
        });

        const result = await store.terminateRun('run-1');

        expect(result).toBe(true);
        expect(mockDisconnect).toHaveBeenCalled();
        expect(runHistoryStoreMock.markRunAsInactive).toHaveBeenCalledWith('run-1');
    });

    it('terminateRun: a known input instance that changed during the stop is another run: no local teardown', async () => {
        const store = useAgentRunStore();
        mockAgentContext.isSubscribed = true;
        mockAgentContext.state.runId = 'run-1';
        mockAgentContext.state.inputProjection = { runInstanceId: 'instance-1', revision: 1 };
        store.connectToAgentStream('run-1');
        mutateMock.mockImplementationOnce(async () => {
            mockAgentContext.state.inputProjection = { runInstanceId: 'instance-2', revision: 1 };
            return { data: { terminateAgentRun: { success: true, message: 'ok' } }, errors: [] };
        });

        const result = await store.terminateRun('run-1');

        expect(result).toBe(false);
        expect(mockDisconnect).not.toHaveBeenCalled();
        expect(runHistoryStoreMock.markRunAsInactive).not.toHaveBeenCalled();
    });

    it('terminateRun should teardown local runtime and skip backend for temp runs', async () => {
        const store = useAgentRunStore();
        mockAgentContext.isSubscribed = true;
        mockAgentContext.state.runId = 'temp-42';
        store.connectToAgentStream('temp-42');

        const result = await store.terminateRun('temp-42');

        expect(result).toBe(true);
        expect(mockDisconnect).toHaveBeenCalled();
        expect(runHistoryStoreMock.markRunAsInactive).toHaveBeenCalledWith('temp-42');
        expect(mutateMock).not.toHaveBeenCalled();
    });

    it('closeAgent should keep context when backend termination fails', async () => {
        const store = useAgentRunStore();
        mutateMock.mockResolvedValueOnce({
            data: {
                terminateAgentRun: {
                    success: false,
                    message: 'failure'
                }
            },
            errors: [],
        });

        await store.closeAgent('run-1', { terminate: true });

        expect(mockContextsStore.removeRun).not.toHaveBeenCalled();
    });

    it('interruptGeneration should signal the active stream without clearing submission pending optimistically', async () => {
        const store = useAgentRunStore();
        mockAgentContext.state.runId = 'agent-1';
        mockAgentContext.submissionPending = true;

        store.connectToAgentStream('agent-1');
        const result = store.interruptGeneration('agent-1');

        await expect(result).resolves.toEqual({ kind: 'accepted' });
        expect(mockInterruptGeneration).toHaveBeenCalledWith(
          expect.stringMatching(/^client_interrupt_/),
        );
        expect(mockAgentContext.submissionPending).toBe(true);
    });

    it('passes a Stop\'s outcome on and presents nothing itself (autobyteus-533 D-W3)', async () => {
        const store = useAgentRunStore();
        mockAgentContext.state.runId = 'agent-toast-1';
        mockAgentContext.state.currentStatus = AgentStatus.Running;
        mockAgentContext.state.conversation.messages = [];
        store.connectToAgentStream('agent-toast-1');
        expect(mockServiceOptions.value).not.toHaveProperty('onInterruptCommandResult');
        expect(mockServiceOptions.value).not.toHaveProperty('onInterruptCommandTransportFailure');
        mockInterruptGeneration.mockResolvedValueOnce({ kind: 'refused', detail: '[PROVIDER_REJECTED] Provider refused the interrupt.' });

        await expect(store.interruptGeneration('agent-toast-1'))
          .resolves.toEqual({ kind: 'refused', detail: '[PROVIDER_REJECTED] Provider refused the interrupt.' });

        expect(addToastMock).not.toHaveBeenCalled();
        expect(mockAgentContext.state.currentStatus).toBe(AgentStatus.Running);
        expect(mockAgentContext.state.conversation.messages).toHaveLength(0);
    });

    it('answers a Stop for a run without a stream as not_sent', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        await expect(useAgentRunStore().interruptGeneration('run-without-stream')).resolves.toEqual({ kind: 'not_sent' });
        expect(mockInterruptGeneration).not.toHaveBeenCalled();
    });

    describe('activation pending marker (D-14)', () => {
        const markedIds = ['perm-agent-id', 'run-1', 'run-offline', 'run-error', 'run-idle'];
        beforeEach(() => {
            const store = useAgentRunStore();
            // Services and markers are module-level: start every test without either.
            markedIds.forEach((id) => { store.disconnectAgentStream(id); store.clearActivationPending(id); });
            mockDisconnect.mockClear();
        });

        it('marks a first send with the permanent id, before the stream connects, and keeps it after SEND_MESSAGE', async () => {
            const store = useAgentRunStore();
            let markedAtConnect: boolean | null = null;
            mockConnect.mockImplementation(() => { markedAtConnect = store.isActivationPending('perm-agent-id'); });

            await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

            expect(markedAtConnect).toBe(true);
            expect(store.isActivationPending('temp-1')).toBe(false);
            // Only server-confirmed activation (an active snapshot) or a failure ends it.
            expect(store.isActivationPending('perm-agent-id')).toBe(true);
        });

        it.each([[AgentStatus.Offline, 'run-offline'], [AgentStatus.Error, 'run-error']])(
            'marks a resume of a %s run before connecting', async (status, runId) => {
                mockAgentContext.state.runId = runId;
                mockAgentContext.state.currentStatus = status;
                const store = useAgentRunStore();

                await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

                expect(store.isActivationPending(runId)).toBe(true);
            });

        it('does not mark a send to a run it already considers live', async () => {
            mockAgentContext.state.runId = 'run-idle';
            mockAgentContext.state.currentStatus = AgentStatus.Idle;
            const store = useAgentRunStore();

            await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

            expect(store.isActivationPending('run-idle')).toBe(false);
        });

        it('clears the marker on a handled failure after promotion', async () => {
            contextFileUploadStoreMock.finalizeDraftAttachments.mockRejectedValueOnce(new Error('finalize failed'));
            const store = useAgentRunStore();

            await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));

            expect(mockContextsStore.promoteTemporaryId).toHaveBeenCalledWith('temp-1', 'perm-agent-id');
            expect(store.isActivationPending('perm-agent-id')).toBe(false);
        });

        it('clears the marker when the stream connection times out', async () => {
            vi.useFakeTimers();
            try {
                mockConnectionState.value = 'connecting';
                const store = useAgentRunStore();
                const sending = store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));
                await vi.advanceTimersByTimeAsync(100);
                expect(store.isActivationPending('perm-agent-id')).toBe(true);

                await vi.advanceTimersByTimeAsync(10_500);
                await sending;

                expect(store.isActivationPending('perm-agent-id')).toBe(false);
                expect(mockSendMessage).not.toHaveBeenCalled();
            } finally {
                vi.useRealTimers();
            }
        });

        it('clears the marker on a rejected SEND_MESSAGE ack, not on an accepted one', async () => {
            const store = useAgentRunStore();
            await store.sendUserInputAndSubscribe(draftMessage(mockAgentContext));
            const onAck = mockServiceOptions.value.onSendMessageCommandAck;

            onAck({ command_type: 'SEND_MESSAGE', run_id: 'perm-agent-id', message_id: 'm', dedupe_key: 'd', state: 'accepted', accepted: true, duplicate: false });
            expect(store.isActivationPending('perm-agent-id')).toBe(true);

            onAck({ command_type: 'SEND_MESSAGE', run_id: 'perm-agent-id', message_id: 'm', dedupe_key: 'd', state: 'rejected', accepted: false, duplicate: false, code: 'ACTIVATION_FAILED' });
            expect(store.isActivationPending('perm-agent-id')).toBe(false);
        });

        it('clears the marker on terminate and on close', async () => {
            const store = useAgentRunStore();
            mockAgentContext.state.runId = 'run-1';
            store.markActivationPending('run-1');
            mutateMock.mockResolvedValueOnce({ data: { terminateAgentRun: { success: true, message: 'ok' } }, errors: [] });
            await store.terminateRun('run-1');
            expect(store.isActivationPending('run-1')).toBe(false);

            store.markActivationPending('run-1');
            await store.closeAgent('run-1', { terminate: false });
            expect(store.isActivationPending('run-1')).toBe(false);
        });
    });
});

