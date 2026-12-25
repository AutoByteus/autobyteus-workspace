import { describe, expect, it, vi } from 'vitest'
import { createNodeCollaborationConnector, registrationName, type NodeCollaborationConnectorDependencies } from '../nodeCollaborationConnector'
import type { NodeCollaborationApi } from '../nodeCollaborationApi'
import type { NodeChangeTarget } from '../nodeChangePlan'
import type { PeerNode } from '~/stores/remoteCollaborationStore'
import type { NodeCredentialRevocation } from '~/types/node'
import type { LocalNetworkAnswer } from '~/types/remoteAccess'
import { NodeSettingsError } from '~/utils/nodeSettingsError'
import type { PrivateNetworkMachines } from '~/utils/privateNetworkMachines'

/**
 * one-nodes-tab DS-003: the plan rule, the naming rule (§ Naming Rule) and the run rules (§ Run Rules, AR-007); with
 * autobyteus-661, two nodes collaborate exactly when paired (no switch): one `pair` step (a grant there, Pair here).
 */

const A = 'srv_thisNodeAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
const B = 'srv_node8003BBBBBBBBBBBBBBBBBBBBBBBBBBBB'
const peer = (nodeId: string, name: string, address = 'http://x', paired = true): PeerNode =>
  ({ nodeId, name, address, machine: null, account: null, provider: null, relation: paired ? 'own' : null, computer: false, addedAt: '2026-10-23T08:00:00.000Z', paired })
const refusal = (code: string, extra: Record<string, unknown> = {}) => new NodeSettingsError({ code, message: code, ...extra })

const target: NodeChangeTarget = { rowKey: B, name: '8003', nodeId: B, entryIds: ['remote-8003'], windowAddress: 'http://localhost:8003' }
const here = { name: 'Embedded Node', nodeId: A, windowAddress: 'http://127.0.0.1:29695' }

const world = (input: { herePeers?: PeerNode[]; therePeers?: PeerNode[]; thereDown?: boolean; hereMachines?: PrivateNetworkMachines | null; thereMachines?: PrivateNetworkMachines | null
  localNetwork?: LocalNetworkAnswer } = {}) => {
  const calls: string[] = []
  const log = (entry: string) => { calls.push(entry) }
  const herePeers = input.herePeers ?? []
  const there: NodeCollaborationApi = {
    peers: vi.fn(async () => { if (input.thereDown) throw refusal('PEER_UNREACHABLE', { reason: 'refused' }); return input.therePeers ?? [] }),
    createGrant: vi.fn(async ({ forNodeId, nameForAsker, forMachine }) => { log(`there.createGrant(${forNodeId},${nameForAsker}${forMachine ? `,forMachine=${forMachine}` : ''})`); return { grant: 'grant-1', expiresAt: '2026-11-08T10:10:00.000Z', addresses: ['http://192.168.2.31:8003'] } }),
    privateNetworkMachines: vi.fn(async () => input.thereMachines ?? null),
    markPeerOwn: vi.fn(async (nodeId) => { log(`there.markPeerOwn(${nodeId})`); return peer(nodeId, 'n') }),
    unpairPeer: vi.fn(async (nodeId) => log(`there.unpairPeer(${nodeId})`)),
    changePeerAddress: vi.fn(),
    peerNodeAvailability: vi.fn(),
  }
  const deps: NodeCollaborationConnectorDependencies = {
    here: {
      loadPeers: vi.fn(async () => herePeers),
      pairWith: vi.fn(async ({ address, addresses, grant, nodeId, name, machine }) => log(`here.pairWith(${address},${addresses.join('|')},${grant},${nodeId},${name}${machine ? `,machine=${machine}` : ''})`)),
      privateNetworkMachines: vi.fn(async () => input.hereMachines ?? null),
      localNetworkOf: vi.fn(async () => input.localNetwork ?? 'none'),
      renamePeer: vi.fn(async (nodeId, name) => log(`here.rename(${nodeId},${name})`)),
      markPeerOwn: vi.fn(async (nodeId) => log(`here.markPeerOwn(${nodeId})`)),
      unpairPeer: vi.fn(async (nodeId) => log(`here.unpairPeer(${nodeId})`)),
      changePeerAddress: vi.fn(async (nodeId, url) => log(`here.changeAddress(${nodeId},${url})`)),
    },
    list: {
      rename: vi.fn(async (id, name) => log(`list.rename(${id},${name})`)),
      remove: vi.fn(async (id) => log(`list.remove(${id})`)),
    },
    there: vi.fn(() => there),
  }
  return { deps, there, calls, connector: createNodeCollaborationConnector(deps) }
}

