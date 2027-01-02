import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { effectScope } from 'vue'
import { useBuilderConversationDeletion } from '~/composables/builder/useBuilderConversationDeletion'
import { useRunTreeStore } from '~/stores/runTreeStore'
import { useRunStatusStore } from '~/stores/runStatusStore'
import { useAgentRunStore } from '~/stores/agentRunStore'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import { useDelegatedLaunchDraftStore } from '~/stores/delegatedLaunchDraftStore'
import { builderConversationStatus } from '~/stores/builderConversationStatus'
import type { RunListEntry } from '~/utils/runListProjection'
import type { RunTreeRowDto } from '@autobyteus/collaboration-stream-contracts'

const io = vi.hoisted(() => ({ addToast: vi.fn() }))
vi.mock('~/composables/useToasts', () => ({ useToasts: () => io }))
vi.mock('~/composables/projects/useTaskWorkerTasks', () => ({ useTaskWorkerTasks: () => ({ taskOf: () => ({ title: 'Chart' }) }) }))
const ref = { kind: 'agent' as const, runId: 'parent' }
const tree = [
  { key: 'agent:parent', parentKey: null, kind: 'agent', statusIds: ['parent'] },
  { key: 'team:t', name: 'Team', parentKey: 'agent:parent', kind: 'team', statusIds: ['t'],
    openTarget: { runKind: 'agent_team', runId: 't', agentRunId: 'lead' } },
  { key: 'agent:lead', parentKey: 'team:t', kind: 'team_member', statusIds: ['lead'] },
] as RunTreeRowDto[]

describe('a conversation with a working team', () => {
  let scope: ReturnType<typeof effectScope>
  beforeEach(() => {
    vi.clearAllMocks()
    scope = effectScope()
    setActivePinia(createPinia())
    useRunTreeStore().streamSnapshot(ref, tree)
    const status = useRunStatusStore()
    status.runAgents['agent_team:t'] = ['lead']
    status.statuses.lead = 'running'
    status.runStates['agent_team:t'] = { status: 'running', answer: 'ok', node: null,
      backgroundTasksRunning: 0, lastTurnFailed: false, lastActivityAt: null }
  })
  afterEach(() => scope.stop())
  it.each([true, false])('stops the parent first, then its direct children; stop accepted: %s', async ok => {
    const trace: string[] = []
    vi.spyOn(useAgentRunStore(), 'terminateRun').mockImplementation(async id => { trace.push(id); return true })
    vi.spyOn(useDelegatedLaunchDraftStore(), 'stop').mockImplementation(async (root, reference) => {
      expect(root).toEqual({ rootKind: 'AGENT', rootRunId: 'parent' })
      expect(reference).toEqual({ teamRunId: 't' })
      trace.push('team')
      return ok
    })
    vi.spyOn(useRunHistoryStore(), 'deleteRun').mockImplementation(async () => { trace.push('delete'); return true })
    const deletion = scope.run(() => useBuilderConversationDeletion({
      isOpen: () => true, leave: async () => { trace.push('leave') },
    }))!
    deletion.ask({ kind: 'agent', runId: 'parent', isActive: true, run: { hasCollaboration: true } } as RunListEntry)
    expect(builderConversationStatus('parent', 'idle', 0).status).toBe('running')
    expect(deletion.part.value).toBe('Chart')
    await deletion.confirm()
    expect(trace).toEqual(ok ? ['parent', 'team', 'leave', 'delete'] : ['parent', 'team'])
    if (!ok) expect(io.addToast).toHaveBeenCalledWith(expect.any(String), 'error')
  })
})
