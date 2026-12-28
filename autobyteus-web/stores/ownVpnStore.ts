import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { DocumentNode } from 'graphql'
import { GetPrivateNetworkVpn, GetVpnFoundNodes } from '~/graphql/queries/privateNetworkNodesQueries'
import { StopUsingVpnNetwork, UseVpnNetwork } from '~/graphql/mutations/privateNetworkNodesMutations'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { getApolloClient } from '~/utils/apolloClient'

/**
 * autobyteus-736: a network provider that uses this computer's own VPN (a routed provider; the first is "Your VPN",
 * `private-network-own-vpn`) as the Nodes page uses it. The VPN app on this computer makes the network; the node only
 * uses it: Use this network (the node accepts the VPN's private ranges at once, no restart), Look on the VPN (every
 * address of its range, a /24 or smaller, asked "who are you?"; only visible nodes answer), and the provider switch,
 * which runs on the node in one step (C-6). Which provider is routed comes from its extension item (`networkKind`).
 */

/** The card's VPN state (the node's C-2a classification): `found` offers one or several VPNs; `changed` a different one. */
export type OwnVpnState = 'noVpn' | 'vpnOff' | 'changed' | 'found' | 'using' | 'container' | 'notRouted'
/** A VPN this computer is on. `range` is `null` when neither its netmask nor its routes say it. */
export interface OwnVpnFacts { address: string; range: string | null; interface: string }
/**
 * `vpn`: the VPN in use. `offers`: the connected VPNs the owner can choose (found, or a different one after the chosen
 * VPN went away). `previous`: the network (else the address) this node used before, while it is not connected.
 */
export interface OwnVpnStatus { state: OwnVpnState; vpn: { address: string; range: string | null } | null; offers: OwnVpnFacts[]; previous: string | null }
export interface FoundOnVpn { nodeId: string; name: string; address: string }
/** What the switch dialog shows, from the node's preview (C-5). */
export interface SwitchPreview {
  from: string | null
  toRouted: boolean
  /** The VPN the routed side uses: to a routed provider, the connected VPNs (one, or several to choose from); back from one, the VPN in use. */
  vpn: { connected: boolean; address: string | null; range: string | null; several: number; offers: { address: string; range: string | null }[] } | null
  pairedOver: { nodeId: string; name: string }[]
  /** autobyteus-945: a network its owner still has to set up: the switch is done at once. */
  needsSetup: boolean
  /** autobyteus-945: the devices for which the present network ends, when this computer is its server. */
  endsFor: string[]
}
/** autobyteus-945: why a switch to a network the owner runs went back; the dialog holds the sentence. */
export interface SwitchCause { code: 'noAnswer' | 'portInUse' | 'notStarted'; server: string | null; port: number | null }
export type SwitchOutcome = { ok: true } | { ok: false; message: string; cause?: SwitchCause | null }

type ServerVpn = {
  state: 'noVpn' | 'vpnOff' | 'offer' | 'vpnChanged' | 'inUse' | 'container' | 'notRouted'
  vpns: OwnVpnFacts[]
  inUse: { address: string; range: string | null } | null
  previous: { range: string | null; address: string | null } | null
}
type ServerPreview = {
  from: string | null; to: string; toKind: 'routed' | 'overlay'
  vpns: OwnVpnFacts[]
  pairedOverFrom: { nodeId: string; name: string }[]
  needsChoice: boolean
  blocked: 'VPN_NOT_CONNECTED' | null
  needsSetup: boolean
  endsFor: string[]
  switching: boolean
  lastSwitch: { to: string; outcome: 'switched' | 'failed'; reason: string | null; cause: SwitchCause | null; at: string } | null
}

const STATE_OF: Record<ServerVpn['state'], OwnVpnState> = {
  noVpn: 'noVpn', vpnOff: 'vpnOff', offer: 'found', vpnChanged: 'changed', inUse: 'using', container: 'container', notRouted: 'notRouted',
}
export const ownVpnStatusOf = (vpn: ServerVpn): OwnVpnStatus => ({
  state: STATE_OF[vpn.state] ?? 'notRouted',
  vpn: vpn.inUse ? { ...vpn.inUse } : null,
  offers: vpn.state === 'offer' || vpn.state === 'vpnChanged' ? vpn.vpns.map((entry) => ({ ...entry })) : [],
  previous: vpn.previous ? vpn.previous.range ?? vpn.previous.address : null,
})

/** How often the dialog reads the switch's progress on the node, and for how long at most (the node waits up to 60 s). */
export const SWITCH_POLL_MS = 1_000
export const SWITCH_POLL_LIMIT_MS = 90_000
const REQUEST_TIMEOUT_MS = 15_000

