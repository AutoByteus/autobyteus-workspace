import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { reactive } from 'vue'

const A = 'srv_thisNodeAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
const D1 = 'srv_docker8001DDDDDDDDDDDDDDDDDDDDDDDDDD'
const D3 = 'srv_node8003CCCCCCCCCCCCCCCCCCCCCCCCCCCC'
const NAS = 'srv_nasNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN'

const h = vi.hoisted(() => ({
  refusedCredential: new Set<string>(),
  refusal: (() => new Error('refused')) as () => Error,
  reportRefused: (() => Promise.resolve()) as (entryId: string) => Promise<void>,
  probes: new Map<string, unknown>(),
  remote: new Map<string, unknown>(),
  nodeStore: null as any,
  peers: null as any,
  offers: null as any,
  connector: { plan: vi.fn(), run: vi.fn(), markOwn: vi.fn(async () => undefined) },
}))

vi.mock('~/utils/nodeIdentityProbe', async (original) => ({
  ...(await original<typeof import('~/utils/nodeIdentityProbe')>()),
  probeNodeIdentity: vi.fn(async (url: string) => h.probes.get(url) ?? { ok: false, cause: 'refused' }),
}))
vi.mock('~/services/nodeCollaboration/nodeCollaborationApi', () => ({
  createNodeCollaborationApi: (url: string) => {
    const state = h.remote.get(url) as { peers: unknown[] } | undefined
    return {
      peers: async () => { if (h.refusedCredential.has(url)) throw h.refusal(); if (!state) throw new Error('down'); return state.peers },
      peerNodeAvailability: async () => ({ available: true }),
    }
  },
}))
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => h.nodeStore }))
vi.mock('~/stores/nodeAccessStore', () => ({ useNodeAccessStore: () => ({ reportRefused: (entryId: string) => h.reportRefused(entryId) }) }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => ({ entryId: 'embedded-local' }) }))
vi.mock('~/stores/remoteCollaborationStore', () => ({ useRemoteCollaborationStore: () => h.peers }))
vi.mock('~/stores/remoteCollaborationOffersStore', () => ({ useRemoteCollaborationOffersStore: () => h.offers }))
vi.mock('~/services/nodeCollaboration/windowNodeCollaborationConnector', () => ({ useNodeCollaborationConnector: () => h.connector }))

import { useNodeListStore } from '../../nodeListStore'
import { probeNodeIdentity } from '~/utils/nodeIdentityProbe'
import { usePrivateNetworkNodesStore } from '../../privateNetworkNodesStore'

const entry = (id: string, name: string, baseUrl: string, extra: Record<string, unknown> = {}) => ({
  id, name, baseUrl, nodeType: id === 'embedded-local' ? 'embedded' : 'remote',
  createdAt: `2026-10-0${extra.order ?? 1}T00:00:00.000Z`, updatedAt: 'x', ...extra,
})
const peer = (nodeId: string, name: string, address: string) => ({ nodeId, name, address, machine: null, account: null, relation: 'own' as const, computer: false, addedAt: 'x', paired: true })
const flush = async () => { for (let i = 0; i < 10; i += 1) await Promise.resolve() }

