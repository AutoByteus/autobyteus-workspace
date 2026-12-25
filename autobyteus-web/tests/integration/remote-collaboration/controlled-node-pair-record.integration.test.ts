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
 * Against the same two servers, the SR-004 cases that need a node's real answer: Control on a paired row with a used and
 * with a good access code (the desktop's own `NodeConnectService` exchanges it), Unpair with a node that answers, and
 * Unpair with a node that answers but refuses it (B's folder of pairs is made read-only: it reads them and cannot write).
 *
 * Gated: `RUN_PRIVATE_NETWORK_E2E=1`, after `pnpm -C autobyteus-server-ts build`; macOS or Linux. Run:
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_PRIVATE_NETWORK_E2E=1 \
 *     pnpm -C autobyteus-web exec vitest run tests/integration/remote-collaboration/controlled-node-pair-record.integration.test.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { reactive } from 'vue'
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
    addRemoteNode: async (input: { name: string; baseUrl: string; nodeId: string }) => {
      const entry = { id: `added-${input.nodeId}`, name: input.name, baseUrl: input.baseUrl, nodeId: input.nodeId, nodeType: 'remote', createdAt: '2026-10-03T00:00:00.000Z' }
      bound.entries.push(entry)
      return entry
    },
    removeRemoteNode: async (id: string) => { bound.entries.splice(bound.entries.findIndex((entry) => entry.id === id), 1) },
  }),
}))

