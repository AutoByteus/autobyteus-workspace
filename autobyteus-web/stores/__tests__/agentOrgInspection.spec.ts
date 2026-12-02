import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { taskBearingView } from '~/services/agentOrgExecution/__tests__/taskBearingOrgFixture'
const mocks = vi.hoisted(() => ({ query: vi.fn(), instances: [] as any[] }))
// Member artifacts are not under test here: answered empty without reaching the scenario's query mock.
// A shown agent's own stream (autobyteus-688 C-6) is not this spec's subject: the call is recorded.
const memberStreams = vi.hoisted(() => ({ show: vi.fn((_subject: unknown, _context: unknown, options?: { commit?: () => void }) => { options?.commit?.(); return Promise.resolve() }), release: vi.fn() }))
vi.mock('~/services/agentStreaming/memberAgentStreams', () => ({ MemberOpenSupersededError: class extends Error {}, showMemberStream: memberStreams.show, releaseMemberStream: memberStreams.release, shownMemberOf: () => null }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: (options: any) => options.query?.definitions?.[0]?.name?.value === 'GetAgentOrgMemberFileChanges' ? Promise.resolve({ data: { getAgentOrgMemberFileChanges: [] } }) : mocks.query(options) }) }))
vi.mock('~/services/agentOrgExecution/agentOrgStreamingService', () => ({ AgentOrgStreamingService: class {
  connect = vi.fn(); disconnect = vi.fn(); isReady = () => true
  constructor(readonly options: any) { mocks.instances.push(this) }
} }))
vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => ({
  applyAgentOrgActivity: vi.fn(), refreshAgentOrgHistoryItem: vi.fn(), ensureWorkspaceByRootPath: vi.fn(), resolveWorkspaceMetadataByRootPath: vi.fn(),
}) }))
import { useAgentOrgContextsStore } from '../agentOrgContextsStore'
// A member's own read here is its file changes (its history comes on its own stream's snapshot, autobyteus-688 C-6).
const memberFileChanges = () => ({ data: { getAgentOrgMemberFileChanges: [] } })
const inspection = (active = false) => {
  const base = taskBearingView()
  const view = { ...base, is_active: active, agent_statuses: active ? base.agent_statuses : [] }
  return { data: { getAgentOrgRunInspection: { root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: view } } }
}
beforeEach(() => { setActivePinia(createPinia()); mocks.instances.length = 0; mocks.query.mockReset() })
afterEach(() => useAgentOrgContextsStore().releaseContext('org-run'))
describe('same-owner read-only Org inspection', () => {
  it('publishes strict retained contexts and exact selection; the stopped Org\'s open view gets its stream (autobyteus-461 SR-045)', async () => {
    mocks.query.mockImplementation(async ({ variables }) => variables.agentRunId ? memberFileChanges() : inspection())
    const store = useAgentOrgContextsStore()
    store.select('org-run', { kind: 'agent_execution', agentRunId: 'agent-lead-configured' })
    await store.openForInspection('org-run')
    expect(store.errorFor('org-run')).toBeNull()
    expect(store.contextFor('org-run')?.selectedTarget()).toMatchObject({ access: 'read_only', kind: 'agent_org_team_member',
      context: { state: { runId: 'agent-lead-configured' } } })
    expect(mocks.instances).toHaveLength(1)
    expect(mocks.instances[0].connect).toHaveBeenCalledTimes(1)
    expect(store.contextFor('org-run')?.isActive).toBe(false)
  })
  it('retires a pending inspection on disposal, without stale publication', async () => {
    let release!: () => void
    const gate = new Promise<void>((resolve) => { release = resolve })
    mocks.query.mockImplementation(async () => { await gate; return inspection() })
    const store = useAgentOrgContextsStore()
    store.select('org-run', '/director')
    const pending = store.openForInspection('org-run')
    await flushPromises()
    expect(mocks.query).toHaveBeenCalledOnce()
    store.releaseContext('org-run')
    release(); await pending
    expect(store.contextFor('org-run')).toBeNull()
    expect(store.errorFor('org-run')).toBeNull()
    expect(mocks.instances).toHaveLength(0)
  })
  it('coalesces concurrent inspection requests under the one publication owner', async () => {
    let release!: () => void
    const gate = new Promise<void>((resolve) => { release = resolve })
    mocks.query.mockImplementation(async ({ variables }) => {
      if (!variables.agentRunId) { await gate; return inspection() }
      return memberFileChanges()
    })
    const store = useAgentOrgContextsStore()
    const first = store.openForInspection('org-run')
    const second = store.openForInspection('org-run')
    expect(mocks.query).toHaveBeenCalledOnce()
    release(); await Promise.all([first, second])
    expect(store.contextFor('org-run')?.phase).toBe('historical')
    expect(mocks.query.mock.calls.filter(([{ variables }]) => !variables.agentRunId)).toHaveLength(1)
  })
  it('hands active inspection back to the one strict stream owner instead of publishing disk data', async () => {
    mocks.query.mockImplementation(async ({ variables }) => variables.agentRunId ? memberFileChanges() : inspection(true))
    const store = useAgentOrgContextsStore(); await store.openForInspection('org-run')
    expect(mocks.instances).toHaveLength(1)
    expect(mocks.instances[0].connect).toHaveBeenCalledOnce()
    expect(store.contextFor('org-run')?.phase).toBe('reopen_required')
    expect(store.activeTargetFor('org-run')).toBeNull()
    // Nothing is selected, so no member was staged (autobyteus-358): only the view was read.
    expect(mocks.query).toHaveBeenCalledOnce()
  })
  it('reads only the Org\'s view: the selected agent shows from its own stream (autobyteus-688 C-6)', async () => {
    mocks.query.mockImplementation(async () => inspection())
    const store = useAgentOrgContextsStore(); store.select('org-run', '/director')
    await store.openForInspection('org-run')
    expect(mocks.query).toHaveBeenCalledOnce()
    expect(memberStreams.show.mock.calls.map((call) => call.slice(0, 2))).toContainEqual([
      expect.objectContaining({ kind: 'agentOrgMember', orgRunId: 'org-run', memberAddress: '/director', agentRunId: 'agent-director' }),
      store.contextFor('org-run')!.getAgentContext('agent-director')])
  })
})