const ids = (plan: { steps: Array<{ id: string }> }) => plan.steps.map((step) => step.id)
const statuses = (plan: { steps: Array<{ id: string; status: string }> }) => plan.steps.map((step) => `${step.id}:${step.status}`)

describe('registrationName (§ Naming Rule)', () => {
  it('makes a valid name: disallowed runs become "-", a leading non-alphanumeric is dropped, cut to 64, "node" when empty', () => {
    expect(registrationName('http://localhost:8003', [])).toBe('localhost-8003')
    expect(registrationName('my node/2 (lab)', [])).toBe('my node-2 -lab-')
    expect(registrationName('Embedded Node', [])).toBe('Embedded Node')
    expect(registrationName('--?!', [])).toBe('node')
    expect(registrationName('x'.repeat(80), [])).toHaveLength(64)
  })

  it('makes it unique against the side being written, case-insensitively, with " 2", " 3" (cut to fit 64)', () => {
    expect(registrationName('Embedded Node', ['embedded node'])).toBe('Embedded Node 2')
    expect(registrationName('Embedded Node', ['Embedded Node', 'Embedded Node 2'])).toBe('Embedded Node 3')
    const long = 'y'.repeat(64)
    expect(registrationName(long, [long])).toBe(`${'y'.repeat(62)} 2`)
  })
})

describe('nodeCollaborationConnector plans', () => {
  it('NAS-19 connect, nothing paired: one pairing step with both names (no switch, 661 D-4)', async () => {
    const f = world()
    const plan = await f.connector.plan('connect', target, here)
    expect(ids(plan)).toEqual(['pair'])
    expect(plan.steps.find((step) => step.id === 'pair')).toMatchObject({ name: '8003', wanted: '8003', nameThere: 'Embedded Node' })
    expect(f.calls).toEqual([]) // nothing changes on any node before the owner confirms (QR-702)
  })

  it('NAS-23 finish: pairs made before node keys pair again under the names they have; a name used there gets a number', async () => {
    const unpaired = world({ herePeers: [peer(B, '8003', 'http://x', false)], therePeers: [peer(A, 'My Mac', 'http://y', false)] })
    const again = await unpaired.connector.plan('finish', target, here)
    expect(ids(again)).toEqual(['pair'])
    expect(again.steps[0]).toMatchObject({ name: '8003', nameThere: 'My Mac' })
    const taken = world({ herePeers: [peer(B, '8003', 'http://x', false)], therePeers: [peer('srv_other', 'Embedded Node')] })
    const plan = await taken.connector.plan('finish', target, here)
    expect(plan.steps[0]).toMatchObject({ id: 'pair', nameThere: 'Embedded Node 2' })
  })

  it('a pair paired on one side only is removed there first; a pair paired on both sides needs nothing', async () => {
    const oneSided = await world({ herePeers: [peer(B, '8003')], therePeers: [] }).connector.plan('finish', target, here)
    expect(ids(oneSided)).toEqual(['removeHere', 'pair'])
    const done = await world({ herePeers: [peer(B, '8003')], therePeers: [peer(A, 'Embedded Node')] }).connector.plan('finish', target, here)
    expect(ids(done)).toEqual([])
  })

  it('a node this window cannot read now gives no plan', async () => {
    await expect(world({ thereDown: true }).connector.plan('connect', target, here)).rejects.toBeInstanceOf(NodeSettingsError)
  })

  it('disconnect and remove: this node there only when it is registered there, or when that cannot be read', async () => {
    const both = await world({ herePeers: [peer(B, '8003')], therePeers: [peer(A, 'Embedded Node')] }).connector.plan('remove', target, here)
    expect(ids(both)).toEqual(['removeHere', 'removeThere', 'removeFromList'])
    const notThere = await world({ herePeers: [peer(B, '8003')], therePeers: [] }).connector.plan('disconnect', target, here)
    expect(ids(notThere)).toEqual(['removeHere'])
    const unknown = await world({ herePeers: [peer(B, '8003')], thereDown: true }).connector.plan('remove', target, here)
    expect(ids(unknown)).toEqual(['removeHere', 'removeThere', 'removeFromList'])
    const listOnly = await world().connector.plan('remove', { ...target, nodeId: null, rowKey: 'd:remote-8003' }, here)
    expect(ids(listOnly)).toEqual(['removeFromList'])
  })

})

