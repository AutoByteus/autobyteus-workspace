import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { apolloClientMock, apiMock } = vi.hoisted(() => ({
  apolloClientMock: { query: vi.fn(), mutate: vi.fn() },
  apiMock: { get: vi.fn(), put: vi.fn() },
}))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: vi.fn(() => apolloClientMock) }))
vi.mock('~/services/api', () => ({ default: apiMock }))

import { addressFormOf, boundNodePort, foundPairKey, isPrivateNetworkAddress, LOCAL_LOOKS, usePrivateNetworkNodesStore } from '../../privateNetworkNodesStore'
import { useWindowNodeContextStore } from '../../windowNodeContextStore'

/** autobyteus-661 T-6: Manage Nodes' private and local network (Product spec UXJ-103…UXJ-107). */

const SRV_B = 'srv_peerBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'
const OVERVIEW = { state: 'joined', message: 'Connected.', machine: { name: 'home-mac', ip: '100.88.10.10', id: 'm-home', account: 'alex@example.com' },
  machines: [{ name: 'linux-box', ip: '100.88.30.30', id: 'm-linux', account: 'alex@example.com', sharedBy: null, online: true }] }
const settingsError = (code: string) => ({ data: null, errors: [{ message: code, extensions: { code } }] })
const DANA = { nodeId: 'srv_local', name: 'dana-mac', address: 'http://192.168.1.30:29695' }
const BOB_HERE = { nodeId: SRV_B, name: 'bob-laptop', address: 'http://192.168.1.20:29695' }
const LOCAL_NETWORK = { networkId: 'gw_1', addresses: ['192.168.2.10'], allowed: false }
/** What `GET /rest/node-access/local-network` answers for an address (this node's admission). */
let localAnswers: Record<string, string> = {}
const operationOf = (query: { definitions: unknown[] }): string => (query.definitions[0] as { name: { value: string } }).name.value
const asked = (name: string): number => apolloClientMock.query.mock.calls.filter(([call]) => operationOf(call.query) === name).length

const answerQueries = (overrides: Record<string, unknown> = {}) => {
  apolloClientMock.query.mockImplementation(async ({ query }: { query: { definitions: { name: { value: string } }[] } }) => {
    const name = query.definitions[0]!.name.value
    const data: Record<string, unknown> = {
      GetPrivateNetworkOverview: { privateNetwork: OVERVIEW },
      GetNodeVisibility: { nodeVisibility: { privateNetwork: true, localNetwork: false } },
      GetFoundOnPrivateNetwork: { foundOnPrivateNetwork: { state: 'joined', message: '', nodes: [
        { nodeId: SRV_B, name: 'bob-laptop', address: 'http://100.88.40.40:8000', mine: false, machine: { id: 'm-bob', name: 'bob-laptop', account: 'bob@example.com', sharedBy: null } }] } },
      GetFoundOnLocalNetwork: { foundOnLocalNetwork: [BOB_HERE, DANA] },
      GetPairRequests: { pendingPairRequests: [], outstandingPairRequests: [] },
      GetRemoteCollaborationSettings: { peerNodes: [] },
      ...overrides,
    }
    return { data: data[name] }
  })
  apiMock.get.mockImplementation(async (url: string, config?: { params?: { address?: string } }) => (url === '/node-access/local-network'
    ? { data: { localNetwork: localAnswers[config!.params!.address!] ?? 'none' } }
    : { data: { network: { localNetwork: LOCAL_NETWORK } } }))
}

