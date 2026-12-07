import { computed, defineComponent } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ApplicationTeamLaunchProfileEditor from '../ApplicationTeamLaunchProfileEditor.vue'
import ApplicationExecutionResourceSlotEditor from '../ApplicationExecutionResourceSlotEditor.vue'
import { slotViewFixture } from '~/test-support/applicationSetupFixtures'
import { buildResourceRefKey } from '~/utils/application/applicationLaunchProfile'
import type {
  ApplicationExecutionResourceSlotDeclaration,
  ApplicationResolvedLaunchBaselineLeaf,
} from '@autobyteus/application-sdk-contracts'

const { loadRuntimeProviderGroupsForSelectionMock, loadRuntimeCurrentModelDescriptorsMock } = vi.hoisted(() => ({
  loadRuntimeProviderGroupsForSelectionMock: vi.fn(async (runtimeKind: string) => ([
    {
      provider: { name: runtimeKind },
      models: [{
        modelIdentifier: runtimeKind === 'claude_agent_sdk'
          ? 'claude-sonnet'
          : 'gpt-5.6-luna',
      }],
    },
  ])),
  loadRuntimeCurrentModelDescriptorsMock: vi.fn(async () => ({})),
}))
vi.mock('~/composables/useRuntimeCurrentModelDescriptor', () => ({
  loadRuntimeCurrentModelDescriptors: loadRuntimeCurrentModelDescriptorsMock,
  formatRuntimeCurrentModelDisplay: (_runtime: string, model: { name: string }) => model.name,
}))

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'applications.components.applications.ApplicationLaunchSetupPanel.runtimeLabel': 'Default runtime',
        'applications.components.applications.ApplicationLaunchSetupPanel.useApplicationDefaultRuntime': 'Use application default runtime',
        'applications.components.applications.ApplicationLaunchSetupPanel.mixedInheritedRuntime': 'Mixed inherited runtimes',
        'applications.components.applications.ApplicationLaunchSetupPanel.runtimeHelp': 'Runtime help',
        'applications.components.applications.ApplicationLaunchSetupPanel.modelLabel': 'Default model',
        'applications.components.applications.ApplicationLaunchSetupPanel.modelPlaceholder': 'Select model',
        'applications.components.applications.ApplicationLaunchSetupPanel.modelHelp': 'Model help',
        'applications.components.applications.ApplicationLaunchSetupPanel.workspaceRootPathLabel': 'Workspace root',
        'applications.components.applications.ApplicationLaunchSetupPanel.workspaceRootPathHelp': 'Workspace help',
        'applications.components.applications.ApplicationTeamLaunchProfileEditor.loadingMembers': 'Loading current team members for this resource…',
        'applications.components.applications.ApplicationTeamLaunchProfileEditor.memberOverridesHeading': 'Team member overrides',
        'applications.components.applications.ApplicationTeamLaunchProfileEditor.memberOverridesHelp': 'Override help',
        'applications.components.applications.ApplicationTeamLaunchProfileEditor.staleOverrideLocked': 'Saved topology is stale.',
        'applications.components.applications.ApplicationTeamLaunchProfileEditor.replaceStaleTopology': 'Replace with current topology',
      }
      return translations[key] ?? key
    },
  }),
}))

vi.mock('~/components/agentTeams/SearchableGroupedSelect.vue', () => ({
  default: defineComponent({
    name: 'SearchableGroupedSelect',
    props: ['modelValue', 'options', 'selectedDisplay', 'disabled', 'placeholder', 'searchPlaceholder'],
    emits: ['update:modelValue'],
    template: '<div data-testid="model-select-stub"></div>',
  }),
}))

vi.mock('~/components/applications/setup/ApplicationWorkspaceRootSelector.vue', () => ({
  default: defineComponent({
    name: 'ApplicationWorkspaceRootSelector',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div class="workspace-root-selector-stub"></div>',
  }),
}))

vi.mock('~/components/applications/setup/ApplicationTeamMemberOverrideItem.vue', () => ({
  default: defineComponent({
    name: 'ApplicationTeamMemberOverrideItem',
    props: [
      'member',
      'globalRuntimeKind',
      'globalLlmModelIdentifier',
      'inheritedRuntimeKind',
      'inheritedLlmModelIdentifier',
      'allowRuntimeOverride',
      'allowModelOverride',
      'disabled',
    ],
    emits: ['update:member'],
    template: '<div class="team-member-override-item-stub"></div>',
  }),
}))