describe('nodeCollaborationConnector run rules (§ Run Rules)', () => {
  it('NAS-19 NAS-48 connect: a grant there for this node (its name for it, its addresses), then Pair here at the window\'s address or one of those (CR-002)', async () => {
    const f = world()
    const plan = await f.connector.plan('connect', target, here)
    await f.connector.run(plan)
    expect(plan.phase).toBe('done')
    expect(f.calls).toEqual([
      `there.createGrant(${A},Embedded Node)`,
      `here.pairWith(http://localhost:8003,http://192.168.2.31:8003,grant-1,${B},8003)`,
    ])
  })

  // PC-F2 (contract §3 case 1): both nodes joined to the same private network pair over it, each machine from its own server.
  const hereMachine = 'nHEREmachine1CNTRL'
  const thereMachine = 'nTHEREmachine2CNTRL'
  it('PC-F2 connect over the private network: the grant names this node\'s machine, Pair asks at the other node\'s machine (each from its own server)', async () => {
    const f = world({ hereMachines: { machine: hereMachine, machines: [hereMachine, thereMachine, 'nOTHER3CNTRL'] }, thereMachines: { machine: thereMachine, machines: [thereMachine, hereMachine] } })
    const plan = await f.connector.plan('connect', target, here)
    await f.connector.run(plan)
    expect(plan.phase).toBe('done')
    expect(f.deps.here.privateNetworkMachines).toHaveBeenCalled()
    expect(f.there.privateNetworkMachines).toHaveBeenCalled()
    expect(f.calls).toEqual([
      `there.createGrant(${A},Embedded Node,forMachine=${hereMachine})`,
      `here.pairWith(http://localhost:8003,http://192.168.2.31:8003,grant-1,${B},8003,machine=${thereMachine})`,
    ])
  })

  it('PC-F2 connect by plain address when the nodes are not on one private network: this node not joined, the other not joined or from before it, or another network', async () => {
    const plain = [`there.createGrant(${A},Embedded Node)`, `here.pairWith(http://localhost:8003,http://192.168.2.31:8003,grant-1,${B},8003)`]
    for (const machines of [
      { hereMachines: null, thereMachines: { machine: thereMachine, machines: [thereMachine] } },
      { hereMachines: { machine: hereMachine, machines: [hereMachine, thereMachine] }, thereMachines: null },
      { hereMachines: { machine: hereMachine, machines: [hereMachine] }, thereMachines: { machine: thereMachine, machines: [thereMachine] } },
    ]) {
      const f = world(machines)
      await f.connector.run(await f.connector.plan('connect', target, here))
      expect(f.calls).toEqual(plain)
    }
    const failing = world({ thereMachines: { machine: thereMachine, machines: [thereMachine] } })
    vi.mocked(failing.deps.here.privateNetworkMachines).mockRejectedValueOnce(new Error('this node did not answer'))
    await failing.connector.run(await failing.connector.plan('connect', target, here))
    expect(failing.calls).toEqual(plain)
  })

  it('autobyteus-944 AC-010 an address on this node\'s local network is paired over it, also when both are on one private network: no machine, no machine read', async () => {
    const onBoth = { hereMachines: { machine: hereMachine, machines: [hereMachine, thereMachine] }, thereMachines: { machine: thereMachine, machines: [thereMachine, hereMachine] } }
    for (const [kind, answer] of [['connect', 'accepted'], ['finish', 'accepted'], ['finish', 'notAccepted']] as const) {
      const f = world({ ...onBoth, localNetwork: answer })
      await f.connector.run(await f.connector.plan(kind, target, here))
      expect(f.calls).toEqual([
        `there.createGrant(${A},Embedded Node)`,
        `here.pairWith(http://localhost:8003,http://192.168.2.31:8003,grant-1,${B},8003)`,
      ])
      expect(f.deps.here.localNetworkOf).toHaveBeenCalledWith('http://localhost:8003')
      expect(f.deps.here.privateNetworkMachines).not.toHaveBeenCalled()
      expect(f.there.privateNetworkMachines).not.toHaveBeenCalled()
    }
  })

  it('autobyteus-944 AC-011 only a plan with a pair step over a refused local network asks to allow it first', async () => {
    const refused = await world({ localNetwork: 'notAccepted' }).connector.plan('connect', target, here)
    expect(refused).toMatchObject({ allowLocalNetworkFirst: true })
    for (const answer of ['accepted', 'none'] as const) {
      expect(await world({ localNetwork: answer }).connector.plan('connect', target, here)).not.toHaveProperty('allowLocalNetworkFirst')
    }
    const paired = world({ localNetwork: 'notAccepted', herePeers: [peer(B, '8003')], therePeers: [peer(A, 'Embedded Node')] })
    expect(await paired.connector.plan('finish', target, here)).not.toHaveProperty('allowLocalNetworkFirst')
    await paired.connector.plan('disconnect', target, here)
    expect(paired.deps.here.localNetworkOf).not.toHaveBeenCalled()
  })

  it('autobyteus-944 sends nothing when this node cannot say where the address is', async () => {
    const f = world()
    const plan = await f.connector.plan('connect', target, here)
    vi.mocked(f.deps.here.localNetworkOf).mockRejectedValueOnce(refusal('PEER_UNREACHABLE'))
    await f.connector.run(plan)
    expect([plan.phase, statuses(plan), f.calls]).toEqual(['failed', ['pair:failed'], []])
  })

  it('connect stops at the first failure: done stays done, the rest is not run; Try again runs only what is left', async () => {
    const f = world({ herePeers: [peer(B, '8003')], therePeers: [] })
    vi.mocked(f.deps.here.unpairPeer).mockRejectedValueOnce(refusal('PEER_UNREACHABLE', { reason: 'timeout', address: 'http://localhost:8003' }))
    const plan = await f.connector.plan('finish', target, here)
    await f.connector.run(plan)
    expect(plan.phase).toBe('failed')
    expect(statuses(plan)).toEqual(['removeHere:failed', 'pair:notRun'])
    expect(plan.steps[0]!.error).toMatchObject({ code: 'PEER_UNREACHABLE', reason: 'timeout' })
    f.calls.length = 0
    await f.connector.run(plan)
    expect(plan.phase).toBe('done')
    expect(f.calls).toEqual([`here.unpairPeer(${B})`, `there.createGrant(${A},Embedded Node)`, `here.pairWith(http://localhost:8003,http://192.168.2.31:8003,grant-1,${B},8003)`])
  })

  it('a pairing refused there fails the pair step with the code (the row re-plans with fresh facts)', async () => {
    const f = world()
    vi.mocked(f.deps.here.pairWith).mockRejectedValueOnce(refusal('PEER_PAIRING_REFUSED'))
    const plan = await f.connector.plan('connect', target, here)
    await f.connector.run(plan)
    expect(plan.steps.find((step) => step.id === 'pair')).toMatchObject({ status: 'failed', error: { code: 'PEER_PAIRING_REFUSED' } })
  })

  it('disconnect continues: removeThere runs even when removeHere failed, and each failure is reported', async () => {
    const f = world({ herePeers: [peer(B, '8003')], therePeers: [peer(A, 'Embedded Node')] })
    vi.mocked(f.deps.here.unpairPeer).mockRejectedValueOnce(refusal('REMOTE_COLLABORATION_SETTINGS_FAILED'))
    const plan = await f.connector.plan('disconnect', target, here)
    await f.connector.run(plan)
    expect(statuses(plan)).toEqual(['removeHere:failed', 'removeThere:done'])
    expect(plan.phase).toBe('failed')
  })

  it('AR-007: remove with an unreachable node there still removes the list entries, and reports it', async () => {
    const f = world({ herePeers: [peer(B, '8003')], therePeers: [peer(A, 'Embedded Node')] })
    vi.mocked(f.there.unpairPeer).mockRejectedValueOnce(refusal('PEER_UNREACHABLE', { reason: 'refused' }))
    const plan = await f.connector.plan('remove', { ...target, entryIds: ['remote-8003', 'remote-8003-old'] }, here)
    await f.connector.run(plan)
    expect(statuses(plan)).toEqual(['removeHere:done', 'removeThere:failed', 'removeFromList:done'])
    expect(f.calls).toContain('list.remove(remote-8003)')
    expect(f.calls).toContain('list.remove(remote-8003-old)')
  })

  it('rename: the peer first, then the list; a refused peer name leaves both names unchanged (VIS-010)', async () => {
    const f = world({ herePeers: [peer(B, '8003')] })
    vi.mocked(f.deps.here.renamePeer).mockRejectedValueOnce(refusal('PEER_NAME_TAKEN'))
    const plan = await f.connector.plan('rename', target, here, { name: 'nas' })
    await f.connector.run(plan)
    expect(statuses(plan)).toEqual(['renameHere:failed', 'renameInList:notRun'])
    expect(f.calls).toEqual([])
    const ok = await f.connector.plan('rename', target, here, { name: 'nas' })
    await f.connector.run(ok)
    expect(f.calls).toEqual([`here.rename(${B},nas)`, 'list.rename(remote-8003,nas)'])
  })

  it('change address: one step; this node\'s server checks the typed address alone (AC-707) and saves it; a refusal keeps its details', async () => {
    const f = world({ herePeers: [peer(B, '8003')] })
    const plan = await f.connector.plan('changeAddress', target, here, { address: 'http://192.168.2.31:8003' })
    expect(ids(plan)).toEqual(['changeAddressHere'])
    await f.connector.run(plan)
    expect(f.calls).toEqual([`here.changeAddress(${B},http://192.168.2.31:8003)`])
    vi.mocked(f.deps.here.changePeerAddress).mockRejectedValueOnce(
      refusal('PEER_UNREACHABLE', { reason: 'refused', address: 'http://127.0.0.1:29695', loopbackInContainer: true }))
    const failed = await f.connector.plan('changeAddress', target, here, { address: 'http://127.0.0.1:29695' })
    await f.connector.run(failed)
    expect(failed.steps[0]).toMatchObject({ status: 'failed', error: { code: 'PEER_UNREACHABLE', address: 'http://127.0.0.1:29695', loopbackInContainer: true } })
  })
})

