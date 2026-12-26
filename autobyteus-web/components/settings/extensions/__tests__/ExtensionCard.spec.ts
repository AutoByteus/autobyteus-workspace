import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ExtensionCard from '../ExtensionCard.vue'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { useOwnVpnStore } from '~/stores/ownVpnStore'
import { useManagedComputersStore } from '~/stores/managedComputersStore'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import type { ExtensionItem, UserDesktop } from '~/types/extensions'

/** The common extension card in each state of the list payload (VIS-V1…V13; ui-ux-spec card component). */
const item = (overrides: Partial<ExtensionItem> = {}): ExtensionItem => ({
  id: 'voice-input', name: 'Voice Input', description: 'Dictate instead of typing.', platforms: ['darwin-arm64', 'win32-x64'], agentTools: [], agentSkills: [], requiredDesktops: [], provides: null, networkKind: null,
  translations: { 'zh-CN': { name: '语音输入', description: '用说话代替打字。' } }, state: 'notInstalled', catalogVersion: '1.0.0',
  notAvailableReason: null, progress: null, installedVersion: null, enabled: null, ready: null, message: null, starting: false,
  messageTranslations: null, turnOffWarning: null, ownerRun: false, needsSetup: false, removeWarning: null,
  update: null, failureMessage: null, updateFailure: null, ...overrides,
})
const installed = (overrides: Partial<ExtensionItem> = {}) => item({ state: 'installed', installedVersion: '1.0.0', enabled: true, ready: true, message: 'Ready.', update: 'none', ...overrides })
const render = (value: ExtensionItem, options: { canInstall?: boolean; platform?: string; userDesktop?: UserDesktop | null; onWindows?: boolean } = {}) => mount(ExtensionCard, {
  props: {
    item: value, platform: options.platform ?? 'darwin-arm64', canInstall: options.canInstall ?? true,
    userDesktop: options.userDesktop ?? null, onWindows: options.onWindows ?? false,
  },
  global: { stubs: { ExtensionPageFrame: true } },
})
const text = (wrapper: ReturnType<typeof render>, id: string) => wrapper.get(`[data-testid="${id}"]`).text()

