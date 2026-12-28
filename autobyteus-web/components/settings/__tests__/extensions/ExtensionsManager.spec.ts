import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

/** Settings → Extensions for each kind of window (VIS-V1-01…V1-04, V13-01, V13-03; REQ-001, REQ-005, REQ-011). */
const { open, windowNode, access, entry, query } = vi.hoisted(() => ({
  open: vi.fn(),
  query: {} as { extension?: string; add?: string; renew?: string },
  windowNode: { isEmbeddedWindow: true, isWindowsOwnWindow: false, entryId: 'embedded-local' },
  access: { state: 'connected' as string | null },
  entry: { name: 'Embedded Node', baseUrl: 'http://127.0.0.1:29695' },
}))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ getEntryById: () => entry }) }))
vi.mock('vue-router', async (original) => ({ ...(await original<typeof import('vue-router')>()), useRouter: () => ({ push: vi.fn() }), useRoute: () => ({ query }) }))
vi.mock('~/stores/nodeAccessStore', () => ({ useNodeAccessStore: () => ({ initialize: vi.fn(async () => undefined), stateOf: () => access.state }) }))

import { useSharedFoldersStore } from '~/stores/sharedFoldersStore'
import { useManagedComputersStore } from '~/stores/managedComputersStore'
import ExtensionsManager from '../../ExtensionsManager.vue'
import { useWindowsSetupStore } from '~/stores/windowsSetupStore'
import { useExtensionsStore } from '~/stores/extensionsStore'

const render = () => mount(ExtensionsManager, { global: { stubs: { VoiceMicrophonePanel: true, ExtensionCard: { props: ['item','statusInPage'], template: '<div class="card" :data-status="statusInPage">{{ item.id }}<slot name="after-page" /></div>' }, ExtensionDialogs: { template: '<div />' }, NuxtLink: { template: '<a><slot /></a>' } } } })
const list = (catalog: string, ids: string[]) => ({ catalog, platform: 'darwin-arm64', extensions: ids.map((id) => ({ id })) })