describe('privateNetworkNodesStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    localAnswers = {}
  })
  afterEach(() => vi.useRealTimers())

  it('autobyteus-944 REQ-001 reads the network, the switches, both Found lists and the local network; a node found on both is in both', async () => {
    answerQueries()
    const store = usePrivateNetworkNodesStore()
    await store.load({ isEmbeddedWindow: true })
    expect(store.ready).toBe(true)
    expect(store.ownerAccount).toBe('alex@example.com')
    expect(store.accountLabel('alex@example.com')).toBe('you')
    expect(store.accountLabel('bob@example.com')).toBe('bob@example.com')
    expect(store.visibility).toEqual({ privateNetwork: true, localNetwork: false })
    expect(store.foundOnPrivate.map((node) => node.name)).toEqual(['bob-laptop'])
    // The private list is read with the page; the local one is the local card's look.
    expect(asked('GetFoundOnLocalNetwork')).toBe(0)
    await store.lookOnLocalNetwork()
    expect(store.foundOnLocal).toEqual([BOB_HERE, DANA])
    expect(store.localAllowed).toBe(false)
  })

  it('autobyteus-944 AC-011 asks to allow only for an address on this node\'s local network that it refuses now', async () => {
    answerQueries()
    localAnswers = { '192.168.1.30:29695': 'notAccepted', 'office-pc:29695': 'notAccepted', '192.168.1.31:29695': 'accepted' }
    const store = usePrivateNetworkNodesStore()
    await store.load({ isEmbeddedWindow: true })
    await expect(store.needsLocalAllow('192.168.1.30:29695')).resolves.toBe(true)
    await expect(store.needsLocalAllow('office-pc:29695')).resolves.toBe(true)
    // Accepted by the owner or by configuration, on another network, or this computer's own: no prompt.
    await expect(store.needsLocalAllow('192.168.1.31:29695')).resolves.toBe(false)
    await expect(store.needsLocalAllow('10.9.9.9:29695')).resolves.toBe(false)
    expect(apiMock.get).toHaveBeenCalledWith('/node-access/local-network', { params: { address: '192.168.1.30:29695' } })
    apiMock.get.mockClear()
    // A private-network or loopback address is not asked about.
    await expect(store.needsLocalAllow('100.88.30.30:8000')).resolves.toBe(false)
    await expect(store.needsLocalAllow('localhost:29695')).resolves.toBe(false)
    expect(apiMock.get).not.toHaveBeenCalled()
    // WSL NAT: no local network of its own; the prompt says what to set up.
    store.wslNat = true
    store.localNetwork = null
    await expect(store.needsLocalAllow('192.168.1.30:29695')).resolves.toBe(true)
  })

  it('autobyteus-944 AC-013 asks the local network 5 times and shows each answer; a node that answers later appears, and leaving the page stops it', async () => {
    vi.useFakeTimers()
    const answers = [[], [], [DANA], [DANA], [DANA, BOB_HERE]]
    let look = 0
    apolloClientMock.query.mockImplementation(async ({ query }: { query: { definitions: unknown[] } }) => {
      expect(operationOf(query)).toBe('GetFoundOnLocalNetwork')
      const nodes = answers[look++ % answers.length]
      await new Promise((resolve) => setTimeout(resolve, 1_000))
      return { data: { foundOnLocalNetwork: nodes } }
    })
    const store = usePrivateNetworkNodesStore()
    const looking = store.lookOnLocalNetwork()
    expect(store.localLooking).toBe(true)
    await vi.advanceTimersByTimeAsync(2_000)
    expect(store.foundOnLocal).toEqual([])
    await vi.advanceTimersByTimeAsync(1_000)
    expect(store.foundOnLocal).toEqual([DANA])
    await vi.advanceTimersByTimeAsync(2_000)
    await looking
    expect(store.foundOnLocal).toEqual([DANA, BOB_HERE])
    expect([look, store.localLooking]).toEqual([LOCAL_LOOKS, false])

    // A newer look ends the older one; leaving the page ends it too, and a late answer changes nothing.
    look = 0
    void store.lookOnLocalNetwork()
    void store.lookOnLocalNetwork()
    store.stopLookingOnLocalNetwork()
    await vi.advanceTimersByTimeAsync(10_000)
    expect([look, store.localLooking, store.foundOnLocal]).toEqual([2, false, [DANA, BOB_HERE]])
  })

  it('autobyteus-944 AC-012 one request per node: Pair on its other row withdraws the first, which then shows nothing', async () => {
    answerQueries()
    const store = usePrivateNetworkNodesStore()
    const waiting = (requestId: string) => ({ data: { pairWithNode: { state: 'waiting', requestId, peer: null } } })
    apolloClientMock.mutate.mockResolvedValueOnce(waiting('req-lan')).mockResolvedValueOnce(waiting('req-other'))
    await store.requestPair({ key: foundPairKey('local', SRV_B), address: BOB_HERE.address, nodeId: SRV_B })
    await store.requestPair({ key: foundPairKey('local', DANA.nodeId), address: DANA.address, nodeId: DANA.nodeId })
    apolloClientMock.mutate.mockResolvedValueOnce({ data: { cancelPairRequest: true } }).mockResolvedValueOnce(waiting('req-private'))
    await store.requestPair({ key: foundPairKey('private', SRV_B), address: 'http://100.88.40.40:8000', nodeId: SRV_B, machine: 'm-bob' })
    expect(apolloClientMock.mutate.mock.calls.map(([call]) => call.variables.requestId ?? call.variables.address))
      .toEqual([BOB_HERE.address, DANA.address, 'req-lan', 'http://100.88.40.40:8000'])
    expect(store.phases).toEqual({ [foundPairKey('local', DANA.nodeId)]: 'waiting', [foundPairKey('private', SRV_B)]: 'waiting' })
    store.stopFollowing()
  })

  it('autobyteus-944 a look at the waiting requests reads both Found lists once', async () => {
    answerQueries()
    const store = usePrivateNetworkNodesStore()
    await store.followWaiting()
    await vi.waitFor(() => expect(store.foundOnLocal).toEqual([BOB_HERE, DANA]))
    expect([asked('GetFoundOnPrivateNetwork'), asked('GetFoundOnLocalNetwork')]).toEqual([1, 1])
  })

  it('REQ-010 join first: a private-network address needs this computer\'s node on the network', async () => {
    answerQueries({ GetPrivateNetworkOverview: { privateNetwork: { ...OVERVIEW, state: 'notSetUp', machine: null, machines: [] } } })
    const store = usePrivateNetworkNodesStore()
    await store.load({ isEmbeddedWindow: true })
    expect(store.needsJoinFor('http://100.88.30.30:8000')).toBe(true)
    expect(store.needsJoinFor('http://192.168.1.30:29695')).toBe(false)
    expect(isPrivateNetworkAddress('fd7a:115c:a1e0::5', null)).toBe(true)
    expect(isPrivateNetworkAddress('100.128.0.1', null)).toBe(false)
    // autobyteus-945: a network that names its range is judged by it; Tailscale's addresses are not on it.
    expect(isPrivateNetworkAddress('http://10.94.0.7:8000', '10.94.0.0/24')).toBe(true)
    expect(isPrivateNetworkAddress('http://10.95.0.7:8000', '10.94.0.0/24')).toBe(false)
    expect(isPrivateNetworkAddress('http://100.88.30.30:8000', '10.94.0.0/24')).toBe(false)
    expect(addressFormOf('http://192.168.1.20')).toBe('192.168.1.20:29695')
    expect(addressFormOf('not an address!')).toBeNull()
  })

  it('CR-T5-004: the machines a window probe is classified against are this computer\'s node\'s, only while it is joined', async () => {
    answerQueries()
    const store = usePrivateNetworkNodesStore()
    await store.load({ isEmbeddedWindow: true })
    expect(store.thisComputerMachines).toEqual([{ ip: '100.88.30.30', online: true }])

    // Another node's window: the bound node is joined, but this computer's node is not → no machines, whatever the bound node lists.
    const answer = (state: string, machines: { ip: string; online: boolean }[]) => ({ json: async () => ({ data: { privateNetwork: { state, machines } } }) })
    const fetchMock = vi.fn(async () => answer('notJoined', []))
    vi.stubGlobal('fetch', fetchMock)
    try {
      await store.load({ isEmbeddedWindow: false, embeddedBaseUrl: 'http://127.0.0.1:29695/' })
      expect(fetchMock).toHaveBeenCalledWith('http://127.0.0.1:29695/graphql', expect.objectContaining({ body: JSON.stringify({ query: '{ privateNetwork { state machines { ip online } } }' }) }))
      expect(store.joined).toBe(true)
      expect(store.thisComputerReady).toBe(false)
      expect(store.thisComputerMachines).toEqual([])

      // This computer's node on another network: its own list, not the bound node's.
      fetchMock.mockImplementation(async () => answer('joined', [{ ip: '100.99.1.1', online: false }]))
      await store.load({ isEmbeddedWindow: false, embeddedBaseUrl: 'http://127.0.0.1:29695' })
      expect(store.thisComputerReady).toBe(true)
      expect(store.thisComputerMachines).toEqual([{ ip: '100.99.1.1', online: false }])

      // This computer's node does not answer → none.
      fetchMock.mockRejectedValue(new Error('refused'))
      await store.load({ isEmbeddedWindow: false, embeddedBaseUrl: 'http://127.0.0.1:29695' })
      expect(store.thisComputerMachines).toEqual([])
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('UXJ-104 pairs by address: waiting, then declined; Cancel drops the request', async () => {
    answerQueries()
    const store = usePrivateNetworkNodesStore()
    apolloClientMock.mutate.mockResolvedValueOnce({ data: { pairWithNode: { state: 'waiting', requestId: 'req-1', peer: null } } })
    await expect(store.pairByAddress('192.168.1.40')).resolves.toEqual({ ok: true })
    expect(apolloClientMock.mutate.mock.calls[0]![0].variables).toMatchObject({ address: 'http://192.168.1.40:29695', machine: null })
    expect(store.phases['192.168.1.40:29695']).toBe('waiting')
    answerQueries({ GetPairRequests: { pendingPairRequests: [], outstandingPairRequests: [{ requestId: 'req-1', address: 'http://192.168.1.40:29695', state: 'declined', createdAt: '' }] } })
    await store.followWaiting()
    expect(store.phases['192.168.1.40:29695']).toBe('declined')
    apolloClientMock.mutate.mockResolvedValueOnce({ data: { cancelPairRequest: true } })
    await store.cancel('192.168.1.40:29695')
    expect(store.phases['192.168.1.40:29695']).toBeUndefined()
  })

  it('UXJ-106 pairs with a node found on the private network over it, and lands it when the other owner accepts', async () => {
    answerQueries()
    const store = usePrivateNetworkNodesStore()
    apolloClientMock.mutate.mockResolvedValueOnce({ data: { pairWithNode: { state: 'waiting', requestId: 'req-2', peer: null } } })
    const paired = vi.fn()
    await store.requestPair({ key: SRV_B, address: 'http://100.88.40.40:8000', nodeId: SRV_B, machine: 'm-bob' }, paired)
    expect(apolloClientMock.mutate.mock.calls[0]![0].variables).toMatchObject({ machine: 'm-bob', nodeId: SRV_B })
    answerQueries({ GetRemoteCollaborationSettings: { peerNodes: [{ nodeId: SRV_B, name: 'bob-laptop', address: 'http://100.88.40.40:8000', machine: 'm-bob',
      account: 'bob@example.com', relation: 'teammate', computer: false, addedAt: '', paired: true }] } })
    await store.followWaiting(paired)
    expect(paired).toHaveBeenCalledWith(SRV_B)
    expect(store.phases[SRV_B]).toBeUndefined()
    store.stopFollowing()
  })

  it('maps the pair refusals the address form words; turning the local switch on while not allowed asks to allow first', async () => {
    answerQueries()
    const store = usePrivateNetworkNodesStore()
    await store.load({ isEmbeddedWindow: true })
    apolloClientMock.mutate.mockResolvedValueOnce(settingsError('PEER_UNREACHABLE'))
    await expect(store.pairByAddress('192.168.1.99')).resolves.toEqual({ ok: false, error: 'noNode', address: '192.168.1.99:29695' })
    apolloClientMock.mutate.mockResolvedValueOnce(settingsError('PEER_PAIRING_REFUSED'))
    await expect(store.pairByAddress('192.168.1.50')).resolves.toEqual({ ok: false, error: 'refused', address: '192.168.1.50:29695' })
    await expect(store.pairByAddress('not an address!')).resolves.toEqual({ ok: false, error: 'format' })
    apolloClientMock.mutate.mockResolvedValueOnce(settingsError('LOCAL_NETWORK_NOT_ALLOWED'))
    await expect(store.setVisibility({ localNetwork: true })).resolves.toBe('needsAllow')
    apiMock.put.mockResolvedValueOnce({ data: {} })
    apolloClientMock.mutate.mockResolvedValueOnce({ data: { setNodeVisibility: { privateNetwork: true, localNetwork: true } } })
    await store.allowLocalAndShow()
    expect(apiMock.put).toHaveBeenCalledWith('/remote-access/network/local-networks/gw_1', { allowed: true })
    expect(store.visibility.localNetwork).toBe(true)
    expect(store.localAllowed).toBe(true)
  })

  it('CR-T6-001: "Visible as … at" carries the bound node\'s port, not the app page\'s; a node on :8000 shows :8000', async () => {
    const store = usePrivateNetworkNodesStore()
    store.localNetwork = { networkId: 'gw_1', addresses: ['192.168.2.10'], allowed: true } as never
    const windowNode = useWindowNodeContextStore()
    windowNode.bindNodeContext('remote-1', 'http://192.168.2.10:8000')
    expect(store.localAddress).toBe('192.168.2.10:8000')
    windowNode.bindNodeContext('embedded', 'http://127.0.0.1:29695')
    expect(store.localAddress).toBe('192.168.2.10:29695')
    expect(boundNodePort('https://node.example.com')).toBe(443)
    expect(boundNodePort('http://node.example.com')).toBe(80)
    expect(boundNodePort('')).toBe(29695)
  })
})
