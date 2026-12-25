import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import AgentDefinitionDetailSections from '../AgentDefinitionDetailSections.vue'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { useLocalization } from '~/composables/useLocalization'

/** The agent detail shows the ticked extensions: what each gives, or why the agent cannot use it now. */
const translate = (key: string): string => useLocalization().t(key as never)
const mountSections = (extensionIds: string[]) => mount(AgentDefinitionDetailSections, {
  props: {
    agentDef: {
      id: 'operator', name: 'Operator', description: '', instructions: 'Operate.', toolNames: [], skillNames: [],
      skillScope: 'CONFIGURED', inputProcessorNames: [], llmResponseProcessorNames: [], toolExecutionResultProcessorNames: [],
      toolInvocationPreprocessorNames: [], lifecycleProcessorNames: [], extensionIds,
    } as never,
  },
  global: { stubs: { ExpandableInstructionCard: true }, mocks: { $t: translate } },
})
const installed = (id: string, overrides: Record<string, unknown> = {}) => ({
  id, name: id === 'desktop-control' ? 'Desktop Control' : id, translations: null, state: 'installed', enabled: true,
  agentTools: ['desktop_see'], agentSkills: ['desktop-control'], ...overrides,
})

describe('AgentDefinitionDetailSections extensions', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('lists the ticked extensions in the order ticked, with what each gives or why it cannot be used', () => {
    const store = useExtensionsStore()
    const readList = vi.spyOn(store, 'readList').mockResolvedValue()
    store.list = {
      catalog: 'verified', platform: 'linux-x64',
      extensions: [installed('desktop-control'), installed('switched-off', { enabled: false })],
    } as never

    const card = mountSections(['switched-off', 'desktop-control']).get('[data-testid="agent-detail-extensions"]')
    const rows = card.findAll('li')
    expect(rows.map((row) => row.attributes('data-testid'))).toEqual([
      'agent-detail-extension-switched-off', 'agent-detail-extension-desktop-control',
    ])
    expect(rows[0]!.text()).toContain('Turned off.')
    expect(rows[1]!.text()).toContain('Desktop Control')
    expect(rows[1]!.text()).toContain('desktop_see')
    expect(rows[1]!.text()).not.toContain('Turned off.')
    expect(readList).toHaveBeenCalledOnce()
  })

  it('shows no card and reads nothing without a tick', () => {
    const readList = vi.spyOn(useExtensionsStore(), 'readList').mockResolvedValue()
    expect(mountSections([]).find('[data-testid="agent-detail-extensions"]').exists()).toBe(false)
    expect(readList).not.toHaveBeenCalled()
  })
})
