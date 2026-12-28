import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const h = vi.hoisted(() => ({ add: null as any }))
vi.mock('~/composables/useAddWithAccessCode', () => ({ useAddWithAccessCode: () => ({ add: (...args: unknown[]) => h.add(...args) }) }))

import PrivateNetworkCard from '../../PrivateNetworkCard.vue'
import ProviderSwitchDialog from '../../ProviderSwitchDialog.vue'
import VpnFoundCard from '../../VpnFoundCard.vue'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { useOwnVpnStore, type OwnVpnStatus, type SwitchPreview } from '~/stores/ownVpnStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { EMBEDDED_ENTRY_ID } from '~/types/node'

/**
 * autobyteus-736 (UI/UX spec own-vpn-736, UIS-002, UIS-004, UIS-005): the Private network card with a routed provider
 * (Your VPN), Found on your VPN and the provider switch dialog, against their stores. Addresses and names are made up.
 */
const OWN_VPN = 'private-network-own-vpn'
const TAILSCALE = 'private-network-tailscale'
const VPN = { address: '10.77.0.2', range: '10.77.0.0/24', interface: 'utun4' }
const OTHER = { address: '10.9.0.4', range: '10.9.0.0/24', interface: 'utun5' }
const provider = (id: string, name: string, item: Record<string, unknown>) =>
  ({ id, name, description: '', translations: null, provides: 'private-network', networkKind: id === OWN_VPN ? 'routed' : null, state: 'installed', ...item })
const setProviders = (ownVpn: Record<string, unknown>, tailscale: Record<string, unknown> | null = null) => {
  const extensions = useExtensionsStore()
  extensions.list = { catalog: 'verified', extensions: [provider(OWN_VPN, 'Your VPN', ownVpn), ...(tailscale ? [provider(TAILSCALE, 'Tailscale', tailscale)] : [])] } as never
  vi.spyOn(extensions, 'refresh').mockResolvedValue()
}
const ON = { enabled: true, ready: true, starting: false }

