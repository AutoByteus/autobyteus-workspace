import { describe, expect, it } from 'vitest'
import { mayTakeControl, nodeOwnerOf, rowViewOf, type NodeRow, type RowFacts } from '../../nodeRowStatus'
import type { PeerOffer } from '~/stores/remoteCollaborationOffersStore'

/** one-nodes-tab REQ-706, UI/UX spec § State Behavior: each row's dot, directions and its one line, by priority. */

const A = 'srv_thisNodeAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
const B = 'srv_otherNodeBBBBBBBBBBBBBBBBBBBBBBBBBBB'
const peerB = { nodeId: B, name: 'studio', address: 'http://192.168.2.31:29695', machine: null, account: null, provider: null, relation: 'own' as const, computer: false, addedAt: '2026-10-23T08:00:00.000Z', paired: true }
const peerA = { nodeId: A, name: 'Embedded Node', address: 'http://host.docker.internal:29695', machine: null, account: null, provider: null, relation: 'own' as const, computer: false, addedAt: '2026-10-23T08:00:00.000Z', paired: true }

const row = (overrides: Partial<NodeRow> = {}): NodeRow => ({
  key: B, nodeId: B, entryIds: ['remote-1'], windowAddress: 'http://192.168.2.31:29695', peer: peerB, name: 'studio', isEmbedded: false, ...overrides,
})
const reached: RowFacts = { probe: { ok: true, nodeId: B }, remote: { peers: [peerA] }, availability: { available: true }, checkedAt: '2026-10-23T08:00:00.000Z' }
const working: PeerOffer = { phase: 'available', entries: [{ name: 'Writer', kind: 'agent' }], checkedAt: '2026-10-23T08:00:00.000Z' }
const view = (input: { row?: NodeRow; facts?: RowFacts; offer?: PeerOffer; unfinished?: Parameters<typeof rowViewOf>[0]['unfinishedStep'] }) => rowViewOf({
  row: input.row ?? row(), thisNodeId: A, facts: 'facts' in input ? input.facts : reached,
  offer: 'offer' in input ? input.offer : working, unfinishedStep: input.unfinished ?? null,
})

