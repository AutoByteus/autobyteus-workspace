import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, getActivePinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { UnavailableApplication } from '~/stores/applicationStore'
import { GET_APPLICATION_PACKAGES } from '~/graphql/applicationPackages'
import { GET_APPLICATION_LISTING } from '~/graphql/applicationListing'
import { ListApplications } from '~/graphql/queries/applicationQueries'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useApplicationListingStore } from '~/stores/applicationListingStore'
import { useApplicationsPageStore } from '~/stores/applicationsPageStore'
import { catalogAnswer, nodeApplication, nodeRefusedApplication, readApplicationCatalog } from '~/test-support/applicationCatalogFixture'
import Applications from '../../applications/index.vue'

const { navigate, query, windowNode } = vi.hoisted(() => ({
  query: vi.fn(),
  navigate: vi.fn(),
  windowNode: { connected: true, isEmbeddedWindow: true, bindingRevision: 1, entryId: 'node', waitForBoundBackendReady: async () => true },
}))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }))
mockNuxtImport('navigateTo', () => navigate)
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))
vi.mock('~/stores/nodeAccessStore', () => ({ useNodeAccessStore: () => ({ initialize: async () => {}, stateOf: () => windowNode.connected ? 'connected' : 'needs_connecting' }) }))
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ initializeRegistry: async () => {}, getEntryById: () => null }) }))

const todo = {
  name: 'Todo', listingId: 'acme/todo', version: '1.0.0', installedVersion: null, installedPackageId: null,
  icon: null, publisher: 'Acme', translations: null, description: null, updateAvailable: false, busy: false,
  needsNewerAutoByteus: false, madeForOlderAutoByteus: false, minimumAutoByteus: null,
}
const mountPage = () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: Applications }] })
  return mount(Applications, {
    attachTo: document.body,
    global: { plugins: [getActivePinia()!, router], stubs: { ApplicationIconTile: true } },
  })
}

const render = async (sourceKind: UnavailableApplication['sourceKind'], refusal: UnavailableApplication['refusal'] = 'INVALID') => {
  const page = useApplicationsPageStore()
  vi.spyOn(page, 'open').mockResolvedValue()
  const reload = vi.spyOn(page, 'reload').mockResolvedValue()
  const reinstall = vi.spyOn(page, 'reinstall').mockResolvedValue()
  await readApplicationCatalog(query, [nodeApplication({ id: 'notes', name: 'Notes' })], [nodeRefusedApplication({
    sourceKind, refusal, id: 'todo-id', name: 'Todo', packageId: 'pkg', installedVersion: '1.0.0', listingId: sourceKind === 'LISTING' ? 'acme/todo' : null,
  })])
  if (sourceKind === 'LISTING') {
    useApplicationListingStore().listing = {
      status: 'VERIFIED', items: [{ ...todo, installedVersion: '1.0.0', installedPackageId: 'pkg' }],
    }
  }
  const wrapper = mountPage()
  return { wrapper, reload, reinstall }
}
enableAutoUnmount(afterEach)

