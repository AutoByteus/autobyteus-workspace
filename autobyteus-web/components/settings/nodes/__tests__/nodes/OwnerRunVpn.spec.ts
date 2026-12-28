import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const h = vi.hoisted(() => ({ push: null as any }))
vi.mock('vue-router', async (original) => ({
  ...(await original<typeof import('vue-router')>()),
  useRouter: () => ({ push: h.push }),
  useRoute: () => ({ query: {}, hash: '' }),
}))

import PrivateNetworkCard from '../../PrivateNetworkCard.vue'
import ProviderSwitchDialog from '../../ProviderSwitchDialog.vue'
import VpnFoundCard from '../../VpnFoundCard.vue'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { useOwnVpnStore, type SwitchOutcome, type SwitchPreview } from '~/stores/ownVpnStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { EMBEDDED_ENTRY_ID } from '~/types/node'

/**
 * autobyteus-945: the Nodes page and the provider switch with a VPN the owner runs (contract 6 `ownerRun`), against
 * their stores. Names and addresses are made up.
 */
const VPN = 'private-network-autobyteus'
const TAILSCALE = 'private-network-tailscale'
const provider = (id: string, name: string, item: Record<string, unknown>) => ({
  id, name, description: '', translations: null, provides: 'private-network', networkKind: null, state: 'installed',
  ownerRun: id === VPN, needsSetup: false, enabled: true, ready: true, starting: false, message: null, messageTranslations: null, ...item,
})
const setProviders = (vpn: Record<string, unknown>, tailscale: Record<string, unknown> | null = null) => {
  const extensions = useExtensionsStore()
  extensions.list = { catalog: 'verified', extensions: [provider(VPN, 'AutoByteus VPN', vpn), ...(tailscale ? [provider(TAILSCALE, 'Tailscale', tailscale)] : [])] } as never
  vi.spyOn(extensions, 'refresh').mockResolvedValue()
  return extensions
}
const MACHINE = { name: 'Home Mac', ip: '10.94.0.1', id: 'dev_server', account: null }
const overview = (over: Record<string, unknown> = {}) => ({
  state: 'joined', message: 'The VPN runs on this computer.', machine: MACHINE, machines: [], range: '10.94.0.0/24',
  server: { name: 'Home Mac', here: true, port: 51820, devices: [] }, ...over,
})

describe('Private network card with a VPN the owner runs', () => {
  let network: ReturnType<typeof usePrivateNetworkNodesStore>
  beforeEach(() => {
    network = usePrivateNetworkNodesStore()
    vi.spyOn(network, 'load').mockResolvedValue()
  })
  const card = async () => {
    const wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' }, global: { stubs: { NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } } })
    await flushPromises()
    return wrapper
  }

  it('VIS-040 not set up: says so and opens the extension\'s settings', async () => {
    setProviders({ ready: false, needsSetup: true })
    network.overview = overview({ state: 'notJoined', machine: null, server: null }) as never
    const wrapper = await card()
    expect(wrapper.get('[data-testid="private-network-provider"]').text()).toBe('Provider: AutoByteus VPN')
    expect(wrapper.get('[data-testid="private-network-setup-text"]').text()).toBe('Not set up yet.')
    const link = wrapper.get('[data-testid="private-network-setup-link"]')
    expect(link.text()).toBe('Open AutoByteus VPN')
    expect(link.attributes('href')).toBe(`/settings?section=extensions&extension=${VPN}`)
  })

  it('VIS-041 set up: this node\'s VPN address and Visible on my VPN', async () => {
    setProviders({})
    network.overview = overview() as never
    network.visibility = { privateNetwork: true, localNetwork: false }
    const wrapper = await card()
    expect(wrapper.get('[data-testid="private-network-line"]').text()).toBe('On AutoByteus VPN · 10.94.0.1.')
    const findable = wrapper.get('[data-testid="private-network-findable"]')
    expect(findable.text()).toContain('Visible on my VPN')
    expect(findable.text()).toContain('Only devices you added are on it.')
    expect(findable.get('[role="switch"]').attributes('aria-checked')).toBe('true')
  })

  it('not ready: the extension\'s own line', async () => {
    setProviders({ ready: false, message: 'Home Mac does not answer.' })
    network.overview = overview({ state: 'unreachable', machine: null }) as never
    const wrapper = await card()
    expect(wrapper.get('[data-testid="private-network-setup-text"]').text()).toBe('Home Mac does not answer.')
  })

  it('a request to pair names the node by its address: this VPN has no accounts', async () => {
    setProviders({})
    network.overview = overview({ machines: [{ name: 'Office PC', ip: '10.94.0.2', id: 'dev_office', account: null }] }) as never
    network.pending = [{ id: 'req_1', nodeId: 'srv_office', name: 'Office PC', address: 'http://10.94.0.2:8000', machine: 'dev_office', account: null }] as never
    const wrapper = mount(PrivateNetworkCard, { props: { part: 'requests' } })
    await flushPromises()
    const request = wrapper.get('[data-testid="private-network-request-Office PC"]')
    expect(request.text()).toContain('Office PC at 10.94.0.2:8000 wants to pair')
    expect(request.text()).not.toContain('added by')
  })

  it('VIS-043 Found on your VPN lists the network\'s computers, each with Control and Pair', async () => {
    setProviders({})
    network.foundOnPrivate = [{ nodeId: 'srv_office', name: 'Office PC', address: 'http://10.94.0.2:8000', mine: false, provider: VPN,
      machine: { id: 'dev_office', name: 'Office PC', account: null, sharedBy: null } }]
    const requestPair = vi.spyOn(network, 'requestPair').mockResolvedValue('waiting')
    const loadFound = vi.spyOn(network, 'loadFound').mockResolvedValue()
    const wrapper = mount(VpnFoundCard)
    expect(wrapper.text()).toContain('Found on your VPN')
    expect(wrapper.text()).toContain('AutoByteus nodes on your VPN that are in neither list above.')
    expect(wrapper.get('[data-testid="vpn-found-Office PC"]').text()).toContain('Office PC at 10.94.0.2:8000')
    expect(wrapper.find('[data-testid="vpn-control-Office PC"]').exists()).toBe(true)
    await wrapper.get('[data-testid="vpn-pair-Office PC"]').trigger('click')
    expect(requestPair.mock.calls[0]![0]).toEqual({ key: 'private:srv_office', address: 'http://10.94.0.2:8000', nodeId: 'srv_office', name: 'Office PC', machine: 'dev_office' })
    await wrapper.get('[data-testid="vpn-look-again"]').trigger('click')
    expect(loadFound).toHaveBeenCalled()

    network.foundOnPrivate = []
    await flushPromises()
    expect(wrapper.get('[data-testid="vpn-found-empty"]').text()).toBe('No other nodes on your VPN.')
  })
})

