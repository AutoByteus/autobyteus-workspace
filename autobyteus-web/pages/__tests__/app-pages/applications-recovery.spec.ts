import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useApplicationStore, type UnavailableApplication } from '~/stores/applicationStore'
import { useApplicationListingStore } from '~/stores/applicationListingStore'
import { useApplicationsPageStore } from '~/stores/applicationsPageStore'
import Applications from '../../applications/index.vue'

const { navigate, windowNode } = vi.hoisted(() => ({
  navigate: vi.fn(),
  windowNode: { isEmbeddedWindow: true, bindingRevision: 1, entryId: 'node' },
}))
mockNuxtImport('navigateTo', () => navigate)
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))
vi.mock('~/stores/nodeAccessStore', () => ({ useNodeAccessStore: () => ({ stateOf: () => 'connected' }) }))
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ initializeRegistry: async () => {}, getEntryById: () => null }) }))

const render = (sourceKind: UnavailableApplication['sourceKind'], refusal: UnavailableApplication['refusal'] = 'INVALID') => {
  const page = useApplicationsPageStore()
  vi.spyOn(page, 'open').mockResolvedValue()
  const reload = vi.spyOn(page, 'reload').mockResolvedValue()
  const reinstall = vi.spyOn(page, 'reinstall').mockResolvedValue()
  useApplicationStore().unavailableApplications = [{
    sourceKind, refusal, id: 'todo-id', name: 'Todo', packageId: 'pkg', removable: true, detail: null,
    fileName: null, installedVersion: '1.0.0', listingId: sourceKind === 'LISTING' ? 'acme/todo' : null,
  }]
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

  it.each([[true, '/settings?section=updates'], [false, '/nodes']] as const)('opens host updates (embedded: %s)', async (embedded, path) => {
    windowNode.isEmbeddedWindow = embedded
    const { wrapper } = render('FILE', 'NEEDS_NEWER_AUTOBYTEUS')
    await wrapper.get('[data-testid="application-unavailable-updateAutoByteus"]').trigger('click')
    expect(navigate).toHaveBeenCalledWith(path)
  })

  it('reinstalls by listing ID', async () => {
    const { wrapper, reinstall } = render('LISTING')
    await wrapper.get('[data-testid="application-unavailable-reinstall"]').trigger('click')
    expect(reinstall).toHaveBeenCalledWith('acme/todo')
  })

  it('reloads a folder by package ID', async () => {
    const { wrapper, reload } = render('LOCAL_PATH')
    await wrapper.get('[data-testid="application-unavailable-reinstall"]').trigger('click')
    expect(reload).toHaveBeenCalledWith('pkg')
  })

  it('opens the normal install dialog at the path field', async () => {
    const { wrapper, reload, reinstall } = render('FILE')
    await wrapper.get('[data-testid="application-unavailable-reinstall"]').trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('[data-testid="application-path-input"]').element)
    expect(reinstall).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })
})
