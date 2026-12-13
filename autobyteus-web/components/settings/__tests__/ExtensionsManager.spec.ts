import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

/** Settings → Extensions for each kind of window (VIS-V1-01…V1-04, V13-01, V13-03; REQ-001, REQ-005, REQ-011). */
const { open, windowNode, access, entry } = vi.hoisted(() => ({
  open: vi.fn(),
  windowNode: { isEmbeddedWindow: true, isWindowsOwnWindow: false, entryId: 'embedded-local' },
  access: { state: 'connected' as string | null },
  entry: { name: 'Embedded Node', baseUrl: 'http://127.0.0.1:29695' },
}))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ getEntryById: () => entry }) }))
// autobyteus-808: `?extension=` opens a card; these windows open the page without one.
vi.mock('vue-router', async (original) => ({ ...(await original<typeof import('vue-router')>()), useRouter: () => ({ push: vi.fn() }), useRoute: () => ({ query: {} }) }))
vi.mock('~/stores/nodeAccessStore', () => ({ useNodeAccessStore: () => ({ initialize: vi.fn(async () => undefined), stateOf: () => access.state }) }))

import ExtensionsManager from '../ExtensionsManager.vue'
import { useWindowsSetupStore } from '~/stores/windowsSetupStore'
import { useExtensionsStore } from '~/stores/extensionsStore'

const render = () => mount(ExtensionsManager, { global: { stubs: { ExtensionCard: { props: ['item'], template: '<div class="card">{{ item.id }}</div>' }, ExtensionDialogs: { template: '<div />' }, NuxtLink: { template: '<a><slot /></a>' } } } })
const list = (catalog: string, ids: string[]) => ({ catalog, platform: 'darwin-arm64', extensions: ids.map((id) => ({ id })) })

