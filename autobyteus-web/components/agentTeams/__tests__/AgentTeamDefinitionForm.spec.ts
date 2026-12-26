import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import AgentTeamDefinitionForm from '../AgentTeamDefinitionForm.vue'
import GroupableTagInput from '~/components/definitions/GroupableTagInput.vue'

const mockTranslations: Record<string, string> = {
  'agentTeams.components.agentTeams.AgentTeamDefinitionForm.instructionsPlaceholder': "Enter the team coordinator's instructions...",
  'agentTeams.components.agentTeams.form.useAgentTeamDefinitionFormState.localAgent': 'Local Agent (reviewer)',
  'agentTeams.components.agentTeams.AgentTeamCard.teamBadge': 'Team-local',
}

const {
  applicationOwnedTeamId,
  applicationOwnedTeamLocalAgent,
  mockFileUploadStore,
  mockAgentDefinitionStore,
  mockAgentTeamDefinitionStore,
  mockToolStore,
} = vi.hoisted(() => {
  const applicationOwnedTeamId = 'bundle-team__pkg-1__brief-studio__launch-team'
  const applicationOwnedTeamLocalAgent = {
    id: `team-local-agent:${applicationOwnedTeamId}:reviewer`,
    name: 'Bundled Reviewer',
    ownershipScope: 'TEAM_LOCAL',
  }

  return {
    applicationOwnedTeamId,
    applicationOwnedTeamLocalAgent,
    mockFileUploadStore: {
      isUploading: false,
      error: null as string | null,
      uploadFile: vi.fn().mockResolvedValue(''),
    },
    mockAgentDefinitionStore: {
      agentDefinitions: [
        {
          id: 'agent-1',
          name: 'Agent One',
        },
        applicationOwnedTeamLocalAgent,
      ],
      sharedAgentDefinitions: [
        {
          id: 'agent-1',
          name: 'Agent One',
        },
      ],
      teamLocalAgentDefinitions: [applicationOwnedTeamLocalAgent],
      fetchAllAgentDefinitions: vi.fn().mockResolvedValue(undefined),
      getAgentDefinitionById: vi.fn((id: string) => {
        if (id === 'agent-1') {
          return { id: 'agent-1', name: 'Agent One' }
        }
        if (id === applicationOwnedTeamLocalAgent.id) {
          return applicationOwnedTeamLocalAgent
        }
        return null
      }),
      getTeamLocalAgentDefinitionsByOwnerTeamId: vi.fn((ownerTeamId: string) => (
        ownerTeamId === applicationOwnedTeamId ? [applicationOwnedTeamLocalAgent] : []
      )),
      getApplicationOwnedAgentDefinitionsByOwnerApplicationId: vi.fn(() => []),
    },
    mockAgentTeamDefinitionStore: {
      agentTeamDefinitions: [],
      sharedAgentTeamDefinitions: [],
      fetchAllAgentTeamDefinitions: vi.fn().mockResolvedValue(undefined),
      getCatalogAgentTeamDefinitionById: vi.fn(() => null),
      getApplicationOwnedTeamDefinitionsByOwnerApplicationId: vi.fn(() => []),
      getTeamLocalTeamDefinitionsByOwnerTeamId: vi.fn(() => []),
      resetAgentTeamPersonalSetting: vi.fn(),
    },
    mockToolStore: {
      loading: false,
      getLocalToolsByCategory: [{ categoryName: 'Files', tools: [{ name: 'read_file' }, { name: 'write_file' }] }],
      fetchLocalToolsGroupedByCategory: vi.fn(),
      getMcpServers: [] as Array<{ serverId: string }>,
      fetchMcpServers: vi.fn().mockResolvedValue(undefined),
      getToolsForServer: vi.fn(() => []),
    },
  }
})

vi.mock('~/stores/toolManagementStore', () => ({
  useToolManagementStore: () => mockToolStore,
}))

vi.mock('~/stores/fileUploadStore', () => ({
  useFileUploadStore: () => mockFileUploadStore,
}))

vi.mock('~/stores/agentDefinitionStore', () => ({
  useAgentDefinitionStore: () => mockAgentDefinitionStore,
}))

