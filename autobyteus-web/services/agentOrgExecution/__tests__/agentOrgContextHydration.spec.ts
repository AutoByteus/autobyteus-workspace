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