describe('ExtensionsManager', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    Object.assign(windowNode, { isEmbeddedWindow: true, isWindowsOwnWindow: false, entryId: 'embedded-local' })
    Object.assign(entry, { name: 'Embedded Node', baseUrl: 'http://127.0.0.1:29695' })
    access.state = 'connected'
    ;(window as any).electronAPI = {}
    open.mockReset()
    vi.spyOn(useExtensionsStore(), 'open').mockImplementation(open)
  })
  afterEach(() => { delete (window as any).electronAPI })

  it('this computer\'s window: the node line, the cards of its node, no voice note (V1-01)', async () => {
    const store = useExtensionsStore()
    store.list = list('verified', ['voice-input']) as any
    const wrapper = render()
    await flushPromises()
    expect(open).toHaveBeenCalledOnce()
    expect(wrapper.get('[data-testid="extensions-node-line"]').findAll('span').map((span) => span.text())).toEqual(['Extensions of', 'Embedded Node', '· this computer'])
    expect(wrapper.findAll('.card').map((card) => card.text())).toEqual(['voice-input'])
    expect(wrapper.find('[data-testid="extensions-voice-note"]').exists()).toBe(false)
  })

  it('DS-B10: first start keeps Your AutoByteus on the card even without a Linux engine build', async () => {
    windowNode.isWindowsOwnWindow = true
    window.electronAPI.getYourAutoByteusInfo = vi.fn(async () => ({
      drive: 'D', diskBytes: 2e9, version: '1.0.0', wslNetworkingRequested: 'nat' as const, wslConfigNewerThanVm: false,
    }))
    useWindowsSetupStore().state = {
      step: 'ready', status: 'done', freshlySetUp: true, drive: 'D', drives: [], failure: null,
      steps: { wsl: 'done', download: 'done', setUp: 'done', start: 'done' }, progress: { doneBytes: 1, totalBytes: 1 },
    }
    const store = useExtensionsStore()
    const install = vi.spyOn(store, 'install').mockResolvedValue()
    store.list = { catalog: 'verified', platform: 'linux-x64', extensions: [{
      id: 'computer-engine', provides: 'computer-engine', name: 'Computer Engine', description: 'Computers',
      platforms: ['darwin-arm64'], state: 'notAvailableHere', notAvailableReason: 'platform', catalogVersion: '1.0.0',
      networkKind: null, translations: null, installedVersion: null, progress: null, enabled: null, ready: null,
      message: null, starting: false, update: null, updateFailure: null, failureMessage: null,
    }] }
    const wrapper = mount(ExtensionsManager, { global: { stubs: { ExtensionDialogs: { template: '<div />' } } } })
    try {
      await flushPromises()
      expect(open).toHaveBeenCalledOnce()
      const card = wrapper.get('[data-testid="extension-card-computer-engine"]')
      expect(card.get('[data-testid="extension-not-available-computer-engine"]').text()).toContain('Linux (x64)')
      expect(card.get('[data-testid="computer-own"]').text()).toContain('Your AutoByteus')
      expect(card.find('[data-testid="extension-install-computer-engine"]').exists()).toBe(false)
      expect(install).not.toHaveBeenCalled()
    } finally {
      wrapper.unmount()
    }
  })

  it('a Docker node\'s window: its address, its own list, and the note that Voice Input belongs to this computer (V1-02)', async () => {
    Object.assign(windowNode, { isEmbeddedWindow: false, entryId: 'docker-1' })
    Object.assign(entry, { name: 'docker-node', baseUrl: 'http://127.0.0.1:8001' })
    useExtensionsStore().list = list('verified', []) as any
    const wrapper = render()
    await flushPromises()
    expect(wrapper.get('[data-testid="extensions-node-line"]').findAll('span').map((span) => span.text())).toEqual(['Extensions of', 'docker-node', '· 127.0.0.1:8001'])
    expect(wrapper.find('[data-testid="extensions-voice-note"]').exists()).toBe(true)
  })

  it('a node this desktop does not control: only the note with the link, and no request (V1-03)', async () => {
    Object.assign(windowNode, { isEmbeddedWindow: false, entryId: 'docker-1' })
    access.state = 'needs_connecting'
    const wrapper = render()
    await flushPromises()
    expect(open).not.toHaveBeenCalled()
    expect(wrapper.get('[data-testid="extensions-owner-note"]').text()).toContain('This AutoByteus does not control Embedded Node yet.')
    expect(wrapper.findAll('.card')).toHaveLength(0)
  })

  it('a browser window: the desktop-app note and no list (V1-04)', async () => {
    delete (window as any).electronAPI
    const wrapper = render()
    await flushPromises()
    expect(wrapper.find('[data-testid="extensions-browser-note"]').exists()).toBe(true)
    expect(open).not.toHaveBeenCalled()
  })

  it('says when the catalog could not be verified or reached; installed extensions are still listed (V13-01, V13-03)', async () => {
    const store = useExtensionsStore()
    store.list = list('unverified', ['voice-input']) as any
    const unverified = render()
    await flushPromises()
    expect(unverified.find('[data-testid="extensions-catalog-unverified"]').exists()).toBe(true)
    store.list = list('unreachable', ['voice-input']) as any
    const offline = render()
    await flushPromises()
    expect(offline.find('[data-testid="extensions-catalog-offline"]').exists()).toBe(true)
    expect(offline.findAll('.card')).toHaveLength(1)
  })

  it('autobyteus-737 AC-015: the network providers (by role, never by id) are grouped under "Network providers"; the others stay ungrouped', async () => {
    const store = useExtensionsStore()
    store.list = { catalog: 'verified', platform: 'darwin-arm64', extensions: [
      { id: 'private-network-tailscale', provides: 'private-network' }, { id: 'voice-input', provides: null },
      { id: 'another-network', provides: 'private-network' }, { id: 'private-network-lookalike', provides: null }] } as any
    const wrapper = render()
    await flushPromises()
    const group = wrapper.get('[data-testid="extensions-network-providers"]')
    expect(group.attributes('id')).toBe('network-providers')
    expect(group.get('h3').text()).toBe('Network providers')
    expect(group.findAll('.card').map((card) => card.text())).toEqual(['private-network-tailscale', 'another-network'])
    expect(wrapper.findAll('.card').map((card) => card.text())).toEqual(['voice-input', 'private-network-lookalike', 'private-network-tailscale', 'another-network'])
    // Without a provider in the list there is no group.
    store.list = list('verified', ['voice-input']) as any
    const plain = render()
    await flushPromises()
    expect(plain.find('[data-testid="extensions-network-providers"]').exists()).toBe(false)
  })

  describe('autobyteus-808 C-J: the failed Update of the Computer Engine', () => {
    // The card renders its notice slot here: the steps go under its message line.
    const renderCards = () => mount(ExtensionsManager, { global: { stubs: {
      ExtensionCard: { props: ['item'], template: '<div class="card">{{ item.id }}<slot name="notice" /></div>' },
      ComputerEnginePanels: { template: '<div />' }, ExtensionDialogs: { template: '<div />' }, NuxtLink: { template: '<a><slot /></a>' },
    } } })
    const engine = (updateFailure: { version: string; message: string } | null, overrides: Record<string, unknown> = {}) => ({
      id: 'computer-engine', provides: 'computer-engine', state: 'installed', installedVersion: '1.0.0', enabled: true, updateFailure, ...overrides,
    })
    const show = async (extensions: unknown[]) => {
      useExtensionsStore().list = { catalog: 'verified', platform: 'darwin-arm64', extensions } as any
      const wrapper = renderCards()
      await flushPromises()
      return wrapper
    }

    it('shows the steps with the version it tried, promising nothing about the installed one (SR-025)', async () => {
      const wrapper = await show([engine({ version: '1.0.1', message: 'The virtual machine did not start' })])
      const steps = wrapper.get('[data-testid="engine-update-steps"]')
      expect(steps.attributes('role')).toBe('alert')
      expect(steps.text()).toContain('The update to 1.0.1 did not finish. Nothing was deleted: your computers and their files are kept.')
      expect(steps.findAll('li').map((li) => li.text())).toEqual([
        'Press Update again.',
        'If it fails again, restart this computer, then press Update again.',
        'If it still fails, copy the line above when you ask for help.',
      ])
      expect(steps.text()).not.toContain('1.0.0')
    })

    it('shows no steps without a failed Update, nor for another extension that has one', async () => {
      expect((await show([engine(null)])).find('[data-testid="engine-update-steps"]').exists()).toBe(false)
      const other = { id: 'voice-input', provides: null, state: 'installed', installedVersion: '1.0.0', updateFailure: { version: '1.1.0', message: 'model download failed' } }
      expect((await show([other])).find('[data-testid="engine-update-steps"]').exists()).toBe(false)
    })
  })
})
