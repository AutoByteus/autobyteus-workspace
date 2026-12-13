import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ExistingRunConfigEditor from '../ExistingRunConfigEditor.vue'
import { useApplicationRunOwnersStore } from '~/stores/applicationRunOwnersStore'

// A stopped agent run reopened from history carries a history-derived workspace id. The saved-run
// settings show the known workspace with the same root (its name, locked), not an unknown id.
const mocks = vi.hoisted(() => ({ hydratedWorkspaceId: '' as string | null }))
vi.mock('pinia', async (original) => {
  const { toRefs } = await import('vue')
  return { ...await original<typeof import('pinia')>(), storeToRefs: (store: object) => toRefs(store as any) }
})
vi.mock('~/stores/agentSelectionStore', () => ({ useAgentSelectionStore: () => ({ subject: { kind: 'agent_run', runId: 'run-1' } }) }))
vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => ({ workspaceGroups: [], resumeConfigByRunId: {}, teamResumeConfigByTeamRunId: {} }) }))
vi.mock('~/stores/agentDefinitionStore', () => ({ useAgentDefinitionStore: () => ({ getAgentDefinitionById: () => ({ name: 'Daily Assistant' }) }) }))
vi.mock('~/stores/agentContextsStore', () => ({
  useAgentContextsStore: () => ({ getConfigForRun: () => ({ agentDefinitionName: 'Daily Assistant', workspaceId: mocks.hydratedWorkspaceId, workspaceMetadata: null }) }),
}))
vi.mock('~/stores/workspace', () => ({
  useWorkspaceStore: () => ({
    workspaces: { temp_ws_default: { workspaceId: 'temp_ws_default' } },
    findWorkspaceInfoByRootPath: (rootPath: string) => (rootPath === '/data/temp_workspace' ? { workspaceId: 'temp_ws_default' } : null),
  }),
}))
vi.mock('~/stores/llmProviderConfig', () => ({ useLLMProviderConfigStore: () => ({ modelConfigSchemaByIdentifier: () => null }) }))
vi.mock('~/composables/runSettings/useRunStopAction', async () => {
  const { ref } = await import('vue')
  return { useRunStopAction: () => ({ pending: ref(false), error: ref(null), label: ref('Terminate run'), stop: vi.fn() }) }
})
vi.mock('~/stores/existingRunConfigStore', async () => {
  const { reactive: r } = await import('vue')
  const store = r({
    draft: {
      kind: 'agent', runId: 'run-1', isActive: false, editability: { editable: true, reason: null },
      metadata: { agentDefinitionId: 'autobyteus-daily-assistant', runtimeKind: 'codex_app_server', autoExecuteTools: true, llmModelIdentifier: 'gpt-5.5', workspaceRootPath: '/data/temp_workspace' },
      draftSelection: { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5', llmConfig: null },
    },
    loadingCanonical: false, saving: false, reconciling: false, switchedUnderEdit: {}, reconciliationRequired: false,
    feedback: null, fieldErrors: [], modelOptionsByAddress: {}, dirty: false, canSave: false,
    loadAgentCanonical: () => undefined, clear: () => undefined, applyCachedAgentLifecycle: () => undefined,
  })
  return { useExistingRunConfigStore: () => store }
})

const mountEditor = () => mount(ExistingRunConfigEditor, {
  global: {
    stubs: { ExistingRunSettings: { name: 'ExistingRunSettings', props: { root: Object, kind: String, name: String, canEdit: Boolean, state: String }, template: '<div />' } },
    mocks: { $t: (key: string) => key },
  },
})

describe('ExistingRunConfigEditor workspace display', () => {
  beforeEach(() => { mocks.hydratedWorkspaceId = null })

  it('resolves a history-derived workspace id to the known workspace with the same root', () => {
    mocks.hydratedWorkspaceId = 'agent_ws_from_history'
    const view = mountEditor().getComponent({ name: 'ExistingRunSettings' })
    expect(view.props('root')).toMatchObject({ workspace: { kind: 'existing', workspaceId: 'temp_ws_default' }, runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5' })
    expect(view.props('kind')).toBe('agent')
    expect(view.props('name')).toBe('Daily Assistant')
    expect(view.props('canEdit')).toBe(true)
    expect(view.props('state')).toBe('editable')
  })

  it('keeps a workspace id the store already knows', () => {
    mocks.hydratedWorkspaceId = 'temp_ws_default'
    const view = mountEditor().getComponent({ name: 'ExistingRunSettings' })
    expect(view.props('root')).toMatchObject({ workspace: { kind: 'existing', workspaceId: 'temp_ws_default' } })
  })

  // autobyteus-732 (G): the application sets the settings of the runs it starts.
  it('shows the settings of a run an installed application started read-only', () => {
    mocks.hydratedWorkspaceId = 'temp_ws_default'
    useApplicationRunOwnersStore().record('run-1', { applicationId: 'app-1', name: 'Lead Radar' })
    const view = mountEditor().getComponent({ name: 'ExistingRunSettings' })
    expect(view.props('canEdit')).toBe(false)
    expect(view.props('state')).toBe('read_only')
    useApplicationRunOwnersStore().record('run-1', null)
  })
})
