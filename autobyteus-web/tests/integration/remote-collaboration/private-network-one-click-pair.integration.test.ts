// @vitest-environment node
/**
 * One-click Pair of two own nodes over the private network, as the app does it (autobyteus-661 PC-F2; contract §3 case
 * 1, DS-3): this window's real node collaboration connector, with its real stores and the other node's real settings
 * API, against two real built servers joined to the server's private test network (two stand-in network programs and
 * their relays: `autobyteus-server-ts/tests/e2e/helpers/private-network-test-network.ts`). Node A is this window's
 * node; B is the controlled node the row pairs with, reached at its own address as the window reaches it.
 *
 * It checks what PoC phase C found missing: the grant names A's machine, A asks B through A's relay, and both peer
 * records keep the other's machine and private address (never `machine: null`), so signed requests go through the relays.
 * The server's own suite (PN-04) passes `forMachine` and `machine` by hand and so could not see the app leave them out.
 *
 * autobyteus-944 AC-010: a row whose address is on this node's own local network is paired over it, though both are on
 * one private network. The nodes listen on `0.0.0.0`, and B's row is at this computer's own local network address. Two
 * nodes on one computer are never on each other's network, so node A's real answer for that address is `none` (the pair
 * goes over the private network, as for any address on the same computer), and for the local network case the answer
 * "accepted" is supplied; everything else is real. Those two cases are skipped on a computer without a local network.
 *
 * Gated: `RUN_PRIVATE_NETWORK_E2E=1`, after `pnpm -C autobyteus-server-ts build`; macOS or Linux. Run:
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_PRIVATE_NETWORK_E2E=1 \
 *     pnpm -C autobyteus-web exec vitest run tests/integration/remote-collaboration/private-network-one-click-pair.integration.test.ts
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import {
  ACCOUNT,
  IP,
  PRIVATE,
  peerOf,
  startPrivateTestNetwork,
  type PrivateTestNetwork,
} from '../../../../autobyteus-server-ts/tests/e2e/helpers/private-network-test-network'
import { testLaunchCredential } from '../../../../autobyteus-server-ts/tests/setup/test-launch-credential'

const bound = vi.hoisted(() => ({ baseUrl: '' }))
// This window is bound to node A: its stores talk to A as the window's own Apollo client would.
vi.mock('~/utils/apolloClient', async () => {
  const { directNodeApolloClient } = await import('~/services/nodeCollaboration/directNodeApolloClient')
  return { getApolloClient: () => directNodeApolloClient(bound.baseUrl) }
})
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ renameNode: vi.fn(), removeRemoteNode: vi.fn() }) }))

import { useNodeCollaborationConnector } from '~/services/nodeCollaboration/windowNodeCollaborationConnector'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

const gated = process.env.RUN_PRIVATE_NETWORK_E2E === '1' && process.platform !== 'win32'

describe.skipIf(!gated)('one-click Pair over the private network (window connector → two real servers; PC-F2)', () => {
  let network!: PrivateTestNetwork
  /** This computer's local network address, as node A reports it; none on a computer without a local network. */
  let local: string | undefined
  const originalFetch = globalThis.fetch

  beforeAll(async () => {
    network = await startPrivateTestNetwork({ rootPrefix: 'pn1c-', host: '0.0.0.0' })
    bound.baseUrl = network.a.baseUrl
    setActivePinia(createPinia())
    useWindowNodeContextStore().initializeFromWindowContext({ windowId: 1, entryId: 'embedded', nodeSharesThisComputer: true }, network.a.baseUrl)
    local = (await (await fetch(`${network.a.baseUrl}/rest/remote-access/network`)).json()).network.localNetwork?.addresses?.[0]
    // As the desktop's main process does for a node it controls: the owner credential on requests to B at that address.
    const attached = globalThis.fetch
    globalThis.fetch = (input, init) => {
      if (!local || !String(input).startsWith(`http://${local}:${network.b.port}/`)) return attached(input, init)
      const headers = new Headers(init?.headers)
      headers.set('authorization', `Bearer ${testLaunchCredential()}`)
      return attached(input, { ...init, headers })
    }
  }, 300_000)

  afterAll(async () => {
    globalThis.fetch = originalFetch
    await network?.close()
  }, 120_000)

  /** The row's Pair (or Pair again / Try again: `finish`), with B's row at `windowAddress`. */
  const pairRow = async (kind: 'connect' | 'finish', windowAddress: string) => {
    const { a, b } = network
    const connector = useNodeCollaborationConnector()
    const plan = await connector.plan(kind, { rowKey: b.nodeId, name: 'beta', nodeId: b.nodeId, entryIds: [], windowAddress },
      { name: 'alpha', nodeId: a.nodeId, windowAddress: a.baseUrl })
    await connector.run(plan)
    return plan
  }
  const available = async (from: PrivateTestNetwork['a'], to: PrivateTestNetwork['a']) =>
    (await from.gql('query($n:String!){ peerNodeAvailability(nodeId:$n){ available refusalCode unreachableReason } }', { n: to.nodeId })).peerNodeAvailability
  const unpair = async () => {
    const { a, b } = network
    await a.gql('mutation($n:String!){ unpairPeerNode(nodeId:$n) }', { n: b.nodeId })
    await vi.waitFor(async () => expect([await peerOf(a, b), await peerOf(b, a)]).toEqual([null, null]), { timeout: 30_000, interval: 300 })
  }

  it('PC-F2 the row\'s Pair: a grant for A\'s machine, A asks B through its relay; both records keep the other\'s machine and private address; signed requests through each relay', async () => {
    const { a, b, relayA, relayB } = network
    relayA.closeTunnels(); relayB.closeTunnels()
    const askedBefore = { a: relayA.asked.length, b: relayB.asked.length }
    const plan = await pairRow('connect', b.baseUrl)
    expect(plan.phase, JSON.stringify(plan.steps)).toBe('done')

    // A asked B at B's machine through A's relay, and B reached A back through its own (the pair came with A's machine).
    expect(relayA.asked.slice(askedBefore.a)).toContain(`${IP.b}:8000`)
    expect(relayB.asked.slice(askedBefore.b)).toContain(`${IP.a}:8000`)
    expect(await peerOf(a, b)).toMatchObject({ nodeId: b.nodeId, address: PRIVATE.b, machine: 'machine-b', account: ACCOUNT, relation: 'own', paired: true })
    expect(await peerOf(b, a)).toMatchObject({ nodeId: a.nodeId, address: PRIVATE.a, machine: 'machine-a', account: ACCOUNT, relation: 'own', paired: true })

    // Signed requests both ways, each through its node's relay.
    relayA.closeTunnels(); relayB.closeTunnels()
    const before = { a: relayA.asked.length, b: relayB.asked.length }
    expect(await available(a, b)).toEqual({ available: true, refusalCode: null, unreachableReason: null })
    expect(await available(b, a)).toEqual({ available: true, refusalCode: null, unreachableReason: null })
    expect(relayA.asked.length).toBeGreaterThan(before.a)
    expect(relayB.asked.length).toBeGreaterThan(before.b)
    expect(relayA.refusedCredentials() + relayB.refusedCredentials()).toBe(0)
  }, 120_000)

  it('autobyteus-944 AC-010 the row at this computer\'s own local network address: node A answers `none`, so it pairs over the private network as before', async (context) => {
    if (!local) context.skip('this computer has no local network address')
    const { a, b, relayA, relayB } = network
    await unpair()
    const address = `http://${local}:${b.port}`
    await expect(usePrivateNetworkNodesStore().localNetworkOf(address)).resolves.toBe('none')
    relayA.closeTunnels(); relayB.closeTunnels()
    const askedBefore = relayA.asked.length
    const plan = await pairRow('connect', address)
    expect(plan.phase, JSON.stringify(plan.steps)).toBe('done')
    expect(relayA.asked.slice(askedBefore)).toContain(`${IP.b}:8000`)
    expect(await peerOf(a, b)).toMatchObject({ address: PRIVATE.b, machine: 'machine-b', paired: true })
    expect(await peerOf(b, a)).toMatchObject({ address: PRIVATE.a, machine: 'machine-a', paired: true })
  }, 120_000)

  it('autobyteus-944 AC-010 the row at an address on this node\'s local network: both records hold local addresses and no machine, and no relay is asked', async (context) => {
    if (!local) context.skip('this computer has no local network address')
    const { a, b, relayA, relayB } = network
    await unpair()
    const address = `http://${local}:${b.port}`
    // The one supplied fact: node A cannot be on the local network of a node on its own computer.
    const answer = vi.spyOn(usePrivateNetworkNodesStore(), 'localNetworkOf').mockResolvedValue('accepted')
    relayA.closeTunnels(); relayB.closeTunnels()
    const asked = { a: relayA.asked.length, b: relayB.asked.length }
    const plan = await pairRow('finish', address)
    expect(plan.phase, JSON.stringify(plan.steps)).toBe('done')
    expect(plan.allowLocalNetworkFirst).toBeUndefined()
    expect(answer).toHaveBeenCalledWith(address)
    expect(await peerOf(a, b)).toMatchObject({ address, machine: null, account: null, relation: 'own', paired: true })
    expect(await peerOf(b, a)).toMatchObject({ address: `http://${local}:${a.port}`, machine: null, account: null, relation: 'own', paired: true })
    expect(await available(a, b)).toEqual({ available: true, refusalCode: null, unreachableReason: null })
    expect(await available(b, a)).toEqual({ available: true, refusalCode: null, unreachableReason: null })
    expect({ a: relayA.asked.slice(asked.a), b: relayB.asked.slice(asked.b) }).toEqual({ a: [], b: [] })
    answer.mockRestore()
  }, 120_000)
})