describe('Private network card with Your VPN (UIS-002)', () => {
  let network: ReturnType<typeof usePrivateNetworkNodesStore>
  let vpn: ReturnType<typeof useOwnVpnStore>
  const withStatus = (status: OwnVpnStatus | null) => {
    vpn.status = status
    vi.spyOn(vpn, 'refresh').mockImplementation(async () => { vpn.status = status })
  }
  beforeEach(() => {
    network = usePrivateNetworkNodesStore()
    vi.spyOn(network, 'load').mockResolvedValue()
    network.overview = { state: 'notJoined', message: 'Not in use.', machine: null, machines: [] }
    vpn = useOwnVpnStore()
    vi.spyOn(vpn, 'look').mockResolvedValue()
    setProviders(ON)
  })

  it('VIS-005 one VPN: provider line, found text, help and the primary Use this network, which uses it', async () => {
    withStatus({ state: 'found', vpn: null, offers: [VPN], previous: null })
    const useNetwork = vi.spyOn(vpn, 'useNetwork').mockResolvedValue(false)
    const wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    await flushPromises()
    expect(wrapper.get('[data-testid="private-network-provider"]').text()).toBe('Provider: Your VPN')
    expect(wrapper.get('[data-testid="private-network-setup-text"]').text()).toBe('Connected to a VPN at 10.77.0.2 (10.77.0.0/24).')
    expect(wrapper.text()).toContain('Use it so your other AutoByteus nodes on this VPN can reach this node.')
    expect(wrapper.find('[data-testid="private-network-setup-link"]').exists()).toBe(false)
    await wrapper.get('[data-testid="own-vpn-use"]').trigger('click')
    expect(useNetwork).toHaveBeenCalledWith('10.77.0.2')
  })

  it('VIS-024 VIS-026 VIS-022 several VPNs (one Use per line), a different VPN than before, a range not known', async () => {
    withStatus({ state: 'found', vpn: null, offers: [VPN, OTHER], previous: null })
    let wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    await flushPromises()
    expect(wrapper.text()).toContain('Connected to 2 VPNs. Use the one your other AutoByteus nodes are on.')
    expect(wrapper.get('[data-testid="own-vpn-offers"]').text()).toContain('10.9.0.4 · 10.9.0.0/24')
    expect(wrapper.find('[data-testid="own-vpn-use-10.9.0.4"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="own-vpn-use"]').exists()).toBe(false)

    withStatus({ state: 'changed', vpn: null, offers: [OTHER], previous: '10.77.0.0/24' })
    wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    await flushPromises()
    expect(wrapper.get('[data-testid="private-network-setup-text"]').text())
      .toBe('The VPN this node used (10.77.0.0/24) is not connected. A different VPN is connected at 10.9.0.4 (10.9.0.0/24).')

    withStatus({ state: 'found', vpn: null, offers: [{ ...VPN, range: null }], previous: null })
    wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    await flushPromises()
    expect(wrapper.get('[data-testid="private-network-setup-text"]').text()).toBe('Connected to a VPN at 10.77.0.2. Your VPN doesn’t say which addresses are on it.')
  })

  it('VIS-018 VIS-019 no VPN is a quiet setup line with no action; the VPN app off is amber', async () => {
    withStatus({ state: 'noVpn', vpn: null, offers: [], previous: null })
    let wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    await flushPromises()
    expect(wrapper.get('[data-testid="private-network-card-setup"]').text()).toContain('No VPN found on this computer. Connect your VPN app first, such as WireGuard or OpenVPN.')
    expect(wrapper.find('[data-testid="private-network-setup-link"]').exists()).toBe(false)
    withStatus({ state: 'vpnOff', vpn: null, offers: [], previous: '10.77.0.0/24' })
    wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    await flushPromises()
    const text = wrapper.get('[data-testid="private-network-setup-text"]')
    expect(text.text()).toBe('Your VPN app is not connected on this computer. Turn it on: this node uses the VPN again by itself.')
    expect(text.classes()).toContain('text-amber-900')
  })

  it('VIS-007 VIS-032 in use: "Your VPN · {address}", Visible on my VPN, and Switch to Tailscale when it is installed', async () => {
    setProviders(ON, { enabled: false, ready: false })
    network.overview = { state: 'joined', message: 'In use.', machine: null, machines: [] }
    withStatus({ state: 'using', vpn: { address: '10.77.0.2', range: '10.77.0.0/24' }, offers: [], previous: null })
    const wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    await flushPromises()
    expect(wrapper.get('[data-testid="private-network-line"]').text()).toContain('Your VPN · 10.77.0.2')
    expect(wrapper.get('#pn-findable-label').text()).toBe('Visible on my VPN')
    await wrapper.get('[data-testid="private-network-switch-provider"]').trigger('click')
    expect(wrapper.get('[data-testid="private-network-switch-provider"]').text()).toBe('Switch to Tailscale')
    expect(vpn.switchFor).toBe(TAILSCALE)
    expect(vpn.look).toHaveBeenCalled()
  })
})

describe('Found on your VPN (UIS-004)', () => {
  it('VIS-009 rows "{name} at {address}" with Control and Pair; VIS-029 VIS-023 too large / range unknown without Look again; VIS-028 empty', async () => {
    const vpn = useOwnVpnStore()
    vpn.status = { state: 'using', vpn: { address: '10.77.0.2', range: '10.77.0.0/24' }, offers: [], previous: null }
    vpn.found = [{ nodeId: 'srv_mini', name: 'mac-mini', address: 'http://10.77.0.3:29695' }]
    vpn.lookState = 'using'
    const network = usePrivateNetworkNodesStore()
    const requestPair = vi.spyOn(network, 'requestPair').mockResolvedValue('waiting')
    const wrapper = mount(VpnFoundCard)
    expect(wrapper.get('[data-testid="vpn-found-mac-mini"]').text()).toContain('mac-mini at 10.77.0.3:29695')
    await wrapper.get('[data-testid="vpn-pair-mac-mini"]').trigger('click')
    // autobyteus-944: a found row of a private network: its Pair shows in this row only.
    expect(requestPair.mock.calls[0]![0]).toEqual({ key: 'private:srv_mini', address: 'http://10.77.0.3:29695', nodeId: 'srv_mini', name: 'mac-mini' })
    await wrapper.get('[data-testid="vpn-control-mac-mini"]').trigger('click')
    expect(wrapper.get('[data-testid="vpn-control-form-mac-mini"]').text()).toContain('Paste the access code made on mac-mini')
    expect(wrapper.find('[data-testid="vpn-look-again"]').exists()).toBe(true)

    vpn.found = []
    vpn.lookState = 'tooLarge'
    vpn.status = { ...vpn.status, vpn: { address: '10.8.0.2', range: '10.8.0.0/16' } }
    await flushPromises()
    expect(wrapper.get('[data-testid="vpn-found-too-large"]').text()).toContain('Your VPN (10.8.0.0/16) is too large to look through.')
    expect(wrapper.find('[data-testid="vpn-look-again"]').exists()).toBe(false)
    vpn.lookState = 'rangeUnknown'
    await flushPromises()
    expect(wrapper.get('[data-testid="vpn-found-range-unknown"]').text()).toContain('Your VPN doesn’t say which addresses are on it')
    vpn.lookState = 'using'
    await flushPromises()
    expect(wrapper.get('[data-testid="vpn-found-empty"]').text()).toContain('a port other than 29695 or 8000')
  })
})

