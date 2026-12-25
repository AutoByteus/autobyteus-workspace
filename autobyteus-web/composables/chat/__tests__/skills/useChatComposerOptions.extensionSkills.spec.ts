import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const { queryMock } = vi.hoisted(() => ({ queryMock: vi.fn() }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: queryMock }) }))

import { useChatComposerOptions } from '../../useChatComposerOptions'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore'
import { useSkillStore } from '~/stores/skillStore'

/** The chat `/` menu also offers the skills an agent gets from its ticked extensions, as the node names them. */
const agent = (id: string, overrides: Record<string, unknown> = {}) => ({
  id, name: id, description: '', skillNames: ['own-skill'], skillScope: 'CONFIGURED', extensionIds: ['desktop-control'], ...overrides,
})
const answer = (...skills: Array<[string, string]>) => ({ data: { agentExtensionSkills: skills.map(([name, description]) => ({ name, description })) } })

const open = async (agentId: string, definitions: Array<Record<string, unknown>>) => {
  const definitionStore = useAgentDefinitionStore()
  definitionStore.agentDefinitions = definitions as never
  vi.spyOn(useAgentTeamDefinitionStore(), 'fetchAllAgentTeamDefinitions').mockResolvedValue(undefined as never)
  const skillStore = useSkillStore()
  skillStore.skills = [
    { name: 'own-skill', description: 'Its own.', isDisabled: false },
    { name: 'installed-skill', description: 'Installed.', isDisabled: false },
  ] as never
  const current = ref<string | null>(agentId)
  let options!: ReturnType<typeof useChatComposerOptions>
  mount(defineComponent({ setup: () => { options = useChatComposerOptions(current); return () => null } }))
  await flushPromises()
  return { current, definitionStore, names: () => options.skillOptions.value.map((skill) => skill.name), options: () => options.skillOptions.value }
}

describe('useChatComposerOptions, skills from extensions', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    queryMock.mockReset()
  })

  it('adds them after the agent\'s own skills, for configured and for all installed skills', async () => {
    queryMock.mockResolvedValue(answer(['desktop-control', 'See and act on the desktop.']))
    const configured = await open('operator', [agent('operator')])
    expect(configured.names()).toEqual(['own-skill', 'desktop-control'])
    expect(queryMock).toHaveBeenLastCalledWith(expect.objectContaining({ variables: { agentDefinitionId: 'operator' } }))

    const everything = await open('assistant', [agent('assistant', { skillScope: 'ALL_INSTALLED', skillNames: [] })])
    expect(everything.names()).toEqual(['own-skill', 'installed-skill', 'desktop-control'])
  })

  it('names a skill once: an own skill wins, unless nothing installed answers its name', async () => {
    queryMock.mockResolvedValue(answer(['own-skill', 'From the extension.'], ['desktop-control', 'From the extension.']))
    const menu = await open('operator', [agent('operator', { skillNames: ['own-skill', 'desktop-control'] })])
    expect(menu.options()).toEqual([
      { name: 'own-skill', description: 'Its own.' },
      { name: 'desktop-control', description: 'From the extension.' },
    ])
  })

  it('asks only for an agent with ticks, again when its ticks change, and drops an answer for another agent', async () => {
    const menu = await open('plain', [agent('plain', { extensionIds: [] }), agent('slow'), agent('operator')])
    expect(queryMock).not.toHaveBeenCalled()

    let answerSlow!: (value: unknown) => void
    queryMock.mockImplementationOnce(() => new Promise((resolve) => { answerSlow = resolve }))
    menu.current.value = 'slow'
    await flushPromises()
    queryMock.mockResolvedValueOnce(answer(['desktop-control', 'Operator\'s.']))
    menu.current.value = 'operator'
    await flushPromises()
    answerSlow(answer(['slow-skill', 'Late.']))
    await flushPromises()
    expect(menu.names()).toEqual(['own-skill', 'desktop-control'])

    menu.definitionStore.agentDefinitions = [agent('operator', { extensionIds: [] })] as never
    await flushPromises()
    expect(menu.names()).toEqual(['own-skill'])
    expect(queryMock).toHaveBeenCalledTimes(2)
  })

  it('shows the other skills when the node refuses or cannot be reached', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    queryMock.mockRejectedValue(new Error('refused'))
    const menu = await open('operator', [agent('operator')])
    expect(menu.names()).toEqual(['own-skill'])
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })
})
