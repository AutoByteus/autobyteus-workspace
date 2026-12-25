// @vitest-environment node
/**
 * autobyteus-950: a node this app controls is its owner's own, also when the pair was a request the other owner
 * accepted (`teammate` on both). This window's real Nodes page stores and connector, against two real built servers
 * joined to the server's private test network (`autobyteus-server-ts/tests/e2e/helpers/private-network-test-network.ts`).
 * Node A is this window's node; B is in this app's list, as after Add node with its access code.
 *
 * A stand-in extension that `provides: "shared-file-system"` asks the other node through `ctx.ownNodes`: refused while
 * the records say `teammate`, answered once the page has read the row and corrected them.
 *
 * Both orders: added after pairing (the page opens), and paired while already listed (the reading that follows Accept).
 *
 * Gated: `RUN_PRIVATE_NETWORK_E2E=1`, after `pnpm -C autobyteus-server-ts build`; macOS or Linux. Run:
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_PRIVATE_NETWORK_E2E=1 \
 *     pnpm -C autobyteus-web exec vitest run tests/integration/remote-collaboration/controlled-node-pair-record.integration.test.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import {
  PRIVATE,
  extension,
  peerOf,
  startPrivateTestNetwork,
  until,
  type Node,
  type PrivateTestNetwork,
} from '../../../../autobyteus-server-ts/tests/e2e/helpers/private-network-test-network'
import { thisPlatform } from '../../../../autobyteus-server-ts/src/extensions/domain/extension-description'

const bound = vi.hoisted(() => ({ baseUrl: '', entries: [] as Array<Record<string, string>> }))
// This window is bound to node A: its stores talk to A as the window's own Apollo client would.
vi.mock('~/utils/apolloClient', async () => {
  const { directNodeApolloClient } = await import('~/services/nodeCollaboration/directNodeApolloClient')
  return { getApolloClient: () => directNodeApolloClient(bound.baseUrl) }
})
// The desktop's list: A (this window) and B, controlled.
vi.mock('~/stores/nodeStore', () => ({
  useNodeStore: () => ({
    nodes: bound.entries,
    initializeRegistry: async () => undefined,
    getEntryById: (id: string) => bound.entries.find((entry) => entry.id === id) ?? null,
    identifyNode: async () => undefined,
  }),
}))

import { useNodeListStore } from '~/stores/nodeListStore'
import { useRemoteCollaborationStore } from '~/stores/remoteCollaborationStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

const gated = process.env.RUN_PRIVATE_NETWORK_E2E === '1' && process.platform !== 'win32'

const ID = 'share-ask'
const SHARE = {
  description: { id: ID, name: 'Share Stand-in', description: 'Integration stand-in for a shared file system (autobyteus-950).', version: '1.0.0',
    contractVersion: 5, offeredOn: 'every-node', platforms: [thisPlatform()], provides: 'shared-file-system' },
  serverSource: `export default {
    async install() {},
    async status() { return { ready: true, message: "Sharing." }; },
    async stop() {},
    actions: { async ask(ctx, { json }) { return ctx.ownNodes.ask(json.nodeId, {}); } },
    fromOwnNode: { async ask() { return "answered"; }, async open() { return { refused: {} }; } },
  };`,
}

describe.skipIf(!gated)('a controlled node\'s pair says own (window stores → two real servers; autobyteus-950)', () => {
  let network!: PrivateTestNetwork
  let a!: Node, b!: Node

  beforeAll(async () => {
    // A short prefix: the node's caller socket sits under it, and a Unix socket path is limited.
    network = await startPrivateTestNetwork({ rootPrefix: 'pn95-', extensions: [SHARE] })
    ;({ a, b } = network)
    bound.baseUrl = a.baseUrl
    bound.entries.push(
      { id: 'embedded', name: 'alpha', baseUrl: a.baseUrl, nodeType: 'embedded', nodeId: a.nodeId, createdAt: '2026-10-01T00:00:00.000Z' },
      { id: 'remote-beta', name: 'beta', baseUrl: b.baseUrl, nodeType: 'remote', nodeId: b.nodeId, createdAt: '2026-10-02T00:00:00.000Z' },
    )
    setActivePinia(createPinia())
    useWindowNodeContextStore().initializeFromWindowContext({ windowId: 1, entryId: 'embedded', nodeSharesThisComputer: true }, a.baseUrl)
    for (const node of [a, b]) {
      await node.gql(`mutation{ installExtension(id: "${ID}"){ id } }`)
      await until(`${node.name}: the share stand-in on and ready`, async () => {
        const item = await extension(node, ID)
        return item?.state === 'installed' && item.enabled && item.ready
      }, 60_000)
    }
  }, 300_000)

  afterAll(async () => { await network?.close() }, 120_000)

  /** The whole record `from` keeps of `to`, its node key included. */
  const recordOf = (from: Node, to: Node): Record<string, unknown> | undefined =>
    (JSON.parse(fs.readFileSync(path.join(from.dataDir, 'remote-collaboration', 'peers.json'), 'utf8')).peers as Array<Record<string, unknown>>)
      .find((peer) => peer.nodeId === to.nodeId)
  const relations = () => [recordOf(a, b)?.relation, recordOf(b, a)?.relation]
  const bothOwn = () => vi.waitFor(() => expect(relations()).toEqual(['own', 'own']), { timeout: 30_000, interval: 300 })
  const ask = async (from: Node, to: Node) => ((await (await fetch(`${from.baseUrl}/rest/extensions/${ID}/actions/ask`,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nodeId: to.nodeId }) })).json()) as { output: unknown }).output

  /** `from`'s Pair without a grant: `to`'s owner accepts, and both records say `teammate`. */
  const pairByRequest = async (from: Node, to: Node) => {
    const sent = (await from.gql('mutation($address:String!,$machine:String){ pairWithNode(address:$address, machine:$machine){ state } }',
      { address: PRIVATE[to.name], machine: `machine-${to.name}` })).pairWithNode
    expect(sent.state).toBe('waiting')
    const request = await until(`${to.name}: the request`, async () => (await to.gql('{ pendingPairRequests { id } }')).pendingPairRequests[0])
    await to.gql('mutation($id:String!){ acceptPairRequest(id:$id){ nodeId } }', { id: (request as { id: string }).id })
    await until('both paired', async () => (await peerOf(a, b))?.paired && (await peerOf(b, a))?.paired)
  }
  const unpair = async () => {
    await a.gql('mutation($n:String!){ unpairPeerNode(nodeId:$n) }', { n: b.nodeId })
    await until('unpaired on both', async () => !(await peerOf(a, b)) && !(await peerOf(b, a)))
  }
  const noRequests = async () => {
    for (const node of [a, b]) {
      expect(await node.gql('{ pendingPairRequests { id } outstandingPairRequests { requestId } }'))
        .toEqual({ pendingPairRequests: [], outstandingPairRequests: [] })
    }
  }

  it('AC-003 AC-006 paired by request, then listed: opening the page makes both records own, changes nothing else, and the extension reaches both ways', async () => {
    await pairByRequest(a, b)
    const before = { a: recordOf(a, b), b: recordOf(b, a) }
    expect(relations()).toEqual(['teammate', 'teammate'])
    expect(await ask(a, b)).toEqual({ ok: false, reason: 'notOwnNode' })
    expect(await ask(b, a)).toEqual({ ok: false, reason: 'notOwnNode' })

    const list = useNodeListStore()
    await list.open()
    await bothOwn()
    expect(recordOf(a, b)).toEqual({ ...before.a, relation: 'own' })
    expect(recordOf(b, a)).toEqual({ ...before.b, relation: 'own' })
    await noRequests()
    expect(await ask(a, b)).toEqual({ ok: true, output: 'answered' })
    expect(await ask(b, a)).toEqual({ ok: true, output: 'answered' })
    await vi.waitFor(() => expect(list.rows.find((row) => row.nodeId === b.nodeId)).toMatchObject({ entryIds: ['remote-beta'], peer: { relation: 'own' } }))
    list.close()
  }, 180_000)

  it('AC-002 the other order: the listed node asks and this node accepts; the reading that follows Accept makes both records own', async () => {
    if (recordOf(a, b)) await unpair()
    const list = useNodeListStore()
    await list.open()
    await pairByRequest(b, a)
    expect(relations()).toEqual(['teammate', 'teammate'])

    // What Accept on the page does (`PrivateNetworkCard.accept`): read this node's peers, then ask every row.
    await useRemoteCollaborationStore().load()
    list.askAll()
    await bothOwn()
    await noRequests()
    expect(await ask(a, b)).toEqual({ ok: true, output: 'answered' })
    expect(await ask(b, a)).toEqual({ ok: true, output: 'answered' })
    list.close()
  }, 180_000)
})