/** one-nodes-tab DS-001, DS-002, DS-004 (REQ-702, REQ-704, REQ-711; AR-003, AR-008, AR-009; DEC-705, DEC-706). */
describe('nodeListStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    h.probes.clear()
    h.remote.clear()
    h.nodeStore = reactive({
      nodes: [
        entry('embedded-local', 'Embedded Node', 'http://127.0.0.1:29695'),
        entry('remote-ba22', 'http://localhost:8001', 'http://localhost:8001', { order: 2 }),
        entry('remote-8003', 'http://localhost:8003', 'http://localhost:8003', { order: 3, nodeId: D3 }),
      ],
      initializeRegistry: vi.fn(async () => undefined),
      getEntryById(id: string) { return this.nodes.find((node: any) => node.id === id) ?? null },
      identifyNode: vi.fn(async (id: string, nodeId: string) => {
        const node = h.nodeStore.nodes.find((candidate: any) => candidate.id === id)
        if (node) node.nodeId = nodeId
      }),
      addRemoteNode: vi.fn(async (input: any) => {
        const added = entry(`remote-${h.nodeStore.nodes.length}`, input.name, input.baseUrl, { order: 9, ...(input.nodeId ? { nodeId: input.nodeId } : {}) })
        h.nodeStore.nodes.push(added)
        return added
      }),
    })
    h.peers = reactive({
      peers: [peer(D1, 'docker', 'http://localhost:8001'), peer(NAS, 'nas', 'http://192.168.2.55:29695')],
      load: vi.fn(async () => undefined),
    })
    h.offers = reactive({ peers: {} as Record<string, unknown>, ask: vi.fn(async (id: string) => { h.offers.peers[id] = { phase: 'available', entries: [], checkedAt: 'x' } }), clear: vi.fn() })
    h.probes.set('http://127.0.0.1:29695', { ok: true, nodeId: A })
    h.probes.set('http://localhost:8001', { ok: true, nodeId: D1 })
    h.probes.set('http://localhost:8003', { ok: true, nodeId: D3 })
    h.remote.set('http://localhost:8001', { peers: [peer(A, 'electron', 'http://host.docker.internal:29695')] })
    h.remote.set('http://localhost:8003', { peers: [] })
    Object.defineProperty(window, 'electronAPI', { configurable: true, writable: true, value: { openNodeWindow: vi.fn() } })
  })

  it('AC-702: the user\'s data shows each node once: desktop "http://localhost:8001" and peer "docker" join by node ID, named "docker"', async () => {
    const store = useNodeListStore()
    await store.open()
    await flush()
    expect(h.nodeStore.identifyNode).toHaveBeenCalledWith('remote-ba22', D1)
    expect(store.rows.map((row) => [row.key, row.name, row.entryIds, row.peer?.name ?? null])).toEqual([
      [D1, 'docker', ['remote-ba22'], 'docker'],
      [D3, 'http://localhost:8003', ['remote-8003'], null],
      [NAS, 'nas', [], 'nas'],
    ])
    expect(store.thisNodeId).toBe(A)
  })

  it('autobyteus-661 CR-T5-002: a controlled node at a listed online private address that does not answer is possibly blocked; offline is offline', async () => {
    const network = usePrivateNetworkNodesStore()
    network.thisComputerMachines = [{ ip: '100.64.0.7', online: true }, { ip: '100.64.0.8', online: false }]
    const PN = 'srv_pnPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP'
    const OFF = 'srv_offOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOO'
    const GONE = 'srv_goneGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG'
    h.nodeStore.nodes.push(entry('remote-pn', 'mini', 'http://100.64.0.7:8000', { order: 5, nodeId: PN }), entry('remote-off', 'nas', 'http://100.64.0.8:8000', { order: 6, nodeId: OFF }),
      entry('remote-gone', 'gone', 'http://100.64.0.9:8000', { order: 7, nodeId: GONE }))
    for (const ip of ['100.64.0.7', '100.64.0.8', '100.64.0.9']) h.probes.set(`http://${ip}:8000`, { ok: false, cause: 'timeout' })
    const store = useNodeListStore()
    await store.open()
    await flush()
    expect(store.facts[PN]?.probe).toEqual({ ok: false, cause: 'possiblyBlocked' })
    expect(store.facts[OFF]?.probe).toEqual({ ok: false, cause: 'offline' })
    expect(store.facts[GONE]?.probe).toEqual({ ok: false, cause: 'timeout' })
  })

  it('CR-T5-004: a remote-bound window whose computer\'s node is not on the bound node\'s network keeps the transport\'s reason', async () => {
    const network = usePrivateNetworkNodesStore()
    // The bound node is joined and lists the machine online; the probe went DIRECT (this computer's node is not joined).
    network.overview = { state: 'joined', message: '', machine: null, possiblyBlocked: [],
      machines: [{ name: 'mini', ip: '100.64.0.7', id: 'm1', account: null, sharedBy: null, online: true }] }
    network.thisComputerMachines = []
    const PN = 'srv_pnPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP'
    h.nodeStore.nodes.push(entry('remote-pn', 'mini', 'http://100.64.0.7:8000', { order: 5, nodeId: PN }))
    h.probes.set('http://100.64.0.7:8000', { ok: false, cause: 'timeout' })
    const store = useNodeListStore()
    await store.open()
    await flush()
    expect(store.facts[PN]?.probe).toEqual({ ok: false, cause: 'timeout' })

    // This computer's node is on another network: its list does not hold the address → still the transport's reason.
    network.thisComputerMachines = [{ ip: '100.99.1.1', online: true }]
    await store.open()
    await flush()
    expect(store.facts[PN]?.probe).toEqual({ ok: false, cause: 'timeout' })
  })

  it('autobyteus-661 CR-T6-004: a controlled node refusing this desktop\'s credential is reported (the main process checks it)', async () => {
    const { NodeSettingsError } = await import('~/utils/nodeSettingsError')
    h.refusal = () => new NodeSettingsError({ code: 'NODE_CREDENTIAL_INVALID', message: 'refused' })
    h.refusedCredential.add('http://localhost:8003')
    h.reportRefused = vi.fn(async () => undefined)
    const store = useNodeListStore()
    await store.open()
    await flush()
    expect(h.reportRefused).toHaveBeenCalledWith('remote-8003')
    expect(h.reportRefused).toHaveBeenCalledTimes(1)
    h.refusedCredential.clear()
  })

  it('a node never reached is its own row until it is reached (REQ-702)', async () => {
    h.probes.delete('http://localhost:8001')
    const store = useNodeListStore()
    await store.open()
    await flush()
    expect(store.rows.map((row) => row.key)).toEqual(['d:remote-ba22', D3, D1, NAS])
    expect(store.views['d:remote-ba22']).toMatchObject({ reachable: false, line: { kind: 'unreachable', cause: 'refused' } })
  })

  it('two desktop entries of one node join into one row, the first-created first; its Remove covers both', async () => {
    h.nodeStore.nodes.push(entry('remote-dup', 'docker again', 'http://127.0.0.1:8001', { order: 4, nodeId: D1 }))
    const store = useNodeListStore()
    await store.open()
    await flush()
    expect(store.rowByKey(D1)?.entryIds).toEqual(['remote-ba22', 'remote-dup'])
  })

  it('AR-009: "it → this node" via the address the other node has for this node, read from its peers', async () => {
    const store = useNodeListStore()
    await store.open()
    await flush()
    expect(store.facts[D1]!.remote!.peers[0]!.address).toBe('http://host.docker.internal:29695')
    expect(store.views[D1]).toMatchObject({ out: { state: 'working' }, in: { state: 'working' }, line: null })
    // Controlled and not paired: its Pairing cell says so; no line under the row (autobyteus-950).
    expect(store.views[D3]!.line).toBeNull()
  })

  it('AR-008: an address already listed is refused even when its node is down, and the row is highlighted', async () => {
    h.probes.set('http://localhost:8003', { ok: false, cause: 'refused' })
    const store = useNodeListStore()
    await store.open()
    await flush()
    await expect(store.addNode({ address: 'localhost:8003', name: 'again' })).resolves.toEqual({ ok: false, error: 'duplicate', existing: 'http://localhost:8003' })
    expect(store.flashKey).toBe(D3)
    expect(h.nodeStore.addRemoteNode).not.toHaveBeenCalled()
  })

  it('TR-703: another address of a listed node is refused by its node ID; invalid fields are refused', async () => {
    h.probes.set('http://192.168.2.20:8001', { ok: true, nodeId: D1 })
    const store = useNodeListStore()
    await store.open()
    await flush()
    await expect(store.addNode({ address: 'http://192.168.2.20:8001', name: 'x' })).resolves.toEqual({ ok: false, error: 'duplicate', existing: 'docker' })
    await expect(store.addNode({ address: 'http://a b', name: '/bad' })).resolves.toEqual({ ok: false, error: 'invalid', address: true, name: true })
  })

  it('TR-702: adding stores the node with its node ID, opens no window, and highlights its row', async () => {
    const E = 'srv_newNodeEEEEEEEEEEEEEEEEEEEEEEEEEEEEE'
    h.probes.set('http://localhost:8004', { ok: true, nodeId: E })
    const store = useNodeListStore()
    await store.open()
    await flush()
    await expect(store.addNode({ address: 'localhost:8004', name: '8004' })).resolves.toEqual({ ok: true, key: E })
    expect(h.nodeStore.addRemoteNode).toHaveBeenCalledWith({ name: '8004', baseUrl: 'http://localhost:8004', nodeId: E })
    expect(store.flashKey).toBe(E)
    expect(window.electronAPI.openNodeWindow).not.toHaveBeenCalled()
    await expect(store.addNode({ address: 'localhost:8005', name: '8005' })).resolves.toMatchObject({ ok: true })
    expect(h.nodeStore.addRemoteNode).toHaveBeenLastCalledWith({ name: '8005', baseUrl: 'http://localhost:8005', nodeId: undefined })
  })

  it('TR-704/705/712: keeps each row\'s unfinished step until a later run clears it, and shows it as the row\'s line', async () => {
    h.peers.peers.push(peer(D3, '8003', 'http://localhost:8003'))
    h.remote.set('http://localhost:8003', { peers: [] })
    const store = useNodeListStore()
    await store.open()
    await flush()
    const step = { id: 'pair' as const, status: 'failed' as const, error: { code: 'PEER_UNREACHABLE', message: 'x', reason: 'refused' as const } }
    store.setUnfinishedStep(D3, step)
    expect(store.unfinishedStepOf(D3)).toEqual(step)
    expect(store.views[D3]!.line).toMatchObject({ kind: 'partial', fix: 'tryAgain' })
    store.setUnfinishedStep(D3, null)
    expect(store.unfinishedStepOf(D3)).toBeNull()
  })

  it('DS-003: the change subject names the row\'s node, where this window reaches it, and this node', async () => {
    const store = useNodeListStore()
    await store.open()
    await flush()
    expect(store.changeSubjectOf(D1)).toEqual({
      target: { rowKey: D1, name: 'docker', nodeId: D1, entryIds: ['remote-ba22'], windowAddress: 'http://localhost:8001' },
      here: { name: 'Embedded Node', nodeId: A, windowAddress: 'http://127.0.0.1:29695' },
    })
    expect(store.changeSubjectOf('missing')).toBeNull()
  })

  it('UXJ-706 / TR-711: rename and change address run through the connector without a confirmation; a refused name reads as taken', async () => {
    const store = useNodeListStore()
    await store.open()
    await flush()
    h.connector.plan.mockImplementation(async (kind: string) => ({ kind, steps: [{ id: 'renameHere', status: 'todo' }] }))
    h.connector.run.mockImplementationOnce(async (plan: any) => { plan.steps[0].status = 'failed'; plan.steps[0].error = { code: 'PEER_NAME_TAKEN', message: 'x' } })
    await expect(store.renameNode(D1, 'studio')).resolves.toMatchObject({ ok: false, error: 'taken' })
    expect(h.connector.plan).toHaveBeenLastCalledWith('rename', expect.objectContaining({ rowKey: D1 }), expect.objectContaining({ nodeId: A }), { name: 'studio' })
    h.connector.run.mockImplementationOnce(async (plan: any) => { plan.steps[0].status = 'done' })
    await expect(store.changeAddress(D1, 'host.docker.internal:8001')).resolves.toEqual({ ok: true })
    expect(h.connector.plan).toHaveBeenLastCalledWith('changeAddress', expect.anything(), expect.anything(), { address: 'http://host.docker.internal:8001' })
    await expect(store.renameNode(D1, 'nas')).resolves.toEqual({ ok: false, error: 'taken' })
  })

  it('autobyteus-950 REQ-001: Open is for the nodes this app lists; a paired node it does not control has none, also when it answers', async () => {
    h.probes.set('http://192.168.2.55:29695', { ok: true, nodeId: NAS })
    const store = useNodeListStore()
    await store.open()
    await flush()
    expect(store.canOpen(NAS)).toBe(false)
    await store.openNode(NAS)
    expect(h.nodeStore.addRemoteNode).not.toHaveBeenCalled()
    expect(window.electronAPI.openNodeWindow).not.toHaveBeenCalled()
    expect(store.canOpen(D3)).toBe(true)
    await store.openNode(D3)
    expect(window.electronAPI.openNodeWindow).toHaveBeenCalledWith('remote-8003')
  })

  const asTeammate = (record: ReturnType<typeof peer>) => ({ ...record, relation: 'teammate' as const })

  it('autobyteus-950 AC-003 AC-007 reading a controlled, paired node hands both records to the connector; a paired node this app does not control is left', async () => {
    h.peers.peers = [asTeammate(peer(D1, 'docker', 'http://localhost:8001')), asTeammate(peer(NAS, 'nas', 'http://192.168.2.55:29695'))]
    h.remote.set('http://localhost:8001', { peers: [asTeammate(peer(A, 'electron', 'http://host.docker.internal:29695'))] })
    // NAS has no desktop entry: it answers and is read, and stays a teammate's.
    h.probes.set('http://192.168.2.55:29695', { ok: true, nodeId: NAS })
    h.remote.set('http://192.168.2.55:29695', { peers: [asTeammate(peer(A, 'mac', 'http://192.0.2.1:29695'))] })
    const store = useNodeListStore()
    await store.open()
    await flush()
    expect(h.connector.markOwn.mock.calls).toEqual([[{ nodeId: D1, hereId: A, windowAddress: 'http://localhost:8001' },
      { here: expect.objectContaining({ nodeId: D1, relation: 'teammate' }), there: expect.objectContaining({ nodeId: A, relation: 'teammate' }) }]])
  })

  it('autobyteus-950 AC-004 a controlled node that is off or cannot be read is corrected by the next reading that succeeds', async () => {
    h.nodeStore.nodes[1].nodeId = D1
    h.peers.peers = [asTeammate(peer(D1, 'docker', 'http://localhost:8001'))]
    h.probes.delete('http://localhost:8001')
    const store = useNodeListStore()
    await store.open()
    await flush()
    h.probes.set('http://localhost:8001', { ok: true, nodeId: D1 })
    h.refusedCredential.add('http://localhost:8001')
    store.askAgain(D1)
    await flush()
    expect(h.connector.markOwn).not.toHaveBeenCalled()
    h.refusedCredential.delete('http://localhost:8001')
    store.askAgain(D1)
    await flush()
    expect(h.connector.markOwn).toHaveBeenCalledTimes(1)
  })

  it('autobyteus-950 AC-009 AC-010: a node being taken under control stays in Paired nodes until it is released; a new one appears only then', async () => {
    h.probes.set('http://192.168.2.55:29695', { ok: true, nodeId: NAS })
    const E = 'srv_newNodeEEEEEEEEEEEEEEEEEEEEEEEEEEEEE'
    const store = useNodeListStore()
    await store.open()
    await flush()
    // Two forms at once (a row's Control and Add node): each holds its own node.
    store.hold(NAS)
    store.hold(E)
    h.nodeStore.nodes.push(entry('remote-nas', 'nas', 'http://192.168.2.55:29695', { order: 5, nodeId: NAS }),
      entry('remote-new', 'new', 'http://192.0.2.9:29695', { order: 6, nodeId: E }))
    expect(store.rowByKey(NAS)?.entryIds).toEqual([])
    expect(store.rowByKey(E)).toBeUndefined()
    // Leaving the page does not drop the hold: the exchange of the code is still under way.
    store.close()
    expect(store.rowByKey(NAS)?.entryIds).toEqual([])
    store.release(NAS)
    expect(store.rowByKey(NAS)?.entryIds).toEqual(['remote-nas'])
    expect(store.rowByKey(E)).toBeUndefined()
    store.release(E)
    expect(store.rowByKey(E)?.entryIds).toEqual(['remote-new'])
  })

  it('autobyteus-950 AC-010: a moved row is announced for this visit only', async () => {
    const store = useNodeListStore()
    await store.open()
    store.showMoved(D1)
    expect([store.arrivedKey, store.movedFromPaired]).toEqual([D1, { [D1]: true }])
    store.close()
    expect([store.arrivedKey, store.movedFromPaired]).toEqual([null, {}])
    store.showMoved(D1)
    await store.open()
    expect([store.arrivedKey, store.movedFromPaired]).toEqual([null, {}])
  })

  it('autobyteus-950 AC-010: ending the moved line of one row leaves the others', async () => {
    const store = useNodeListStore()
    await store.open()
    store.showMoved(D1)
    store.showMoved(D3)
    store.endMoved(D1)
    expect(store.movedFromPaired).toEqual({ [D3]: true })
  })

  it('autobyteus-950 AC-005 AC-013: after an Unpair on both sides the row says "Not paired" at once, without asking the node again', async () => {
    const store = useNodeListStore()
    await store.open()
    await flush()
    expect(store.views[D1]).toMatchObject({ in: { state: 'working' }, line: null })
    const asked = vi.mocked(probeNodeIdentity).mock.calls.length
    h.peers.peers = h.peers.peers.filter((record: { nodeId: string }) => record.nodeId !== D1)
    store.pairingEnded(D1)
    await flush()
    expect(store.facts[D1]).toMatchObject({ remote: { peers: [] }, availability: null })
    expect(store.views[D1]).toMatchObject({ line: null, offers: null })
    expect(vi.mocked(probeNodeIdentity).mock.calls.length).toBe(asked)
  })

  it('autobyteus-950 AC-013: a reading still under way when Unpair ends is asked again, and its old answer is void', async () => {
    let answerOffer!: () => void
    h.offers.ask = vi.fn(() => new Promise<void>((resolve) => { answerOffer = resolve }))
    const store = useNodeListStore()
    await store.open()
    await flush()
    // The peers were read (they still hold this node); the offers have not answered, so the reading is not complete.
    expect(store.facts[D1]!.remote?.peers).toHaveLength(1)
    expect(store.facts[D1]!.availability).toBeUndefined()
    const oldAnswer = answerOffer
    h.offers.ask = vi.fn(async () => undefined)
    h.remote.set('http://localhost:8001', { peers: [] })
    h.peers.peers = h.peers.peers.filter((record: { nodeId: string }) => record.nodeId !== D1)
    store.pairingEnded(D1)
    await flush()
    oldAnswer()
    await flush()
    expect(store.facts[D1]!.remote?.peers).toEqual([])
    expect(store.views[D1]!.line).toBeNull()
  })
})