describe('Provider switch with a VPN the owner runs', () => {
  const preview = (over: Partial<SwitchPreview> = {}): SwitchPreview => ({
    from: TAILSCALE, toRouted: false, vpn: null, pairedOver: [], needsSetup: false, endsFor: [], ...over,
  })
  const open = async (to: string, value: SwitchPreview, outcome: SwitchOutcome = { ok: true }) => {
    const extensions = setProviders(to === VPN ? { enabled: false, ready: false, needsSetup: value.needsSetup } : {}, to === VPN ? {} : { enabled: false, ready: false })
    const network = usePrivateNetworkNodesStore()
    vi.spyOn(network, 'loadOverview').mockResolvedValue()
    vi.spyOn(network, 'load').mockResolvedValue()
    network.overview = overview(value.from === VPN ? {} : { range: null, server: null }) as never
    const vpn = useOwnVpnStore()
    vpn.switchFor = null
    vi.spyOn(vpn, 'switchPreview').mockResolvedValue(value)
    vi.spyOn(vpn, 'refresh').mockResolvedValue()
    vi.spyOn(vpn, 'look').mockResolvedValue()
    const switchTo = vi.spyOn(vpn, 'switchTo').mockResolvedValue(outcome)
    const wrapper = mount(ProviderSwitchDialog, { attachTo: document.body })
    vpn.switchFor = to
    await flushPromises()
    return { wrapper, extensions, switchTo }
  }
  const text = (testId: string) => document.querySelector(`[data-testid="${testId}"]`)?.textContent ?? ''
  const confirm = () => document.querySelector<HTMLButtonElement>('[data-testid="provider-switch-confirm"]')
  beforeEach(() => {
    h.push = vi.fn()
    useWindowNodeContextStore().entryId = EMBEDDED_ENTRY_ID
  })

  it('VIS-032 to one never set up: its lead; after the switch its settings open', async () => {
    const { wrapper, extensions, switchTo } = await open(VPN, preview({ needsSetup: true }))
    expect(text('provider-switch-dialog')).toContain('will stop using Tailscale. Then start or join the VPN in the settings of AutoByteus VPN.')
    confirm()!.click()
    await flushPromises()
    expect(switchTo).toHaveBeenCalledWith(VPN, null)
    expect(extensions.openPages[VPN]).toBe(true)
    expect(h.push).toHaveBeenCalledWith({ path: '/settings', query: { section: 'extensions', extension: VPN } })
    wrapper.unmount()
  })

  it('VIS-034 a window reaching the node only through the old provider cannot switch to one never set up', async () => {
    const nodeStore = useNodeStore()
    nodeStore.nodes = [{ id: 'office', name: 'Office Mac', baseUrl: 'http://100.88.20.20:8000', nodeType: 'remote' }] as never
    useWindowNodeContextStore().entryId = 'office'
    const { wrapper } = await open(VPN, preview({ needsSetup: true }))
    expect(text('provider-switch-no-vpn')).toContain('This window reaches Office Mac through Tailscale, so it would be cut off before you can set up AutoByteus VPN.')
    expect(confirm()).toBeNull()
    wrapper.unmount()
  })

  it('VIS-033 away from a server: names the devices; this computer\'s nodes at VPN addresses are lost from here', async () => {
    const nodeStore = useNodeStore()
    nodeStore.nodes = [{ id: 'office', name: 'Office PC', baseUrl: 'http://10.94.0.2:8000', nodeType: 'remote' },
      { id: 'other', name: 'On Tailscale', baseUrl: 'http://100.88.20.20:8000', nodeType: 'remote' }] as never
    const { wrapper } = await open(TAILSCALE, preview({ from: VPN, endsFor: ['Laptop', 'Pixel 9'] }))
    expect(text('provider-switch-ends')).toContain('The VPN ends for every device: Laptop, Pixel 9.')
    expect(text('provider-switch-controlled')).toContain('Office PC')
    expect(text('provider-switch-controlled')).not.toContain('On Tailscale')
    wrapper.unmount()
  })

  it('went back: the sentence for the cause, not the node\'s reason', async () => {
    const cause = { code: 'portInUse' as const, server: 'Home Mac', port: 51820 }
    const { wrapper } = await open(VPN, preview(), { ok: false, message: 'AutoByteus VPN did not start within 60 s.', cause })
    confirm()!.click()
    await flushPromises()
    expect(text('provider-switch-error')).toContain('Another program uses UDP port 51820, so')
    expect(text('provider-switch-error')).toContain('turn Tailscale off and turn AutoByteus VPN on.')
    expect(h.push).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
