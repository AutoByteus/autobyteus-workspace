import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  ensureWorkspaceByRootPath: vi.fn(),
  resolveWorkspaceMetadataByRootPath: vi.fn(),
}))

vi.mock('~/utils/apolloClient', () => ({
  getApolloClient: () => ({ query: mocks.query }),
}))
vi.mock('~/stores/runHistoryStore', () => ({
  useRunHistoryStore: () => ({
    ensureWorkspaceByRootPath: mocks.ensureWorkspaceByRootPath,
    resolveWorkspaceMetadataByRootPath: mocks.resolveWorkspaceMetadataByRootPath,
  }),
}))

import { stageAgentOrgExecutionContext } from '../agentOrgContextHydration'
import { taskBearingView } from './taskBearingOrgFixture'

/**
 * An Org's view built from its read (autobyteus-688 C-6): its own agents, each at its address, with empty views. No
 * member's conversation, Activity or files are read here: the shown member is folded from its own stream.
 */
describe('AgentOrg context build', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('builds the Org\'s own agents, each at its address, and reads no member (autobyteus-461 rule 2; autobyteus-688 C-6)', async () => {
    const context = await stageAgentOrgExecutionContext({ orgRunId: 'org-run', view: taskBearingView(), source: 'stream' })

    // A run the Org delegated is its own run: the Org's view holds none of its agents.
    expect(context.listAgentContextEntries().map((entry) => entry.agentRunId))
      .toEqual(['agent-director', 'agent-worker-configured', 'agent-lead-configured', 'agent-team-worker-configured'])
    expect(context.listAgentContextEntries().every((entry) => entry.context.state.conversation.messages.length === 0)).toBe(true)
    expect(context.changeSequence).toBe(8)
    context.select('/team')
    expect(context.selectedTarget()).toMatchObject({
      kind: 'agent_org_team_member',
      address: '/team/lead',
      context: { state: { runId: 'agent-lead-configured' } },
    })
    expect(mocks.query).not.toHaveBeenCalled()
  })

  it('never creates a workspace while observationally building an active result', async () => {
    const view = structuredClone(taskBearingView())
    const director = view.execution_tree.rootOrg.members[0]
    if (!('agentRunId' in director)) throw new Error('Expected direct fixture Agent')
    director.launchConfiguration.workspaceRootPath = '/existing/workspace'
    mocks.resolveWorkspaceMetadataByRootPath.mockResolvedValue(null)

    const context = await stageAgentOrgExecutionContext({ source: 'inspection', orgRunId: 'org-run', view })

    expect(context.isActive).toBe(true)
    expect(mocks.resolveWorkspaceMetadataByRootPath).toHaveBeenCalledWith('/existing/workspace')
    expect(mocks.ensureWorkspaceByRootPath).not.toHaveBeenCalled()
    expect(context.getAgentContext('agent-director')!.config.workspaceId).toBeNull()
  })

  it('refuses a view of another Org, and a build whose owner released it', async () => {
    await expect(stageAgentOrgExecutionContext({ source: 'inspection', orgRunId: 'other-org', view: taskBearingView() }))
      .rejects.toThrow("AgentOrg snapshot correlation mismatch for 'other-org'.")
    await expect(stageAgentOrgExecutionContext({ source: 'inspection', orgRunId: 'org-run', view: taskBearingView(), isCurrent: () => false }))
      .rejects.toThrow('AgentOrg hydration ownership released.')
  })
})

/**
 * autobyteus-688 F-API-8 (C-6): an Org rebuild (a reconnect, a restore, an edit) keeps a retained agent's context and
 * what its own stream gave it: its conversation, input projection and history cursor and pages. The rebuild adopts only
 * what the Org's view owns: the agent's configuration and its status.
 */
describe('an Org rebuild keeps what an agent\'s own stream gave its view (F-API-8)', () => {
  const viewWith = (edit: (view: any) => void = () => undefined) => {
    const view = JSON.parse(JSON.stringify(taskBearingView()))
    edit(view)
    return view
  }

  it('keeps the earlier turn and the pending send of an agent in a live turn, and takes the Org\'s status and config', async () => {
    const previous = await stageAgentOrgExecutionContext({ source: 'stream', orgRunId: 'org-run', view: viewWith() })
    const shown = previous.getAgentContext('agent-director')!
    const earlierTurn = { type: 'user' as const, text: 'Ask /writer for the summary.', timestamp: new Date(1), messageId: 'm-1', turnId: 't-1' }
    const pendingSend = { type: 'user' as const, text: 'And /analyst too.', timestamp: new Date(2), messageId: 'm-2',
      pendingInput: { runInstanceId: 'i-1', state: 'queued' as const } }
    shown.state.conversation.messages.push(earlierTurn, pendingSend)
    shown.state.historyCursor = 'cursor-1'
    shown.state.earlierPagesLoaded = true

    const rebuilt = await stageAgentOrgExecutionContext({ source: 'stream', orgRunId: 'org-run', view: viewWith((view) => {
      view.agent_statuses.find((status: any) => status.agent_run_id === 'agent-director').status = 'running'
      view.execution_tree.rootOrg.members.find((member: any) => member.address === '/director')
        .launchConfiguration.llmModelIdentifier = 'edited-model'
    }) })
    rebuilt.adoptLocalContexts(previous)

    const adopted = rebuilt.getAgentContext('agent-director')!
    expect(adopted).toBe(shown)
    expect(adopted.state.conversation.messages.map((message) => message.type === 'user' ? message.messageId : null)).toEqual(['m-1', 'm-2'])
    expect(adopted.state.historyCursor).toBe('cursor-1')
    expect(adopted.state.earlierPagesLoaded).toBe(true)
    expect(adopted.state.currentStatus).toBe('running')
    expect(adopted.config.llmModelIdentifier).toBe('edited-model')
  })
})
