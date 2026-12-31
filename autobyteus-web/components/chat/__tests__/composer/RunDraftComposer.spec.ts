import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, reactive } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { AgentContext } from '~/types/agent/AgentContext'
import { AgentRunState } from '~/types/agent/AgentRunState'
import type { RunDraft, RunDraftActions } from '~/types/chat/RunDraft'

vi.mock('~/stores/agentDefinitionStore', () => ({
  useAgentDefinitionStore: () => ({
    agentDefinitions: [{ id: 'writer', name: 'Writer', skillNames: [] }],
    sharedAgentDefinitions: [],
    getAgentDefinitionById: () => ({ id: 'writer', name: 'Writer', skillNames: [] }),
    fetchAllAgentDefinitions: vi.fn(async () => undefined),
  }),
}))
vi.mock('~/stores/agentTeamDefinitionStore', () => ({
  useAgentTeamDefinitionStore: () => ({
    agentTeamDefinitions: [{ id: 'team-1', name: 'Writers', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: 'writer', refScope: 'SHARED' }] }],
    sharedAgentTeamDefinitions: [],
    fetchAllAgentTeamDefinitions: vi.fn(async () => undefined),
  }),
}))
vi.mock('~/stores/skillStore', () => ({ useSkillStore: () => ({ skills: [], fetchAllSkills: vi.fn(async () => undefined) }) }))
vi.mock('~/composables/chat/useExtensionSkillOptions', () => ({ useExtensionSkillOptions: () => ({ value: [] }) }))
vi.mock('~/composables/chat/useChatModelCatalog', () => ({
  useChatModelCatalog: () => ({ modelLabel: (_runtimeKind: string, id: string) => id, schemaFor: () => null }),
}))
vi.mock('~/stores/llmProviderConfig', () => ({ useLLMProviderConfigStore: () => ({ modelConfigSchemaByIdentifier: () => null }) }))
vi.mock('~/stores/runtimeAvailabilityStore', () => ({ useRuntimeAvailabilityStore: () => ({ hasFetched: true, isRuntimeEnabled: () => true }) }))
vi.mock('~/stores/workspace', () => ({
  useWorkspaceStore: () => ({ workspacesFetched: true, workspaces: {}, fetchAllWorkspaces: vi.fn(async () => undefined) }),
}))
vi.mock('~/stores/projectStore', () => ({
  useProjectStore: () => ({
    projects: [],
    getProjectById: (id: string) => (id === 'P' ? { workspaces: [{ workspaceRootPath: '/work/p' }] } : null),
    fetchProjects: vi.fn(async () => undefined),
  }),
}))

import RunDraftComposer from '../../RunDraftComposer.vue'

const stub = (name: string, props: string[], template = '<div />') => defineComponent({ name, props, template })
const stubs = {
  ChatComposer: stub('ChatComposer', ['sendBlockedReason', 'starting'], '<div><slot name="footer-left" /><slot name="footer-right" /></div>'),
  ChatWorkspaceMenu: stub('ChatWorkspaceMenu', ['projectId']),
  ChatApprovalToggle: stub('ChatApprovalToggle', ['modelValue']),
  ChatModelMenu: stub('ChatModelMenu', ['llmModelIdentifier']),
  ChatThinkingControl: stub('ChatThinkingControl', ['llmConfig']),
  RunMembersLine: stub('RunMembersLine', ['subjectName', 'nodes']),
}

const buildDraft = (overrides: Partial<RunDraft> = {}): RunDraft => {
  const context = new AgentContext({
    agentDefinitionId: 'writer', agentDefinitionName: 'Writer', llmModelIdentifier: 'gpt-5.5', runtimeKind: 'autobyteus',
    workspaceId: null, workspaceMetadata: null, autoExecuteTools: true, isLocked: false, llmConfig: null,
  }, new AgentRunState('temp-chat-1', { id: 'temp-chat-1', messages: [], createdAt: '', updatedAt: '', agentDefinitionId: 'writer' }))
  return reactive({
    id: 'chat-draft-1', context, target: { kind: 'agent', agentDefinitionId: 'writer' },
    workspace: { kind: 'existing', workspaceId: 'temp_ws_default' }, projectChoice: { projectId: null, folderPicked: false },
    autoExecuteTools: true, teamAgentOverrides: {}, pinnedMemberAddresses: [], memberLaunchNotes: {}, starting: false, sentText: null,
    ...overrides,
  }) as RunDraft
}

