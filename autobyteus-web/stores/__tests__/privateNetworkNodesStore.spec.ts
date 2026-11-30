import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { apolloClientMock, apiMock } = vi.hoisted(() => ({
  apolloClientMock: { query: vi.fn(), mutate: vi.fn() },
  apiMock: { get: vi.fn(), put: vi.fn() },
}))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: vi.fn(() => apolloClientMock) }))
vi.mock('~/services/api', () => ({ default: apiMock }))

import { addressFormOf, boundNodePort, isPrivateNetworkAddress, usePrivateNetworkNodesStore } from '../privateNetworkNodesStore'
import { useWindowNodeContextStore } from '../windowNodeContextStore'

/** autobyteus-661 T-6: Manage Nodes' private and local network (Product spec UXJ-103…UXJ-107). */

const SRV_B = 'srv_peerBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'
const OVERVIEW = { state: 'joined', message: 'Connected.', machine: { name: 'home-mac', ip: '100.88.10.10', id: 'm-home', account: 'alex@example.com' },
  machines: [{ name: 'linux-box', ip: '100.88.30.30', id: 'm-linux', account: 'alex@example.com', sharedBy: null, online: true }] }
const settingsError = (code: string) => ({ data: null, errors: [{ message: code, extensions: { code } }] })

const answerQueries = (overrides: Record<string, unknown> = {}) => {
  apolloClientMock.query.mockImplementation(async ({ query }: { query: { definitions: { name: { value: string } }[] } }) => {
    const name = query.definitions[0]!.name.value
    const data: Record<string, unknown> = {
      GetPrivateNetworkOverview: { privateNetwork: OVERVIEW },
      GetNodeVisibility: { nodeVisibility: { privateNetwork: true, localNetwork: false } },
      GetFoundNodes: { foundNodes: { privateNetwork: { state: 'joined', message: '', nodes: [
        { nodeId: SRV_B, name: 'bob-laptop', address: 'http://100.88.40.40:8000', mine: false, machine: { id: 'm-bob', name: 'bob-laptop', account: 'bob@example.com', sharedBy: null } }] },
        localNetwork: [{ nodeId: SRV_B, name: 'bob-laptop', address: 'http://192.168.1.20:29695' }, { nodeId: 'srv_local', name: 'dana-mac', address: 'http://192.168.1.30:29695' }] } },
      GetPairRequests: { pendingPairRequests: [], outstandingPairRequests: [] },
      GetRemoteCollaborationSettings: { peerNodes: [] },
      ...overrides,
    }
    return { data: data[name] }
  })
  apiMock.get.mockResolvedValue({ data: { network: { localNetwork: { networkId: 'gw_1', addresses: ['192.168.2.10'], allowed: false } } } })
}

describe('privateNetworkNodesStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('reads the network, the switches, both Found lists and the local network; a node found on both shows once', async () => {
    answerQueries()
    const store = usePrivateNetworkNodesStore()
    await store.load({ isEmbeddedWindow: true })
    expect(store.ready).toBe(true)
    expect(store.networkLabel).toBe('Tailscale · alex@example.com')
    expect(store.accountLabel('alex@example.com')).toBe('you')
    expect(store.accountLabel('bob@example.com')).toBe('bob@example.com')
    expect(store.visibility).toEqual({ privateNetwork: true, localNetwork: false })
    expect(store.localShown.map((node) => node.name)).toEqual(['dana-mac'])
    expect(store.localAllowed).toBe(false)
    expect(store.needsLocalAllow('192.168.1.30:29695')).toBe(true)
    expect(store.needsLocalAllow('100.88.30.30:8000')).toBe(false)
    expect(store.needsLocalAllow('localhost:29695')).toBe(false)
  })

  it('REQ-010 join first: a private-network address needs this computer\'s node on the network', async () => {
    answerQueries({ GetPrivateNetworkOverview: { privateNetwork: { ...OVERVIEW, state: 'notSetUp', machine: null, machines: [] } } })
    const store = usePrivateNetworkNodesStore()
    await store.load({ isEmbeddedWindow: true })
    expect(store.needsJoinFor('http://100.88.30.30:8000')).toBe(true)
    expect(store.needsJoinFor('http://192.168.1.30:29695')).toBe(false)
    expect(isPrivateNetworkAddress('fd7a:115c:a1e0::5')).toBe(true)
    expect(isPrivateNetworkAddress('100.128.0.1')).toBe(false)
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
      account: 'bob@example.com', relation: 'teammate', sandbox: false, addedAt: '', paired: true }] } })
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
