import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppBuilderComposerTarget } from '~/composables/builder/appBuilderComposerTarget'
import { buildAgentDraftContextFileOwner } from '~/utils/contextFiles/contextFileOwner'

const io = vi.hoisted(() => ({
  launch: vi.fn(), navigate: vi.fn(), finishSent: vi.fn(), readOpenConversation: vi.fn(), open: vi.fn(), send: vi.fn(),
  subject: { id: 'maps', name: 'Maps', folder: '/north/maps', kind: 'app' },
}))
vi.mock('~/stores/appBuilderStore', () => ({ useAppBuilderStore: () => io, appBuilderLastModel: { write: vi.fn() } }))
vi.mock('~/stores/builtAppsStore', () => ({ useBuiltAppsStore: () => io }))
vi.mock('~/services/chat/chatLaunchService', () => ({ launchAgentChat: io.launch }))
vi.mock('~/services/runOpen/agentRunOpenCoordinator', () => ({ openAgentRun: io.open }))
vi.mock('~/stores/agentRunStore', () => ({ useAgentRunStore: () => ({ sendUserInputAndSubscribe: io.send }) }))
vi.mock('~/services/workspace/workspaceNavigationService', () => ({ buildAgentRunChatRoute: (id: string) => '/chat?id=' + id }))
vi.mock('~/stores/workspace', () => ({ useWorkspaceStore: () => ({}) }))

import { AgentContext } from '~/types/agent/AgentContext'
import { AgentRunState } from '~/types/agent/AgentRunState'
import type { RunDraft } from '~/types/chat/RunDraft'

const draftFor = (target: RunDraft['target'], text: string): RunDraft => {
  const context = new AgentContext({
    agentDefinitionId: 'builder', agentDefinitionName: 'Builder', llmModelIdentifier: 'm', runtimeKind: 'autobyteus',
    workspaceId: null, workspaceMetadata: null, autoExecuteTools: true, isLocked: false,
  }, new AgentRunState('temp-1', { id: 'temp-1', messages: [], createdAt: '', updatedAt: '', agentDefinitionId: 'builder' }))
  context.requirement = text
  context.contextFilePaths = [{ locator: '/tmp/coast.md', type: 'Markdown' }] as typeof context.contextFilePaths
  return { id: 'draft-1', context, target, starting: false } as RunDraft
}

describe('the destination at send time', () => {
  beforeEach(() => vi.clearAllMocks())
  const field = () => {
    const draft = draftFor({ kind: 'agent', agentDefinitionId: 'builder' }, 'Add a coast')
    return { draft, target: createAppBuilderComposerTarget(draft, { navigate: io.navigate }) }
  }
  it('names the app and hides its folder also on the returned draft of a new conversation', async () => {
    io.readOpenConversation.mockResolvedValueOnce(null)
    const { target, draft } = field()
    await target.send()
    expect(io.readOpenConversation).toHaveBeenCalledWith('maps')
    const launch = io.launch.mock.calls[0]![1]
    expect(launch.builderStart).toEqual({ page: 'appBuilder', title: 'Maps' })
    const sent = launch.message(draft.context)
    expect(sent.text).toBe('Maps: Add a coast\n\n[App]\n- Name: Maps\n- Folder: /north/maps')
    expect(sent.draft.requirement).toBe('Maps: Add a coast')
  })
  it('delivers with files before navigation and never submits the other composer', async () => {
    io.readOpenConversation.mockResolvedValueOnce('original')
    const { target, draft } = field()
    await target.send()
    expect(io.open).toHaveBeenCalledWith(expect.objectContaining({ runId: 'original', selectRun: false }))
    expect(io.send).toHaveBeenCalledWith({ draft: null, text: 'Add a coast\n\n[App]\n- Name: Maps\n- Folder: /north/maps',
      attachments: draft.context.contextFilePaths }, 'original', { attachmentDraftOwner: buildAgentDraftContextFileOwner('temp-1') })
    expect(io.finishSent).toHaveBeenCalledWith(draft)
    expect(io.send.mock.invocationCallOrder[0]).toBeLessThan(io.navigate.mock.invocationCallOrder[0]!)
    expect(io.navigate).toHaveBeenCalledWith('/chat?id=original')
  })
  it.each(['read', 'send'])('keeps the draft on a failed %s', async step => {
    if (step === 'read') io.readOpenConversation.mockRejectedValueOnce(new Error('Offline'))
    else {
      io.readOpenConversation.mockResolvedValueOnce('original')
      io.send.mockRejectedValueOnce(new Error('Offline'))
    }
    const { draft, target } = field()
    await expect(target.send()).rejects.toThrow('Offline')
    expect(draft.context.requirement).toBe('Add a coast')
    expect(draft.context.contextFilePaths).toHaveLength(1)
    expect(draft.starting).toBe(false)
    expect(io.finishSent).not.toHaveBeenCalled()
    expect(io.navigate).not.toHaveBeenCalled()
    expect(io.launch).not.toHaveBeenCalled()
  })
})
