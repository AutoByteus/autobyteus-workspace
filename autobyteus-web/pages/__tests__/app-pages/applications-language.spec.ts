import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import { useApplicationsPageStore } from '~/stores/applicationsPageStore'
import { nodeApplication, nodeRefusedApplication, readApplicationCatalog } from '~/test-support/applicationCatalogFixture'
import Applications from '../../applications/index.vue'

const { query, windowNode } = vi.hoisted(() => ({
  query: vi.fn(),
  windowNode: { isEmbeddedWindow: true, bindingRevision: 1, entryId: 'node', waitForBoundBackendReady: async () => true },
}))
mockNuxtImport('navigateTo', () => vi.fn())
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))
vi.mock('~/stores/nodeAccessStore', () => ({ useNodeAccessStore: () => ({ stateOf: () => 'connected' }) }))
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ initializeRegistry: async () => {}, getEntryById: () => null }) }))
enableAutoUnmount(afterEach)

/** autobyteus-1001 (UC-002, UC-003, UC-006; AC-003, AC-004, AC-007): the installed cards, runnable and refused, in AutoByteus's language. */
describe('Applications page in AutoByteus\'s language', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    await localizationRuntime.setPreference('en')
  })
  afterEach(async () => { await localizationRuntime.setPreference('en') })

  it('shows each installed application\'s translated name and description, sorted by the shown name, at once with the language', async () => {
    vi.spyOn(useApplicationsPageStore(), 'open').mockResolvedValue()
    await readApplicationCatalog(query, [
      nodeApplication({ id: 'anchor', name: 'Anchor', description: 'Hold on.', translations: { 'zh-CN': { name: '走走', description: '出去走走。' } } }),
      nodeApplication({ id: 'plain', name: 'Plain Probe', description: 'Only English.' }),
    ], [nodeRefusedApplication({ id: 'zebra', name: 'Zebra', translations: { 'zh-CN': { name: '安静' } } })])
    const wrapper = mount(Applications, { attachTo: document.body, global: { stubs: { ApplicationIconTile: true } } })
    await flushPromises()
    const order = (...names: string[]) => names.map((name) => wrapper.text().indexOf(name))
    const ascending = (positions: number[]) => positions.every((at, index) => at >= 0 && (index === 0 || at > positions[index - 1]!))

    expect(ascending(order('Anchor', 'Plain Probe', 'Zebra'))).toBe(true)
    expect(wrapper.text()).toContain('Hold on.')

    await localizationRuntime.setPreference('zh-CN')
    await flushPromises()
    expect(ascending(order('安静', '走走'))).toBe(true)
    expect(wrapper.text()).toContain('出去走走。')
    for (const english of ['Anchor', 'Hold on.', 'Zebra']) expect(wrapper.html(), english).not.toContain(english)
    expect(wrapper.text()).toContain('Plain Probe')
    expect(wrapper.text()).toContain('Only English.')

    await localizationRuntime.setPreference('en')
    await flushPromises()
    expect(ascending(order('Anchor', 'Plain Probe', 'Zebra'))).toBe(true)
    expect(query).toHaveBeenCalledTimes(1)
  })
})