/**
 * autobyteus-685 E3-1: a removal step's goal is "the record is absent", so a node that has no such peer answers that
 * step done; a real refusal keeps its reason and an unanswered request its cause; the revocation of this app's
 * credential on a removed node is a step with its real outcome (the desktop app only).
 */
describe('removal outcomes (autobyteus-685 E3-1)', () => {
  const paired = () => world({ herePeers: [peer(B, '8003')], therePeers: [peer(A, 'Embedded Node')] })

  it('PEER_NOT_FOUND on either removal step is done (the other node removed this node first, on being told)', async () => {
    const f = paired()
    vi.mocked(f.deps.here.unpairPeer).mockRejectedValueOnce(refusal('PEER_NOT_FOUND'))
    vi.mocked(f.there.unpairPeer).mockRejectedValueOnce(refusal('PEER_NOT_FOUND'))
    const plan = await f.connector.plan('remove', target, here)
    await f.connector.run(plan)
    expect(statuses(plan)).toEqual(['removeHere:done', 'removeThere:done', 'removeFromList:done'])
    expect(plan.phase).toBe('done')
  })

  it('another refusal fails the step with the node\'s code and words; an unanswered request is PEER_UNREACHABLE with its cause', async () => {
    const f = paired()
    vi.mocked(f.there.unpairPeer).mockRejectedValueOnce(new NodeSettingsError({ code: 'NODE_ROUTE_NOT_PERMITTED', message: 'Peers only.' }))
    const refused = await f.connector.plan('remove', target, here)
    await f.connector.run(refused)
    expect(refused.steps.find((step) => step.id === 'removeThere')).toMatchObject({ status: 'failed', error: { code: 'NODE_ROUTE_NOT_PERMITTED', message: 'Peers only.' } })
    const g = paired()
    vi.mocked(g.there.unpairPeer).mockRejectedValueOnce(refusal('PEER_UNREACHABLE', { reason: 'timeout' }))
    const unreachable = await g.connector.plan('remove', target, here)
    await g.connector.run(unreachable)
    expect(unreachable.steps.find((step) => step.id === 'removeThere')).toMatchObject({ status: 'failed', error: { code: 'PEER_UNREACHABLE', reason: 'timeout' } })
  })

  const withRevocation = (revocation: NodeCredentialRevocation | null) => {
    const f = paired()
    f.deps.list.revokesAccess = () => true
    vi.mocked(f.deps.list.remove).mockImplementation(async (id) => { f.calls.push(`list.remove(${id})`); return revocation })
    return f
  }

  it('in the desktop app a remove ends with the revocation step: revoked (or no credential held) is done', async () => {
    for (const revocation of [{ outcome: 'revoked' }, { outcome: 'noCredential' }] as const) {
      const f = withRevocation(revocation)
      const plan = await f.connector.plan('remove', target, here)
      expect(ids(plan)).toEqual(['removeHere', 'removeThere', 'removeFromList', 'revokeAccess'])
      await f.connector.run(plan)
      expect(statuses(plan)).toEqual(['removeHere:done', 'removeThere:done', 'removeFromList:done', 'revokeAccess:done'])
    }
  })

  it('a refused revocation fails its step with the node\'s words; an unanswered one is PEER_UNREACHABLE; the list entry is gone either way', async () => {
    const refused = withRevocation({ outcome: 'refused', code: 'HTTP_500', message: 'The node answered HTTP 500.' })
    const plan = await refused.connector.plan('remove', target, here)
    await refused.connector.run(plan)
    expect(statuses(plan)).toEqual(['removeHere:done', 'removeThere:done', 'removeFromList:done', 'revokeAccess:failed'])
    expect(plan.steps.at(-1)!.error).toMatchObject({ code: 'HTTP_500', message: 'The node answered HTTP 500.' })
    const unreachable = withRevocation({ outcome: 'unreachable', message: 'net::ERR_CONNECTION_REFUSED', reason: 'refused' })
    const down = await unreachable.connector.plan('remove', target, here)
    await unreachable.connector.run(down)
    expect(down.steps.at(-1)).toMatchObject({ status: 'failed', error: { code: 'PEER_UNREACHABLE', reason: 'refused', address: 'http://localhost:8003' } })
    expect(unreachable.calls).toContain('list.remove(remote-8003)')
  })

  it('a browser keeps no credential: no revocation step', async () => {
    const plan = await paired().connector.plan('remove', target, here)
    expect(ids(plan)).toEqual(['removeHere', 'removeThere', 'removeFromList'])
  })
})