export const useOwnVpnStore = defineStore('ownVpn', () => {
  const status = ref<OwnVpnStatus | null>(null)
  const found = ref<FoundOnVpn[]>([])
  const lookState = ref<'using' | 'tooLarge' | 'rangeUnknown' | null>(null)
  const looking = ref(false)
  /** The VPN address being chosen with Use this network, while it runs. */
  const using = ref<string | null>(null)
  const error = ref('')
  /** The provider the switch dialog would switch this node to, while it is open. */
  const switchFor = ref<string | null>(null)

  async function query<T>(document: DocumentNode): Promise<T | undefined> {
    const { data, errors } = await getApolloClient().query<T>({ query: document, fetchPolicy: 'network-only', errorPolicy: 'all', context: { queryDeduplication: false } })
    if (errors?.length) throw new Error(errors[0]!.message)
    return data ?? undefined
  }
  async function mutate<T>(document: DocumentNode, variables: Record<string, unknown> = {}): Promise<T> {
    const { data, errors } = await getApolloClient().mutate<T>({ mutation: document, variables, errorPolicy: 'all' })
    if (errors?.length) throw new Error(errors[0]!.message)
    return data as T
  }

  async function refresh(): Promise<void> {
    try {
      const data = await query<{ privateNetwork: { vpn: ServerVpn } }>(GetPrivateNetworkVpn)
      status.value = data ? ownVpnStatusOf(data.privateNetwork.vpn) : null
    } catch {
      status.value = null
    }
  }
  /** Looks through the VPN's range for visible nodes (about 1.6 s for a /24). */
  async function look(): Promise<void> {
    if (status.value?.state !== 'using') { found.value = []; lookState.value = null; return }
    looking.value = true
    try {
      const data = await query<{ foundOnPrivateNetwork: { state: string; nodes: FoundOnVpn[] } }>(GetVpnFoundNodes)
      const answer = data?.foundOnPrivateNetwork
      found.value = answer?.nodes.map((node) => ({ nodeId: node.nodeId, name: node.name, address: node.address })) ?? []
      lookState.value = answer?.state === 'tooLarge' || answer?.state === 'rangeUnknown' ? answer.state : 'using'
    } catch {
      found.value = []
    } finally {
      looking.value = false
    }
  }
  /** "Use this network": the node accepts connections from the chosen VPN at once (no restart); the choice is kept by range. */
  async function useNetwork(address: string): Promise<boolean> {
    using.value = address
    error.value = ''
    try {
      status.value = ownVpnStatusOf((await mutate<{ useVpnNetwork: ServerVpn }>(UseVpnNetwork, { address })).useVpnNetwork)
      void look()
      return true
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : String(cause)
      return false
    } finally {
      using.value = null
    }
  }
  async function stopUsing(): Promise<void> {
    status.value = ownVpnStatusOf((await mutate<{ stopUsingVpnNetwork: ServerVpn }>(StopUsingVpnNetwork)).stopUsingVpnNetwork)
    found.value = []
    lookState.value = null
  }

  const switchUrl = (): string => `${useWindowNodeContextStore().getBoundEndpoints().rest.replace(/\/+$/, '')}/private-network/provider-switch`
  async function readPreview(to: string): Promise<ServerPreview | null> {
    const response = await fetch(`${switchUrl()}?to=${encodeURIComponent(to)}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
    return response.ok ? await response.json() as ServerPreview : null
  }
  /** What switching to `to` changes; `null` when the node cannot say. */
  async function switchPreview(to: string): Promise<SwitchPreview | null> {
    const preview = await readPreview(to).catch(() => null)
    if (!preview) return null
    const toRouted = preview.toKind === 'routed'
    const inUse = status.value?.vpn ?? null
    let vpn: SwitchPreview['vpn'] = null
    if (toRouted) {
      const one = preview.vpns.length === 1 ? preview.vpns[0]! : null
      vpn = { connected: preview.blocked === null && preview.vpns.length > 0, address: one?.address ?? null, range: one?.range ?? null,
        several: preview.vpns.length, offers: preview.needsChoice ? preview.vpns.map(({ address, range }) => ({ address, range })) : [] }
    } else if (inUse) {
      vpn = { connected: true, address: inUse.address, range: inUse.range, several: 0, offers: [] }
    }
    return { from: preview.from, toRouted, vpn, pairedOver: preview.pairedOverFrom.map((peer) => ({ ...peer })),
      needsSetup: preview.needsSetup, endsFor: [...preview.endsFor] }
  }
  /**
   * Switches this node's provider: the node answers once the switch has started and finishes it by itself (it may wait up
   * to 60 s for the new provider and put the old one back). The result is read from the node until it is done; a window
   * that loses the node meanwhile (it reached it over the old network) stops asking.
   */
  async function switchTo(to: string, address: string | null = null): Promise<SwitchOutcome> {
    const startedAt = Date.now()
    // The node's clock may differ from this window's: the result is the one recorded after the last one seen before.
    const before = (await readPreview(to).catch(() => null))?.lastSwitch?.at ?? null
    try {
      const response = await fetch(switchUrl(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to, address }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { message?: string } | null
        return { ok: false, message: body?.message ?? `The node answered HTTP ${response.status}.` }
      }
    } catch (cause) {
      return { ok: false, message: cause instanceof Error ? cause.message : String(cause) }
    }
    while (Date.now() - startedAt < SWITCH_POLL_LIMIT_MS) {
      await new Promise((resolve) => setTimeout(resolve, SWITCH_POLL_MS))
      const preview = await readPreview(to).catch(() => undefined)
      if (preview === undefined) return { ok: true }
      if (!preview || preview.switching) continue
      const last = preview.lastSwitch
      if (last && last.at !== before) return last.outcome === 'switched' ? { ok: true } : { ok: false, message: last.reason ?? '', cause: last.cause }
    }
    return { ok: true }
  }

  return { status, found, lookState, looking, using, error, switchFor, refresh, look, useNetwork, stopUsing, switchPreview, switchTo }
})
