import { boxBesideCard, cardSendCases, outgoing } from '~/test-support/outgoingMessage'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { computed, nextTick } from 'vue'
import { useAgentTeamRunStore } from '../../agentTeamRunStore'
import { useTeamRunConfigStore } from '~/stores/teamRunConfigStore'
import { useAgentBuilderRunsStore } from '~/stores/agentBuilderRunsStore'
import { useAgentSelectionStore } from '~/stores/agentSelectionStore'
import { useWorkspaceStore } from '~/stores/workspace'
import { useTeamStreamRecoveryStore } from '~/stores/teamStreamRecoveryStore'
import { TeamStreamingService } from '~/services/agentStreaming'
import { AgentStatus } from '~/types/agent/AgentStatus'
import {
  buildTestTeamContext,
  testAgentNode,
} from '~/test-support/currentTeamTestFixtures'
import type { AgentTeamContext } from '~/types/agent/AgentTeamContext'
import type { TeamLaunchDraft } from '~/types/agent/TeamLaunchDraft'
import type { TeamRunConfig } from '~/types/agent/TeamRunConfig'
import type { ContextAttachment } from '~/types/conversation'

const {
  mockConnect,
  mockDisconnect,
  mockAttachContext,
  mockConnectionState,
  mockIsReady,
  mockIsReopenRequired,
  mockConnectCandidate,
  mockSendMessage,
  mockApproveTool,
  mockDenyTool,
  mockInterruptGeneration,
  mockMutate,
  mockHydrateLiveTeamRunContext,
  teamContextsStoreMock,
  runHistoryStoreMock,
  contextFileUploadStoreMock,
  teamDefinitions,
  teamDefinitionRevision,
  mockServiceOptions,
} = vi.hoisted(() => ({
  mockConnect: vi.fn(),
  mockDisconnect: vi.fn(),
  mockAttachContext: vi.fn(),
  mockConnectionState: { value: 'connected' as 'connected' | 'disconnected' | 'connecting' | 'reconnecting' },
  mockIsReady: { value: true },
  mockIsReopenRequired: { value: false },
  mockConnectCandidate: vi.fn(),
  mockSendMessage: vi.fn(),
  mockApproveTool: vi.fn(),
  mockDenyTool: vi.fn(),
  mockInterruptGeneration: vi.fn(),
  mockMutate: vi.fn(),
  mockHydrateLiveTeamRunContext: vi.fn(),
  teamContextsStoreMock: {
    activeTeamContext: null as AgentTeamContext | null,
    getTeamContextById: vi.fn(),
    addTeamContext: vi.fn(),
    replaceTeamContext: vi.fn(),
  },
  runHistoryStoreMock: {
    markTeamAsActive: vi.fn(),
    markTeamAsInactive: vi.fn(),
    refreshTeamResumeConfig: vi.fn().mockResolvedValue(undefined),
    refreshTreeQuietly: vi.fn().mockResolvedValue(undefined),
    applyRunNavigationEffect: vi.fn(),
  },
  contextFileUploadStoreMock: {
    finalizeDraftAttachments: vi.fn(async ({ attachments }: { attachments: unknown[] }) => attachments),
  },
  teamDefinitions: new Map<string, unknown>(),
  teamDefinitionRevision: { current: null as { value: number } | null },
  mockServiceOptions: { value: null as unknown },
}))

vi.mock('~/services/agentStreaming', () => ({
  ConnectionState: {
    DISCONNECTED: 'disconnected',
    CONNECTING: 'connecting',
    CONNECTED: 'connected',
  },
  TeamStreamingService: vi.fn().mockImplementation((_endpoint, options) => {
    mockServiceOptions.value = options
    return {
      get connectionState() { return mockConnectionState.value },
      get isReady() { return mockIsReady.value },
      get isReopenRequired() { return mockIsReopenRequired.value },
      connect: mockConnect,
      connectCandidate: mockConnectCandidate,
      disconnect: mockDisconnect,
      attachContext: mockAttachContext,
      sendMessage: mockSendMessage,
      approveTool: mockApproveTool,
      denyTool: mockDenyTool,
      interruptGeneration: mockInterruptGeneration,
    }
  }),
}))

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ teamWs: 'ws://node-a.example/ws/agent-team' }) }),
}))

vi.mock('~/stores/agentTeamContextsStore', () => ({
  useAgentTeamContextsStore: () => teamContextsStoreMock,
}))

vi.mock('~/utils/apolloClient', () => ({
  getApolloClient: () => ({ mutate: mockMutate }),
}))

vi.mock('~/stores/agentActivityStore', () => ({
  useAgentActivityStore: () => ({
    getCompactionActivities: vi.fn(() => []),
    getNativeCompactionActivityIds: vi.fn(() => []),
    applyConfirmedNativeTermination: vi.fn((_id, _ids, status) => status),
  }),
}))

vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => runHistoryStoreMock }))
vi.mock('~/stores/contextFileUploadStore', () => ({ useContextFileUploadStore: () => contextFileUploadStoreMock }))

vi.mock('~/services/runHydration/teamRunContextHydrationService', () => ({
  hydrateLiveTeamRunContext: mockHydrateLiveTeamRunContext,
}))

vi.mock('~/stores/runHistoryLoadActions', () => ({
  ensureRunHistoryWorkspaceByRootPath: vi.fn(),
  resolveRunHistoryWorkspaceMetadataByRootPath: vi.fn(),
}))

vi.mock('~/composables/useRightSideTabs', () => ({
  useRightSideTabs: () => ({ setActiveTab: vi.fn() }),
}))


vi.mock('~/stores/agentTeamDefinitionStore', async () => {
  const { ref } = await import('vue')
  const revision = ref(0)
  teamDefinitionRevision.current = revision
  return {
    useAgentTeamDefinitionStore: () => ({
      getCatalogAgentTeamDefinitionById: (id: string) => {
        revision.value
        return teamDefinitions.get(id) ?? null
      },
    }),
  }
})

const notifyTeamDefinitionChange = (): void => {
  if (!teamDefinitionRevision.current) throw new Error('Team definition revision is unavailable.')
  teamDefinitionRevision.current.value += 1
}

const setActiveTeam = (team: AgentTeamContext): void => {
  teamContextsStoreMock.activeTeamContext = team
  teamContextsStoreMock.getTeamContextById.mockImplementation((rootTeamRunId: string) =>
    rootTeamRunId === team.view.getRootTeamRunId() ? team : undefined)
}

