import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import AgentCard from '../AgentCard.vue'
import type { AgentDefinition } from '~/stores/agentDefinitionStore'
import { useExtensionsStore } from '~/stores/extensionsStore'

const mockTranslations: Record<string, string> = {
  'agents.components.agents.AgentCard.teamLabel': 'Team: {{team}}',
  'agents.components.agents.AgentCard.run': 'Run',
}

const buildAgentDefinition = (overrides: Partial<AgentDefinition> = {}): AgentDefinition => ({
  id: 'agent-1',
  name: 'Architect Designer',
  description: 'Designs system structure.',
  instructions: 'Follow the architecture brief.',
  toolNames: ['tool-a'],
  skillNames: ['skill-a'],
  skillScope: 'CONFIGURED',
  extensionIds: [],
  inputProcessorNames: [],
  llmResponseProcessorNames: [],
  toolExecutionResultProcessorNames: [],
  toolInvocationPreprocessorNames: [],
  lifecycleProcessorNames: [],
  ownershipScope: 'SHARED',
  ownerTeamId: null,
  ownerTeamName: null,
  ...overrides,
})

describe('AgentCard', () => {
  it('marks an internal agent "Internal" (shown only while "Show internal agents" is on); a normal agent has no mark (autobyteus-308)', () => {
    const mountCard = (agentDef: AgentDefinition) => mount(AgentCard, {
      props: { agentDef },
      global: { mocks: { $t: (key: string) => ({ 'agents.components.agents.AgentCard.internalBadge': 'Internal' } as Record<string, string>)[key] ?? key } },
    })
    const internal = mountCard(buildAgentDefinition({ id: 'model-router', name: 'Model Router', internal: true }))
    expect(internal.get('[data-testid="agent-card-internal-badge"]').text()).toBe('Internal')
    const normal = mountCard(buildAgentDefinition())
    expect(normal.find('[data-testid="agent-card-internal-badge"]').exists()).toBe(false)
  })

  it('renders the owning team line for team-local agents and hides sync', () => {
    const wrapper = mount(AgentCard, {
      props: {
        agentDef: buildAgentDefinition({
          id: 'team-local-agent:software-engineering:architect-designer',
          ownershipScope: 'TEAM_LOCAL',
          ownerTeamId: 'software-engineering',
          ownerTeamName: 'Software Engineering Team',
        }),
      },
      global: {
        mocks: {
          $t: (key: string, params?: Record<string, string>) => {
            if (key === 'agents.components.agents.AgentCard.teamLabel') {
              return `Team: ${params?.team ?? ''}`
            }
            return mockTranslations[key] ?? key
          },
        },
      },
    })

    expect(wrapper.text()).toContain('Team: Software Engineering Team')
    expect(wrapper.text()).not.toContain('Sync')
    expect(wrapper.text()).toContain('Run')
  })

  it('renders combined team and application provenance for application-owned team-local agents', () => {
    const wrapper = mount(AgentCard, {
      props: {
        agentDef: buildAgentDefinition({
          id: 'team-local-agent:bundle-team__pkg-1__brief-studio__launch-team:writer',
          ownershipScope: 'TEAM_LOCAL',
          ownerTeamId: 'bundle-team__pkg-1__brief-studio__launch-team',
          ownerTeamName: 'Launch Team',
          ownerApplicationId: 'bundle-app__pkg-1__brief-studio',
          ownerApplicationName: 'Brief Studio',
          ownerPackageId: 'built-in:applications',
        }),
      },
      global: {
        mocks: {
          $t: (key: string, params?: Record<string, string>) => {
            if (key === 'agents.components.agents.AgentCard.teamLabel') {
              return `Team: ${params?.team ?? ''}`
            }
            return mockTranslations[key] ?? key
          },
        },
      },
    })

    expect(wrapper.text()).toContain('Team-local')
    expect(wrapper.text()).toContain('Team: Launch Team · Application: Brief Studio · built-in:applications')
    expect(wrapper.text()).not.toContain('Sync')
  })

  it('keeps shared agents on run and details actions without sync', () => {
    const wrapper = mount(AgentCard, {
      props: {
        agentDef: buildAgentDefinition(),
      },
      global: {
        mocks: {
          $t: (key: string) => mockTranslations[key] ?? key,
        },
      },
    })

    expect(wrapper.text()).not.toContain('Team:')
    expect(wrapper.text()).not.toContain('Sync')
    expect(wrapper.text()).toContain('Run')
  })

  it('shows "All installed skills" instead of a skill list for ALL_INSTALLED agents', () => {
    const wrapper = mount(AgentCard, {
      props: { agentDef: buildAgentDefinition({ skillNames: [], skillScope: 'ALL_INSTALLED' }) },
      global: { mocks: { $t: (key: string) => key } },
    })

    expect(wrapper.text()).toContain('agents.components.agents.AgentCard.allInstalledSkills')
    expect(wrapper.text()).not.toContain('agents.components.agents.AgentCard.none')
  })

  it('names the ticked extensions on their own line, by id when the node\'s list does not have one', () => {
    setActivePinia(createPinia())
    useExtensionsStore().list = {
      catalog: 'verified', platform: 'linux-x64', extensions: [{ id: 'desktop-control', name: 'Desktop Control', translations: null }],
    } as never
    const card = (extensionIds: string[]) => mount(AgentCard, {
      props: { agentDef: buildAgentDefinition({ extensionIds }) },
      global: { mocks: { $t: (key: string) => key } },
    })

    const line = card(['desktop-control', 'gone']).get('[data-testid="agent-card-extensions"]')
    expect(line.text()).toContain('extensions.agent.title')
    expect(line.findAll('span').slice(1).map((name) => name.text())).toEqual(['Desktop Control', 'gone'])
    expect(card([]).find('[data-testid="agent-card-extensions"]').exists()).toBe(false)
  })
})
