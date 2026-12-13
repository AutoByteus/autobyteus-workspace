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

const bound = vi.hoisted(() => ({ baseUrl: '' }))
// This window is bound to node A: its stores talk to A as the window's own Apollo client would.
vi.mock('~/utils/apolloClient', async () => {
  const { directNodeApolloClient } = await import('~/services/nodeCollaboration/directNodeApolloClient')
  return { getApolloClient: () => directNodeApolloClient(bound.baseUrl) }
})
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ renameNode: vi.fn(), removeRemoteNode: vi.fn() }) }))

import { useNodeCollaborationConnector } from '~/services/nodeCollaboration/windowNodeCollaborationConnector'

const gated = process.env.RUN_PRIVATE_NETWORK_E2E === '1' && process.platform !== 'win32'

describe.skipIf(!gated)('one-click Pair over the private network (window connector → two real servers; PC-F2)', () => {
  let network!: PrivateTestNetwork

  beforeAll(async () => {
    network = await startPrivateTestNetwork({ rootPrefix: 'pn1c-' })
    bound.baseUrl = network.a.baseUrl
    setActivePinia(createPinia())
  }, 300_000)

  afterAll(async () => { await network?.close() }, 120_000)

  it('PC-F2 the row\'s Pair: a grant for A\'s machine, A asks B through its relay; both records keep the other\'s machine and private address; signed requests through each relay', async () => {
    const { a, b, relayA, relayB } = network
    relayA.closeTunnels(); relayB.closeTunnels()
    const askedBefore = { a: relayA.asked.length, b: relayB.asked.length }
    const connector = useNodeCollaborationConnector()
    const plan = await connector.plan('connect',
      { rowKey: b.nodeId, name: 'beta', nodeId: b.nodeId, entryIds: [], windowAddress: b.baseUrl },
      { name: 'alpha', nodeId: a.nodeId, windowAddress: a.baseUrl })
    await connector.run(plan)
    expect(plan.phase, JSON.stringify(plan.steps)).toBe('done')

    // A asked B at B's machine through A's relay, and B reached A back through its own (the pair came with A's machine).
    expect(relayA.asked.slice(askedBefore.a)).toContain(`${IP.b}:8000`)
    expect(relayB.asked.slice(askedBefore.b)).toContain(`${IP.a}:8000`)
    expect(await peerOf(a, b)).toMatchObject({ nodeId: b.nodeId, address: PRIVATE.b, machine: 'machine-b', account: ACCOUNT, relation: 'own', paired: true })
    expect(await peerOf(b, a)).toMatchObject({ nodeId: a.nodeId, address: PRIVATE.a, machine: 'machine-a', account: ACCOUNT, relation: 'own', paired: true })

    // Signed requests both ways, each through its node's relay.
    relayA.closeTunnels(); relayB.closeTunnels()
    const before = { a: relayA.asked.length, b: relayB.asked.length }
    const available = async (from: typeof a, to: typeof b) =>
      (await from.gql('query($n:String!){ peerNodeAvailability(nodeId:$n){ available refusalCode unreachableReason } }', { n: to.nodeId })).peerNodeAvailability
    expect(await available(a, b)).toEqual({ available: true, refusalCode: null, unreachableReason: null })
    expect(await available(b, a)).toEqual({ available: true, refusalCode: null, unreachableReason: null })
    expect(relayA.asked.length).toBeGreaterThan(before.a)
    expect(relayB.asked.length).toBeGreaterThan(before.b)
    expect(relayA.refusedCredentials() + relayB.refusedCredentials()).toBe(0)
  }, 120_000)
})
