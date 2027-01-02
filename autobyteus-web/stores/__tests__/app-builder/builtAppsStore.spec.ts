import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useBuiltAppsStore } from '~/stores/builtAppsStore'
import { useProjectTaskStore } from '~/stores/projectTaskStore'
import { useProjectStore } from '~/stores/projectStore'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import { useRunStatusStore } from '~/stores/runStatusStore'
import { historyAgentRun, historyGroup } from '~/test-support/agentBuilderHistoryFixtures'
import { nodeApplication, nodeRefusedApplication, readApplicationCatalog } from '~/test-support/applicationCatalogFixture'
import type { Project, ProjectTask } from '~/types/project'

const io = vi.hoisted(() => ({ query: vi.fn(), retain: vi.fn(), release: vi.fn() }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io }))
vi.mock('~/services/projects/projectChangeFeed', () => ({ getProjectChangeFeed: () => ({ retain: io.retain }) }))
vi.mock('~/stores/agentDefinitionStore', () => ({ useAgentDefinitionStore: () => ({
  sharedAgentDefinitions: [{ name: 'App Builder', category: 'app-builder', id: 'writer' }],
}) }))
vi.mock('~/stores/agentTeamDefinitionStore', () => ({ useAgentTeamDefinitionStore: () => ({ sharedAgentTeamDefinitions: [] }) }))

const project = { projectId: 'p', workspaces: [{ workspaceRootPath: '/maps' }] } as Project
const part = { status: 'TODO', title: 'Chart', taskKey: 'p-11', root: {
  status: 'offline', delegatingRun: { kind: 'agent', runId: 'chat' },
} } as ProjectTask
const app = nodeApplication({ name: 'Maps', id: 'm', projectFolder: '/maps' })
beforeEach(async () => {
  vi.clearAllMocks()
  setActivePinia(createPinia())
  io.retain.mockReturnValue(io.release)
  useProjectStore().hasFetched = true
  const history = useRunHistoryStore()
  history.workspaceGroups = [historyGroup([historyAgentRun('chat')], [])]
  history.workspaceRequestGeneration = 1
  await readApplicationCatalog(io.query, [app, nodeApplication({ id: 'sub', name: 'Sub', projectFolder: '/maps/sub' })],
    [nodeRefusedApplication({ id: 'a', name: 'Atlas', projectFolder: '/maps' })])
})
describe('the page, independently of its Apps tab', () => {
  it('retains the feed once, reads newly matched projects and holds the open conversation', async () => {
    const store = useBuiltAppsStore()
    const release = vi.fn()
    const hold = vi.spyOn(useRunStatusStore(), 'hold').mockReturnValue(release)
    const fetch = vi.spyOn(useProjectTaskStore(), 'fetchTasks').mockResolvedValue([])
    const first = store.retain(), second = store.retain()
    expect(io.retain).toHaveBeenCalledTimes(1)
    expect(store.apps).toHaveLength(0)
    useProjectStore().projects = [project]
    await nextTick()
    expect(fetch).toHaveBeenCalledOnce()
    expect(store.apps.map(a => [a.name, a.state, a.refused])).toEqual([['Atlas', null, true], ['Maps', null, false]])
    io.query.mockResolvedValueOnce({ data: { projectTasks: [part] } })
    expect(await store.readOpenConversation('m')).toBe('chat')
    expect(hold).toHaveBeenCalledWith([{ kind: 'agent', runId: 'chat' }])
    first()
    expect(io.release).not.toHaveBeenCalled()
    second()
    expect(io.release).toHaveBeenCalledOnce()
    expect(release).toHaveBeenCalledOnce()
  })

  it('does not open a second chat when a read was overtaken, is pending or failed', async () => {
    useProjectStore().projects = [project]
    const store = useBuiltAppsStore()
    io.query.mockResolvedValueOnce({ data: { projectTasks: [part] } })
    expect(await store.readOpenConversation('m')).toBe('chat')
    vi.spyOn(useProjectTaskStore(), 'refreshTasks').mockResolvedValue([])
    expect(await store.readOpenConversation('m')).toBe('chat')
    const history = useRunHistoryStore()
    history.workspaceReadPending = true
    await expect(store.readOpenConversation('m')).rejects.toThrow()
    history.workspaceReadPending = false
    history.historyFamilyErrors.workspace = 'Offline'
    await expect(store.readOpenConversation('m')).rejects.toThrow('Offline')
    history.historyFamilyErrors.workspace = null
    history.workspaceGroups = []
    expect(await store.readOpenConversation('m')).toBeNull()
  })
})