import { NodeConnectService } from '../../../electron/nodeAccess/nodeConnectService'
import { useAddWithAccessCode } from '~/composables/useAddWithAccessCode'
import { useNodeChangeDialogStore } from '~/stores/nodeChangeDialogStore'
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
    // The list the page reads follows the entries the flows add and remove.
    bound.entries = reactive(bound.entries)
    bound.entries.push(
      { id: 'embedded', name: 'alpha', baseUrl: a.baseUrl, nodeType: 'embedded', nodeId: a.nodeId, createdAt: '2026-10-01T00:00:00.000Z' },
      { id: 'remote-beta', name: 'beta', baseUrl: b.baseUrl, nodeType: 'remote', nodeId: b.nodeId, createdAt: '2026-10-02T00:00:00.000Z' },
    )
    freshWindow()
    for (const node of [a, b]) {
      await node.gql(`mutation{ installExtension(id: "${ID}"){ id } }`)
      await until(`${node.name}: the share stand-in on and ready`, async () => {
        const item = await extension(node, ID)
        return item?.state === 'installed' && item.enabled && item.ready
      }, 60_000)
    }
  }, 300_000)

  afterAll(async () => { await network?.close() }, 120_000)

  /** A window on A as after a load: nothing read yet. */
  const freshWindow = () => {
    setActivePinia(createPinia())
    useWindowNodeContextStore().initializeFromWindowContext({ windowId: 1, entryId: 'embedded', nodeSharesThisComputer: true }, a.baseUrl)
  }
  /** The page as it stands once every row was asked. */
  const openPage = async () => {
    freshWindow()
    const list = useNodeListStore()
    await list.open()
    await vi.waitFor(() => expect(list.rows.find((row) => row.nodeId === b.nodeId) && !list.views[b.nodeId]?.checking).toBe(true), { timeout: 30_000, interval: 300 })
    return list
  }
  const bEntries = () => bound.entries.filter((entry) => entry.nodeId === b.nodeId)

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

  it('AC-009 AC-010 Control on a paired row: a used code leaves the row and the records; a good code naming another address moves it', async () => {
    if (recordOf(a, b)) await unpair()
    await pairByRequest(a, b)
    bEntries().forEach((entry) => bound.entries.splice(bound.entries.indexOf(entry), 1))
    const list = await openPage()
    expect(list.rows.find((row) => row.nodeId === b.nodeId)).toMatchObject({ entryIds: [] })

    const credentials = new Map<string, unknown>()
    const desktop = new NodeConnectService({
      store: { get: (id: string) => credentials.get(id) ?? null, set: (id: string, value: unknown) => { credentials.set(id, value) }, delete: (id: string) => { credentials.delete(id) } } as never,
      attacher: { setCredentials: () => {} } as never,
      nodes: () => bound.entries as never,
      embedded: () => ({ baseUrl: a.baseUrl, credential: null }),
      fetch: (url, init) => fetch(url, init),
    })
    vi.stubGlobal('window', { electronAPI: { connectNode: (id: string, code: string) => desktop.connect(id, code) } })
    try {
      /** B's setup code as its access code carries it, naming B where this window reaches it, not where A does. */
      const accessCodeOfB = async () => {
        const { setupCode, expiresAt } = await (await fetch(`${b.baseUrl}/rest/node-access/setup-codes`, { method: 'POST' })).json() as { setupCode: string; expiresAt: string }
        const fields = { nodeId: b.nodeId, address: new URL(b.baseUrl).host, setupCode, expiresAt }
        return { setupCode, text: `abps_${Buffer.from(JSON.stringify(fields), 'utf8').toString('base64url')}` }
      }
      const control = (text: string) => useAddWithAccessCode().add(text, { expectNodeId: b.nodeId, expectName: 'beta', onStep: () => {} })

      const used = await accessCodeOfB()
      expect((await fetch(`${b.baseUrl}/rest/node-access/setup-exchanges`, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ setupCode: used.setupCode, desktopName: 'another desktop' }) })).status).toBe(201)
      const before = { a: recordOf(a, b), b: recordOf(b, a) }
      expect(await control(used.text)).toEqual({ ok: false, field: 'code', message: 'This access code was already used. Create a new one on the node.' })
      expect(bEntries()).toEqual([])
      expect({ a: recordOf(a, b), b: recordOf(b, a) }).toEqual(before)
      expect(list.rows.find((row) => row.nodeId === b.nodeId)).toMatchObject({ entryIds: [] })

      expect(await control((await accessCodeOfB()).text)).toEqual({ ok: true, nodeId: b.nodeId, name: 'beta', cameFromPaired: true })
      expect(bEntries()).toHaveLength(1)
      expect(credentials.size).toBe(1)
      await bothOwn()
      await vi.waitFor(() => expect(list.rows.find((row) => row.nodeId === b.nodeId)).toMatchObject({ entryIds: [bEntries()[0]!.id], peer: { paired: true } }))
    } finally {
      vi.unstubAllGlobals()
      list.close()
    }
  }, 180_000)

  it('AC-005 Unpair with a node that answers: both records go and the row says "not paired" without a new reading', async () => {
    if (!recordOf(a, b)) await pairByRequest(a, b)
    const list = await openPage()
    const readAt = list.facts[b.nodeId]!.checkedAt

    await useNodeChangeDialogStore().unpair(b.nodeId)

    expect([recordOf(a, b), recordOf(b, a)]).toEqual([undefined, undefined])
    expect(list.views[b.nodeId]).toMatchObject({ checking: false, line: null })
    expect(list.rows.find((row) => row.nodeId === b.nodeId)).toMatchObject({ entryIds: [bEntries()[0]!.id], peer: null })
    expect(list.facts[b.nodeId]!.checkedAt).toBe(readAt)
    list.close()
  }, 180_000)

  it('AC-013 the other node answers but refuses the Unpair: the row is asked again and says that it has paired with this node', async () => {
    if (!recordOf(a, b)) await pairByRequest(a, b)
    const list = await openPage()
    const folder = path.join(b.dataDir, 'remote-collaboration')
    const { mode } = fs.statSync(folder)
    fs.chmodSync(folder, 0o500)
    try {
      const dialog = useNodeChangeDialogStore()
      await dialog.unpair(b.nodeId)

      expect(recordOf(a, b)).toBeUndefined()
      expect(recordOf(b, a)).toBeDefined()
      expect(dialog.changeOf(b.nodeId)).toBeNull()
      await vi.waitFor(() => expect(list.views[b.nodeId]).toMatchObject({ checking: false, line: { kind: 'notRegisteredHereInfo' } }), { timeout: 30_000, interval: 300 })
    } finally {
      fs.chmodSync(folder, mode)
      list.close()
    }
  }, 180_000)
})
