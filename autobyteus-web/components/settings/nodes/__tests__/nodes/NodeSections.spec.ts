import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { reactive } from 'vue'
import type { NodeRow } from '~/stores/nodeRowStatus'

const h = vi.hoisted(() => ({ list: null as any, add: null as any, computers: { refresh: vi.fn() } }))
vi.mock('~/stores/nodeListStore', () => ({ useNodeListStore: () => h.list }))
vi.mock('~/stores/nodeChangeDialogStore', () => ({ useNodeChangeDialogStore: () => ({ cancel: vi.fn(), request: vi.fn(), preparing: null }) }))
vi.mock('~/stores/managedComputersStore', async (original) => ({ ...(await original<object>()), useManagedComputersStore: () => h.computers }))
vi.mock('~/composables/useAddWithAccessCode', () => ({ useAddWithAccessCode: () => ({ add: (...args: unknown[]) => h.add(...args) }) }))

import LocalNetworkFoundCard from '../../LocalNetworkFoundCard.vue'
import NodeList from '../../NodeList.vue'
import PairByAddressPanel from '../../PairByAddressPanel.vue'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useRemoteCollaborationStore } from '~/stores/remoteCollaborationStore'

/**
 * extensions-ui-516 UIS-006/UIS-007 with private-network-661 D-5/D-6: Controlled nodes and Paired nodes (each node once),
 * Pair by address, and Found on your local network. Names, IDs and addresses are made up.
 */
const ctrl = (overrides: Partial<NodeRow> = {}): NodeRow => ({
  key: 'srv_studioSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS', nodeId: 'srv_studioSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS', entryIds: ['remote-1'],
  windowAddress: 'http://192.168.2.31:8001', peer: null, name: 'studio', isEmbedded: false, ...overrides,
})
const teammate = (paired = true): NodeRow => ({
  key: 'srv_bobBoxBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB', nodeId: 'srv_bobBoxBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB', entryIds: [], windowAddress: null,
  peer: { nodeId: 'srv_bobBoxBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB', name: 'bob-box', address: 'http://192.168.2.50:29695', machine: null, account: null, provider: null, relation: 'teammate', computer: false, addedAt: 'x', paired },
  name: 'bob-box', isEmbedded: false,
})
const stubs = { AddNodePanel: true, NodeRow: { props: ['row'], template: '<li :data-testid="`row-${row.name}`" />' }, NodeChangeDialog: true }

