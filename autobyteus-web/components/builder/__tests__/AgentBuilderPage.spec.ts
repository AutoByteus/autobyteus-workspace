import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'

const mocks = vi.hoisted(() => ({
  store: null as unknown as {
    presence: 'unknown' | 'missing' | 'ready'
    carrying: boolean
    draft: null
    readDefinitions: ReturnType<typeof vi.fn>
  },
}))
vi.mock('~/stores/agentBuilderStore', async () => {
  const { reactive } = await import('vue')
  mocks.store = reactive({ presence: 'unknown' as const, carrying: false, draft: null, readDefinitions: vi.fn(async () => undefined) })
  return { useAgentBuilderStore: () => mocks.store }
})

import AgentBuilderPage from '~/pages/agent-builder.vue'
import { useStartSurfaceTools } from '~/composables/layout/useStartSurfaceTools'
import { useRightPanel } from '~/composables/useRightPanel'
import { useRightSideTabs } from '~/composables/useRightSideTabs'
import { useAgentBuilderPageStore } from '~/stores/agentBuilderPageStore'

/** Stands for the tool shell: says whose tools it was given, and how often it was made. */
let shellsMade = 0
const Shell = defineComponent({
  props: { startSurface: Boolean, startToolsOf: String, toolsAside: Boolean },
  setup(props, { slots }) {
    shellsMade += 1
    return () => h('div', { 'data-test': 'shell', 'data-of': props.startToolsOf, 'data-aside': String(props.toolsAside) }, slots.default?.())
  },
})

const wrappers: ReturnType<typeof mount>[] = []
const openPage = async () => {
  const wrapper = mount(AgentBuilderPage, { global: { stubs: { WorkspaceToolShell: Shell, BuilderMain: true } } })
  wrappers.push(wrapper)
  await flushPromises()
  return wrapper
}
const toolsOf = (wrapper: ReturnType<typeof mount>) => wrapper.get('[data-test="shell"]').attributes('data-of')

describe('the Agent Builder page (autobyteus-927)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    window.localStorage.clear()
    // As on a first visit: open.
    useStartSurfaceTools('builder').writeStored(true)
    shellsMade = 0
    mocks.store.presence = 'unknown'
    mocks.store.carrying = false
    useRightPanel().setRightPanelVisible(false)
    useRightSideTabs().setActiveTab('terminal')
  })
  afterEach(() => { wrappers.splice(0).forEach((wrapper) => wrapper.unmount()) })

  it('reads the agents and teams of the node', async () => {
    await openPage()

    expect(mocks.store.readDefinitions).toHaveBeenCalled()
  })

  it('opens the tools on the tab Builder where there is a builder', async () => {
    mocks.store.presence = 'ready'
    const wrapper = await openPage()

    expect(useAgentBuilderPageStore().state).toBe('ready')
    expect(toolsOf(wrapper)).toBe('builder')
    expect(useRightPanel().isRightPanelVisible.value).toBe(true)
    expect(useRightSideTabs().activeTab.value).toBe('builder')
  })

  it('keeps them closed where he closed them here', async () => {
    useStartSurfaceTools('builder').writeStored(false)
    mocks.store.presence = 'ready'

    await openPage()

    expect(useRightPanel().isRightPanelVisible.value).toBe(false)
    expect(window.localStorage.getItem('autobyteus.agentBuilder.toolsOpen')).toBe('0')
  })

  it('gives New chat\'s tools where there is no builder, and keeps them while the lists are read again', async () => {
    const wrapper = await openPage()
    expect(useAgentBuilderPageStore().state).toBe('missing')

    mocks.store.presence = 'missing'
    await nextTick()
    expect(useAgentBuilderPageStore().state).toBe('missing')
    expect(toolsOf(wrapper)).toBe('chat')

    const made = shellsMade
    mocks.store.presence = 'unknown'
    await nextTick()
    expect(toolsOf(wrapper)).toBe('chat')
    expect(shellsMade).toBe(made)

    mocks.store.presence = 'ready'
    await nextTick()
    expect(toolsOf(wrapper)).toBe('builder')
    expect(useAgentBuilderPageStore().state).toBe('ready')
  })

  it('lets the drawer make way while something is dragged out of it', async () => {
    mocks.store.presence = 'ready'
    const wrapper = await openPage()
    mocks.store.carrying = true
    await nextTick()

    expect(wrapper.get('[data-test="shell"]').attributes('data-aside')).toBe('true')
  })

  it('leaves the right side as it found it', async () => {
    mocks.store.presence = 'ready'
    const wrapper = await openPage()

    wrapper.unmount()
    wrappers.length = 0
    await nextTick()

    expect(useAgentBuilderPageStore().state).toBe('closed')
    expect(useRightPanel().isRightPanelVisible.value).toBe(false)
    expect(useRightSideTabs().activeTab.value).toBe('terminal')
  })
})
