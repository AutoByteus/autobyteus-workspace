import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import DefinitionToolsField from '../DefinitionToolsField.vue'
import GroupableTagInput from '../GroupableTagInput.vue'

/** autobyteus-965: the tool picker the agent form and the Team form share. */
const { toolStore } = vi.hoisted(() => ({
  toolStore: {
    loading: false,
    getLocalToolsByCategory: [] as Array<{ categoryName: string; tools: Array<{ name: string }> }>,
    fetchLocalToolsGroupedByCategory: vi.fn(),
    getMcpServers: [] as Array<{ serverId: string }>,
    fetchMcpServers: vi.fn(),
    getToolsForServer: vi.fn(),
    fetchToolsForServer: vi.fn(),
  },
}))
vi.mock('~/stores/toolManagementStore', () => ({ useToolManagementStore: () => toolStore }))

const mountField = (modelValue: string[] = []) => mount(DefinitionToolsField, {
  props: { modelValue },
  global: { stubs: { GroupableTagInput: true }, mocks: { $t: (key: string) => key } },
})

describe('DefinitionToolsField', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    toolStore.getLocalToolsByCategory = []
    toolStore.getMcpServers = []
    toolStore.fetchMcpServers.mockResolvedValue(undefined)
    toolStore.getToolsForServer.mockReturnValue([])
  })

  it('loads the tools and each MCP server\'s tools when the store does not have them yet', async () => {
    toolStore.fetchMcpServers.mockImplementation(async () => { toolStore.getMcpServers = [{ serverId: 'docs' }] })
    mountField()
    await flushPromises()

    expect(toolStore.fetchLocalToolsGroupedByCategory).toHaveBeenCalledOnce()
    expect(toolStore.fetchMcpServers).toHaveBeenCalledOnce()
    expect(toolStore.fetchToolsForServer).toHaveBeenCalledWith('docs')
  })

  it('loads nothing the store already has', async () => {
    toolStore.getLocalToolsByCategory = [{ categoryName: 'Files', tools: [{ name: 'read_file' }] }]
    toolStore.getMcpServers = [{ serverId: 'docs' }]
    toolStore.getToolsForServer.mockReturnValue([{ name: 'docs_search' }])
    mountField()
    await flushPromises()

    expect(toolStore.fetchLocalToolsGroupedByCategory).not.toHaveBeenCalled()
    expect(toolStore.fetchMcpServers).not.toHaveBeenCalled()
    expect(toolStore.fetchToolsForServer).not.toHaveBeenCalled()
  })

  it('offers local tools by category and MCP tools by server; adding a group keeps each name once', async () => {
    toolStore.getLocalToolsByCategory = [{ categoryName: 'Files', tools: [{ name: 'read_file' }, { name: 'write_file' }] }]
    toolStore.getMcpServers = [{ serverId: 'docs' }]
    toolStore.getToolsForServer.mockReturnValue([{ name: 'docs_search' }])
    const wrapper = mountField(['read_file'])
    const input = wrapper.findComponent(GroupableTagInput)

    expect(input.props('source')).toEqual({
      type: 'grouped',
      groups: [
        { name: 'Files', tags: ['read_file', 'write_file'], allowAll: true },
        { name: 'MCP: docs', tags: ['docs_search'], allowAll: true },
      ],
    })

    input.vm.$emit('add-all', 'Files')
    input.vm.$emit('add-all', 'MCP: docs')
    input.vm.$emit('update:modelValue', ['write_file'])
    expect(wrapper.emitted('update:modelValue')).toEqual([
      [['read_file', 'write_file']],
      [['read_file', 'docs_search']],
      [['write_file']],
    ])
  })
})