const teamHydrationCandidate = (hydratedContext: AgentTeamContext): any => {
  const teamRunId = hydratedContext.view.getRootTeamRunId()
  const focusedAgentRunId = hydratedContext.view.getFocusedAgentRunId()
  return {
    teamRunId,
    focusedAgentRunId,
    resumeConfig: { teamRunId, isActive: hydratedContext.view.isRootTeamActive(), metadata: {} },
    hydratedContext,
    projectionByAgentRunId: new Map([[focusedAgentRunId, { agentRunId: focusedAgentRunId }]]),
    memberRunStates: [],
    rebuild: { liveSequenceId: hydratedContext.view.isRootTeamActive() ? 'live-1' : null, baseChangeSequence: 0, lastMessageChangeSequence: hydratedContext.view.isRootTeamActive() ? 0 : null },
  }
}

const twoMemberTeam = (input: {
  teamRunId?: string
  focusedMemberAddress?: string
  isActive?: boolean
} = {}): AgentTeamContext => {
  const teamRunId = input.teamRunId ?? 'team-1'
  return buildTestTeamContext({
    teamRunId,
    coordinatorAddress: '/coordinator',
    rootChildren: [
      testAgentNode('/coordinator', {
        displayName: 'Coordinator',
        agentRunId: `${teamRunId}-coordinator-run`,
        currentStatus: AgentStatus.Running,
      }),
      testAgentNode('/worker', {
        displayName: 'Worker',
        agentRunId: `${teamRunId}-worker-run`,
        currentStatus: AgentStatus.Idle,
      }),
    ],
    focusedAgentRunId: input.focusedMemberAddress === '/coordinator'
      ? `${teamRunId}-coordinator-run`
      : `${teamRunId}-worker-run`,
    isActive: input.isActive,
  })
}

const configureSelectedFlatLaunchDraft = (): Readonly<{
  configStore: ReturnType<typeof useTeamRunConfigStore>
  draft: TeamLaunchDraft
}> => {
  teamDefinitions.set('root-definition', {
    id: 'root-definition',
    name: 'Flat Mixed Team',
    coordinatorMemberName: 'program_manager',
    nodes: [
      { memberName: 'program_manager', ref: 'pm-definition' },
      { memberName: 'review_lead', ref: 'review-definition' },
      { memberName: 'implementer', ref: 'impl-definition' },
    ],
  })
  notifyTeamDefinitionChange()
  const configStore = useTeamRunConfigStore()
  configStore.setRuntimeModelCatalog('codex_app_server', ['gpt-5.4'])
  configStore.setRuntimeModelCatalog('claude_agent_sdk', ['claude-sonnet'])
  configStore.setRuntimeModelCatalog('autobyteus', ['gpt-5.6-luna'])
  const config: TeamRunConfig = {
    teamDefinitionId: 'root-definition',
    teamDefinitionName: 'Flat Mixed Team',
    rootConfig: {
      runtimeKind: 'codex_app_server',
      workspace: {
        workspaceId: 'test-workspace',
        workspaceMetadata: {
          workspaceId: 'test-workspace',
          workspaceRootPath: '/tmp/test-workspace',
          displayName: 'test-workspace',
          kind: 'filesystem',
        },
      },
      llmModelIdentifier: 'gpt-5.4',
      llmConfig: null,
      autoExecuteTools: true,
    },
    teamOverrides: {},
    agentOverrides: {
      '/review_lead': {
        runtimeKind: 'claude_agent_sdk',
        llmModelIdentifier: 'claude-sonnet',
      },
      '/implementer': {
        runtimeKind: 'autobyteus',
        llmModelIdentifier: 'gpt-5.6-luna',
      },
    },
    isLocked: true,
  }
  configStore.setConfig(config)
  configStore.focusMember('/review_lead')
  const draft = configStore.selectedDraft
  if (!draft) throw new Error('Expected the real selected Team launch draft.')
  useAgentSelectionStore().selectTeamDraft(draft.draftId)
  return { configStore, draft }
}

const flatHydratedTeam = (): AgentTeamContext => buildTestTeamContext({
  teamRunId: 'team-flat-live',
  teamDefinitionId: 'root-definition',
  coordinatorAddress: '/program_manager',
  rootChildren: [
    testAgentNode('/program_manager', { agentRunId: 'pm-run' }),
    testAgentNode('/review_lead', { agentRunId: 'review-run' }),
    testAgentNode('/implementer', { agentRunId: 'impl-run' }),
  ],
})