describe('ExtensionCard', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('statusInPage leaves one status line only when enabled and closed', async () => {
    const message = 'Checking the server'
    const wrapper = render(installed({ message }))
    await wrapper.setProps({ statusInPage: true })
    expect(wrapper.text()).toContain(message)
    await wrapper.get('[data-testid="extension-toggle-page-voice-input"]').trigger('click')
    expect(wrapper.text()).not.toContain(message)
    await wrapper.get('[data-testid="extension-toggle-page-voice-input"]').trigger('click')
    expect(wrapper.text()).toContain(message)
    await wrapper.setProps({ item: installed({ message, enabled: false }) })
    expect(wrapper.text()).not.toContain(message)
  })

  it('Not installed: name, catalog version, pill and Install, disabled without a verified catalog (V2-01, V13)', async () => {
    const store = useExtensionsStore()
    const install = vi.spyOn(store, 'install').mockResolvedValue()
    const wrapper = render(item())
    expect(text(wrapper, 'extension-version-voice-input')).toBe('1.0.0')
    expect(text(wrapper, 'extension-state-voice-input')).toBe('Not installed')
    await wrapper.get('[data-testid="extension-install-voice-input"]').trigger('click')
    expect(install).toHaveBeenCalledWith('voice-input')
    expect(render(item(), { canInstall: false }).get('[data-testid="extension-install-voice-input"]').attributes('disabled')).toBeDefined()
  })

  it('Installing: the extension\'s progress message, a percent only when it reports one (V2-02, V2-03)', () => {
    const moving = render(item({ state: 'installing', progress: { message: 'Preparing the speech model', percent: null } }))
    expect(text(moving, 'extension-state-voice-input')).toBe('Installing')
    expect(text(moving, 'extension-progress-voice-input')).toBe('Preparing the speech model')
    const counted = render(item({ state: 'installing', progress: { message: 'Downloading', percent: 35 } }))
    expect(text(counted, 'extension-progress-voice-input')).toContain('35%')
  })

  it('Installed and on, starting: spinner and "Installed and on." after this window installed it (V2-04, TR-001)', () => {
    const store = useExtensionsStore()
    store.justInstalled['voice-input'] = true
    const wrapper = render(installed({ starting: true, message: 'Getting ready: the speech model is loading (about 30 seconds).' }))
    expect(text(wrapper, 'extension-state-voice-input')).toBe('On')
    expect(wrapper.find('[data-testid="extension-starting-voice-input"]').exists()).toBe(true)
    expect(text(wrapper, 'extension-message-voice-input')).toBe('Installed and on. Getting ready: the speech model is loading (about 30 seconds).')
  })

  it('Ready says nothing more; Off is a pill and the switch; a start failure is Not ready with its reason (V2-05, V4, V12-02)', async () => {
    const ready = render(installed())
    expect(ready.find('[data-testid="extension-message-voice-input"]').exists()).toBe(false)
    const store = useExtensionsStore()
    const setEnabled = vi.spyOn(store, 'setEnabled').mockResolvedValue()
    const off = render(installed({ enabled: false }))
    expect(text(off, 'extension-state-voice-input')).toBe('Off')
    expect(off.get('[data-testid="extension-switch-voice-input"]').attributes('aria-checked')).toBe('false')
    await off.get('[data-testid="extension-switch-voice-input"]').trigger('click')
    expect(setEnabled).toHaveBeenCalledWith('voice-input', true)
    const failedStart = render(installed({ ready: false, message: 'Could not start: ffmpeg is missing' }))
    expect(text(failedStart, 'extension-state-voice-input')).toBe('Not ready')
    expect(text(failedStart, 'extension-message-voice-input')).toBe('Could not start: ffmpeg is missing')
  })

  it('Update available, failed update and an update that needs a newer AutoByteus (V9-01, AC-003, V13-05)', () => {
    const available = render(installed({ update: 'available', catalogVersion: '1.1.0' }))
    expect(text(available, 'extension-update-badge-voice-input')).toBe('1.1.0 available')
    expect(text(available, 'extension-update-voice-input')).toBe('Update to 1.1.0')
    const failed = render(installed({ update: 'available', catalogVersion: '1.1.0', message: 'Update to 1.1.0 failed: model download failed' }))
    expect(text(failed, 'extension-message-voice-input')).toBe('Update to 1.1.0 failed: model download failed')
    // The failed attempt keeps state and offers the same retry (AC-012 "no success on failure; explain, keep state and retry").
    expect(text(failed, 'extension-update-voice-input')).toBe('Update to 1.1.0')
    const newer = render(installed({ update: 'needsNewerAutoByteus', catalogVersion: '2.0.0' }))
    expect(text(newer, 'extension-update-needs-newer-app-voice-input')).toBe('2.0.0 needs a newer AutoByteus')
    expect(newer.find('[data-testid="extension-update-voice-input"]').exists()).toBe(false)
  })

  it('autobyteus-808 flow 5.9, AC-012: an ordinary extension\'s Update goes straight to the store; the Computer Engine\'s opens its confirm card instead', async () => {
    const update = vi.spyOn(useExtensionsStore(), 'update').mockResolvedValue()
    const ordinary = render(installed({ update: 'available', catalogVersion: '1.1.0' }))
    await ordinary.get('[data-testid="extension-update-voice-input"]').trigger('click')
    expect(update).toHaveBeenCalledWith('voice-input')
    const computers = useManagedComputersStore()
    expect(computers.updateAsk).toBe(false)
    const engine = render(installed({ id: 'computer-engine', name: 'Computer Engine', update: 'available', catalogVersion: '1.1.0' }))
    await engine.get('[data-testid="extension-update-computer-engine"]').trigger('click')
    expect(computers.updateAsk).toBe(true)
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('Failed: the reason, Install again, View log and Remove; no settings (V13-02, V12-01)', () => {
    const wrapper = render(item({ state: 'failed', failureMessage: 'The download of Voice Input 1.0.0 does not match the signed list of extensions (SHA-256).' }))
    expect(text(wrapper, 'extension-state-voice-input')).toBe('Failed')
    expect(text(wrapper, 'extension-failed-voice-input')).toContain('does not match the signed list')
    expect(text(wrapper, 'extension-reinstall-voice-input')).toBe('Install again')
    expect(wrapper.find('[data-testid="extension-log-voice-input"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="extension-toggle-page-voice-input"]').exists()).toBe(false)
  })

  it('Not available: names this computer\'s platform and the offered ones, or needs a newer AutoByteus (V1-05, V13-04)', () => {
    const platform = render(item({ state: 'notAvailableHere', notAvailableReason: 'platform' }), { platform: 'linux-arm64' })
    expect(text(platform, 'extension-state-voice-input')).toBe('Not available on this computer')
    expect(text(platform, 'extension-not-available-voice-input')).toBe('There is no build for this computer, Linux (ARM). Offered for macOS (Apple silicon), Windows (x64).')
    const contract = render(item({ state: 'notAvailableHere', notAvailableReason: 'newerAutoByteus', catalogVersion: '2.0.0' }))
    expect(text(contract, 'extension-state-voice-input')).toBe('Not available')
    expect(text(contract, 'extension-not-available-voice-input')).toBe('Needs a newer AutoByteus. Update AutoByteus to install Voice Input 2.0.0.')
  })

  it('autobyteus-94: needs a desktop that is not here: the pill, what it works on and what this computer runs, no Install', () => {
    const needsGnome = item({
      id: 'desktop-control', name: 'Desktop Control', translations: null, state: 'notAvailableHere', notAvailableReason: 'desktop',
      platforms: ['linux-x64'], requiredDesktops: [{ name: 'GNOME', session: 'wayland', minVersion: '48' }],
    })
    const onKde = render(needsGnome, { platform: 'linux-x64', userDesktop: { name: 'KDE', version: null, session: 'wayland' } })
    expect(text(onKde, 'extension-state-desktop-control')).toBe('Not available on this computer')
    expect(text(onKde, 'extension-not-available-desktop-control'))
      .toBe('Works on GNOME 48 or newer with Wayland. This computer runs KDE with Wayland.')
    expect(onKde.find('[data-testid="extension-install-desktop-control"]').exists()).toBe(false)
    expect(text(render(needsGnome, { platform: 'linux-x64', onWindows: true }), 'extension-not-available-desktop-control'))
      .toBe('Works on GNOME 48 or newer with Wayland. This computer runs Windows.')
  })

  it('Removing: pill and bar while this window\'s Remove runs, no footer (V10-02)', () => {
    const store = useExtensionsStore()
    store.pending['voice-input'] = 'remove'
    const wrapper = render(installed())
    expect(text(wrapper, 'extension-state-voice-input')).toBe('Removing')
    expect(text(wrapper, 'extension-progress-voice-input')).toBe('Removing')
    expect(wrapper.find('[data-testid="extension-log-voice-input"]').exists()).toBe(false)
  })

  it('autobyteus-834: the status line is shown in the app\'s language when the extension has it, else in English', () => {
    const shared = (message: string, messageTranslations: Record<string, string> | null) =>
      render(installed({ id: 'shared-file-system', name: 'Shared File System', provides: 'shared-file-system', message, messageTranslations }))
        .get('[data-testid="extension-message-shared-file-system"] span')
    const german = shared('Sharing projects with your other computers.', { 'zh-CN': '正在与你的其他电脑共享 projects。' })
    expect(german.text()).toBe('Sharing projects with your other computers.')
    expect(german.attributes('lang')).toBe('en')
    const translated = shared('Sharing projects with your other computers.', { en: 'Sharing projects (translated).' })
    expect(translated.text()).toBe('Sharing projects (translated).')
  })

  it('autobyteus-834: the switch asks first only when the extension says what stops; turning on never asks', async () => {
    const store = useExtensionsStore()
    const setEnabled = vi.spyOn(store, 'setEnabled').mockResolvedValue()
    const warning = { text: '{node} stops sharing projects.', translations: null }
    const busy = render(installed({ id: 'shared-file-system', provides: 'shared-file-system', turnOffWarning: warning }))
    await busy.get('[data-testid="extension-switch-shared-file-system"]').trigger('click')
    expect(setEnabled).not.toHaveBeenCalled()
    expect(store.turnOffFor).toBe('shared-file-system')
    const off = render(installed({ id: 'shared-file-system', provides: 'shared-file-system', enabled: false, turnOffWarning: warning }))
    await off.get('[data-testid="extension-switch-shared-file-system"]').trigger('click')
    expect(setEnabled).toHaveBeenCalledWith('shared-file-system', true)
    const idle = render(installed({ id: 'shared-file-system', provides: 'shared-file-system' }))
    await idle.get('[data-testid="extension-switch-shared-file-system"]').trigger('click')
    expect(setEnabled).toHaveBeenLastCalledWith('shared-file-system', false)
  })

  it('autobyteus-945: a network still to be set up is "Not set up", grey without a dot, its line not amber', () => {
    const vpn = installed({ id: 'private-network-autobyteus', name: 'AutoByteus VPN', provides: 'private-network', ownerRun: true, ready: false, needsSetup: true, message: 'Start a VPN here, or join one.' })
    const wrapper = render(vpn)
    const pill = wrapper.get('[data-testid="extension-state-private-network-autobyteus"]')
    expect(pill.text()).toBe('Not set up')
    expect(pill.classes()).toContain('bg-gray-100')
    expect(pill.findAll('span')).toHaveLength(0)
    expect(wrapper.get('[data-testid="extension-message-private-network-autobyteus"]').classes()).not.toContain('text-amber-800')
    const notReady = render(installed({ ...vpn, needsSetup: false, message: 'Home Mac does not answer.' }))
    expect(notReady.get('[data-testid="extension-state-private-network-autobyteus"]').text()).toBe('Not ready')
  })

  it('opens the extension\'s own page in place under the footer', async () => {
    const wrapper = render(installed())
    await wrapper.get('[data-testid="extension-toggle-page-voice-input"]').trigger('click')
    expect(wrapper.find('extension-page-frame-stub').exists()).toBe(true)
    expect(text(wrapper, 'extension-toggle-page-voice-input')).toBe('Hide settings')
  })

  it('autobyteus-770: in Docker the Computer Engine is "Not available on this node" with its name and no Install', () => {
    const wrapper = render(item({ id: 'computer-engine', name: 'Computer Engine', provides: 'computer-engine', state: 'notAvailableHere', notAvailableReason: 'container' }))
    expect(text(wrapper, 'extension-not-available-computer-engine')).toBe('This node runs in Docker; Computer Engine works for AutoByteus running directly on a computer.')
    expect(wrapper.find('[data-testid="extension-install-computer-engine"]').exists()).toBe(false)
  })

  it('autobyteus-736 VIS-031: in Docker Your VPN is "Not available on this node" with its reason and no Install', () => {
    const wrapper = render(item({ id: 'private-network-own-vpn', name: 'Your VPN', provides: 'private-network', networkKind: 'routed', state: 'notAvailableHere', notAvailableReason: 'container' }))
    expect(text(wrapper, 'extension-state-private-network-own-vpn')).toBe('Not available on this node')
    expect(text(wrapper, 'extension-not-available-private-network-own-vpn')).toBe('This node runs in Docker; Your VPN works for AutoByteus running directly on a computer.')
    expect(wrapper.find('[data-testid="extension-install-private-network-own-vpn"]').exists()).toBe(false)
  })

  it('autobyteus-736 VIS-038: turning a network provider on while another is on opens the switch dialog instead', async () => {
    const store = useExtensionsStore()
    const tailscale = installed({ id: 'private-network-tailscale', name: 'Tailscale', provides: 'private-network' })
    const ownVpn = installed({ id: 'private-network-own-vpn', name: 'Your VPN', provides: 'private-network', networkKind: 'routed', enabled: false, ready: false })
    store.list = { catalog: 'verified', platform: 'darwin-arm64', extensions: [tailscale, ownVpn] } as never
    const setEnabled = vi.spyOn(store, 'setEnabled').mockResolvedValue()
    await render(ownVpn).get('[data-testid="extension-switch-private-network-own-vpn"]').trigger('click')
    expect(setEnabled).not.toHaveBeenCalled()
    expect(useOwnVpnStore().switchFor).toBe('private-network-own-vpn')
    // Turning the provider that is on off is a plain Off.
    await render(tailscale).get('[data-testid="extension-switch-private-network-tailscale"]').trigger('click')
    expect(setEnabled).toHaveBeenCalledWith('private-network-tailscale', false)
  })

  it('says what an installed extension gives agents and which agents it is ticked for', () => {
    const definitions = useAgentDefinitionStore()
    const fetch = vi.spyOn(definitions, 'fetchAllAgentDefinitions').mockResolvedValue()
    const kit = { id: 'desktop-control', agentTools: ['a', 'b', 'c', 'd', 'e', 'f'], agentSkills: ['desktop-control'] }
    const unused = render(installed(kit))
    expect(text(unused, 'extension-gives-desktop-control')).toBe('6 tools and 1 skill')
    expect(text(unused, 'extension-used-by-desktop-control')).toBe('no agent yet')
    expect(fetch).toHaveBeenCalledOnce()

    definitions.agentDefinitions = [
      { id: 'operator', name: 'Computer Use Operator', extensionIds: ['desktop-control'] },
      { id: 'writer', name: 'Writer', extensionIds: [] },
      { id: 'helper', name: 'Helper', extensionIds: ['desktop-control'] },
    ] as never
    expect(text(render(installed(kit)), 'extension-used-by-desktop-control')).toBe('Computer Use Operator, Helper')
    expect(text(render(installed({ ...kit, agentTools: ['a'], agentSkills: [] })), 'extension-gives-desktop-control')).toBe('1 tool')
  })

  it('says nothing about agents for an extension without tools or skills, or one that is not installed', () => {
    vi.spyOn(useAgentDefinitionStore(), 'fetchAllAgentDefinitions').mockResolvedValue()
    expect(render(installed()).find('[data-testid="extension-kit-voice-input"]').exists()).toBe(false)
    expect(render(item({ agentTools: ['a'] })).find('[data-testid="extension-kit-voice-input"]').exists()).toBe(false)
  })
})
