import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const h = vi.hoisted(() => ({ add: null as any }))
vi.mock('~/composables/useAddWithAccessCode', () => ({ useAddWithAccessCode: () => ({ add: (...args: unknown[]) => h.add(...args) }) }))

import PrivateNetworkCard from '../../PrivateNetworkCard.vue'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'

/**
 * extensions-ui-516 Part B with autobyteus-661 (UIS-004, UIS-005, UIS-008; TR-010, TR-012…TR-014): the private network's
 * parts of Manage Nodes against the node's store. Accounts, machines and IDs are made up.
 */
const ME = 'ryan@example.com'
const BOB_NODE = 'srv_bobBoxBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'
const MY_NODE = 'srv_myOtherMMMMMMMMMMMMMMMMMMMMMMMMMMMM'
const joined = {
  state: 'joined' as const, message: '',
  machine: { name: 'home-mac', ip: '100.64.1.2', id: 'm-home', account: ME },
  machines: [
    { name: 'bob-box', ip: '100.64.9.9', id: 'm-bob', account: 'bob@example.com', sharedBy: null, online: true },
    { name: 'mini', ip: '100.64.3.3', id: 'm-mini', account: ME, sharedBy: null, online: true },
  ],
}
const found = [
  { nodeId: BOB_NODE, name: 'bob-box', address: 'http://100.64.9.9:8000', mine: false, machine: { id: 'm-bob', name: 'bob-box', account: 'bob@example.com', sharedBy: null } },
  { nodeId: MY_NODE, name: 'mini', address: 'http://100.64.3.3:8000', mine: true, machine: { id: 'm-mini', name: 'mini', account: ME, sharedBy: null } },
]
/** The node's network extension, found by its role (autobyteus-737): Tailscale unless the test names another provider. */
const setExtension = (item: Record<string, unknown> | null) => {
  const extensions = useExtensionsStore()
  const network = { id: 'private-network-tailscale', name: 'Tailscale', description: '', translations: null, provides: 'private-network', ...item }
  extensions.list = item ? { catalog: 'verified', extensions: [{ id: 'voice-input', name: 'Voice Input', provides: null, state: 'installed', enabled: true }, network] } as never : null as never
  vi.spyOn(extensions, 'refresh').mockResolvedValue()
}