vi.mock('~/stores/agentTeamDefinitionStore', () => ({
  useAgentTeamDefinitionStore: () => mockAgentTeamDefinitionStore,
}))

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({
    t: (key: string, params?: Record<string, string>) => {
      if (key === 'agentTeams.components.agentTeams.form.useAgentTeamDefinitionFormState.localAgent') {
        return `Local Agent (${params?.id ?? 'reviewer'})`
      }
      return mockTranslations[key] ?? key
    },
  }),
}))

const createWrapper = (initialData?: Record<string, unknown>) => mount(AgentTeamDefinitionForm, {
  props: {
    isSubmitting: false,
    submitButtonText: initialData ? 'Save Team' : 'Create Team',
    initialData,
  },
  global: {
    stubs: {
      GroupableTagInput: true,
      DefinitionLaunchPreferencesSection: {
        template: `
          <div>
            <button id="set-team-launch-defaults" type="button" @click="emitDefaults">set defaults</button>
            <button id="clear-team-launch-defaults" type="button" @click="emitClear">clear defaults</button>
          </div>
        `,
        methods: {
          emitDefaults() {
            this.$emit('update:runtimeKind', 'codex')
            this.$emit('update:llmModelIdentifier', 'gpt-5.4')
            this.$emit('update:llmConfig', { reasoning_effort: 'high' })
          },
          emitClear() {
            this.$emit('update:runtimeKind', '')
            this.$emit('update:llmModelIdentifier', '')
            this.$emit('update:llmConfig', null)
          },
        },
      },
    },
    mocks: {
      $t: (key: string, params?: Record<string, string>) => {
        if (key === 'agentTeams.components.agentTeams.form.useAgentTeamDefinitionFormState.localAgent') {
          return `Local Agent (${params?.id ?? 'reviewer'})`
        }
        return mockTranslations[key] ?? key
      },
    },
  },
})

