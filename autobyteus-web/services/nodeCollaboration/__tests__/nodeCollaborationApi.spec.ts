import { describe, expect, it, vi } from 'vitest'
import { createNodeCollaborationApi } from '../nodeCollaborationApi'
import { NodeSettingsError } from '~/utils/nodeSettingsError'

/** one-nodes-tab: the other node's settings API over a direct client; its refusals and this window's failures. */

const client = () => ({ query: vi.fn(), mutate: vi.fn() })

describe('nodeCollaborationApi', () => {
  it('reads the other node\'s peers and availability', async () => {
    const c = client()
    const api = createNodeCollaborationApi('http://localhost:8003', c as never)
    c.query.mockResolvedValueOnce({ data: { peerNodes: [] } })
    await expect(api.peers()).resolves.toEqual([])
    c.query.mockResolvedValueOnce({ data: { peerNodeAvailability: { available: false, refusalCode: 'PEER_UNREACHABLE', unreachableReason: 'not_found' } } })
    await expect(api.peerNodeAvailability('srv_a')).resolves.toEqual({ available: false, code: 'PEER_UNREACHABLE', reason: 'not_found' })
    c.query.mockResolvedValueOnce({ data: { peerNodeAvailability: { available: true, refusalCode: null, unreachableReason: null } } })
    await expect(api.peerNodeAvailability('srv_a')).resolves.toEqual({ available: true })
  })

  it('writes on the other node with the same operations its own window uses', async () => {
    const c = client()
    const api = createNodeCollaborationApi('http://localhost:8003', c as never)
    // autobyteus-661: the other node makes the grant this node then pairs with (an own node, named for this node).
    c.mutate.mockResolvedValueOnce({ data: { createPairingGrant: { grant: 'grant-1', expiresAt: '2026-11-08T10:10:00.000Z', addresses: ['http://192.168.2.31:8003'] } } })
    await expect(api.createGrant({ forNodeId: 'srv_a', nameForAsker: 'My Mac' })).resolves.toEqual({ grant: 'grant-1', expiresAt: '2026-11-08T10:10:00.000Z',
      addresses: ['http://192.168.2.31:8003'] })
    expect(c.mutate.mock.calls[0]![0].variables).toEqual({ relation: 'own', forNodeId: 'srv_a', forMachine: null, nameForAsker: 'My Mac' })
    c.mutate.mockResolvedValueOnce({ data: { unpairPeerNode: true } })
    await api.unpairPeer('srv_a')
    expect(c.mutate.mock.calls[1]![0].variables).toEqual({ nodeId: 'srv_a' })
  })

  it('autobyteus-950 AC-003 marks its peer as a node of the same owner there, and answers the peer as it is now', async () => {
    const c = client()
    const api = createNodeCollaborationApi('http://192.0.2.10:29695', c as never)
    c.mutate.mockResolvedValueOnce({ data: { markPeerNodeOwn: { nodeId: 'srv_a', relation: 'own' } } })
    await expect(api.markPeerOwn('srv_a')).resolves.toEqual({ nodeId: 'srv_a', relation: 'own' })
    expect(c.mutate.mock.calls[0]![0].variables).toEqual({ nodeId: 'srv_a' })
    expect(c.mutate.mock.calls[0]![0].mutation.definitions[0].name.value).toBe('MarkPeerNodeOwn')
  })

  it('PC-F2: a grant for a private-network machine names it; the other node\'s machines come from its own server (null: not joined, or a node from before the private network)', async () => {
    const c = client()
    const api = createNodeCollaborationApi('http://100.117.33.119:8000', c as never)
    c.mutate.mockResolvedValueOnce({ data: { createPairingGrant: { grant: 'grant-1', expiresAt: '2026-11-08T10:10:00.000Z', addresses: [] } } })
    await api.createGrant({ forNodeId: 'srv_a', nameForAsker: 'My Mac', forMachine: 'nHERE1CNTRL' })
    expect(c.mutate.mock.calls[0]![0].variables).toEqual({ relation: 'own', forNodeId: 'srv_a', forMachine: 'nHERE1CNTRL', nameForAsker: 'My Mac' })
    c.query.mockResolvedValueOnce({ data: { privateNetwork: { state: 'joined', machine: { id: 'nTHERE2CNTRL' }, machines: [{ id: 'nTHERE2CNTRL' }, { id: 'nHERE1CNTRL' }] } } })
    await expect(api.privateNetworkMachines()).resolves.toEqual({ machine: 'nTHERE2CNTRL', machines: ['nTHERE2CNTRL', 'nHERE1CNTRL'] })
    expect(c.query.mock.calls[0]![0].fetchPolicy).toBe('no-cache')
    c.query.mockResolvedValueOnce({ data: { privateNetwork: { state: 'notJoined', machine: null, machines: [] } } })
    await expect(api.privateNetworkMachines()).resolves.toBeNull()
    c.query.mockResolvedValueOnce({ errors: [{ message: 'Cannot query field "privateNetwork" on type "Query".', extensions: { code: 'GRAPHQL_VALIDATION_FAILED' } }] })
    await expect(api.privateNetworkMachines()).resolves.toBeNull()
  })

  it('a refusal there keeps its code and details; a request this window could not deliver is PEER_UNREACHABLE with the window\'s reason', async () => {
    const c = client()
    const api = createNodeCollaborationApi('http://localhost:8003', c as never)
    c.mutate.mockResolvedValueOnce({ errors: [{ message: 'not permitted', extensions: { code: 'NODE_ROUTE_NOT_PERMITTED' } }] })
    const refused = await api.createGrant({ forNodeId: 'srv_a', nameForAsker: 'My Mac' }).catch((e) => e)
    expect(refused).toBeInstanceOf(NodeSettingsError)
    expect(refused.failure).toMatchObject({ code: 'NODE_ROUTE_NOT_PERMITTED' })
    c.mutate.mockRejectedValueOnce(Object.assign(new Error('Failed to fetch'), { networkError: new TypeError('Failed to fetch') }))
    const down = await api.unpairPeer('srv_a').catch((e) => e)
    expect(down.failure).toEqual({ code: 'PEER_UNREACHABLE', message: 'http://localhost:8003 could not be reached.', reason: 'refused', address: 'http://localhost:8003' })
  })

  it('autobyteus-661 CR-T6-004: the node refusing this desktop\'s credential is NODE_CREDENTIAL_INVALID, not a transport failure', async () => {
    const c = client()
    const api = createNodeCollaborationApi('http://localhost:8003', c as never)
    c.query.mockRejectedValueOnce(Object.assign(new Error('Response not successful: Received status code 401'), {
      networkError: Object.assign(new Error('Response not successful: Received status code 401'), { statusCode: 401, result: { code: 'NODE_CREDENTIAL_INVALID' } }),
    }))
    const refused = await api.peers().catch((e) => e)
    expect(refused.failure).toMatchObject({ code: 'NODE_CREDENTIAL_INVALID' })
    expect(refused.message).not.toContain('401')
  })
})