describe('rowViewOf', () => {
  it('working: green, both directions working, no line, its offer under the bar', () => {
    const v = view({})
    expect(v).toMatchObject({ checking: false, reachable: true, different: false, out: { state: 'working' }, in: { state: 'working' }, line: null })
    expect(v.offers).toEqual([{ name: 'Writer', kind: 'agent' }])
  })

  it('checking: while the window asks, while this node asks, while the other node is read', () => {
    expect(view({ facts: undefined }).checking).toBe(true)
    expect(view({ facts: { ...reached, probe: null } }).checking).toBe(true)
    expect(view({ offer: { phase: 'checking' } }).checking).toBe(true)
    expect(view({ facts: { ...reached, remote: undefined } }).checking).toBe(true)
    expect(view({ facts: { ...reached, availability: undefined } })).toMatchObject({ checking: false, in: { state: 'checking' } })
  })

  it('not paired there: amber lines with Pair again (661: no switch)', () => {
    expect(view({ offer: { phase: 'unavailable', code: 'PEER_NOT_REGISTERED' } }).line).toEqual({ kind: 'notRegisteredThere', tone: 'warn', fix: 'pairAgain' })
    // NAS-23: a pair made before node keys (on either side) offers Pair again.
    expect(view({ offer: { phase: 'unavailable', code: 'PEER_NOT_PAIRED' } }).line).toEqual({ kind: 'notPaired', tone: 'warn', fix: 'pairAgain' })
  })

  it('a different node: red dot and line with Change address', () => {
    const v = view({ offer: { phase: 'unavailable', code: 'PEER_IDENTITY_MISMATCH' } })
    expect(v).toMatchObject({ different: true, line: { kind: 'different', tone: 'error', fix: 'changeAddress' } })
  })

  it('not reachable: the window\'s cause, or for a node only this node knows, this node\'s cause; Check again', () => {
    const down = view({ facts: { probe: { ok: false, cause: 'refused' }, remote: null, availability: null, checkedAt: 'x' }, offer: { phase: 'unavailable', code: 'PEER_UNREACHABLE', reason: 'refused' } })
    expect(down).toMatchObject({ reachable: false, line: { kind: 'unreachable', tone: 'info', fix: 'checkAgain', cause: 'refused', host: '192.168.2.31:29695' } })
    const peerOnly = view({ row: row({ entryIds: [], windowAddress: null }), facts: { probe: { ok: false, cause: 'unreachable' }, remote: null, availability: null, checkedAt: 'x' },
      offer: { phase: 'unavailable', code: 'PEER_UNREACHABLE', reason: 'timeout' } })
    expect(peerOnly).toMatchObject({ reachable: false, line: { kind: 'unreachable', cause: 'timeout' } })
  })

  it('a node only this node can reach is reachable by this node\'s answer, not the window\'s (DS-004)', () => {
    const v = view({ row: row({ entryIds: [], windowAddress: null }), facts: { probe: { ok: false, cause: 'not_found' }, remote: null, availability: null, checkedAt: 'x' } })
    expect(v).toMatchObject({ reachable: true, line: null, out: { state: 'working' } })
  })

  it('a step not finished comes first, with Try again, until both directions work', () => {
    const unfinished = { id: 'removeHere' as const, status: 'failed' as const, error: { code: 'PEER_UNREACHABLE', message: 'x', reason: 'refused' as const } }
    const v = view({ offer: { phase: 'unavailable', code: 'PEER_NOT_PAIRED' }, unfinished })
    expect(v.line).toMatchObject({ kind: 'partial', tone: 'warn', fix: 'tryAgain', error: unfinished.error })
    expect(view({ unfinished }).line).toBeNull()
    const nameTaken = { id: 'pair' as const, status: 'failed' as const, name: 'Embedded Node', error: { code: 'PEER_NAME_TAKEN', message: 'x' } }
    expect(view({ offer: { phase: 'unavailable', code: 'PEER_NOT_REGISTERED' }, unfinished: nameTaken }).line)
      .toEqual({ kind: 'partial', tone: 'warn', fix: 'tryAgain', error: nameTaken.error, stepName: 'Embedded Node' })
  })

  it('not collaborating: "registered only by the other node" when it has this node, information only (UI-001); else no line: the row says "Not paired" (autobyteus-950)', () => {
    expect(view({ row: row({ peer: null, name: 'nas' }), offer: undefined }).line).toEqual({ kind: 'notRegisteredHereInfo', tone: 'info', fix: null })
    expect(view({ row: row({ peer: null }), offer: undefined, facts: { ...reached, remote: { peers: [] } } }).line).toBeNull()
  })

  it('it → this node: not paired there, and the other node\'s own reason for not reaching this node', () => {
    expect(view({ facts: { ...reached, remote: { peers: [] } } }).in).toEqual({ state: 'notRegisteredThere' })
    expect(view({ facts: { ...reached, availability: { available: false, code: 'PEER_UNREACHABLE', reason: 'not_found' } } }).in)
      .toEqual({ state: 'unreachable', cause: 'not_found', host: 'host.docker.internal:29695', fromOther: true })
  })
})

describe('autobyteus-950 REQ-007, REQ-008: whose a paired node is, and whether Control is offered', () => {
  it('AC-007: "You" for a record that says own or the owner\'s own account; else the account; else not known', () => {
    expect(nodeOwnerOf({ relation: 'own', account: null }, null)).toBe('you')
    expect(nodeOwnerOf({ relation: 'own', account: 'carol@example.com' }, 'alex@example.com')).toBe('you')
    expect(nodeOwnerOf({ relation: 'teammate', account: 'alex@example.com' }, 'alex@example.com')).toBe('you')
    expect(nodeOwnerOf({ relation: 'teammate', account: 'carol@example.com' }, 'alex@example.com')).toBe('account')
    expect(nodeOwnerOf({ relation: 'teammate', account: 'alex@example.com' }, null)).toBe('account')
    expect(nodeOwnerOf({ relation: 'teammate', account: null }, 'alex@example.com')).toBe('unknown')
    expect(nodeOwnerOf({ relation: null, account: null }, null)).toBe('unknown')
  })

  it('AC-008: not offered for another person\'s account, nor for any account before the network was read', () => {
    expect(mayTakeControl('you', { ownerAccount: null, networkRead: false })).toBe(true)
    expect(mayTakeControl('unknown', { ownerAccount: null, networkRead: false })).toBe(true)
    expect(mayTakeControl('account', { ownerAccount: null, networkRead: false })).toBe(false)
    expect(mayTakeControl('account', { ownerAccount: 'alex@example.com', networkRead: true })).toBe(false)
    expect(mayTakeControl('account', { ownerAccount: null, networkRead: true })).toBe(true)
  })
})