describe('nodeCollaborationConnector markOwn (autobyteus-950)', () => {
  const pair = { nodeId: B, hereId: A, windowAddress: 'http://localhost:8003' }
  const teammate = (nodeId: string): PeerNode => ({ ...peer(nodeId, 'n'), relation: 'teammate' })

  it('AC-003 writes own on each side that says teammate: this node about that one, that node about this one', async () => {
    const f = world()
    await f.connector.markOwn(pair, { here: teammate(B), there: teammate(A) })
    expect([...f.calls].sort()).toEqual([`here.markPeerOwn(${B})`, `there.markPeerOwn(${A})`])
    expect(f.deps.there).toHaveBeenCalledWith('http://localhost:8003')
  })

  it('writes only the side that says teammate: nothing for own, for a pair made before node keys, or without a record', async () => {
    const one = world()
    await one.connector.markOwn(pair, { here: peer(B, 'n'), there: teammate(A) })
    expect(one.calls).toEqual([`there.markPeerOwn(${A})`])
    const none = world()
    await none.connector.markOwn(pair, { here: peer(B, 'n'), there: peer(A, 'n', 'http://x', false) })
    await none.connector.markOwn(pair, { here: null, there: undefined })
    expect(none.calls).toEqual([])
  })

  it('AC-004 a side that cannot be written now is left; the other is still corrected and nothing is thrown', async () => {
    const f = world()
    vi.mocked(f.deps.here.markPeerOwn).mockRejectedValue(refusal('PEER_NOT_FOUND'))
    await expect(f.connector.markOwn(pair, { here: teammate(B), there: teammate(A) })).resolves.toBeUndefined()
    expect(f.calls).toEqual([`there.markPeerOwn(${A})`])
  })
})
