import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { UnavailableApplication } from '~/stores/applicationStore'
import { useApplicationListingStore } from '~/stores/applicationListingStore'
import { useApplicationsPageStore } from '~/stores/applicationsPageStore'
import { catalogAnswer, nodeApplication, nodeRefusedApplication, readApplicationCatalog } from '~/test-support/applicationCatalogFixture'
import Applications from '../../applications/index.vue'

const { navigate, query, windowNode } = vi.hoisted(() => ({
  query: vi.fn(),
  navigate: vi.fn(),
  windowNode: { isEmbeddedWindow: true, bindingRevision: 1, entryId: 'node', waitForBoundBackendReady: async () => true },
}))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }))
mockNuxtImport('navigateTo', () => navigate)
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))
vi.mock('~/stores/nodeAccessStore', () => ({ useNodeAccessStore: () => ({ stateOf: () => 'connected' }) }))
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ initializeRegistry: async () => {}, getEntryById: () => null }) }))

const render = async (sourceKind: UnavailableApplication['sourceKind'], refusal: UnavailableApplication['refusal'] = 'INVALID') => {
  const page = useApplicationsPageStore()
  vi.spyOn(page, 'open').mockResolvedValue()
  const reload = vi.spyOn(page, 'reload').mockResolvedValue()
  const reinstall = vi.spyOn(page, 'reinstall').mockResolvedValue()
  await readApplicationCatalog(query, [nodeApplication({ id: 'notes', name: 'Notes' })], [nodeRefusedApplication({
    sourceKind, refusal, id: 'todo-id', name: 'Todo', packageId: 'pkg', installedVersion: '1.0.0', listingId: sourceKind === 'LISTING' ? 'acme/todo' : null,
  })])
  if (sourceKind === 'LISTING') {
    useApplicationListingStore().listing = { status: 'VERIFIED', items: [{
      name: 'Todo', listingId: 'acme/todo', version: '1.0.0', installedVersion: '1.0.0', installedPackageId: 'pkg',
      icon: null, publisher: 'Acme', translations: null, description: null, updateAvailable: false, busy: false,
      needsNewerAutoByteus: false, madeForOlderAutoByteus: false, minimumAutoByteus: null,
    }] }
  }
  const wrapper = mount(Applications, { attachTo: document.body, global: { stubs: { ApplicationIconTile: true } } })
  return { wrapper, reload, reinstall }
}
enableAutoUnmount(afterEach)

describe('Applications recovery actions', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    windowNode.isEmbeddedWindow = true
    navigate.mockReset()
  })

  it('rereads on focus, keeps cards through a failed read and stops listening on leaving', async () => {
    const { wrapper } = await render('FILE')
    const page = useApplicationsPageStore()
    const read = vi.spyOn(page, 'readInstalled')
    const listing = vi.spyOn(useApplicationListingStore(), 'read')
    query.mockRejectedValue(new Error('Cannot reach the node'))
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    expect(wrapper.text()).toContain('Cannot reach the node')
    expect(wrapper.text()).toContain('Todo')
    await wrapper.get('[data-testid="application-card"] > button').trigger('click')
    expect(navigate).toHaveBeenCalledWith('/applications/notes')
    query.mockResolvedValue({ data: {
      ...catalogAnswer([nodeApplication({ id: 'briefs', name: 'Brief Studio' })]).data,
      applicationPackages: [],
    } })
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    expect(wrapper.text()).not.toContain('Cannot reach the node')
    expect(wrapper.text()).toContain('Brief Studio')
    expect(listing).not.toHaveBeenCalled()
    wrapper.unmount()
    window.dispatchEvent(new Event('focus'))
    expect(read).toHaveBeenCalledTimes(2)
  })

  it.each([[true, '/settings?section=updates'], [false, '/nodes']] as const)('opens host updates (embedded: %s)', async (embedded, path) => {
    windowNode.isEmbeddedWindow = embedded
    const { wrapper } = await render('FILE', 'NEEDS_NEWER_AUTOBYTEUS')
    await wrapper.get('[data-testid="application-unavailable-updateAutoByteus"]').trigger('click')
    expect(navigate).toHaveBeenCalledWith(path)
  })

  it('reinstalls by listing ID', async () => {
    const { wrapper, reinstall } = await render('LISTING')
    await wrapper.get('[data-testid="application-unavailable-reinstall"]').trigger('click')
    expect(reinstall).toHaveBeenCalledWith('acme/todo')
  })

  it('reloads a folder by package ID', async () => {
    const { wrapper, reload } = await render('LOCAL_PATH')
    await wrapper.get('[data-testid="application-unavailable-reinstall"]').trigger('click')
    expect(reload).toHaveBeenCalledWith('pkg')
  })

  it('opens the normal install dialog at the path field', async () => {
    const { wrapper, reload, reinstall } = await render('FILE')
    await wrapper.get('[data-testid="application-unavailable-reinstall"]').trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('[data-testid="application-path-input"]').element)
    expect(reinstall).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })
})