describe('ExtensionsManager', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    Object.assign(windowNode, { isEmbeddedWindow: true, isWindowsOwnWindow: false, entryId: 'embedded-local' })
    Object.assign(entry, { name: 'Embedded Node', baseUrl: 'http://127.0.0.1:29695' })
    access.state = 'connected'
    ;(window as any).electronAPI = {}
    delete query.extension
    delete query.add
    delete query.renew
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

  it.each([
    [false, { name: 'KDE', version: null, session: 'wayland' }, 'This computer runs KDE with Wayland.'],
    [false, null, 'AutoByteus does not see a desktop here.'],
    [true, null, 'This computer runs Windows.'],
  ])('autobyteus-94: a card that needs a desktop gets the node\'s desktop and the window kind (Windows own window: %s)', async (windows, userDesktop, seen) => {
    windowNode.isWindowsOwnWindow = windows
    const store = useExtensionsStore()
    store.list = { catalog: 'verified', platform: 'linux-x64', userDesktop, extensions: [{
      id: 'desktop-control', name: 'Desktop Control', description: 'Works on your desktop.', translations: null, platforms: ['linux-x64'],
      agentTools: [], agentSkills: [], requiredDesktops: [{ name: 'GNOME', session: 'wayland', minVersion: '48' }],
      state: 'notAvailableHere', notAvailableReason: 'desktop', provides: null, catalogVersion: '2.0.1',
    }] } as any
    const wrapper = mount(ExtensionsManager, { global: { stubs: {
      ExtensionDialogs: { template: '<div />' }, ComputerEnginePanels: true, VoiceMicrophonePanel: true, NuxtLink: { template: '<a><slot /></a>' },
    } } })
    await flushPromises()
    expect(wrapper.get('[data-testid="extension-not-available-desktop-control"]').text())
      .toBe(`Works on GNOME 48 or newer with Wayland. ${seen}`)
  })

  describe.each([true, false])('DS-B10 own window, Windows=%s', (windows) => {
    it.each(['missing', 'no Linux build', 'off', 'on'])('engine: %s', async (scenario) => {
      windowNode.isWindowsOwnWindow = windows
      window.electronAPI.getYourAutoByteusInfo = vi.fn(async () => ({
        drive: 'D', diskBytes: 2e9, version: '1.0.0', wslNetworkingRequested: 'nat' as const, wslConfigNewerThanVm: false,
      }))
      useWindowsSetupStore().state = {
        step: 'ready', status: 'done', freshlySetUp: true, drive: 'D', drives: [], failure: null,
        steps: { wsl: 'done', download: 'done', setUp: 'done', start: 'done' }, progress: { doneBytes: 1, totalBytes: 1 },
      }
      const store = useExtensionsStore()
      const install = vi.spyOn(store, 'install').mockResolvedValue()
      const observe = vi.spyOn(useManagedComputersStore(), 'observe').mockReturnValue(vi.fn())
      const folders = useSharedFoldersStore()
      const refresh = vi.spyOn(folders, 'refresh').mockResolvedValue()
      const pick = vi.spyOn(folders, 'startPick').mockResolvedValue()
      folders.list = { added: [], maxAdded: 10, sharedRoot: { path: '/home/vncuser/AutoByteus-Shared', writable: true, canBeWritable: true, missing: false } }
      const missing = scenario === 'missing'
      const on = scenario === 'on'
      const installed = on || scenario === 'off'
      store.list = { catalog: 'verified', platform: windows ? 'linux-x64' : 'darwin-arm64', userDesktop: null, extensions: missing ? [] : [{
        id: 'computer-engine', provides: 'computer-engine', name: 'Catalog Engine', description: 'Computers',
        platforms: installed ? ['linux-x64', 'darwin-arm64'] : ['darwin-x64'],
        agentTools: [], agentSkills: [], requiredDesktops: [],
        state: installed ? 'installed' : 'notAvailableHere', notAvailableReason: installed ? null : 'platform',
        catalogVersion: '1.0.0', networkKind: null, translations: null, installedVersion: installed ? '1.0.0' : null,
        progress: null, enabled: installed ? on : null, ready: installed ? on : null,
        message: null, messageTranslations: null, turnOffWarning: null, ownerRun: false, needsSetup: false, removeWarning: null, starting: false, update: null, updateFailure: null, failureMessage: null,
      }] }
      query.extension = 'computer-engine'
      const originalScroll = Element.prototype.scrollIntoView
      const scroll = vi.fn()
      Element.prototype.scrollIntoView = scroll
      const wrapper = mount(ExtensionsManager, { attachTo: document.body, global: { stubs: {
        ExtensionDialogs: { template: '<div />' }, ExtensionPageFrame: true, ComputerDialogs: true,
      } } })
      try {
        await flushPromises()
        expect(open).toHaveBeenCalledOnce()
        expect(install).not.toHaveBeenCalled()
        expect(store.itemOf('computer-engine') === null).toBe(missing)
        expect(Boolean(store.openPages['computer-engine'])).toBe(installed)
        expect(wrapper.findAll('[data-testid="extension-card-computer-engine"]')).toHaveLength(Number(windows || !missing))
        expect(wrapper.findAll('[data-testid="computer-own"]')).toHaveLength(Number(windows))
        expect(wrapper.find('[data-testid="managed-computers"]').exists()).toBe(on)
        expect(wrapper.find('[data-testid="computers-new"]').exists()).toBe(on)
        expect(observe).toHaveBeenCalledTimes(Number(on))
        expect(refresh).toHaveBeenCalledTimes(Number(windows || on))
        expect(wrapper.find('[data-testid="shared-folders-list"]').exists()).toBe(windows || on)
        if (windows || on) {
          expect(scroll).toHaveBeenCalledWith({ block: 'start' })
          expect(wrapper.get('[data-testid="shared-folders-list"]').text()).toContain('AutoByteus-Shared')
          await wrapper.get('[data-testid="shared-folders-add"]').trigger('click')
          expect(pick).toHaveBeenCalledOnce()
        }
        if (!windows && missing) return
        const card = wrapper.get('[data-testid="extension-card-computer-engine"]')
        expect(card.find('[data-testid="extension-install-computer-engine"]').exists()).toBe(false)
        expect(card.find('[data-testid="extension-remove-computer-engine"]').exists()).toBe(installed)
        if (windows) expect(card.get('[data-testid="computer-own"]').text()).toContain('Your AutoByteus')
        if (missing) {
          expect(card.get('h3').text()).toBe('Computer Engine')
          expect(card.text()).toContain('Runs computers for you and your agents.')
          expect(card.get('[data-testid="extension-state-computer-engine"]').text()).toBe('Not available on this computer')
          expect(card.get('[data-testid="extension-not-available-computer-engine"]').text())
            .toBe('The Computer Engine is not available for this computer yet.')
        } else {
          expect(card.get('h3').text()).toBe('Catalog Engine')
          if (!installed) expect(card.get('[data-testid="extension-not-available-computer-engine"]').text())
            .toContain(windows ? 'Linux (x64)' : 'macOS (Apple silicon)')
        }
        if (windows && missing) {
          store.list = { catalog: 'unreachable', platform: 'linux-x64', userDesktop: null, extensions: [] }
          await flushPromises()
          expect(wrapper.find('[data-testid="extensions-catalog-offline"]').exists()).toBe(true)
          expect(wrapper.findAll('[data-testid="shared-folders-list"]')).toHaveLength(1)
          expect(store.itemOf('computer-engine')).toBeNull()
        }
        if (installed) {
          await card.get('[data-testid="extension-toggle-page-computer-engine"]').trigger('click')
          expect(card.find('[data-testid="shared-folders-list"]').exists()).toBe(windows)
          expect(card.findAll('[data-testid="computer-own"]')).toHaveLength(Number(windows))
        }
      } finally {
        wrapper.unmount()
        Element.prototype.scrollIntoView = originalScroll
      }
    })
  })

  it('only mounts the microphone panel on the dictation node, not on the node a phone uses', async () => {
    const store = useExtensionsStore()
    store.list = list('verified', ['voice-input']) as any
    const own = render()
    await flushPromises()
    expect(own.get('.card').attributes('data-status')).toBe('true')
    expect(own.find('voice-microphone-panel-stub').exists()).toBe(true)
    own.unmount()
    Object.assign(windowNode, { isEmbeddedWindow: false, entryId: 'docker-1' })
    entry.name = 'docker-node'
    const remote = render()
    await flushPromises()
    expect(remote.find('voice-microphone-panel-stub').exists()).toBe(false)
    expect(remote.get('[data-testid="extensions-voice-note"]').text()).toContain('Voice Input on docker-node is used by phones')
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

  describe('autobyteus-72 DS-003: a link with extension= brings that extension into view', () => {
    const scrolled: string[] = []
    let original: typeof Element.prototype.scrollIntoView
    let mounted: ReturnType<typeof mount> | null = null
    beforeEach(() => {
      scrolled.length = 0
      original = Element.prototype.scrollIntoView
      Element.prototype.scrollIntoView = function (this: Element) {
        scrolled.push(this.id || this.getAttribute('data-card') || this.tagName)
      }
    })
    afterEach(() => {
      mounted?.unmount()
      mounted = null
      Element.prototype.scrollIntoView = original
    })

    // Cards with the heading the page finds them by, and the engine's Shared folders inside its card.
    const show = async (extensions: unknown[]) => {
      const store = useExtensionsStore()
      store.list = { catalog: 'verified', platform: 'darwin-arm64', extensions } as any
      mounted = mount(ExtensionsManager, { attachTo: document.body, global: { stubs: {
        ExtensionCard: { props: ['item'], template: '<section :data-card="item.id"><h3 :id="`extension-title-${item.id}`">{{ item.id }}</h3><slot name="before-page" /></section>' },
        ComputerEnginePanels: { template: '<div id="shared-folders" />' }, VoiceMicrophonePanel: true,
        PrivateNetworkBlockedNotice: true, ExtensionDialogs: { template: '<div />' }, NuxtLink: { template: '<a><slot /></a>' },
      } } })
      await flushPromises()
      return store
    }
    const item = (id: string, state: string, extra: Record<string, unknown> = {}) => ({ id, state, enabled: state === 'installed', provides: null, ...extra })

    it('scrolls to a not installed extension’s card, not at the polls between, and opens and shows it once installed', async () => {
      query.extension = 'voice-input'
      const store = await show([item('voice-input', 'notInstalled')])
      expect(scrolled).toEqual(['voice-input'])
      expect(store.openPages['voice-input']).toBeFalsy()

      for (const state of ['notInstalled', 'installing', 'installing']) {
        store.list = { catalog: 'verified', platform: 'darwin-arm64', extensions: [item('voice-input', state)] } as any
        await flushPromises()
      }
      expect(scrolled).toEqual(['voice-input'])

      store.list = { catalog: 'verified', platform: 'darwin-arm64', extensions: [item('voice-input', 'installed')] } as any
      await flushPromises()
      expect(store.openPages['voice-input']).toBe(true)
      expect(scrolled).toEqual(['voice-input', 'voice-input'])

      store.list = { catalog: 'verified', platform: 'darwin-arm64', extensions: [item('voice-input', 'installed')] } as any
      await flushPromises()
      expect(scrolled).toHaveLength(2)
    })

    it('scrolls to the card once the wanted extension is known', async () => {
      query.extension = 'voice-input'
      const store = await show([])
      expect(scrolled).toEqual([])
      store.list = { catalog: 'verified', platform: 'darwin-arm64', extensions: [item('voice-input', 'notInstalled')] } as any
      await flushPromises()
      expect(scrolled).toEqual(['voice-input'])
    })

    it('shows another extension’s own card while the engine’s Shared folders are on the page', async () => {
      query.extension = 'private-network-tailscale'
      const store = await show([
        item('computer-engine', 'installed', { provides: 'computer-engine' }),
        item('private-network-tailscale', 'installed', { provides: 'private-network' }),
      ])
      expect(store.openPages['private-network-tailscale']).toBe(true)
      expect(scrolled).toEqual(['private-network-tailscale'])
    })

    describe('autobyteus-951: the page of a network the owner makes tells its height late', () => {
      beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) })
      afterEach(() => { vi.useRealTimers() })

      it.each([
        ['brought up once more', 'with no panel asked for', {}, 2],
        ['not moved again', 'when the link adds a phone', { add: 'phone' }, 1],
        ['not moved again', 'when the link makes a new code', { renew: 'dev_90bc' }, 1],
      ])('its card is %s %s', async (_outcome, _when, link, times) => {
        Object.assign(query, { extension: 'private-network-autobyteus' }, link)
        await show([item('private-network-autobyteus', 'installed', { provides: 'private-network', ownerRun: true })])
        await vi.advanceTimersByTimeAsync(500)
        expect(scrolled).toEqual(Array(times).fill('private-network-autobyteus'))
      })
    })

    it('shows the engine’s Shared folders when they are on the page, and else its card', async () => {
      query.extension = 'computer-engine'
      await show([item('computer-engine', 'installed', { provides: 'computer-engine' })])
      expect(scrolled).toEqual(['shared-folders'])
      mounted!.unmount()

      scrolled.length = 0
      await show([item('computer-engine', 'notInstalled', { provides: 'computer-engine' })])
      expect(scrolled).toEqual(['computer-engine'])
    })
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
