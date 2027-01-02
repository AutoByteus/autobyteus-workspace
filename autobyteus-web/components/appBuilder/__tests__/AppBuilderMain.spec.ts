import { describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter, RouterLink } from 'vue-router'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import AppBuilderMain from '../AppBuilderMain.vue'
import AppBuilderApps from '../AppBuilderApps.vue'
import { START_SURFACE_SIDE } from '~/composables/layout/useStartSurfaceTools'
import { useAppBuilderStore } from '~/stores/appBuilderStore'
import { useBuiltAppsStore, type BuiltApp } from '~/stores/builtAppsStore'

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: async () => ({ data: { projects: [], workspaces: [] } }) }) }))
vi.mock('~/composables/chat/useChatComposerOptions', async () => {
  const { ref } = await import('vue')
  return { useChatComposerOptions: () => ({ skillOptions: ref([]), skillsAllInstalled: ref(true) }) }
})
const io = vi.hoisted(() => ({ release: vi.fn(), openApplication: vi.fn(), open: vi.fn(), closeDrawer: vi.fn() }))
vi.mock('~/composables/useApplicationOpening', () => ({ useApplicationOpening: () => io }))
vi.mock('~/stores/builtAppsStore', async () => {
  const { defineStore } = await import('pinia')
  return { useBuiltAppsStore: defineStore('builtApps', { state: () => ({ apps: [] }), actions: { retain: () => io.release } }) }
})
vi.mock('~/stores/agentDefinitionStore', () => {
  const builder = { name: 'App Builder', category: 'app-builder', id: 'builder' }
  return { useAgentDefinitionStore: () => ({
    sharedAgentDefinitions: [builder], agentDefinitions: [builder], getAgentDefinitionById: () => builder,
    fetchAllAgentDefinitions: vi.fn(async () => undefined),
  }) }
})
vi.mock('~/stores/agentTeamDefinitionStore', () => ({ useAgentTeamDefinitionStore: () => ({
  sharedAgentTeamDefinitions: [], agentTeamDefinitions: [], fetchAllAgentTeamDefinitions: vi.fn(async () => undefined),
}) }))
vi.mock('~/stores/runtimeAvailabilityStore', () => ({ useRuntimeAvailabilityStore: () => ({
  fetchRuntimeAvailabilities: vi.fn(async () => []), availabilities: [], isRuntimeEnabled: () => true,
}) }))
vi.mock('~/stores/llmProviderConfig', () => ({ useLLMProviderConfigStore: () => ({
  fetchProvidersWithModels: vi.fn(async () => undefined), providersWithModelsForSelection: () => [], catalogSnapshot: () => ({ state: 'ready', refreshError: null }),
  models: () => [], modelConfigSchemaByIdentifier: () => null,
}) }))
const subject: BuiltApp = { id: 'a', name: 'Workshop Bookings', kind: 'app', folder: '/north', refused: false,
  state: 'building', task: 'Chapters', runId: 'original', projectId: 'p' }

describe('App Builder main page', () => {
  it('keeps the selection while the tab closes, follows its state and clears it on removal', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<div />' } }] })
    const global = { plugins: [pinia, router], components: { NuxtLink: RouterLink },
      stubs: { Icon: true },
      provide: { [START_SURFACE_SIDE as symbol]: { width: { value: 0 }, closeDrawer: io.closeDrawer, open: io.open } } }
    // The test double publishes the next list; consumers see only the store's readonly view.
    const built: { apps: BuiltApp[] } = useBuiltAppsStore()
    const store = useAppBuilderStore()
    built.apps = [
      { ...subject, name: 'Garden Notes', id: 'notes', runId: null, state: 'ready' },
      { ...subject, name: 'Star Map', id: 'stars', runId: null, state: 'new' },
      { ...subject, name: 'Word Cards', id: 'words', runId: null, state: 'refused', refused: true },
      { ...subject, task: 'Adding a waiting list' },
    ]
    const main = mount(AppBuilderMain, { global, attachTo: document.body })
    await flushPromises()
    expect(main.get('textarea').attributes('placeholder')).toBe('Which app do you want?')
    expect(main.find('[data-test=builder-current]').exists()).toBe(false)
    const ways = () => main.get('[data-test=builder-info]').findAll('h2').map(heading => heading.text())
    const improve = () => main.get('[data-test=builder-info] section:last-child p').element.textContent
    expect(ways()).toEqual(['Create', 'Improve'])
    expect(improve()).toBe('Drag and drop one of your apps.\nSay what to add or change.')
    try {
      await localizationRuntime.setPreference('zh-CN')
      await nextTick()
      expect(ways()).toEqual(['新建', '改进'])
      expect(improve()).toBe('把你的应用拖进来，\n说说想加什么、改什么。')
    } finally {
      await localizationRuntime.setPreference('en')
    }
    await main.get('[data-test=app-builder-choose-app]').trigger('click')
    expect(io.open).toHaveBeenCalledOnce()
    const tab = mount(AppBuilderApps, { global })
    expect(tab.findAll('[data-test=app-builder-open]')).toHaveLength(3)
    expect(tab.text()).toContain('Building: Adding a waiting list')
    await tab.get('[data-test=app-builder-open]').trigger('click')
    expect(io.openApplication).toHaveBeenCalledWith('notes')
    expect(store.subject).toBeNull()
    await tab.get('[data-test=app-builder-app-a] button').trigger('click')
    expect(io.closeDrawer).toHaveBeenCalledOnce()
    tab.unmount()
    expect(main.get('textarea').attributes('placeholder')).toBe('What should be different?')
    const footer = ['chat-workspace-trigger', 'chat-approval-toggle', 'chat-model-trigger']
    for (const id of footer) expect(main.find('[data-test=' + id + ']').exists()).toBe(false)
    await main.get('[data-test=builder-idea-going]').trigger('click')
    expect(store.draft!.context.requirement).toBe('How is it going?')
    built.apps = [{ ...subject, name: 'Books', state: 'ready', runId: null }]
    await nextTick()
    expect(main.get('[data-test=builder-chip]').text()).toContain('Books')
    for (const id of footer) expect(main.find('[data-test=' + id + ']').exists()).toBe(true)
    built.apps = []
    await nextTick()
    expect(main.find('[data-test=builder-chip]').exists()).toBe(false)
    expect(ways()).toEqual(['Create'])
    expect(io.release).not.toHaveBeenCalled()
    main.unmount()
    expect(io.release).toHaveBeenCalledOnce()
  })
})