describe('PrivateNetworkCard', () => {
  let network: ReturnType<typeof usePrivateNetworkNodesStore>
  beforeEach(() => {
    network = usePrivateNetworkNodesStore()
    vi.spyOn(network, 'load').mockResolvedValue()
    network.overview = joined
    network.foundOnPrivate = found as never
    setExtension({ state: 'installed', enabled: true, ready: true })
    h.add = vi.fn(async () => ({ ok: true, nodeId: MY_NODE, name: 'mini' }))
  })

  it('AC-015 This node: only installed providers; none installed links to Extensions; installed but off; the network\'s own message while not ready', async () => {
    setExtension(null)
    network.overview = null
    let wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    // No network provider known (no list): none installed.
    expect(wrapper.get('[data-testid="private-network-card-setup"]').text()).toContain('No network provider is installed on this node.')
    const link = wrapper.get('[data-testid="private-network-setup-link"]')
    expect(link.text()).toBe('Install one in Extensions')
    expect(link.attributes('href') ?? link.attributes('to')).toBe('/settings?section=extensions#network-providers')
    expect(wrapper.find('[data-testid="private-network-provider"]').exists()).toBe(false)
    // A provider the catalog offers but this node has not installed is not shown here (installing is on the Extensions page).
    setExtension({ state: 'notInstalled', enabled: null, ready: null })
    wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    expect(wrapper.get('[data-testid="private-network-card-setup"]').text()).toContain('No network provider is installed on this node.')
    expect(wrapper.text()).not.toContain('Tailscale')
    setExtension({ state: 'installed', enabled: false, ready: false })
    wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    expect(wrapper.get('[data-testid="private-network-provider"]').text()).toBe('Provider: Tailscale')
    expect(wrapper.text()).toContain('Tailscale is installed but turned off on this node.')
    expect(wrapper.text()).toContain('Open Tailscale')
    expect(wrapper.text()).not.toContain('Private Network')
    setExtension({ state: 'installed', enabled: true, ready: false })
    network.overview = { ...joined, state: 'signedOut', message: 'Signed out of Tailscale. Sign in again.' }
    wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    expect(wrapper.get('[data-testid="private-network-card-notReady"]').text()).toContain('Signed out of Tailscale. Sign in again.')
    // Right after Install or On, while the extension starts: its own message, not "turned off".
    setExtension({ state: 'installed', enabled: false, ready: false, starting: true, message: 'Starting the network program…' })
    wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    expect(wrapper.get('[data-testid="private-network-card-notReady"]').text()).toContain('Starting the network program…')
  })

  it('TR-010 joined: the network line and "Visible on my private network" switches this node\'s visibility', async () => {
    const setVisibility = vi.spyOn(network, 'setVisibility').mockResolvedValue('ok')
    const wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    expect(wrapper.text()).toContain(`Tailscale · ${ME}`)
    await wrapper.get('[data-testid="private-network-findable-switch"]').trigger('click')
    expect(setVisibility).toHaveBeenCalledWith({ privateNetwork: true })
  })

  it('autobyteus-737 AC-004: another network extension, with its own id and name, is found by its role and names the network', async () => {
    setExtension({ id: 'wireguard-network', name: 'WireGuard', state: 'installed', enabled: true, ready: true })
    let wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    expect(wrapper.text()).toContain(`WireGuard · ${ME}`)
    expect(wrapper.text()).not.toContain('Tailscale ·')
    setExtension({ id: 'wireguard-network', name: 'WireGuard', state: 'installed', enabled: false, ready: false })
    wrapper = mount(PrivateNetworkCard, { props: { part: 'thisNode' } })
    expect(wrapper.text()).toContain('WireGuard is installed but turned off on this node.')
    expect(wrapper.text()).toContain('Open WireGuard')
  })

  it('TR-014 Asking to pair: a request over the network names the account; Accept; a plain-address request shows without the network', async () => {
    network.pending = [
      { id: 'r1', nodeId: 'srv_carolCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC', name: 'carol-server', address: 'http://100.64.7.7:8000', machine: 'm-carol', account: 'carol@example.com', receivedAt: 'x' },
      { id: 'r2', nodeId: 'srv_daveDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD', name: 'dave-pc', address: 'http://192.168.2.40:29695', machine: null, account: null, receivedAt: 'x' },
    ]
    const accept = vi.spyOn(network, 'accept').mockResolvedValue({} as never)
    const wrapper = mount(PrivateNetworkCard, { props: { part: 'requests' } })
    expect(wrapper.get('[data-testid="private-network-request-carol-server"]').text()).toContain('carol-server, added by carol@example.com, wants to pair')
    expect(wrapper.get('[data-testid="private-network-request-dave-pc"]').text()).toContain('dave-pc at 192.168.2.40:29695 wants to pair')
    await wrapper.get('[data-testid="private-network-accept-carol-server"]').trigger('click')
    await flushPromises()
    expect(accept).toHaveBeenCalledWith('r1')
    network.overview = { ...joined, state: 'notJoined' }
    setExtension({ state: 'installed', enabled: true, ready: false })
    const offline = mount(PrivateNetworkCard, { props: { part: 'requests' } })
    expect(offline.find('[data-testid="private-network-request-carol-server"]').exists()).toBe(false)
    expect(offline.find('[data-testid="private-network-request-dave-pc"]').exists()).toBe(true)
  })

  it('autobyteus-661 CR-T6-006 / autobyteus-950 REQ-002: a request names the account and says one thing for every node: it never calls one a teammate\'s, nor says "you\'s"', async () => {
    network.pending = [
      { id: 'r1', nodeId: 'srv_carolCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC', name: 'carol-server', address: 'http://100.64.7.7:8000', machine: 'm-carol', account: 'carol@example.com', receivedAt: 'x' },
      { id: 'r3', nodeId: 'srv_mineEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE', name: 'my-box', address: 'http://100.64.8.8:8000', machine: 'm-mine', account: ME, receivedAt: 'x' },
    ]
    const requests = mount(PrivateNetworkCard, { props: { part: 'requests' } })
    expect(requests.get('[data-testid="private-network-request-carol-server"]').text()).toContain('carol-server, added by carol@example.com, wants to pair')
    expect(requests.get('[data-testid="private-network-request-my-box"]').text()).toContain('my-box, added by you, wants to pair')
    for (const name of ['carol-server', 'my-box']) {
      expect(requests.get(`[data-testid="private-network-request-${name}"]`).text()).toContain('If you accept, its agents can work with the agents this node shares.')
    }
    expect(requests.text()).not.toMatch(/you[’']s|teammate/i)
    // A Found machine shared from the owner's own account (not "mine"): the text without an account.
    network.foundOnPrivate = [{ ...found[0], nodeId: 'srv_sharedSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS', name: 'shared-box', mine: false,
      machine: { id: 'm-s', name: 'shared-box', account: 'bob@example.com', sharedBy: ME } }] as never
    const foundCard = mount(PrivateNetworkCard, { props: { part: 'found' } })
    expect(foundCard.text()).not.toMatch(/you[’']s/)
    expect(foundCard.text()).toContain('Someone else’s node: pairs as a teammate when its owner accepts, never with control')
  })

  it('TR-013 Found, someone else\'s node: Pair asks its owner; waiting shows Cancel', async () => {
    const requestPair = vi.spyOn(network, 'requestPair').mockImplementation(async (input) => { network.phases = { [input.key]: 'waiting' }; return 'waiting' })
    const wrapper = mount(PrivateNetworkCard, { props: { part: 'found' } })
    expect(wrapper.get('[data-testid="private-network-found-bob-box"]').text()).toContain('added by bob@example.com')
    await wrapper.get('[data-testid="private-network-pair-bob-box"]').trigger('click')
    await flushPromises()
    expect(requestPair).toHaveBeenCalledWith(expect.objectContaining({ key: `private:${BOB_NODE}`, nodeId: BOB_NODE, machine: 'm-bob', name: 'bob-box' }), expect.any(Function))
    expect(wrapper.get('[data-testid="private-network-found-bob-box"]').text()).toContain('Waiting for bob@example.com to accept')
    expect(wrapper.find('[data-testid="private-network-cancel-bob-box"]').exists()).toBe(true)
  })

  it('autobyteus-944 AC-012 a request from the node\'s local row does not show here; Pair waits while that row is asking', async () => {
    const wrapper = mount(PrivateNetworkCard, { props: { part: 'found' } })
    const pair = () => wrapper.get('[data-testid="private-network-pair-bob-box"]')
    network.phases = { [`local:${BOB_NODE}`]: 'waiting' }
    await flushPromises()
    expect(wrapper.find('[data-testid="private-network-cancel-bob-box"]').exists()).toBe(false)
    expect(pair().attributes('disabled')).toBeUndefined()
    network.phases = { [`local:${BOB_NODE}`]: 'reaching' }
    await flushPromises()
    expect(pair().attributes('disabled')).toBeDefined()
  })

  it('TR-012 Found, a machine of your account: flagged; Control with its access code for that node', async () => {
    const wrapper = mount(PrivateNetworkCard, { props: { part: 'found' } })
    expect(wrapper.get('[data-testid="private-network-unknown-mini"]').text()).toContain('You did not add this node to AutoByteus.')
    await wrapper.get('[data-testid="private-network-control-mini"]').trigger('click')
    const encoded = `abps_${Buffer.from(JSON.stringify({ nodeId: MY_NODE, address: '192.168.2.33:8001', setupCode: 'made-up', expiresAt: new Date(Date.now() + 600_000).toISOString() })).toString('base64url')}`
    await wrapper.get('[data-testid="private-network-control-code-mini"]').setValue(encoded)
    await wrapper.get('[data-testid="private-network-control-form-mini"]').trigger('submit')
    await flushPromises()
    expect(h.add).toHaveBeenCalledWith(encoded, expect.objectContaining({ expectNodeId: MY_NODE, expectName: 'mini' }))
    expect(wrapper.find('[data-testid="private-network-control-form-mini"]').exists()).toBe(false)
  })

  it('Found is empty with its text; nothing shows while the network is not ready', async () => {
    network.foundOnPrivate = []
    expect(mount(PrivateNetworkCard, { props: { part: 'found' } }).get('[data-testid="private-network-found-empty"]').text())
      .toContain('No other AutoByteus nodes found.')
    network.overview = { ...joined, state: 'expired' }
    expect(mount(PrivateNetworkCard, { props: { part: 'found' } }).find('[data-testid="private-network-found-card"]').exists()).toBe(false)
  })
})