describe('agentTeamRunStore current rooted execution contract', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockConnectionState.value = 'connected'
    mockIsReady.value = true
    mockIsReopenRequired.value = false
    mockConnectCandidate.mockResolvedValue(undefined)
    mockInterruptGeneration.mockReturnValue(true)
    mockServiceOptions.value = null
    teamContextsStoreMock.activeTeamContext = null
    teamContextsStoreMock.getTeamContextById.mockReset()
    teamDefinitions.clear()
    notifyTeamDefinitionChange()
    contextFileUploadStoreMock.finalizeDraftAttachments.mockImplementation(
      async ({ attachments }: { attachments: unknown[] }) => attachments,
    )
  })

  it('connects the exact Team context to the bound Team WebSocket endpoint', () => {
    const team = twoMemberTeam({ teamRunId: 'team-connect' })
    setActiveTeam(team)

    const service = useAgentTeamRunStore().connectToTeamStream('team-connect')

    expect(service).toBeTruthy()
    expect(TeamStreamingService).toHaveBeenCalledWith(
      'ws://node-a.example/ws/agent-team',
      expect.objectContaining({ onStreamRecoveryRequired: expect.any(Function) }),
    )
    expect((TeamStreamingService as unknown as { mock: { calls: unknown[][] } }).mock.calls.at(-1)?.[1])
      .not.toHaveProperty('onInterruptCommandResult')
    expect(mockConnect).toHaveBeenCalledWith('team-connect', team)
  })

  it('disconnectAllTeamStreams closes every Team stream the page holds (autobyteus-435 REQ-010 (b))', () => {
    const store = useAgentTeamRunStore()
    store.disconnectAllTeamStreams()
    mockDisconnect.mockClear()
    vi.mocked(TeamStreamingService).mockClear()
    for (const teamRunId of ['team-close-a', 'team-close-b']) {
      setActiveTeam(twoMemberTeam({ teamRunId }))
      store.connectToTeamStream(teamRunId)
    }

    store.disconnectAllTeamStreams()

    expect(mockDisconnect).toHaveBeenCalledTimes(2)
    store.connectToTeamStream('team-close-b')
    expect(TeamStreamingService).toHaveBeenCalledTimes(3)
    store.disconnectAllTeamStreams()
  })

  it('reattaches an existing service to the latest context with the same root identity', () => {
    const original = twoMemberTeam({ teamRunId: 'team-reattach' })
    setActiveTeam(original)
    const store = useAgentTeamRunStore()
    store.connectToTeamStream('team-reattach')
    const replacement = twoMemberTeam({ teamRunId: 'team-reattach' })
    teamContextsStoreMock.getTeamContextById.mockReturnValue(replacement)

    store.connectToTeamStream('team-reattach')

    expect(TeamStreamingService).toHaveBeenCalledTimes(1)
    expect(mockAttachContext).toHaveBeenCalledWith(replacement)
  })

  // autobyteus-541 D-A1: a failed stream publishes `required` for the one recovery owner; with none it fails loudly.
  it('a failed stream with no recovery owner registered throws instead of waiting silently', () => {
    const team = twoMemberTeam({ teamRunId: 'team-no-owner' })
    setActiveTeam(team)
    useAgentTeamRunStore().connectToTeamStream('team-no-owner')
    const options = mockServiceOptions.value as { onStreamRecoveryRequired(notice: unknown): void }
    expect(() => options.onStreamRecoveryRequired({ kind: 'team_stream_recovery_required', rootTeamRunId: 'team-no-owner' }))
      .toThrow("No Team stream recovery owner is registered for 'team-no-owner'.")
  })

  it('latches one persistent recovery state and blocks ordinary service reuse', () => {
    useTeamStreamRecoveryStore().registerOwner()
    const team = twoMemberTeam({ teamRunId: 'team-reopen-latched' })
    setActiveTeam(team)
    const store = useAgentTeamRunStore()
    const service = store.connectToTeamStream('team-reopen-latched')
    const options = mockServiceOptions.value as { onStreamRecoveryRequired(notice: unknown): void }
    options.onStreamRecoveryRequired({
      kind: 'team_stream_recovery_required', rootTeamRunId: 'team-reopen-latched',
    })
    mockIsReopenRequired.value = true
    const replacement = twoMemberTeam({ teamRunId: 'team-reopen-latched' })
    teamContextsStoreMock.getTeamContextById.mockReturnValue(replacement)

    expect(store.connectToTeamStream('team-reopen-latched')).toBe(service)
    expect(mockAttachContext).not.toHaveBeenCalledWith(replacement)
    expect(mockConnect).toHaveBeenCalledTimes(1)
    expect(useTeamStreamRecoveryStore().stateOf('team-reopen-latched')).toBe('required')
    // The owner's progress is kept when the stream publishes again (a failing candidate is that recovery's attempt).
    useTeamStreamRecoveryStore().setProgress('team-reopen-latched', 'exhausted')
    options.onStreamRecoveryRequired({ kind: 'team_stream_recovery_required', rootTeamRunId: 'team-reopen-latched' })
    expect(useTeamStreamRecoveryStore().stateOf('team-reopen-latched')).toBe('exhausted')
    store.disconnectTeamStream('team-reopen-latched')
    expect(useTeamStreamRecoveryStore().stateOf('team-reopen-latched')).toBeNull()
  })

  it('commits one ready recovery candidate over the unchanged failed entries', async () => {
    useTeamStreamRecoveryStore().registerOwner()
    const failed = twoMemberTeam({ teamRunId: 'team-recovery-commit' })
    setActiveTeam(failed)
    const store = useAgentTeamRunStore()
    store.connectToTeamStream('team-recovery-commit')
    ;(mockServiceOptions.value as { onStreamRecoveryRequired(notice: unknown): void }).onStreamRecoveryRequired({
      kind: 'team_stream_recovery_required', rootTeamRunId: 'team-recovery-commit',
    })
    mockIsReopenRequired.value = true
    const candidate = twoMemberTeam({ teamRunId: 'team-recovery-commit', focusedMemberAddress: '/coordinator' })

    await expect(store.replaceFailedTeamStream({
      rootTeamRunId: 'team-recovery-commit',
      candidateContext: candidate,
      expectedBaseChangeSequence: 14,
    })).resolves.toBeTruthy()

    expect(mockConnectCandidate).toHaveBeenCalledWith('team-recovery-commit', candidate, 14)
    expect(teamContextsStoreMock.replaceTeamContext).toHaveBeenCalledWith(
      'team-recovery-commit', failed, candidate,
    )
    expect(mockDisconnect).toHaveBeenCalledTimes(1)
    expect(useTeamStreamRecoveryStore().stateOf('team-recovery-commit')).toBeNull()
  })

  it('preserves failed entries and recovery state when the candidate handshake rejects', async () => {
    useTeamStreamRecoveryStore().registerOwner()
    const failed = twoMemberTeam({ teamRunId: 'team-recovery-reject' })
    setActiveTeam(failed)
    const store = useAgentTeamRunStore()
    store.connectToTeamStream('team-recovery-reject')
    ;(mockServiceOptions.value as { onStreamRecoveryRequired(notice: unknown): void }).onStreamRecoveryRequired({
      kind: 'team_stream_recovery_required', rootTeamRunId: 'team-recovery-reject',
    })
    mockIsReopenRequired.value = true
    mockConnectCandidate.mockRejectedValueOnce(new Error('snapshot mismatch'))
    const candidate = twoMemberTeam({ teamRunId: 'team-recovery-reject' })

    await expect(store.replaceFailedTeamStream({
      rootTeamRunId: 'team-recovery-reject',
      candidateContext: candidate,
      expectedBaseChangeSequence: 14,
    })).rejects.toThrow('snapshot mismatch')

    expect(teamContextsStoreMock.replaceTeamContext).not.toHaveBeenCalled()
    expect(mockDisconnect).toHaveBeenCalledTimes(1)
    expect(useTeamStreamRecoveryStore().stateOf('team-recovery-reject')).toBe('required')
  })

  it('terminates once, keeps the view\'s stream, and stops only the Team\'s own members (autobyteus-461 SR-045)', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-terminate' })
    setActiveTeam(team)
    const worker = team.view.getAgentContext('team-terminate-worker-run')!
    worker.submissionPending = true
    const store = useAgentTeamRunStore()
    store.connectToTeamStream('team-terminate')
    mockMutate.mockResolvedValue({
      data: { terminateAgentTeamRun: { success: true, message: 'terminated' } },
      errors: [],
    })

    expect(await store.terminateTeamRun('team-terminate')).toBe(true)

    expect(mockMutate).toHaveBeenCalledTimes(1)
    expect(mockDisconnect).not.toHaveBeenCalled()
    expect(team.view.isRootTeamActive()).toBe(false)
    expect(worker.state.currentStatus).toBe(AgentStatus.Offline)
    expect(worker.submissionPending).toBe(false)
    expect(runHistoryStoreMock.markTeamAsInactive).toHaveBeenCalledWith('team-terminate')
    expect(runHistoryStoreMock.refreshTeamResumeConfig).not.toHaveBeenCalled()
  })

  it('does not mutate local lifecycle when backend termination rejects', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-terminate-reject' })
    setActiveTeam(team)
    mockMutate.mockResolvedValue({
      data: { terminateAgentTeamRun: { success: false, message: 'not found' } },
      errors: [],
    })

    expect(await useAgentTeamRunStore().terminateTeamRun('team-terminate-reject')).toBe(false)

    expect(team.view.isRootTeamActive()).toBe(true)
    expect(runHistoryStoreMock.markTeamAsInactive).not.toHaveBeenCalled()
  })

  // autobyteus-458 REQ-011: a member's input instance unknown when the stop began is not another run.
  it('a stop that starts with no input instance and learns one before the node answers stops the Team', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-terminate-instance' })
    setActiveTeam(team)
    const worker = team.view.getAgentContext('team-terminate-instance-worker-run')!
    worker.state.inputProjection = null
    const store = useAgentTeamRunStore()
    store.connectToTeamStream('team-terminate-instance')
    mockMutate.mockImplementation(async () => {
      // The interrupt's input-state reaches the member before the node's answer.
      worker.state.inputProjection = { runInstanceId: 'instance-1', revision: 1 }
      return { data: { terminateAgentTeamRun: { success: true, message: 'terminated' } }, errors: [] }
    })

    expect(await store.terminateTeamRun('team-terminate-instance')).toBe(true)

    expect(team.view.isRootTeamActive()).toBe(false)
    expect(worker.state.currentStatus).toBe(AgentStatus.Offline)
    expect(runHistoryStoreMock.markTeamAsInactive).toHaveBeenCalledWith('team-terminate-instance')
  })

  it('a member whose known input instance changed during the stop is another run: no local stop', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-terminate-restarted' })
    setActiveTeam(team)
    const worker = team.view.getAgentContext('team-terminate-restarted-worker-run')!
    worker.state.inputProjection = { runInstanceId: 'instance-1', revision: 1 }
    const store = useAgentTeamRunStore()
    store.connectToTeamStream('team-terminate-restarted')
    mockMutate.mockImplementation(async () => {
      worker.state.inputProjection = { runInstanceId: 'instance-2', revision: 1 }
      return { data: { terminateAgentTeamRun: { success: true, message: 'terminated' } }, errors: [] }
    })

    expect(await store.terminateTeamRun('team-terminate-restarted')).toBe(false)

    expect(team.view.isRootTeamActive()).toBe(true)
    expect(runHistoryStoreMock.markTeamAsInactive).not.toHaveBeenCalled()
  })

  it('deduplicates concurrent Stop requests while the first mutation is pending', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-stop-dedupe' })
    setActiveTeam(team)
    let complete!: (value: unknown) => void
    mockMutate.mockReturnValue(new Promise((resolve) => { complete = resolve }))
    const store = useAgentTeamRunStore()

    const first = store.terminateTeamRun('team-stop-dedupe')
    expect(await store.terminateTeamRun('team-stop-dedupe')).toBe(false)
    expect(mockMutate).toHaveBeenCalledTimes(1)
    complete({ data: { terminateAgentTeamRun: { success: true, message: 'terminated' } }, errors: [] })
    expect(await first).toBe(true)
  })

  it('sends to the exact focused persistent execution and records the local submission', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-send', focusedMemberAddress: '/worker' })
    setActiveTeam(team)
    const worker = team.view.getAgentContext('team-send-worker-run')!
    const coordinator = team.view.getAgentContext('team-send-coordinator-run')!
    const retainedImage: ContextAttachment = {
      kind: 'workspace_path', id: 'retained-image', locator: '/tmp/retained-image.png',
      displayName: 'retained-image.png', type: 'Image',
    }
    const removedFile: ContextAttachment = {
      kind: 'workspace_path', id: 'removed-file', locator: '/tmp/removed-file.txt',
      displayName: 'removed-file.txt', type: 'Text',
    }
    worker.requirement = 'inspect exact identity'
    worker.contextFilePaths = [retainedImage, removedFile]
    const visibleRequirement = computed(() => worker.requirement)
    const visibleAttachmentIds = computed(() => worker.contextFilePaths.map((attachment) => attachment.id))
    const visiblePending = computed(() => worker.submissionPending)

    expect(visibleRequirement.value).toBe('inspect exact identity')
    expect(visibleAttachmentIds.value).toEqual(['retained-image', 'removed-file'])
    expect(visiblePending.value).toBe(false)
    worker.contextFilePaths = worker.contextFilePaths.filter(
      (attachment) => attachment.id !== removedFile.id,
    )
    expect(visibleAttachmentIds.value).toEqual(['retained-image'])

    await useAgentTeamRunStore().sendMessageToFocusedMember(
      outgoing(worker.requirement, worker.contextFilePaths),
    )

    expect(mockSendMessage).toHaveBeenCalledWith(
      'inspect exact identity',
      'team-send-worker-run',
      [],
      ['/tmp/retained-image.png'],
      expect.objectContaining({
        messageId: expect.any(String),
        dedupeKey: expect.stringContaining('team-send'),
      }),
    )
    expect(mockSendMessage).toHaveBeenCalledTimes(1)
    expect(contextFileUploadStoreMock.finalizeDraftAttachments).toHaveBeenCalledWith(expect.objectContaining({
      attachments: [retainedImage],
    }))
    // The local submission waits in the member's pending tray until its row comes (autobyteus-688 C-3).
    expect(worker.state.pendingMessages).toEqual([
      expect.objectContaining({
        type: 'user', text: 'inspect exact identity', contextFilePaths: [retainedImage],
      }),
    ])
    expect(visibleRequirement.value).toBe('')
    expect(visibleAttachmentIds.value).toEqual([])
    expect(visiblePending.value).toBe(true)
    expect(coordinator.requirement).toBe('')
    expect(coordinator.contextFilePaths).toEqual([])
    expect(coordinator.submissionPending).toBe(false)
    // The Team's activity comes from its stream, never from a send (a child's message leaves it stopped, SR-045).
    expect(runHistoryStoreMock.markTeamAsActive).not.toHaveBeenCalled()
  })

  it('finalizes attachments from an explicit source owner (a Team started from a New chat)', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-chat', focusedMemberAddress: '/worker' })
    setActiveTeam(team)
    const draftFile: ContextAttachment = {
      kind: 'uploaded', id: 'chat-file', locator: '/rest/drafts/agent-runs/temp-chat-1/context-files/ctx__notes.txt',
      storedFilename: 'ctx__notes.txt', displayName: 'notes.txt', phase: 'draft', type: 'Text',
    }

    await useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('from chat', [draftFile]), {
      attachmentDraftOwner: { kind: 'agent_draft', draftRunId: 'temp-chat-1' },
    })

    expect(contextFileUploadStoreMock.finalizeDraftAttachments).toHaveBeenCalledWith(expect.objectContaining({
      draftOwner: { kind: 'agent_draft', draftRunId: 'temp-chat-1' },
      finalOwner: { kind: 'team_member_final', teamRunId: 'team-chat', agentRunId: 'team-chat-worker-run' },
    }))
  })

  it('keeps attachment ownership and dispatch fixed while focus changes during finalization', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-focus', focusedMemberAddress: '/worker' })
    setActiveTeam(team)
    let finish!: (value: ContextAttachment[]) => void
    contextFileUploadStoreMock.finalizeDraftAttachments.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
    const sending = useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('captured target'))
    await vi.waitFor(() => expect(contextFileUploadStoreMock.finalizeDraftAttachments).toHaveBeenCalledOnce())
    team.view.focusAgent('team-focus-coordinator-run')
    finish([])
    await sending
    expect(contextFileUploadStoreMock.finalizeDraftAttachments).toHaveBeenCalledWith(expect.objectContaining({
      finalOwner: { kind: 'team_member_final', teamRunId: 'team-focus', agentRunId: 'team-focus-worker-run' },
    }))
    expect(mockSendMessage).toHaveBeenCalledWith('captured target', 'team-focus-worker-run', [], [], expect.any(Object))
    expect(team.view.getAgentContext('team-focus-coordinator-run')!.state.conversation.messages).toEqual([])
  })

  it('does not send after finalization rejects the selected owner and retains retry input', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-rejected' })
    setActiveTeam(team)
    contextFileUploadStoreMock.finalizeDraftAttachments.mockRejectedValueOnce(new Error('wrong Team owner'))
    await useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('keep prompt'))
    expect(mockSendMessage).not.toHaveBeenCalled()
    expect(team.view.getAgentContext('team-rejected-worker-run')!.requirement).toBe('keep prompt')
  })

  it('rejects a focused Agent with no canonical execution location before admission or dispatch', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-location-missing', focusedMemberAddress: '/worker' })
    setActiveTeam(team)
    vi.spyOn(team.view, 'getAgentExecutionLocation').mockReturnValue(null)
    const worker = team.view.getAgentContext('team-location-missing-worker-run')!

    await expect(useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('do not dispatch')))
      .rejects.toThrow("Focused Team AgentRun 'team-location-missing-worker-run' has no exact execution location.")

    expect(contextFileUploadStoreMock.finalizeDraftAttachments).not.toHaveBeenCalled()
    expect(mockSendMessage).not.toHaveBeenCalled()
    expect(worker.state.conversation.messages).toEqual([])
  })

  it('a stopped Team\'s message goes over its view\'s stream to the exact execution address: no restore call, no rehydration, and the Team stays stopped until its stream says otherwise (SR-045, SR-046)', async () => {
    const stopped = twoMemberTeam({ teamRunId: 'team-restore', focusedMemberAddress: '/worker', isActive: false })
    setActiveTeam(stopped)

    await useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('start on this input'))

    expect(mockMutate).not.toHaveBeenCalled()
    expect(mockHydrateLiveTeamRunContext).not.toHaveBeenCalled()
    expect(teamContextsStoreMock.replaceTeamContext).not.toHaveBeenCalled()
    expect(mockSendMessage).toHaveBeenCalledWith(
      'start on this input',
      'team-restore-worker-run',
      [],
      [],
      expect.any(Object),
    )
    // The server starts the Team on its member's first input; its in-band snapshot and lifecycle mark it active.
    expect(stopped.view.isRootTeamActive()).toBe(false)
    expect(runHistoryStoreMock.markTeamAsActive).not.toHaveBeenCalled()
  })

  it('keeps a stopped Team\'s submission pending until exact Team admission is confirmed', async () => {
    const stopped = twoMemberTeam({ teamRunId: 'team-admission', focusedMemberAddress: '/worker', isActive: false })
    setActiveTeam(stopped)
    let admit!: () => void
    mockSendMessage.mockReturnValueOnce(new Promise<void>((resolve) => { admit = resolve }))

    let completed = false
    const sending = useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('exact lazy prompt'))
      .then(() => { completed = true })
    await vi.waitFor(() => expect(mockSendMessage).toHaveBeenCalledOnce())
    expect(completed).toBe(false)
    expect(stopped.view.getAgentContext('team-admission-worker-run')?.submissionPending).toBe(true)

    admit()
    await sending
    expect(completed).toBe(true)
  })

  it('retains a stopped Team\'s exact prompt and attachments for retry after admission failure', async () => {
    const stopped = twoMemberTeam({ teamRunId: 'team-retry', focusedMemberAddress: '/worker', isActive: false })
    const attachment: ContextAttachment = {
      kind: 'workspace_path', id: 'retry-file', locator: '/tmp/retry.txt',
      displayName: 'retry.txt', type: 'Text',
    }
    setActiveTeam(stopped)
    mockSendMessage.mockRejectedValueOnce(new Error('runtime is stopping'))

    await useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('retry this exact prompt', [attachment]))

    const worker = stopped.view.getAgentContext('team-retry-worker-run')!
    expect(worker.requirement).toBe('retry this exact prompt')
    expect(worker.contextFilePaths).toEqual([attachment])
    expect(worker.submissionPending).toBe(false)
    expect(worker.state.currentStatus).toBe(AgentStatus.Error)
    expect(worker.state.conversation.messages).toEqual([
      expect.objectContaining({ type: 'user', text: 'retry this exact prompt' }),
      expect.objectContaining({ type: 'ai', text: 'Error Occurred' }),
    ])
  })

  it.each(cardSendCases)('a Team card answer is %s without changing the box or its notice', async (outcome, error) => {
    const team = twoMemberTeam({ teamRunId: 'team-card', focusedMemberAddress: '/coordinator' })
    setActiveTeam(team)
    const member = team.view.getAgentContext('team-card-coordinator-run')!
    Object.assign(member, boxBesideCard())
    if (error) mockSendMessage.mockRejectedValueOnce(error)

    const result = useAgentTeamRunStore().sendMessageToFocusedMember({ text: 'answer', attachments: [], draft: null })
    if (error) await expect(result).rejects.toBe(error)
    else await expect(result).resolves.toBe('delivered')

    expect(mockSendMessage).toHaveBeenCalledWith('answer', member.state.runId, [], [], expect.objectContaining({ mentions: undefined }))
    expect(member).toMatchObject({ ...boxBesideCard(), submissionPending: false })
    expect(member.state.currentStatus).toBe(AgentStatus.Running)
    expect(member.state.conversation.messages).toEqual([])
    expect(member.state.pendingMessages.map(m => m.text)).toEqual(error && outcome !== 'unknown' ? [] : ['answer'])
  })

  // autobyteus-925 UC-016: the coordinator of this Team is working.
  it('sends two messages in a row to a working member with no status in between', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-working', focusedMemberAddress: '/coordinator' })
    setActiveTeam(team)
    const coordinator = team.view.getAgentContext('team-working-coordinator-run')!

    for (const text of ['first', 'second']) {
      await useAgentTeamRunStore().sendMessageToFocusedMember(outgoing(text))
      expect(coordinator.submissionPending).toBe(false)
    }

    expect(mockSendMessage.mock.calls.map((call) => call[0])).toEqual(['first', 'second'])
    expect(coordinator.state.currentStatus).toBe(AgentStatus.Running)
    expect(coordinator.state.pendingMessages.map((message) => message.text)).toEqual(['first', 'second'])
  })

  it('a failed send to a working member keeps it working, with its waiting messages and task count, and puts the text back', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-busy', focusedMemberAddress: '/coordinator' })
    setActiveTeam(team)
    const coordinator = team.view.getAgentContext('team-busy-coordinator-run')!
    coordinator.state.backgroundTasksRunning = 1
    await useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('still waiting'))
    mockSendMessage.mockRejectedValueOnce(new Error('refused'))

    await useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('try this'))

    expect(coordinator.state.currentStatus).toBe(AgentStatus.Running)
    expect(coordinator.state.backgroundTasksRunning).toBe(1)
    expect(coordinator.state.pendingMessages.map((message) => message.text)).toEqual(['still waiting'])
    expect(coordinator.requirement).toBe('try this')
    expect(coordinator.submissionPending).toBe(false)
    expect(coordinator.state.conversation.messages.map((message) => message.type)).toEqual(['user', 'ai'])
  })

  it.each([
    ['not_sent', []],
    ['unknown', [expect.objectContaining({ type: 'user', text: 'did it arrive' })]],
  ] as const)('a %s send comes back to the box with its notice; the member keeps its status and gets no error segment (autobyteus-540 D-4, D-5)', async (certainty, shown) => {
    const team = twoMemberTeam({ teamRunId: 'team-lost', focusedMemberAddress: '/worker' })
    setActiveTeam(team)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { MessageNotDeliveredError } = await import('~/services/runSubmission/messageNotDelivered')
    mockSendMessage.mockRejectedValueOnce(new MessageNotDeliveredError(certainty, 'socket closed'))
    const worker = team.view.getAgentContext('team-lost-worker-run')!
    const statusBefore = worker.state.currentStatus

    await useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('did it arrive'))

    expect(worker.requirement).toBe('did it arrive')
    expect(worker.messageNotDelivered).toBe(certainty)
    expect(worker.submissionPending).toBe(false)
    expect(worker.state.currentStatus).toBe(statusBefore)
    // The pending tray (autobyteus-688 C-3): an unknown send stays shown until the next snapshot decides it.
    expect(worker.state.pendingMessages).toEqual(shown)
  })

  it('a Team stream not ready within 10 s: nothing is sent; the draft is back with the not-sent notice (autobyteus-540 D-5)', async () => {
    vi.useFakeTimers()
    try {
      const team = twoMemberTeam({ teamRunId: 'team-unready', focusedMemberAddress: '/worker' })
      setActiveTeam(team)
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      mockIsReady.value = false
      const sending = useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('wait for me'))
      await vi.advanceTimersByTimeAsync(10_100)
      await sending
      const worker = team.view.getAgentContext('team-unready-worker-run')!
      expect(mockSendMessage).not.toHaveBeenCalled()
      expect(worker.requirement).toBe('wait for me')
      expect(worker.messageNotDelivered).toBe('not_sent')
      expect(worker.state.conversation.messages).toEqual([])
    } finally {
      mockIsReady.value = true
      vi.useRealTimers()
    }
  })

  it('launches a flat mixed-runtime draft with exact direct memberAddress inputs and focus', async () => {
    const { configStore } = configureSelectedFlatLaunchDraft()
    configStore.setPendingInput('/review_lead', {
      text: 'Review the exact launch.',
      attachments: [],
    })
    const draft = configStore.selectedDraft!
    const hydrated = flatHydratedTeam()
    mockMutate.mockResolvedValue({
      data: { createAgentTeamRun: { success: true, teamRunId: 'team-flat-live' } },
      errors: [],
    })
    mockHydrateLiveTeamRunContext.mockResolvedValue(teamHydrationCandidate(hydrated))

    const result = await useAgentTeamRunStore().launchDraft(draft)

    expect(mockMutate).toHaveBeenCalledWith(expect.objectContaining({
      variables: {
        input: {
          teamDefinitionId: 'root-definition',
          teamConfigs: [
            expect.objectContaining({
              teamAddress: '/',
              runtimeKind: 'codex_app_server',
              llmModelIdentifier: 'gpt-5.4',
            }),
          ],
          memberConfigs: expect.arrayContaining([
            expect.objectContaining({
              memberAddress: '/program_manager',
              runtimeKind: 'codex_app_server',
              llmModelIdentifier: 'gpt-5.4',
            }),
            expect.objectContaining({
              memberAddress: '/review_lead',
              runtimeKind: 'claude_agent_sdk',
              llmModelIdentifier: 'claude-sonnet',
            }),
            expect.objectContaining({
              memberAddress: '/implementer',
              runtimeKind: 'autobyteus',
              llmModelIdentifier: 'gpt-5.6-luna',
            }),
          ]),
        },
      },
    }))
    expect(result.rootTeamRunId).toBe('team-flat-live')
    expect(result.agentRunId).toBe('review-run')
    expect(result.context.view.getFocusedAgentRunId()).toBe('review-run')
    expect(result.context.view.getAgentContext('review-run')?.requirement).toBe('Review the exact launch.')
    expect(configStore.selectedDraft).toBeNull()
    expect(configStore.hasInFlightLaunch).toBe(false)
    expect(useAgentSelectionStore().subject).toEqual({ kind: 'team_run', rootTeamRunId: 'team-flat-live' })
    expect(teamContextsStoreMock.addTeamContext).toHaveBeenCalledTimes(1)
  })

  it('records a Team run of the Agent Builder with its creation, titled by who it is about (autobyteus-927)', async () => {
    const { configStore } = configureSelectedFlatLaunchDraft()
    const seeded = configStore.selectedDraft!
    configStore.createDraft({ ...seeded.config, agentBuilder: { title: 'Documentation Writer' } }, seeded.focusedMemberAddress)
    configStore.setPendingInput('/review_lead', { text: 'Compose the order.', attachments: [] })
    let notedBeforeItIsListed = false
    mockMutate.mockResolvedValue({ data: { createAgentTeamRun: { success: true, teamRunId: 'team-flat-live' } }, errors: [] })
    mockHydrateLiveTeamRunContext.mockImplementation(async () => {
      notedBeforeItIsListed = useAgentBuilderRunsStore().has('team-flat-live')
      return teamHydrationCandidate(flatHydratedTeam())
    })

    await useAgentTeamRunStore().launchDraft(configStore.selectedDraft!)

    expect(mockMutate.mock.calls[0]![0].variables.input).toMatchObject({ startedInAgentBuilder: true, initialSummary: 'Documentation Writer' })
    expect(notedBeforeItIsListed).toBe(true)
  })

  it('registers the one flat Team root workspace and creates exactly one TeamRun', async () => {
    const { configStore } = configureSelectedFlatLaunchDraft()
    const initialDraftId = configStore.selectedDraft!.draftId
    configStore.applyTeamWorkspaceAuthoringCommand({
      kind: 'set_selection', draftId: initialDraftId, teamAddress: '/',
      selection: { mode: 'new', existingWorkspaceId: 'test-workspace', newWorkspacePath: '/workspace/root-new' },
    })
    const workspaces = useWorkspaceStore()
    const createWorkspace = vi.spyOn(workspaces, 'createWorkspace').mockImplementation(async ({ root_path }) => {
      const workspaceId = 'ws-root-new'
      workspaces.workspaceMetadataById[workspaceId] = {
        workspaceId, workspaceRootPath: root_path, displayName: workspaceId, kind: 'filesystem',
      }
      return workspaceId
    })
    mockMutate.mockResolvedValue({
      data: { createAgentTeamRun: { success: true, teamRunId: 'team-flat-live' } }, errors: [],
    })
    mockHydrateLiveTeamRunContext.mockResolvedValue(teamHydrationCandidate(flatHydratedTeam()))

    await useAgentTeamRunStore().launchDraft(configStore.selectedDraft!)

    expect(createWorkspace).toHaveBeenCalledOnce()
    expect(createWorkspace).toHaveBeenCalledWith({ root_path: '/workspace/root-new' })
    expect(mockMutate).toHaveBeenCalledTimes(1)
    expect(mockMutate).toHaveBeenCalledWith(expect.objectContaining({
      variables: { input: expect.objectContaining({
        teamConfigs: [
          expect.objectContaining({ teamAddress: '/', workspaceRootPath: '/workspace/root-new' }),
        ],
      }) },
    }))
  })

  it('keeps a root workspace registration failure on the flat Team draft and does not create a TeamRun', async () => {
    const { configStore } = configureSelectedFlatLaunchDraft()
    const draftId = configStore.selectedDraft!.draftId
    configStore.applyTeamWorkspaceAuthoringCommand({
      kind: 'set_selection', draftId, teamAddress: '/',
      selection: { mode: 'new', existingWorkspaceId: null, newWorkspacePath: '/workspace/shared-new/' },
    })
    const workspaces = useWorkspaceStore()
    const createWorkspace = vi.spyOn(workspaces, 'createWorkspace').mockRejectedValue(new Error('registration unavailable'))

    await expect(useAgentTeamRunStore().launchDraft(configStore.selectedDraft!))
      .rejects.toThrow('registration unavailable')

    expect(createWorkspace).toHaveBeenCalledOnce()
    expect(createWorkspace).toHaveBeenCalledWith({ root_path: '/workspace/shared-new' })
    expect(mockMutate).not.toHaveBeenCalled()
    expect(configStore.teamWorkspaceAuthoringViewFor('/').operation).toEqual({ status: 'error', error: 'registration unavailable' })
    expect(configStore.teamWorkspaceAuthoringViewFor('/').selection.mode).toBe('new')
  })

  it('repairs a removed flat Agent before launch and performs zero registration or create', async () => {
    const { configStore } = configureSelectedFlatLaunchDraft()
    teamDefinitions.set('root-definition', {
      id: 'root-definition', name: 'Flat Mixed Team', coordinatorMemberName: 'program_manager',
      nodes: [{ memberName: 'program_manager', ref: 'pm-definition' }],
    })
    notifyTeamDefinitionChange()
    await nextTick()
    const createWorkspace = vi.spyOn(useWorkspaceStore(), 'createWorkspace')
    const runStore = useAgentTeamRunStore()
    const launchDraft = vi.spyOn(runStore, 'launchDraft')

    expect(configStore.launchReadiness).toEqual(expect.objectContaining({ canLaunch: true, blockingIssues: [] }))
    expect(configStore.repairNotice).toBeNull()
    await runStore.launchDraft(configStore.selectedDraft!).catch(() => undefined)
    await vi.waitFor(() => expect(configStore.repairNotice?.addresses).toEqual(['/implementer', '/review_lead']))

    expect(createWorkspace).not.toHaveBeenCalled()
    expect(mockMutate).not.toHaveBeenCalled()
    expect(configStore.selectedDraft!.config.agentOverrides).toEqual({})
    expect(launchDraft).toHaveBeenCalledOnce()
  })

  it('rejects a workspace result when topology changes after registration dispatch and never creates a TeamRun', async () => {
    const { configStore } = configureSelectedFlatLaunchDraft()
    configStore.applyTeamWorkspaceAuthoringCommand({
      kind: 'set_selection', draftId: configStore.selectedDraft!.draftId, teamAddress: '/',
      selection: { mode: 'new', existingWorkspaceId: null, newWorkspacePath: '/workspace/root-dispatched' },
    })
    const workspaces = useWorkspaceStore()
    let resolveWorkspace!: (workspaceId: string) => void
    const createWorkspace = vi.spyOn(workspaces, 'createWorkspace').mockReturnValue(new Promise((resolve) => {
      resolveWorkspace = resolve
    }))
    const launch = useAgentTeamRunStore().launchDraft(configStore.selectedDraft!)
    await vi.waitFor(() => expect(createWorkspace).toHaveBeenCalledOnce())
    teamDefinitions.set('root-definition', {
      id: 'root-definition', name: 'Flat Mixed Team', coordinatorMemberName: 'program_manager',
      nodes: [{ memberName: 'program_manager', ref: 'pm-definition' }],
    })
    workspaces.workspaceMetadataById['ws-dispatched'] = {
      workspaceId: 'ws-dispatched', workspaceRootPath: '/workspace/root-dispatched',
      displayName: 'dispatched', kind: 'filesystem',
    }
    resolveWorkspace('ws-dispatched')

    await expect(launch).rejects.toThrow('Team topology changed during workspace preparation')
    expect(mockMutate).not.toHaveBeenCalled()
    expect(configStore.selectedDraft!.config.agentOverrides).toEqual({})
    expect(configStore.repairNotice?.addresses).toEqual(['/implementer', '/review_lead'])
  })

  it('admits one exact draft before allocation and blocks edits, selection changes, and duplicate allocation until success', async () => {
    const { configStore, draft } = configureSelectedFlatLaunchDraft()
    const hydrated = flatHydratedTeam()
    let resolveAllocation!: (value: unknown) => void
    mockMutate.mockReturnValue(new Promise((resolve) => { resolveAllocation = resolve }))
    mockHydrateLiveTeamRunContext.mockResolvedValue(teamHydrationCandidate(hydrated))
    const runStore = useAgentTeamRunStore()

    const launch = runStore.launchDraft(draft)

    expect(configStore.isDraftLaunchInFlight(draft.draftId)).toBe(true)
    expect(runStore.isDraftLaunchPending(draft.draftId)).toBe(true)
    expect(mockMutate).toHaveBeenCalledTimes(1)
    expect(() => configStore.applyConfigEdit({ kind: 'set_root_model', llmModelIdentifier: 'other-model' })).toThrow(/in flight/)
    expect(() => configStore.focusMember('/implementer')).toThrow(/in flight/)
    expect(() => configStore.setPendingInput('/review_lead', { text: 'late', attachments: [] })).toThrow(/in flight/)
    expect(() => configStore.applyTeamWorkspaceAuthoringCommand({
      kind: 'set_selection', draftId: draft.draftId, teamAddress: '/',
      selection: { mode: 'new', existingWorkspaceId: 'test-workspace', newWorkspacePath: '/tmp/late' },
    })).toThrow(/in flight/)
    expect(() => configStore.removeDraft(draft.draftId)).toThrow(/in flight/)
    expect(() => configStore.clearConfig()).toThrow(/in flight/)
    expect(() => useAgentSelectionStore().selectRun('other-run', 'team')).toThrow(/cannot change/)
    await expect(runStore.launchDraft(draft)).rejects.toThrow(/in flight/)
    expect(mockMutate).toHaveBeenCalledTimes(1)

    resolveAllocation({
      data: { createAgentTeamRun: { success: true, teamRunId: 'team-flat-live' } },
      errors: [],
    })
    await expect(launch).resolves.toMatchObject({ rootTeamRunId: 'team-flat-live' })

    expect(configStore.hasInFlightLaunch).toBe(false)
    expect(configStore.selectedDraft).toBeNull()
    expect(useAgentSelectionStore().subject).toEqual({ kind: 'team_run', rootTeamRunId: 'team-flat-live' })
  })

  it('preserves and unlocks the exact selected draft after allocation failure, then permits one later canonical launch', async () => {
    const { configStore, draft } = configureSelectedFlatLaunchDraft()
    const selectionStore = useAgentSelectionStore()
    mockMutate.mockRejectedValueOnce(new Error('allocation unavailable'))

    await expect(useAgentTeamRunStore().launchDraft(draft)).rejects.toThrow('allocation unavailable')

    expect(configStore.selectedDraft).toEqual(draft)
    expect(configStore.isDraftLaunchInFlight(draft.draftId)).toBe(false)
    expect(selectionStore.subject).toEqual({ kind: 'team_draft', draftId: draft.draftId })
    expect(() => configStore.applyConfigEdit({ kind: 'set_root_auto_execute_tools', autoExecuteTools: false })).not.toThrow()
    const retryDraft = configStore.selectedDraft!
    expect(retryDraft).not.toBe(draft)
    expect(retryDraft.config.rootConfig.autoExecuteTools).toBe(false)

    mockMutate.mockResolvedValueOnce({
      data: { createAgentTeamRun: { success: true, teamRunId: 'team-flat-live' } },
      errors: [],
    })
    mockHydrateLiveTeamRunContext.mockResolvedValue(teamHydrationCandidate(flatHydratedTeam()))
    await expect(useAgentTeamRunStore().launchDraft(retryDraft)).resolves.toMatchObject({
      rootTeamRunId: 'team-flat-live',
    })
    expect(mockMutate).toHaveBeenCalledTimes(2)
    expect(configStore.selectedDraft).toBeNull()
    expect(selectionStore.subject).toEqual({ kind: 'team_run', rootTeamRunId: 'team-flat-live' })
  })

  it('first-send launch uses the admitted selected draft and sends once to the exact promoted execution', async () => {
    const { configStore, draft } = configureSelectedFlatLaunchDraft()
    const hydrated = flatHydratedTeam()
    mockMutate.mockResolvedValue({
      data: { createAgentTeamRun: { success: true, teamRunId: 'team-flat-live' } },
      errors: [],
    })
    mockHydrateLiveTeamRunContext.mockResolvedValue(teamHydrationCandidate(hydrated))
    teamContextsStoreMock.addTeamContext.mockImplementation((team: AgentTeamContext) => setActiveTeam(team))

    await useAgentTeamRunStore().sendMessageToFocusedMember(outgoing('FIRST_SEND_EXACT'))

    const target = 'review-run'
    expect(contextFileUploadStoreMock.finalizeDraftAttachments).toHaveBeenCalledWith(expect.objectContaining({
      draftOwner: { kind: 'team_member_draft', teamDraftId: draft.draftId, memberAddress: '/review_lead' },
      finalOwner: { kind: 'team_member_final', teamRunId: 'team-flat-live', agentRunId: target },
    }))
    expect(mockMutate).toHaveBeenCalledTimes(1)
    expect(mockSendMessage).toHaveBeenCalledTimes(1)
    expect(mockSendMessage).toHaveBeenCalledWith(
      'FIRST_SEND_EXACT',
      target,
      [],
      [],
      expect.objectContaining({ dedupeKey: expect.stringContaining('team-flat-live') }),
    )
    expect(hydrated.view.getAgentContext(target)?.state.pendingMessages).toEqual([
      expect.objectContaining({ type: 'user', text: 'FIRST_SEND_EXACT' }),
    ])
    expect(hydrated.view.getAgentContext(target)?.requirement).toBe('')
    expect(configStore.selectedDraft).toBeNull()
    expect(configStore.isDraftLaunchInFlight(draft.draftId)).toBe(false)
    expect(useAgentSelectionStore().subject).toEqual({ kind: 'team_run', rootTeamRunId: 'team-flat-live' })
  })

  it('sends each tool decision for the exact member it names (autobyteus-688 C-6)', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-approval' })
    setActiveTeam(team)
    const store = useAgentTeamRunStore()
    store.connectToTeamStream('team-approval')
    const explicit = { agentRunId: 'team-approval-worker-run' }

    await store.postToolExecutionApproval('inv-approve', true, null, explicit)
    await store.postToolExecutionApproval('inv-exact', false, 'no', explicit)

    expect(mockApproveTool).toHaveBeenCalledWith('inv-approve', explicit, undefined)
    expect(mockDenyTool).toHaveBeenCalledWith('inv-exact', explicit, 'no')
  })

  it('interrupts only an AgentRun in the exact current Team execution, passing its outcome on', async () => {
    const team = twoMemberTeam({ teamRunId: 'team-interrupt' })
    setActiveTeam(team)
    const store = useAgentTeamRunStore()
    store.connectToTeamStream('team-interrupt')
    mockInterruptGeneration.mockResolvedValueOnce({ kind: 'accepted' })
    await expect(store.interruptFocusedMemberGeneration({
      teamRunId: 'team-interrupt',
      agentRunId: 'team-interrupt-worker-run',
    })).resolves.toEqual({ kind: 'accepted' })
    expect(mockInterruptGeneration).toHaveBeenCalledWith(expect.any(String), { agentRunId: 'team-interrupt-worker-run' })
    await expect(store.interruptFocusedMemberGeneration({
      teamRunId: 'team-interrupt',
      agentRunId: 'foreign-run',
    })).resolves.toEqual({ kind: 'not_sent' })
    expect(mockInterruptGeneration).toHaveBeenCalledTimes(1)
  })
})
