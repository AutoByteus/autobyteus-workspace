import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import { nodeApplication, nodeRefusedApplication, readApplicationCatalog } from '~/test-support/applicationCatalogFixture'

const GARDEN = 'bundle-app__pkg-garden__garden'
const RADAR = 'bundle-app__pkg-radar__radar'
const { query, listComputers } = vi.hoisted(() => ({ query: vi.fn(), listComputers: vi.fn() }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }), useRoute: () => ({ path: '/', query: {} }) }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }))
vi.mock('~/utils/computersClient', async (importOriginal) => ({ ...(await importOriginal<object>()), computersClient: { list: listComputers } }))
vi.mock('~/composables/runSettings/useRunStart', () => ({ useRunStart: () => ({}) }))

import AgentCard from '~/components/agents/AgentCard.vue'
import AgentDetail from '~/components/agents/AgentDetail.vue'
import AgentEdit from '~/components/agents/AgentEdit.vue'
import AgentTeamCard from '~/components/agentTeams/AgentTeamCard.vue'
import TeamLocalAgentMemberDetails from '~/components/agentTeams/TeamLocalAgentMemberDetails.vue'
import ComputerRow from '~/components/settings/sharedFolders/ComputerRow.vue'
import EngineRestartDialog from '~/components/settings/sharedFolders/EngineRestartDialog.vue'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import { useManagedComputersStore } from '~/stores/managedComputersStore'
import ApplicationOwnedRunNotice from '../ApplicationOwnedRunNotice.vue'

/**
 * autobyteus-1001 (REQ-003, REQ-004, UC-004, UC-006; AC-005, AC-007): a run, a computer and a definition keep the application's
 * name they were made with. Every screen shows such an application by its name in AutoByteus's language, and by the
 * recorded name once it is gone. The run list's folder, the replace question, the Agents page and Key Vault → Others have
 * their cases in their own specs.
 */
const definition = (applicationId: string, name: string) => ({
  id: 'collector', name: 'Collector', description: 'Collects.', instructions: 'Collect.', category: null, avatarUrl: null,
  toolNames: [], skillNames: [], skillScope: 'CONFIGURED', extensionIds: [], inputProcessorNames: [], llmResponseProcessorNames: [],
  toolExecutionResultProcessorNames: [], toolInvocationPreprocessorNames: [], lifecycleProcessorNames: [], defaultLaunchConfig: null,
  ownershipScope: 'APPLICATION_OWNED', ownerTeamId: null, ownerTeamName: null,
  ownerApplicationId: applicationId, ownerApplicationName: name, ownerPackageId: 'pkg-shown',
})
const computer = (applicationId: string, name: string) => ({
  computerId: 'c1', kind: 'plain', state: 'ready', owner: { kind: 'run', runId: 'r1', agentName: 'Collector', conversation: 'Collect', application: { applicationId, name } },
  folders: [], appliedFolders: [], nodeId: null, nodeAddress: null, newRelease: null, progress: null, note: null,
})
const stubs = { Icon: true, AgentDefinitionDetailSections: true, AgentDefinitionForm: true, AgentDeleteConfirmDialog: true, NuxtLink: true, RowMenu: true }
/** The real words: the specs' own `$t` is a stand-in without parameters. */
const global = { stubs, mocks: { $t: (key: string, params?: Record<string, string>) => localizationRuntime.translate(key as never, params) } }
const ownDefinition = (applicationId: string, name: string) => {
  const agentDef = definition(applicationId, name)
  useAgentDefinitionStore().agentDefinitions = [agentDef] as never
  return agentDef as never
}

const PLACES: [place: string, render: (applicationId: string, name: string) => ReturnType<typeof mount> | Promise<ReturnType<typeof mount>>][] = [
  ['the notice on a run it started', (applicationId, name) => mount(ApplicationOwnedRunNotice, { props: { application: { applicationId, name } }, global })],
  ['its computer\'s row', (applicationId, name) => mount(ComputerRow, { props: { computer: computer(applicationId, name) as never }, global })],
  ['the Restart Computer Engine question', async (applicationId, name) => {
    listComputers.mockResolvedValue({ computers: [computer(applicationId, name)], limits: { running: 2, kept: 2 }, firstDownload: { plain: false, autobyteus: false } })
    await useManagedComputersStore().refresh()
    return mount(EngineRestartDialog, { global })
  }],
  ['its agent\'s card', (applicationId, name) => mount(AgentCard, { props: { agentDef: ownDefinition(applicationId, name) }, global })],
  ['its agent\'s page', (applicationId, name) => { ownDefinition(applicationId, name); return mount(AgentDetail, { props: { agentDefinitionId: 'collector' }, global }) }],
  ['its agent\'s edit page', (applicationId, name) => { ownDefinition(applicationId, name); return mount(AgentEdit, { props: { agentDefinitionId: 'collector' }, global }) }],
  ['its team\'s member', (applicationId, name) => mount(TeamLocalAgentMemberDetails, {
    props: { agentDef: ownDefinition(applicationId, name), memberName: 'collector', isCoordinator: false }, global,
  })],
  ['its team\'s card', (applicationId, name) => mount(AgentTeamCard, {
    props: { teamDef: { ...definition(applicationId, name), coordinatorMemberName: 'collector', nodes: [{ memberName: 'collector', ref: 'collector' }] } as never }, global,
  })],
]

describe('an application\'s name kept by another record', () => {
  enableAutoUnmount(afterEach)
  beforeEach(async () => {
    setActivePinia(createPinia())
    query.mockReset().mockResolvedValue({ data: {} })
    await localizationRuntime.setPreference('en')
    await readApplicationCatalog(query, [
      nodeApplication({ id: GARDEN, name: 'Garden Planner', translations: { 'zh-CN': { name: '花园规划' } } }),
    ], [nodeRefusedApplication({ id: RADAR, name: 'Radar Probe', translations: { 'zh-CN': { name: '雷达探针' } } })])
  })
  afterEach(async () => { await localizationRuntime.setPreference('en') })

  it.each(PLACES)('follows AutoByteus\'s language on %s', async (_place, render) => {
    const wrapper = await render(GARDEN, 'Garden Planner')
    await flushPromises()
    expect(wrapper.text()).toContain('Garden Planner')
    await localizationRuntime.setPreference('zh-CN')
    await flushPromises()
    expect(wrapper.text()).toContain('花园规划')
    expect(wrapper.html()).not.toContain('Garden Planner')
    await localizationRuntime.setPreference('en')
    await flushPromises()
    expect(wrapper.text()).toContain('Garden Planner')
  })

  it.each(PLACES)('is a refused application\'s shown name, and the recorded one of a removed application, on %s', async (_place, render) => {
    await localizationRuntime.setPreference('zh-CN')
    const refused = await render(RADAR, 'Radar Probe')
    await flushPromises()
    expect(refused.text()).toContain('雷达探针')
    refused.unmount()
    const removed = await render('bundle-app__gone__gone', 'Old Probe')
    await flushPromises()
    expect(removed.text()).toContain('Old Probe')
  })
})