describe('Applications recovery actions', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    windowNode.connected = true
    windowNode.isEmbeddedWindow = true
    navigate.mockReset()
    query.mockReset()
  })

  describe('while another window installs applications', () => {
    const notice = async (installedApplicationsRevision: number, nodeInstanceId = 'node') => {
      useRunningApplicationsStore().applyMessage({
        type: 'RUNNING_APPLICATIONS',
        payload: { applications: [], stoppedApplicationIds: [], installedApplicationsRevision, nodeInstanceId },
      })
      await flushPromises()
    }
    const folder = { packageId: 'shelf', displayName: 'Shelf', sourceKind: 'LOCAL_PATH', isRemovable: true }
    const books = nodeApplication({ id: 'books', name: 'Books', packageId: folder.packageId })
    const ownerReads = () => query.mock.calls.map(([request]) => request).filter(request => request.query !== ListApplications)
    let installed: boolean
    beforeEach(async () => {
      installed = false
      await notice(0)
      query.mockImplementation(async ({ query: operation }) => {
        if (operation === ListApplications) return catalogAnswer(installed ? [books, nodeApplication({ id: 'todo', name: 'Todo' })] : [])
        if (operation === GET_APPLICATION_PACKAGES) return { data: { applicationPackages: installed ? [folder] : [] } }
        if (operation === GET_APPLICATION_LISTING) {
          const item = installed ? { ...todo, installedPackageId: 'pkg-todo', installedVersion: todo.version } : todo
          return { data: { applicationListing: { status: 'VERIFIED', items: [item] } } }
        }
        throw new Error('Unexpected query')
      })
    })

    it('updates the source and menu, and no longer offers the installed listing; stops on leaving', async () => {
      const wrapper = mountPage()
      await flushPromises()
      expect(wrapper.get('[data-testid="applications-available"]').text()).toContain('Todo')
      query.mockClear()
      installed = true
      await notice(1)
      const card = wrapper.get('[data-testid="application-card"]')
      expect(card.text()).toContain('Books')
      expect(card.get('[data-testid="application-card-source"]').text()).toContain('From a folder')
      await card.get('[data-testid="application-card-menu-button"]').trigger('click')
      const menu = document.querySelectorAll('[data-testid="application-card-menu"] [role="menuitem"]')
      expect(Array.from(menu, item => item.getAttribute('data-testid'))).toEqual([
        'application-card-settings', 'application-card-reload', 'application-card-remove',
      ])
      expect(wrapper.find('[data-testid="application-available-install"]').exists()).toBe(false)
      expect(ownerReads()).toContainEqual(expect.objectContaining({ query: GET_APPLICATION_LISTING, variables: { refresh: false } }))
      expect(ownerReads()).toHaveLength(2)
      query.mockClear()
      await notice(1)
      expect(ownerReads()).toHaveLength(0)
      installed = false
      await notice(1, 'restarted')
      expect(wrapper.get('[data-testid="applications-available"]').text()).toContain('Todo')
      expect(ownerReads()).toHaveLength(2)
      wrapper.unmount()
      query.mockClear()
      await notice(2, 'restarted')
      expect(ownerReads()).toHaveLength(0)
    })

    it('stops watching when open and close have different Pinia action proxies', async () => {
      const page = useApplicationsPageStore()
      await new Proxy(page, {}).open()
      new Proxy(page, {}).close()
      query.mockClear()
      await notice(1)
      expect(ownerReads()).toHaveLength(0)
    })

    it('refreshes just the catalog without owner access', async () => {
      windowNode.connected = false
      windowNode.isEmbeddedWindow = false
      const wrapper = mountPage()
      await flushPromises()
      installed = true
      await notice(1)
      expect(wrapper.get('[data-testid="application-card"]').text()).toContain('Books')
      expect(ownerReads()).toHaveLength(0)
    })

    it.each([false, true])('a notice overtakes opening reads (leave before the answers: %s)', async (leave) => {
      const answer = query.getMockImplementation()!
      let finish!: () => void
      const pending = new Promise<void>(resolve => { finish = resolve })
      query.mockImplementation(async request => {
        const response = await answer(request)
        if (request.query !== ListApplications && !installed) await pending
        return response
      })
      const wrapper = mountPage()
      await flushPromises()
      expect(ownerReads()).toHaveLength(2)
      installed = true
      await notice(1)
      if (leave) wrapper.unmount()
      finish()
      await flushPromises()
      if (leave) {
        expect(ownerReads()).toHaveLength(2)
        return
      }
      expect(wrapper.get('[data-testid="application-card-source"]').text()).toContain('From a folder')
      expect(wrapper.find('[data-testid="application-available-install"]').exists()).toBe(false)
      expect(ownerReads()).toHaveLength(4)
    })
  })

  it('keeps Available usable while focus reads the first installation', async () => {
    vi.spyOn(useApplicationsPageStore(), 'open').mockResolvedValue()
    await readApplicationCatalog(query, [])
    useApplicationListingStore().listing = { status: 'VERIFIED', items: [todo] }
    const wrapper = mountPage()
    const install = wrapper.get('[data-testid="application-available-install"]').element as HTMLButtonElement
    install.focus()
    let finish!: (answer: ReturnType<typeof catalogAnswer>) => void
    query.mockReturnValue(new Promise<ReturnType<typeof catalogAnswer>>((resolve) => { finish = resolve }))

    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    expect(wrapper.get('[data-testid="applications-available"]').text()).toContain('Todo')
    expect(document.activeElement).toBe(install)

    finish(catalogAnswer([nodeApplication({ id: 'briefs', name: 'Brief Studio' })]))
    await flushPromises()
    expect(wrapper.get('[data-testid="application-card"]').text()).toContain('Brief Studio')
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