describe('AgentTeamDefinitionForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders required instructions input with expected placeholder', () => {
    const wrapper = createWrapper()

    const instructions = wrapper.get('textarea#team-instructions')
    expect(instructions.attributes('required')).toBeDefined()
    expect(instructions.attributes('placeholder')).toBe("Enter the team coordinator's instructions...")
  })

  it('emits submit payload containing instructions', async () => {
    const wrapper = createWrapper()

    await wrapper.get('input#team-name').setValue('Ops Team')
    await wrapper.get('textarea#team-description').setValue('Handles deployment and operations')
    await wrapper.get('textarea#team-instructions').setValue('Coordinate and delegate operations tasks.')

    const agentButton = wrapper
      .findAll('button')
      .find((btn) => btn.text().includes('Agent One'))
    expect(agentButton).toBeDefined()
    await agentButton!.trigger('click')

    await wrapper.get('form').trigger('submit.prevent')

    const submitEvents = wrapper.emitted('submit') || []
    expect(submitEvents.length).toBe(1)

    const payload = submitEvents[0]?.[0] as any
    expect(payload.instructions).toBe('Coordinate and delegate operations tasks.')
    expect(payload.defaultLaunchConfig).toBeNull()
    expect(payload.nodes).toHaveLength(1)
    expect(payload.nodes[0]).toMatchObject({
      ref: 'agent-1',
    })
  })

  it('emits defaultLaunchConfig when launch preferences are provided', async () => {
    const wrapper = createWrapper()

    await wrapper.get('input#team-name').setValue('Ops Team')
    await wrapper.get('textarea#team-description').setValue('Handles deployment and operations')
    await wrapper.get('textarea#team-instructions').setValue('Coordinate and delegate operations tasks.')

    const agentButton = wrapper
      .findAll('button')
      .find((btn) => btn.text().includes('Agent One'))
    expect(agentButton).toBeDefined()
    await agentButton!.trigger('click')
    await wrapper.get('#set-team-launch-defaults').trigger('click')

    await wrapper.get('form').trigger('submit.prevent')

    const payload = (wrapper.emitted('submit') || [])[0]?.[0] as any
    expect(payload.defaultLaunchConfig).toEqual({
      runtimeKind: 'codex',
      llmModelIdentifier: 'gpt-5.4',
      llmConfig: {
        reasoning_effort: 'high',
      },
    })
  })

  it('preserves TEAM_LOCAL members when editing an existing file-authored team', async () => {
    const wrapper = createWrapper({
      id: 'team-local-1',
      name: 'Local Review Team',
      description: 'Uses a file-authored local reviewer',
      instructions: 'Coordinate local review tasks.',
      coordinatorMemberName: 'local_reviewer',
      defaultLaunchConfig: {
        runtimeKind: 'autobyteus',
        llmModelIdentifier: 'gpt-5.4-mini',
        llmConfig: {
          reasoning_effort: 'medium',
        },
      },
      nodes: [
        {
          memberName: 'local_reviewer',
          ref: 'reviewer',
          refScope: 'TEAM_LOCAL',
        },
      ],
    })

    expect(wrapper.text()).toContain('Local Agent reviewer')
    expect(wrapper.text()).toContain('Team-local')

    await wrapper.get('input#team-name').setValue('Local Review Team Updated')
    await wrapper.get('#clear-team-launch-defaults').trigger('click')
    await wrapper.get('form').trigger('submit.prevent')

    const submitEvents = wrapper.emitted('submit') || []
    expect(submitEvents.length).toBe(1)

    const payload = submitEvents[0]?.[0] as any
    expect(payload.name).toBe('Local Review Team Updated')
    expect(payload.coordinatorMemberName).toBe('local_reviewer')
    expect(payload.defaultLaunchConfig).toBeNull()
    expect(payload.nodes).toEqual([
      {
        memberName: 'local_reviewer',
        ref: 'reviewer',
        refScope: 'TEAM_LOCAL',
      },
    ])
  })

  it('localizes canonical TEAM_LOCAL application members back to persisted local refs', async () => {
    const wrapper = createWrapper({
      id: applicationOwnedTeamId,
      name: 'Launch Team',
      description: 'Coordinates the launch',
      instructions: 'Coordinate local launch work.',
      coordinatorMemberName: '',
      ownershipScope: 'APPLICATION_OWNED',
      ownerApplicationId: 'bundle-app__pkg-1__brief-studio',
      nodes: [],
    })

    const localAgentButton = wrapper
      .findAll('button')
      .find((btn) => btn.text().includes('Bundled Reviewer'))
    expect(localAgentButton).toBeDefined()

    await localAgentButton!.trigger('click')
    await wrapper.get('form').trigger('submit.prevent')

    const payload = (wrapper.emitted('submit') || [])[0]?.[0] as any
    expect(payload.nodes).toEqual([
      {
        memberName: 'bundled_reviewer',
        ref: 'reviewer',
        refScope: 'TEAM_LOCAL',
      },
    ])
    expect(payload.coordinatorMemberName).toBe('bundled_reviewer')
  })
  it('a package Team: the note and the avatar mark; reset takes the base avatar and keeps the unsaved name (package-personal-settings)', async () => {
    const packageTeam = (overrides: Record<string, unknown> = {}) => ({
      id: 'se-team', name: 'SE Team', description: 'Ships', instructions: 'Ship.', coordinatorMemberName: 'lead', revision: 'r1',
      avatarUrl: '/mine.png', userAvatarUrl: '/mine.png', defaultLaunchConfig: null, personalSettings: ['AVATAR'], personalSettingsBase: 'PACKAGE',
      nodes: [{ memberName: 'lead', ref: 'agent-1', refScope: 'SHARED' }], ...overrides,
    })
    const wrapper = createWrapper(packageTeam())
    expect(wrapper.get('[data-testid="personal-settings-note"]').text()).toBe('personalSettings.note.agentTeam.package')
    const afterReset = packageTeam({ avatarUrl: '/package.png', userAvatarUrl: null, personalSettings: [] })
    mockAgentTeamDefinitionStore.resetAgentTeamPersonalSetting.mockImplementation(async () => {
      await wrapper.setProps({ initialData: afterReset })
      return afterReset
    })

    await wrapper.get('input#team-name').setValue('SE Team (not saved yet)')
    await wrapper.get('[data-testid="personal-setting-reset"]').trigger('click')
    await flushPromises()

    expect(mockAgentTeamDefinitionStore.resetAgentTeamPersonalSetting).toHaveBeenCalledWith('se-team', 'AVATAR')
    expect(wrapper.find('[data-testid="personal-setting-mark"]').exists()).toBe(false)
    await wrapper.setProps({ initialData: { ...afterReset } }) // the list reload after the announced change
    await wrapper.get('form').trigger('submit.prevent')
    // The package's picture is shown, not saved as the user's own (autobyteus-669 W-6).
    expect(wrapper.emitted('submit')?.[0]?.[0]).toMatchObject({ name: 'SE Team (not saved yet)', avatarUrl: null })
  })

  // autobyteus-965: the tools set on a Team, which every member gets on top of its own.
  describe('the Team\'s tools', () => {
    const team = (overrides: Record<string, unknown> = {}) => ({
      id: 'crew', name: 'Crew', description: 'Ships', instructions: 'Ship.', coordinatorMemberName: 'lead', revision: 'r1',
      avatarUrl: null, userAvatarUrl: null, defaultLaunchConfig: null, toolNames: ['read_file'],
      nodes: [{ memberName: 'lead', ref: 'agent-1', refScope: 'SHARED' }], ...overrides,
    })
    const picker = (wrapper: ReturnType<typeof createWrapper>) =>
      wrapper.get('[data-test="team-tools-section"]').findComponent(GroupableTagInput)
    const submittedTools = async (wrapper: ReturnType<typeof createWrapper>) => {
      await wrapper.get('form').trigger('submit.prevent')
      return (wrapper.emitted('submit')?.at(-1)?.[0] as Record<string, unknown>).toolNames
    }

    it('a new Team offers the node\'s tools and saves the picked ones', async () => {
      const wrapper = createWrapper()
      expect(picker(wrapper).props('modelValue')).toEqual([])
      expect(picker(wrapper).props('source')).toEqual({
        type: 'grouped', groups: [{ name: 'Files', tags: ['read_file', 'write_file'], allowAll: true }],
      })

      await wrapper.get('input#team-name').setValue('Ops Team')
      await wrapper.get('textarea#team-description').setValue('Operations')
      await wrapper.get('textarea#team-instructions').setValue('Operate.')
      await wrapper.findAll('button').find((button) => button.text().includes('Agent One'))!.trigger('click')
      picker(wrapper).vm.$emit('update:modelValue', ['write_file'])
      await flushPromises()

      expect(await submittedTools(wrapper)).toEqual(['write_file'])
    })

    it('an existing Team fills the picker; clearing it saves an empty list', async () => {
      const wrapper = createWrapper(team())
      expect(picker(wrapper).props('modelValue')).toEqual(['read_file'])
      expect(await submittedTools(wrapper)).toEqual(['read_file'])

      picker(wrapper).vm.$emit('update:modelValue', [])
      await flushPromises()
      expect(await submittedTools(wrapper)).toEqual([])
    })

    it('a package Team: the changed tools are marked; reset takes the package\'s tools and keeps the unsaved name', async () => {
      const changed = team({ personalSettings: ['TOOLS'], personalSettingsBase: 'PACKAGE', toolNames: ['read_file', 'write_file'] })
      const wrapper = createWrapper(changed)
      const afterReset = team({ personalSettings: [], personalSettingsBase: 'PACKAGE' })
      mockAgentTeamDefinitionStore.resetAgentTeamPersonalSetting.mockImplementation(async () => {
        await wrapper.setProps({ initialData: afterReset })
        return afterReset
      })
      const section = () => wrapper.get('[data-test="team-tools-section"]')
      expect(section().find('[data-testid="personal-setting-mark"]').exists()).toBe(true)

      await wrapper.get('input#team-name').setValue('Crew (not saved yet)')
      await section().get('[data-testid="personal-setting-reset"]').trigger('click')
      await flushPromises()

      expect(mockAgentTeamDefinitionStore.resetAgentTeamPersonalSetting).toHaveBeenCalledWith('crew', 'TOOLS')
      expect(section().find('[data-testid="personal-setting-mark"]').exists()).toBe(false)
      expect(picker(wrapper).props('modelValue')).toEqual(['read_file'])
      await wrapper.get('form').trigger('submit.prevent')
      expect(wrapper.emitted('submit')?.[0]?.[0]).toMatchObject({ name: 'Crew (not saved yet)', toolNames: ['read_file'] })
    })

    it('a Team of the user\'s own has no mark', () => {
      const wrapper = createWrapper(team())
      expect(wrapper.find('[data-testid="personal-setting-mark"]').exists()).toBe(false)
    })
  })

  // The member rows moved into their own card (autobyteus-965); their actions are unchanged.
  it('a member row can be made coordinator, unset again, and removed', async () => {
    const wrapper = createWrapper({
      id: 'crew', name: 'Crew', description: 'Ships', instructions: 'Ship.', coordinatorMemberName: '', revision: 'r1',
      defaultLaunchConfig: null, nodes: [{ memberName: 'lead', ref: 'agent-1', refScope: 'SHARED' }],
    })
    const submitted = async () => {
      await wrapper.get('form').trigger('submit.prevent')
      return wrapper.emitted('submit')?.at(-1)?.[0] as any
    }
    const coordinatorSwitch = () => wrapper.get('button[role="switch"]')

    await coordinatorSwitch().trigger('click')
    expect(coordinatorSwitch().attributes('aria-checked')).toBe('true')
    expect((await submitted()).coordinatorMemberName).toBe('lead')

    await coordinatorSwitch().trigger('click')
    expect(coordinatorSwitch().attributes('aria-checked')).toBe('false')
    await wrapper.get('form').trigger('submit.prevent') // a Team needs a coordinator, so nothing is submitted
    expect(wrapper.emitted('submit')).toHaveLength(1)

    await wrapper.get('button[aria-label="agentTeams.components.agentTeams.AgentTeamDefinitionForm.remove_member"]').trigger('click')
    expect(wrapper.find('button[role="switch"]').exists()).toBe(false)
  })

  // autobyteus-669 W-6 (REQ-003): the form edits the user's own picture only; the package's is previewed, captioned.
  describe('the picture', () => {
    const team = (overrides: Record<string, unknown> = {}) => ({
      id: 'crew', name: 'Crew', description: 'Ships', instructions: 'Ship.', coordinatorMemberName: 'lead', revision: 'r1',
      avatarUrl: '/rest/definition-avatars/agent_team/crew?v=1', userAvatarUrl: null, defaultLaunchConfig: null,
      nodes: [{ memberName: 'lead', ref: 'agent-1', refScope: 'SHARED' }], ...overrides,
    })
    const submittedAvatar = async (wrapper: ReturnType<typeof createWrapper>) => {
      await wrapper.get('form').trigger('submit.prevent')
      return (wrapper.emitted('submit')?.at(-1)?.[0] as Record<string, unknown>).avatarUrl
    }

    it('previews the package\'s picture, captioned, with no Remove, and saves no picture of the user\'s', async () => {
      const wrapper = createWrapper(team())
      expect(wrapper.get('[data-test="team-avatar-preview"] img').attributes('src')).toContain('/rest/definition-avatars/agent_team/crew?v=1')
      expect(wrapper.find('[data-test="team-avatar-from-package"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="team-avatar-remove"]').exists()).toBe(false)
      expect(await submittedAvatar(wrapper)).toBeNull()
    })

    it('fills the user\'s own picture, with Remove and no caption; Remove saves null', async () => {
      const wrapper = createWrapper(team({ avatarUrl: '/rest/files/mine.png', userAvatarUrl: '/rest/files/mine.png' }))
      expect(wrapper.find('[data-test="team-avatar-from-package"]').exists()).toBe(false)
      expect(await submittedAvatar(wrapper)).toBe('/rest/files/mine.png')
      await wrapper.get('[data-test="team-avatar-remove"]').trigger('click')
      expect(wrapper.find('[data-test="team-avatar-remove"]').exists()).toBe(false)
      expect(await submittedAvatar(wrapper)).toBeNull()
    })
  })
})