vi.mock('~/composables/useRuntimeScopedModelSelection', () => ({
  loadRuntimeProviderGroupsForSelection: loadRuntimeProviderGroupsForSelectionMock,
  useRuntimeScopedModelSelection: ({
    runtimeKind,
    inheritedRuntimeKind,
  }: {
    runtimeKind: { value: string | null | undefined }
    inheritedRuntimeKind: { value: string | null | undefined }
  }) => ({
    availableProviderGroups: computed(() => (
      runtimeKind.value || inheritedRuntimeKind.value
        ? [{ provider: { name: 'provider' }, models: [{ modelIdentifier: 'model' }] }]
        : []
    )),
    groupedModelOptions: computed(() => []),
    normalizedStoredRuntimeKind: computed(() => runtimeKind.value || ''),
    runtimeOptions: computed(() => ([
      { value: 'autobyteus', label: 'AutoByteus', enabled: true },
      { value: 'codex_app_server', label: 'Codex app server', enabled: true },
      { value: 'claude_agent_sdk', label: 'Claude Agent SDK', enabled: true },
    ])),
  }),
}))

const slot: ApplicationExecutionResourceSlotDeclaration = {
  slotKey: 'draftingTeam',
  name: 'Drafting Team',
  allowedExecutionResourceKinds: ['AGENT_TEAM'],
  supportedLaunchConfig: {
    AGENT_TEAM: {
      runtimeKind: true,
      llmModelIdentifier: true,
      llmConfig: true,
      workspaceRootPath: true,
      memberOverrides: {
        runtimeKind: true,
        llmModelIdentifier: true,
        llmConfig: true,
      },
    },
  },
}

const inheritedProfiles: ApplicationResolvedLaunchBaselineLeaf[] = [
  {
    memberAddress: '/researcher',
    displayName: 'researcher',
    agentDefinitionId: 'bundle-agent__researcher',
    runtimeKind: 'codex_app_server',
    llmModelIdentifier: 'gpt-5.6-luna',
    llmConfig: null,
    provenance: {
      runtimeKind: { kind: 'SELECTED_RESOURCE_AGENT_DEFAULT', agentDefinitionId: 'bundle-agent__researcher' },
      llmModelIdentifier: { kind: 'SELECTED_RESOURCE_AGENT_DEFAULT', agentDefinitionId: 'bundle-agent__researcher' },
      llmConfig: null,
    },
  },
  {
    memberAddress: '/writer',
    displayName: 'writer',
    agentDefinitionId: 'bundle-agent__writer-new',
    runtimeKind: 'claude_agent_sdk',
    llmModelIdentifier: 'claude-sonnet',
    llmConfig: null,
    provenance: {
      runtimeKind: { kind: 'SELECTED_RESOURCE_AGENT_DEFAULT', agentDefinitionId: 'bundle-agent__writer-new' },
      llmModelIdentifier: { kind: 'SELECTED_RESOURCE_AGENT_DEFAULT', agentDefinitionId: 'bundle-agent__writer-new' },
      llmConfig: null,
    },
  },
]

describe('ApplicationTeamLaunchProfileEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('keeps a blank team-wide runtime as per-member inheritance for a mixed-runtime team', async () => {
    const wrapper = mount(ApplicationTeamLaunchProfileEditor, {
      props: {
        slot,
        inheritedProfiles,
        draft: {
          kind: 'AGENT_TEAM',
          defaults: {
            runtimeKind: '',
            llmModelIdentifier: '',
            workspaceRootPath: '',
          },
          memberProfiles: inheritedProfiles.map((profile) => ({
            memberAddress: profile.memberAddress ?? '/',
            displayName: profile.displayName,
            agentDefinitionId: profile.agentDefinitionId,
            runtimeKind: '',
            llmModelIdentifier: '',
          })),
        },
      },
    })
    await flushPromises()

    const runtimeSelect = wrapper.get('select')
    expect(runtimeSelect.element.value).toBe('')
    expect(runtimeSelect.text()).toContain('Mixed inherited runtime')
    expect(wrapper.getComponent({ name: 'SearchableGroupedSelect' }).props()).toMatchObject({
      disabled: true,
      placeholder: 'Mixed inherited runtime',
    })
    const memberEditors = wrapper.findAllComponents({ name: 'ApplicationTeamMemberOverrideItem' })
    expect(memberEditors.map((editor) => ({
      inheritedRuntimeKind: editor.props('inheritedRuntimeKind'),
      inheritedLlmModelIdentifier: editor.props('inheritedLlmModelIdentifier'),
    }))).toEqual([
      {
        inheritedRuntimeKind: 'codex_app_server',
        inheritedLlmModelIdentifier: 'gpt-5.6-luna',
      },
      {
        inheritedRuntimeKind: 'claude_agent_sdk',
        inheritedLlmModelIdentifier: 'claude-sonnet',
      },
    ])
    expect(loadRuntimeProviderGroupsForSelectionMock).toHaveBeenCalledWith('codex_app_server')
    expect(loadRuntimeProviderGroupsForSelectionMock).toHaveBeenCalledWith('claude_agent_sdk')
    expect(wrapper.emitted('readiness-change')?.at(-1)?.[0]).toEqual({
      isReady: true,
      blockingReason: null,
      hasEffectiveResource: true,
    })
  })

  it('keeps exact inherited Claude default ready without re-offering it in the picker', async () => {
    const current = { modelIdentifier: 'default', name: 'Opus current', canonicalName: 'claude-opus',
      providerName: 'Anthropic', providerType: 'CLAUDE_AGENT_SDK', description: null, configSchema: null }
    loadRuntimeCurrentModelDescriptorsMock.mockResolvedValue({ default: current })
    const profiles = [{ ...inheritedProfiles[1], llmModelIdentifier: 'default' }]
    const wrapper = mount(ApplicationTeamLaunchProfileEditor, {
      props: { slot, inheritedProfiles: profiles, draft: { kind: 'AGENT_TEAM',
        defaults: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'default', workspaceRootPath: '' },
        memberProfiles: [{ memberAddress: '/writer', displayName: 'writer',
          agentDefinitionId: 'bundle-agent__writer-new', runtimeKind: '', llmModelIdentifier: '' }],
      } },
    })
    await flushPromises()

    expect(loadRuntimeCurrentModelDescriptorsMock).toHaveBeenCalledWith('claude_agent_sdk', ['default'])
    expect(wrapper.getComponent({ name: 'SearchableGroupedSelect' }).props('selectedDisplay')).toBe('Opus current')
    expect(wrapper.getComponent({ name: 'SearchableGroupedSelect' }).props('options')).toEqual([])
    expect(wrapper.emitted('readiness-change')?.at(-1)?.[0]).toEqual({
      isReady: true, blockingReason: null, hasEffectiveResource: true,
    })
  })

  it('resolves a saved team default even when its inherited baseline is a different model', async () => {
    loadRuntimeCurrentModelDescriptorsMock.mockResolvedValue({ default: { modelIdentifier: 'default',
      name: 'Saved Opus', canonicalName: 'claude-opus', providerName: 'Anthropic',
      providerType: 'CLAUDE_AGENT_SDK', description: null, configSchema: null } })
    const saved = { kind: 'AGENT_TEAM' as const,
      defaults: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'default', workspaceRootPath: '' },
      memberProfiles: [{ memberAddress: '/writer', displayName: 'writer',
        agentDefinitionId: 'bundle-agent__writer-new', runtimeKind: '', llmModelIdentifier: '' }] }
    const wrapper = mount(ApplicationTeamLaunchProfileEditor, {
      props: { slot, inheritedProfiles: [inheritedProfiles[1]], draft: saved, serverOriginDraft: saved },
    })
    await flushPromises()

    expect(loadRuntimeCurrentModelDescriptorsMock).toHaveBeenCalledWith('claude_agent_sdk', ['default'])
    expect(wrapper.getComponent({ name: 'SearchableGroupedSelect' }).props('selectedDisplay')).toBe('Saved Opus')
    expect(wrapper.emitted('readiness-change')?.at(-1)?.[0]).toMatchObject({ isReady: true })
  })

  it('preserves stale topology until explicit replacement, then carries only exact member identity matches', async () => {
    const wrapper = mount(ApplicationTeamLaunchProfileEditor, {
      props: {
        slot,
        inheritedProfiles,
        preserveInvalidSavedOverride: true,
        draft: {
          kind: 'AGENT_TEAM',
          defaults: {
            runtimeKind: '',
            llmModelIdentifier: '',
            workspaceRootPath: '/tmp/workspace',
          },
          memberProfiles: [
            {
              memberAddress: '/researcher',
              displayName: 'researcher',
              agentDefinitionId: 'bundle-agent__researcher',
              runtimeKind: 'codex_app_server',
              llmModelIdentifier: 'gpt-5.6-luna',
            },
            {
              memberAddress: '/writer',
              displayName: 'writer',
              agentDefinitionId: 'bundle-agent__writer-old',
              runtimeKind: 'autobyteus',
              llmModelIdentifier: 'old-writer-model',
            },
          ],
        },
      },
    })
    await flushPromises()

    expect(wrapper.find('[data-testid="application-stale-team-override-lock"]').exists()).toBe(true)
    expect(wrapper.emitted('update:draft')).toBeUndefined()
    expect(wrapper.emitted('readiness-change')?.at(-1)?.[0]).toEqual({
      isReady: false,
      blockingReason: 'Saved topology is stale.',
      hasEffectiveResource: true,
    })

    await wrapper.get('[data-testid="application-replace-stale-team-topology"]').trigger('click')

    expect(wrapper.emitted('update:draft')?.at(-1)?.[0]).toEqual({
      kind: 'AGENT_TEAM',
      defaults: {
        runtimeKind: '',
        llmModelIdentifier: '',
        workspaceRootPath: '/tmp/workspace',
      },
      memberProfiles: [
        {
          memberAddress: '/researcher',
          displayName: 'researcher',
          agentDefinitionId: 'bundle-agent__researcher',
          runtimeKind: 'codex_app_server',
          llmModelIdentifier: 'gpt-5.6-luna',
        },
        {
          memberAddress: '/writer',
          displayName: 'writer',
          agentDefinitionId: 'bundle-agent__writer-new',
          runtimeKind: '',
          llmModelIdentifier: '',
        },
      ],
    })
  })

  describe('a team that cannot be resolved (autobyteus-55 REQ-022, AC-028, code review CR-003)', () => {
    const LOADING = '[data-testid="application-team-members-loading"]'
    const MEMBER_MODELS = '[data-testid="application-member-models"]'
    const emptyTeamDraft = () => ({
      kind: 'AGENT_TEAM' as const,
      defaults: { runtimeKind: '', llmModelIdentifier: '', workspaceRootPath: '' },
      memberProfiles: [],
    })
    const draftWithMembers = () => ({
      ...emptyTeamDraft(),
      memberProfiles: inheritedProfiles.map((profile) => ({
        memberAddress: profile.memberAddress ?? '/', displayName: profile.displayName, agentDefinitionId: profile.agentDefinitionId, runtimeKind: '', llmModelIdentifier: '',
      })),
    })
    const goneRef = { source: 'shared', kind: 'AGENT_TEAM', definitionId: 'deleted-team-42' } as const
    const staleTeamView = () => ({
      ...slotViewFixture('draftingTeam', 'Drafting Team', { kind: 'AGENT_TEAM' }),
      savedOverride: { executionResourceRef: goneRef, launchOverride: null },
      savedOverrideState: 'INVALID',
      selectedResourceBaseline: null,
      effectiveConfiguration: null,
      issues: [{ severity: 'blocking', scope: 'HOST_OVERRIDE', code: 'SAVED_RESOURCE_UNAVAILABLE', slotKey: 'draftingTeam', memberAddress: null, message: "Agent team definition 'deleted-team-42' was not found." }],
    }) as never
    const otherTeam = { source: 'shared', kind: 'AGENT_TEAM', definitionId: 'other-team', localId: null, name: 'Other team', description: '' }
    const mountSlotEditor = (props: Record<string, unknown>) => mount(ApplicationExecutionResourceSlotEditor, {
      props: { availableResources: [], defaultFolder: null, disabled: false, ...props } as never,
    })

    it('waits for members that can still arrive: the loading line shows', async () => {
      const wrapper = mount(ApplicationTeamLaunchProfileEditor, { props: { slot, inheritedProfiles: [], draft: emptyTeamDraft() } })
      await flushPromises()
      expect(wrapper.find(LOADING).exists()).toBe(true)
    })

    it('says nothing of members when the slot knows the choice cannot be used: no loading line, no member list', async () => {
      const wrapper = mount(ApplicationTeamLaunchProfileEditor, { props: { slot, inheritedProfiles: [], draft: emptyTeamDraft(), choiceUnavailable: true } })
      await flushPromises()
      expect(wrapper.find(LOADING).exists()).toBe(false)
      expect(wrapper.find(MEMBER_MODELS).exists()).toBe(false)
      expect(wrapper.findAllComponents({ name: 'ApplicationTeamMemberOverrideItem' })).toHaveLength(0)
    })

    it('lists no members of a choice that cannot be used, even when the draft still carries some', async () => {
      const usable = mount(ApplicationTeamLaunchProfileEditor, { props: { slot, inheritedProfiles, draft: draftWithMembers() } })
      await flushPromises()
      expect(usable.findAllComponents({ name: 'ApplicationTeamMemberOverrideItem' })).toHaveLength(2)

      const unusable = mount(ApplicationTeamLaunchProfileEditor, { props: { slot, inheritedProfiles, draft: draftWithMembers(), choiceUnavailable: true } })
      await flushPromises()
      expect(unusable.find(MEMBER_MODELS).exists()).toBe(false)
      expect(unusable.findAllComponents({ name: 'ApplicationTeamMemberOverrideItem' })).toHaveLength(0)
      expect(unusable.find(LOADING).exists()).toBe(false)
    })

    it('through the slot editor: a saved shared team that is gone says so once on the line, with no raw sentence or id, and no loading line', async () => {
      const wrapper = mountSlotEditor({ view: staleTeamView(), draft: { selection: buildResourceRefKey(goneRef), launchProfile: emptyTeamDraft() } })
      await flushPromises()
      expect(wrapper.get('[data-testid="application-slot-resource"]').text()).toContain('choiceSavedGone')
      expect(wrapper.get('[data-testid="application-slot-resource-tag"]').text()).toContain('notAvailable')
      expect(wrapper.find('[data-testid="application-selection-preview-error"]').exists()).toBe(false)
      expect(wrapper.find(LOADING).exists()).toBe(false)
      expect(wrapper.find('[data-testid="application-launch-slot-issues"]').exists()).toBe(false)
      expect(wrapper.text()).not.toMatch(/deleted-team-42|was not found|AGENT_TEAM|shared ·/)
      expect(wrapper.find('[data-testid="application-slot-use-app-resource"]').exists()).toBe(true)
    })

    it('through the slot editor: a saved shared team that still exists but cannot be used shows the plain line and no loading line', async () => {
      const wrapper = mountSlotEditor({
        view: staleTeamView(), availableResources: [{ ...otherTeam, definitionId: 'deleted-team-42', name: 'Our team' }],
        draft: { selection: buildResourceRefKey(goneRef), launchProfile: emptyTeamDraft() },
      })
      await flushPromises()
      expect(wrapper.get('[data-testid="application-selection-preview-error"]').text()).toContain('choiceUnavailable')
      expect(wrapper.get('[data-testid="application-slot-resource"]').text()).not.toContain('choiceSavedGone')
      expect(wrapper.find(LOADING).exists()).toBe(false)
    })

    it('through the slot editor: a chosen team whose preview is invalid shows the plain line and no loading line; a pending one still waits', async () => {
      const view = { ...slotViewFixture('draftingTeam', 'Drafting Team', { kind: 'AGENT_TEAM' }), slot: { ...slotViewFixture('draftingTeam', 'Drafting Team', { kind: 'AGENT_TEAM' }).slot, defaultExecutionResourceRef: null } } as never
      const draft = { selection: buildResourceRefKey({ source: 'shared', kind: 'AGENT_TEAM', definitionId: 'other-team' }), launchProfile: emptyTeamDraft() }
      const invalid = mountSlotEditor({
        view, draft, availableResources: [otherTeam],
        selectionPreviewState: { status: 'INVALID', identity: 'x', preview: null },
      })
      await flushPromises()
      expect(invalid.get('[data-testid="application-selection-preview-error"]').text()).toContain('choiceInvalid')
      expect(invalid.find(LOADING).exists()).toBe(false)
      expect(invalid.text()).not.toContain('was not found')

      const pending = mountSlotEditor({
        view, draft, availableResources: [otherTeam],
        selectionPreviewState: { status: 'PENDING', identity: 'x', preview: null },
      })
      await flushPromises()
      expect(pending.find('[data-testid="application-selection-preview-pending"]').exists()).toBe(true)
      expect(pending.find(LOADING).exists()).toBe(true)
    })
  })
})
