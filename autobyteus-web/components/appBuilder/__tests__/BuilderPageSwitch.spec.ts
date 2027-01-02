import { expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, effectScope, h, type PropType } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'
import NuxtPage from '#app/../pages/runtime/page'
import AgentBuilderPage from '~/pages/agent-builder.vue'
import AppBuilderPage from '~/pages/app-builder.vue'
import { useStartSurfaceTools, type StartToolsOf } from '~/composables/layout/useStartSurfaceTools'
import { useRightPanel } from '~/composables/useRightPanel'
import { useRightSideTabs } from '~/composables/useRightSideTabs'
import { useBuilderPageStore } from '~/stores/builderPageStore'

const ready = () => ({ presence: 'ready', carrying: false, draft: null, readDefinitions: vi.fn() })
vi.mock('~/stores/agentBuilderStore', () => ({ useAgentBuilderStore: () => ready() }))
vi.mock('~/stores/appBuilderStore', () => ({ useAppBuilderStore: () => ({ ...ready(), showApps: true }) }))

// Use the shell's real panel preference watcher without mounting all its tool contents.
const Shell = defineComponent({
  props: { startToolsOf: { type: String as PropType<StartToolsOf>, required: true } },
  setup(props) {
    const { toolsOpen } = useStartSurfaceTools(props.startToolsOf)
    return () => h('aside', toolsOpen.value ? props.startToolsOf : 'closed')
  },
})

// NuxtPage, unlike separate mounts, sets up the incoming page before it takes the old one down.
it.each([
  { chat: false, apps: true },
  { chat: true, apps: true },
  { chat: true, apps: false },
])('restores the right tab and each panel when switching builders (chat: $chat, apps: $apps)', async ({ chat, apps }) => {
  const pinia = createPinia()
  setActivePinia(pinia)
  const panel = useRightPanel()
  const page = useBuilderPageStore()
  panel.setRightPanelVisible(chat)
  const seed = effectScope()
  seed.run(() => {
    useStartSurfaceTools('builder').writeStored(true)
    useStartSurfaceTools('apps').writeStored(apps)
  })
  seed.stop()
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/chat', component: { render: () => h('p', 'chat') } },
    { path: '/agent-builder', component: AgentBuilderPage },
    { path: '/app-builder', component: AppBuilderPage },
  ] })
  await router.push('/chat')
  const host = mount(defineComponent({
    setup() {
      useRightSideTabs().setActiveTab('progress')
      return () => h(NuxtPage)
    },
  }), { global: { plugins: [pinia, router], stubs: { WorkspaceToolShell: Shell } } })
  const tabs = useRightSideTabs()
  const visit = async (path: string, tab: 'progress' | 'builder' | 'apps', open: boolean) => {
    await router.push(path)
    await flushPromises()
    expect(page.state, path).toBe(tab === 'progress' ? 'closed' : 'ready')
    expect(tabs.visibleTabs.value.filter(t => t.pinned).map(t => t.name), path).toEqual(tab === 'progress' ? [] : [tab])
    expect(tabs.activeTab.value, path).toBe(tab)
    expect(panel.isRightPanelVisible.value, path).toBe(open)
    if (tab !== 'progress') expect(host.get('aside').text()).toBe(open ? tab : 'closed')
    expect(localStorage.getItem('autobyteus.appBuilder.toolsOpen')).toBe(apps ? '1' : '0')
    expect(localStorage.getItem('autobyteus.agentBuilder.toolsOpen')).toBe('1')
  }
  try {
    await visit('/agent-builder', 'builder', true)
    await visit('/app-builder', 'apps', apps)
    await visit('/agent-builder', 'builder', true)
    await visit('/chat', 'progress', chat)
    await visit('/app-builder', 'apps', apps)
    await visit('/chat', 'progress', chat)
  } finally {
    host.unmount()
  }
})