describe('Manage Nodes sections', () => {
  let network: ReturnType<typeof usePrivateNetworkNodesStore>
  beforeEach(() => {
    setActivePinia(createPinia())
    h.list = reactive({ rows: [ctrl(), teammate()], currentNode: { baseUrl: 'http://localhost:29695' }, open: vi.fn(), close: vi.fn(), askAll: vi.fn() })
    network = usePrivateNetworkNodesStore()
    h.add = vi.fn(async () => ({ ok: true }))
    h.computers.refresh.mockClear()
    // A desktop window (it can keep node credentials); a test without it is a browser window.
    window.electronAPI = { getNodeAccessStates: vi.fn(async () => ({})), onNodeAccessChanged: vi.fn() } as never
  })
  afterEach(() => { delete (window as { electronAPI?: unknown }).electronAPI })

  it('UIS-006/007 each node in one section: a desktop entry is controlled, a peer only is paired; requests by address listed with Paired nodes', async () => {
    let request = 0
    vi.spyOn(useRemoteCollaborationStore(), 'pair').mockImplementation(async () => ({ state: 'waiting', requestId: `q${++request}` }))
    await network.pairByAddress('192.168.2.60')
    await network.pairByAddress('192.168.2.61')
    network.stopFollowing()
    network.phases = { ...network.phases, '192.168.2.61:29695': 'declined' }
    const wrapper = mount(NodeList, { global: { stubs } })
    expect(wrapper.get('[data-testid="node-list"]').find('[data-testid="row-studio"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="paired-list"]').find('[data-testid="row-bob-box"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="node-list"]').find('[data-testid="row-bob-box"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="pair-request-192.168.2.60:29695"]').text()).toContain('Waiting to be accepted on that node')
    expect(wrapper.get('[data-testid="pair-request-declined-192.168.2.61:29695"]').text()).toBe('Declined on that node.')
    const cancel = vi.spyOn(network, 'cancel').mockResolvedValue()
    await wrapper.get('[data-testid="pair-request-cancel-192.168.2.60:29695"]').trigger('click')
    expect(cancel).toHaveBeenCalledWith('192.168.2.60:29695')
  })

  it('empty sections say so', () => {
    h.list.rows = []
    const wrapper = mount(NodeList, { global: { stubs } })
    expect(wrapper.get('[data-testid="node-list-empty"]').text()).toBe('No nodes yet. Add one above with its access code.')
    expect(wrapper.get('[data-testid="paired-list-empty"]').text()).toBe('No other paired nodes.')
  })

  it('autobyteus-950 REQ-006: each list has its column headings and says what its nodes are; this computer\'s window asks for its computers once (DS-006)', () => {
    const wrapper = mount(NodeList, { global: { stubs } })
    const controlled = wrapper.get('[data-testid="node-list-card"]')
    const paired = wrapper.get('[data-testid="paired-list-card"]')
    expect(controlled.text()).toContain('You can open, change and update these nodes.')
    expect(controlled.findAll('.nl-columns span').map((cell) => cell.text())).toEqual(['Node', 'Version', '', 'Pairing'])
    expect(paired.text()).toContain('You don’t control these nodes. Their agents and this node’s agents can work together.')
    expect(paired.findAll('.nl-columns span').map((cell) => cell.text())).toEqual(['Node', 'Owner', 'Agents'])
    expect(h.computers.refresh).toHaveBeenCalledTimes(1)
  })

  it('autobyteus-950 REQ-013: a browser window says what it cannot do, and not that he does not control the nodes', () => {
    delete (window as { electronAPI?: unknown }).electronAPI
    h.list.rows = [teammate()]
    const wrapper = mount(NodeList, { global: { stubs } })
    expect(wrapper.get('[data-testid="node-list-empty"]').text()).toBe('The nodes you control are listed in the AutoByteus app.')
    const paired = wrapper.get('[data-testid="paired-list-card"]').text()
    expect(paired).toContain('Their agents and this node’s agents can work together. Open and change nodes in the AutoByteus app.')
    expect(paired).not.toContain('You don’t control these nodes.')
  })

  it('D-5 Pair by address: format, this node, a controlled node and a paired node are named; another address is asked', async () => {
    const pairByAddress = vi.spyOn(network, 'pairByAddress').mockResolvedValue({ ok: true })
    vi.spyOn(network, 'needsLocalAllow').mockResolvedValue(false)
    const wrapper = mount(PairByAddressPanel)
    const tryAddress = async (text: string) => {
      await wrapper.get('[data-testid="pair-by-address-input"]').setValue(text)
      await wrapper.get('[data-testid="pair-by-address"]').trigger('submit')
      await flushPromises()
      return wrapper.find('[data-testid="pair-by-address-error"]')
    }
    expect((await tryAddress('not an address!')).text()).toContain('Enter the node’s address')
    expect((await tryAddress('localhost:29695')).text()).toBe('That is this node.')
    expect((await tryAddress('192.168.2.31:8001')).text()).toContain('studio is one of your controlled nodes')
    expect((await tryAddress('http://192.168.2.50:29695')).text()).toBe('bob-box is already paired with this node.')
    h.list.rows = [teammate(false)]
    expect((await tryAddress('192.168.2.50')).text()).toBe('bob-box is already in your list: pair it with Pair again on its row.')
    expect((await tryAddress('192.168.2.77')).exists()).toBe(false)
    expect(pairByAddress).toHaveBeenCalledWith('192.168.2.77:29695', expect.any(Function))
  })

  it('D-5 Pair by address asks to allow this local network first when the node does not accept it', async () => {
    let answer!: (needs: boolean) => void
    const needsLocalAllow = vi.spyOn(network, 'needsLocalAllow').mockReturnValue(new Promise((resolve) => { answer = resolve }))
    const pairByAddress = vi.spyOn(network, 'pairByAddress').mockResolvedValue({ ok: true })
    const wrapper = mount(PairByAddressPanel)
    const submit = async (text: string) => {
      await wrapper.get('[data-testid="pair-by-address-input"]').setValue(text)
      await wrapper.get('[data-testid="pair-by-address"]').trigger('submit')
      await flushPromises()
    }
    await submit('192.168.2.77:29695')
    // autobyteus-944: the node's answer can take a moment; the button is busy until it comes.
    expect(wrapper.get('[data-testid="pair-by-address-submit"]').attributes('disabled')).toBeDefined()
    answer(true)
    await flushPromises()
    expect(pairByAddress).not.toHaveBeenCalled()
    expect(wrapper.findComponent({ name: 'LocalAllowPrompt' }).exists()).toBe(true)
    needsLocalAllow.mockRejectedValueOnce(new Error('This node did not answer.'))
    await submit('192.168.2.78:29695')
    expect(wrapper.get('[data-testid="pair-by-address-error"]').text()).toBe('This node did not answer.')
    expect(wrapper.findComponent({ name: 'LocalAllowPrompt' }).exists()).toBe(false)
    expect(pairByAddress).not.toHaveBeenCalled()
  })

  it('D-6 Found on your local network: not the listed nodes; Pair asks its owner; Control takes its access code', async () => {
    network.foundOnLocal = [
      { nodeId: 'srv_lanLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL', name: 'lab-pc', address: 'http://192.168.2.70:29695' },
      { nodeId: 'srv_studioSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS', name: 'studio', address: 'http://192.168.2.31:8001' },
    ]
    vi.spyOn(network, 'needsLocalAllow').mockResolvedValue(false)
    const requestPair = vi.spyOn(network, 'requestPair').mockResolvedValue('waiting')
    const look = vi.spyOn(network, 'lookOnLocalNetwork').mockResolvedValue()
    const stop = vi.spyOn(network, 'stopLookingOnLocalNetwork')
    const wrapper = mount(LocalNetworkFoundCard)
    expect(look).toHaveBeenCalledTimes(1)
    await wrapper.get('[data-testid="local-network-look-again"]').trigger('click')
    expect(look).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('A node that is also on your private network is in both lists: use the one on the network you want.')
    expect(wrapper.find('[data-testid="local-network-found-studio"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="local-network-found-lab-pc"]').text()).toContain('lab-pc at 192.168.2.70:29695')
    await wrapper.get('[data-testid="local-network-pair-lab-pc"]').trigger('click')
    await flushPromises()
    expect(requestPair).toHaveBeenCalledWith(expect.objectContaining({ key: 'local:srv_lanLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL', address: 'http://192.168.2.70:29695',
      nodeId: 'srv_lanLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL' }), expect.any(Function))
    await wrapper.get('[data-testid="local-network-control-lab-pc"]').trigger('click')
    await wrapper.get('[data-testid="local-network-control-code-lab-pc"]').setValue('abps_made-up')
    await wrapper.get('[data-testid="local-network-control-form-lab-pc"]').trigger('submit')
    await flushPromises()
    // autobyteus-944 AC-006: at this row's address.
    expect(h.add).toHaveBeenCalledWith('abps_made-up', expect.objectContaining({ address: 'http://192.168.2.70:29695',
      expectNodeId: 'srv_lanLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL', expectName: 'lab-pc' }))
    // AC-007: a code that does not name it is refused in words about this row.
    h.add.mockResolvedValueOnce({ ok: false, field: 'address', message: 'about the typed address' })
    await wrapper.get('[data-testid="local-network-control-lab-pc"]').trigger('click')
    await wrapper.get('[data-testid="local-network-control-code-lab-pc"]').setValue('abps_made-up')
    await wrapper.get('[data-testid="local-network-control-form-lab-pc"]').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[data-testid="local-network-control-error-lab-pc"]').text())
      .toBe('This access code doesn’t include 192.168.2.70:29695. Create a new one on lab-pc while it is on this local network.')
    wrapper.unmount()
    expect(stop).toHaveBeenCalled()
  })

  it('autobyteus-944 AC-012 a waiting request shows only in the row that asked; a row is not clickable while the node\'s other row is asking', async () => {
    const LAB = 'srv_lanLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL'
    network.foundOnLocal = [{ nodeId: LAB, name: 'lab-pc', address: 'http://192.168.2.70:29695' }]
    vi.spyOn(network, 'lookOnLocalNetwork').mockResolvedValue()
    const wrapper = mount(LocalNetworkFoundCard)
    const pairButton = () => wrapper.find('[data-testid="local-network-pair-lab-pc"]')
    network.phases = { [`private:${LAB}`]: 'waiting' }
    await flushPromises()
    expect(wrapper.text()).not.toContain('Waiting')
    expect(pairButton().attributes('disabled')).toBeUndefined()
    network.phases = { [`private:${LAB}`]: 'reaching' }
    await flushPromises()
    expect(pairButton().attributes('disabled')).toBeDefined()
    network.phases = { [`local:${LAB}`]: 'waiting' }
    await flushPromises()
    expect(wrapper.find('[data-testid="local-network-cancel-lab-pc"]').exists()).toBe(true)
    expect(pairButton().exists()).toBe(false)
  })
})