describe('Provider switch dialog (UIS-005)', () => {
  const open = async (preview: SwitchPreview, to = OWN_VPN) => {
    setProviders({ enabled: false, ready: false }, ON)
    const vpn = useOwnVpnStore()
    vpn.switchFor = null
    vi.spyOn(vpn, 'switchPreview').mockResolvedValue(preview)
    const switchTo = vi.spyOn(vpn, 'switchTo').mockResolvedValue({ ok: false, message: 'Tailscale did not connect within 60 s.' })
    const wrapper = mount(ProviderSwitchDialog, { attachTo: document.body })
    vpn.switchFor = to
    await flushPromises()
    return { wrapper, vpn, switchTo, body: () => document.body }
  }
  const dialogText = () => document.querySelector('[data-testid="provider-switch-dialog"]')?.textContent ?? ''
  const confirmButton = () => document.querySelector<HTMLButtonElement>('[data-testid="provider-switch-confirm"]')!

  it('VIS-033 to Your VPN: title, lead with the VPN, paired-over line; confirm runs the switch and shows its failure', async () => {
    const { wrapper, switchTo } = await open({ from: TAILSCALE, toRouted: true, vpn: { connected: true, address: '10.77.0.2', range: '10.77.0.0/24', several: 1, offers: [] },
      pairedOver: [{ nodeId: 'srv_b', name: 'linux-box' }], needsSetup: false, endsFor: [] })
    expect(dialogText()).toContain('Switch to Your VPN?')
    expect(dialogText()).toContain('stops using Tailscale and uses your VPN at 10.77.0.2 (10.77.0.0/24).')
    expect(document.querySelector('[data-testid="provider-switch-paired"]')?.textContent).toContain('Paired over Tailscale: linux-box.')
    expect(document.querySelector('[data-testid="provider-switch-keep"]')?.textContent).toContain('Tailscale stays installed.')
    expect(confirmButton().disabled).toBe(false)
    confirmButton().click()
    await flushPromises()
    expect(switchTo).toHaveBeenCalledWith(OWN_VPN, null)
    expect(document.querySelector('[data-testid="provider-switch-error"]')?.textContent).toBe('Tailscale did not connect within 60 s.')
    wrapper.unmount()
  })

  it('VIS-040 VIS-041 several VPNs: confirm stays disabled until one is chosen; VIS-042 no VPN: the notice, confirm disabled', async () => {
    let opened = await open({ from: TAILSCALE, toRouted: true, vpn: { connected: true, address: null, range: null, several: 2,
      offers: [{ address: '10.77.0.2', range: '10.77.0.0/24' }, { address: '10.9.0.4', range: '10.9.0.0/24' }] }, pairedOver: [], needsSetup: false, endsFor: [] })
    expect(dialogText()).toContain('2 VPNs are connected: choose the one your other AutoByteus nodes are on.')
    expect(confirmButton().disabled).toBe(true)
    const radio = document.querySelector<HTMLInputElement>('[data-testid="provider-switch-vpn-10.9.0.4"] input')!
    radio.click()
    await flushPromises()
    expect(confirmButton().disabled).toBe(false)
    confirmButton().click()
    await flushPromises()
    expect(opened.switchTo).toHaveBeenCalledWith(OWN_VPN, '10.9.0.4')
    opened.wrapper.unmount()

    opened = await open({ from: TAILSCALE, toRouted: true, vpn: { connected: false, address: null, range: null, several: 0, offers: [] }, pairedOver: [], needsSetup: false, endsFor: [] })
    expect(document.querySelector('[data-testid="provider-switch-no-vpn"]')?.textContent).toContain('Connect it first')
    expect(confirmButton().disabled).toBe(true)
    opened.wrapper.unmount()
  })

  it('VIS-039 VIS-043 a window that reaches the node over the network switched off is warned it may lose the node', async () => {
    const windowNode = useWindowNodeContextStore()
    const nodeStore = useNodeStore()
    nodeStore.nodes = [{ id: 'office', name: 'Office Mac', baseUrl: 'http://100.88.20.20:8000', nodeType: 'remote' }] as never
    windowNode.entryId = 'office'
    windowNode.nodeBaseUrl = 'http://100.88.20.20:8000'
    // Over Tailscale to Your VPN: the window reaches the node at its Tailscale address.
    let opened = await open({ from: TAILSCALE, toRouted: true, vpn: { connected: true, address: '10.77.0.2', range: '10.77.0.0/24', several: 1, offers: [] }, pairedOver: [], needsSetup: false, endsFor: [] })
    expect(document.querySelector('[data-testid="provider-switch-remote"]')?.textContent)
      .toContain('This window reaches Office Mac over Tailscale. If this computer isn’t on the same VPN, the window loses Office Mac after the switch.')
    opened.wrapper.unmount()
    // Over Your VPN back to Tailscale: an address in the VPN's range.
    nodeStore.nodes = [{ id: 'office', name: 'Office Mac', baseUrl: 'http://10.77.0.2:29695', nodeType: 'remote' }] as never
    windowNode.nodeBaseUrl = 'http://10.77.0.2:29695'
    opened = await open({ from: OWN_VPN, toRouted: false, vpn: { connected: true, address: '10.77.0.2', range: '10.77.0.0/24', several: 0, offers: [] }, pairedOver: [], needsSetup: false, endsFor: [] }, TAILSCALE)
    expect(document.querySelector('[data-testid="provider-switch-remote"]')?.textContent).toContain('This window reaches Office Mac over Your VPN.')
    opened.wrapper.unmount()
    // A window on a LAN address reaches the node either way: no warning.
    windowNode.nodeBaseUrl = 'http://192.168.2.40:29695'
    nodeStore.nodes = [{ id: 'office', name: 'Office Mac', baseUrl: 'http://192.168.2.40:29695', nodeType: 'remote' }] as never
    opened = await open({ from: OWN_VPN, toRouted: false, vpn: { connected: true, address: '10.77.0.2', range: '10.77.0.0/24', several: 0, offers: [] }, pairedOver: [], needsSetup: false, endsFor: [] }, TAILSCALE)
    expect(document.querySelector('[data-testid="provider-switch-remote"]')).toBeNull()
    opened.wrapper.unmount()
    windowNode.entryId = EMBEDDED_ENTRY_ID
    nodeStore.nodes = []
  })

  it('VIS-043 back to Tailscale: "stops using Your VPN and goes back to Tailscale"', async () => {
    const { wrapper } = await open({ from: OWN_VPN, toRouted: false, vpn: { connected: true, address: '10.77.0.2', range: '10.77.0.0/24', several: 0, offers: [] },
      pairedOver: [{ nodeId: 'srv_sam', name: 'sams-pc' }], needsSetup: false, endsFor: [] }, TAILSCALE)
    expect(dialogText()).toContain('Switch to Tailscale?')
    expect(dialogText()).toContain('stops using Your VPN and goes back to Tailscale.')
    expect(document.querySelector('[data-testid="provider-switch-paired"]')?.textContent).toContain('Paired over Your VPN: sams-pc.')
    wrapper.unmount()
  })
})