const buildActions = (): RunDraftActions => ({
  setWorkspace: vi.fn(), setProject: vi.fn(), setAutoExecuteTools: vi.fn(), setModel: vi.fn(), setModelConfig: vi.fn(),
  changeTeamMember: vi.fn(), resetTeamMember: vi.fn(), resetTeamMembers: vi.fn(),
})

const mountComposer = async (draft: RunDraft, actions: RunDraftActions = buildActions()) => {
  const wrapper = mount(RunDraftComposer, {
    props: {
      draft, actions, name: 'Writer', placeholder: 'Write', mentionSource: null,
      target: { key: 'k', context: draft.context, draftOwner: null, access: 'draft', send: async () => undefined } as any,
    },
    // The setup's translator drops parameters; this one keeps the name the starting line is given.
    global: { stubs, mocks: { $t: (key: string, params?: { name?: string }) => `${key} ${params?.name ?? ''}` } },
  })
  await flushPromises()
  return wrapper
}

describe('RunDraftComposer', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('gives each choice in the footer to the holder’s actions', async () => {
    const actions = buildActions()
    const wrapper = await mountComposer(buildDraft(), actions)
    const control = (name: string) => wrapper.findComponent({ name })

    control('ChatWorkspaceMenu').vm.$emit('select', { kind: 'folder', rootPath: '/x' })
    control('ChatWorkspaceMenu').vm.$emit('select-project', 'P')
    control('ChatApprovalToggle').vm.$emit('update:modelValue', false)
    control('ChatModelMenu').vm.$emit('select', { runtimeKind: 'codex_app_server', llmModelIdentifier: 'm' })
    control('ChatThinkingControl').vm.$emit('update', { reasoning_effort: 'low' })

    expect(actions.setWorkspace).toHaveBeenCalledWith({ kind: 'folder', rootPath: '/x' })
    // A chosen Project brings its first linked folder.
    expect(actions.setProject).toHaveBeenCalledWith('P', '/work/p')
    expect(actions.setAutoExecuteTools).toHaveBeenCalledWith(false)
    expect(actions.setModel).toHaveBeenCalledWith({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'm' })
    expect(actions.setModelConfig).toHaveBeenCalledWith({ reasoning_effort: 'low' })
  })

  it('shows a Team draft’s members and gives their changes to the holder’s actions', async () => {
    const actions = buildActions()
    const wrapper = await mountComposer(buildDraft({ target: { kind: 'team', teamDefinitionId: 'team-1' } }), actions)
    const members = wrapper.findComponent({ name: 'RunMembersLine' })
    expect(members.props('subjectName')).toBe('Writers')
    expect((members.props('nodes') as Array<{ key: string }>).map((node) => node.key)).toEqual(['/lead'])

    members.vm.$emit('change', '/lead', { field: 'approval', value: false })
    members.vm.$emit('change', '/lead', { field: 'workspace' })
    members.vm.$emit('reset', '/lead', { field: 'thinking' })
    members.vm.$emit('reset-all')
    members.vm.$emit('layout', { open: true, width: 320, resizing: false })

    expect(actions.changeTeamMember).toHaveBeenCalledTimes(1)
    expect(actions.changeTeamMember).toHaveBeenCalledWith('/lead', { field: 'approval', value: false })
    expect(actions.resetTeamMember).toHaveBeenCalledWith('/lead', { field: 'thinking' })
    expect(actions.resetTeamMembers).toHaveBeenCalled()
    expect(wrapper.emitted('layout')).toEqual([[{ open: true, width: 320, resizing: false }]])
  })

  it('says why sending is blocked only once there is something to send, and shows the starting line while it is sent', async () => {
    const draft = buildDraft({ target: { kind: 'team', teamDefinitionId: 'team-1' } })
    draft.context.config.llmModelIdentifier = ''
    const wrapper = await mountComposer(draft)
    const composer = () => wrapper.findComponent({ name: 'ChatComposer' })
    expect(composer().props('sendBlockedReason')).toBeNull()

    draft.context.requirement = 'hello'
    await flushPromises()
    expect(composer().props('sendBlockedReason')).toBeTruthy()
    expect(wrapper.find('[data-test="chat-new-hint"]').exists()).toBe(false)

    draft.starting = true
    await flushPromises()
    expect(wrapper.find('[data-test="chat-new-hint"]').text()).toBe('chat.new.starting Writer')
    expect(wrapper.findComponent({ name: 'RunMembersLine' }).exists()).toBe(false)
  })
})
