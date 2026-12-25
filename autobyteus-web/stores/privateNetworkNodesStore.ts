import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { DocumentNode } from 'graphql'
import { getApolloClient } from '~/utils/apolloClient'
import apiService from '~/services/api'
import { GetFoundOnLocalNetwork, GetFoundOnPrivateNetwork, GetNodeVisibility, GetPairRequests, GetPrivateNetworkMachines, GetPrivateNetworkOverview } from '~/graphql/queries/privateNetworkNodesQueries'
import { privateNetworkMachinesOf, type PrivateNetworkMachines } from '~/utils/privateNetworkMachines'
import { isInIpv4Range } from '~/utils/privateNetwork/ipv4'
import { AcceptPairRequest, CancelPairRequest, RejectPairRequest, SetNodeVisibility } from '~/graphql/mutations/privateNetworkNodesMutations'
import { useRemoteCollaborationStore, type PeerNode } from '~/stores/remoteCollaborationStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { NodeSettingsError, throwSettingsErrors } from '~/utils/nodeSettingsError'
import type { LocalNetworkAnswer, NodeNetwork } from '~/types/remoteAccess'
import type { NetworkMachineState } from '~/utils/privateNetworkReachability'

/**
 * The private network and the local network on Manage Nodes (autobyteus-661 contract §1–§4b; Product spec
 * private-network-661 UXJ-103…UXJ-107): the network's state for This node, the two visibility switches, both Found
 * lists, the pair requests both ways, and this node's acceptance of its local network. Every change goes to the bound
 * node, which decides; a waiting request is followed through its outstanding list and the peers until it is paired or
 * declined. Pairing a node this app controls goes through the node change dialog (one click), not through here.
 */

export type PrivateNetworkState = 'notSetUp' | 'notJoined' | 'waitingApproval' | 'joined' | 'expired' | 'signedOut' | 'unreachable'
export interface NetworkMachine { name: string; ip: string; id: string; account: string | null; sharedBy: string | null; online: boolean }
export interface PrivateNetworkOverview {
  state: PrivateNetworkState
  message: string
  machine: { name: string; ip: string; id: string; account: string | null } | null
  machines: NetworkMachine[]
  /** autobyteus-661 REQ-017: nodes online on the network that did not answer AutoByteus when last asked (a guess). */
  possiblyBlocked?: { nodeId: string; name: string }[]
  /** autobyteus-945: the network's address range, when the provider says it. */
  range?: string | null
  /** autobyteus-945: the server of a network the owner runs; `null` for any other. */
  server?: { name: string; here: boolean; port: number; devices: string[] } | null
}
export interface FoundOnPrivateNetwork {
  nodeId: string
  name: string
  address: string
  mine: boolean
  /** The network provider it was found over. */
  provider: string
  machine: { id: string; name: string; account: string | null; sharedBy: string | null }
}
export interface FoundOnLocalNetwork { nodeId: string; name: string; address: string }
export interface PendingPairRequest { id: string; nodeId: string; name: string; address: string; machine: string | null; account: string | null; receivedAt: string }
export interface OutstandingPairRequest { requestId: string; address: string; state: 'waiting' | 'declined'; createdAt: string }
/** What one Pair of this page is doing, under its row's key: `foundPairKey` (a found row), the node ID, or the address typed. */
export type PairPhase = 'reaching' | 'waiting' | 'declined'
export type PairByAddressError = 'format' | 'noNode' | 'refused'
/** How long the page waits between looks while a pair request waits for the other owner. */
export const WAITING_POLL_MS = 3_000
/** autobyteus-944: how often one look at the local network asks (about 1 s each): answers get lost on Wi-Fi. */
export const LOCAL_LOOKS = 5
/** A found row's key: a node found on both networks has a row in each list, and a Pair shows only in the row that asked. */
export const foundPairKey = (network: 'private' | 'local', nodeId: string): string => `${network}:${nodeId}`

const DEFAULT_PORT = 29695
const EMBEDDED_STATES: readonly PrivateNetworkState[] = ['notSetUp', 'notJoined', 'waitingApproval', 'joined', 'expired', 'signedOut', 'unreachable']

/**
 * Whether only a machine on a private network reaches `address`: in the range the network names (autobyteus-945), else
 * one of Tailscale's addresses (100.64.0.0/10, fd7a:115c:a1e0::/48).
 */
export const isPrivateNetworkAddress = (address: string, range: string | null | undefined): boolean => {
  const host = address.trim().replace(/^https?:\/\//i, '').replace(/^\[/, '').split(/[\]/]/)[0]!.replace(/:\d+$/, '')
  if (range) return isInIpv4Range(host, range)
  const m = host.match(/^100\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/)
  return Boolean(m && Number(m[1]) >= 64 && Number(m[1]) <= 127) || /^fd7a:115c:a1e0:/i.test(host)
}

/** `host[:port]` from what the owner typed (optional `http(s)://`; port 29695 when none), or `null`. */
export const addressFormOf = (text: string): string | null => {
  const value = text.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '')
  const m = value.match(/^([a-z0-9.-]+|\[[0-9a-f:]+\])(?::(\d{1,5}))?$/i)
  return m ? `${m[1]!.toLowerCase()}:${m[2] ?? DEFAULT_PORT}` : null
}

/** The port of the window's bound node: from its URL, else the scheme's default (http 80, https 443), else 29695. */
export const boundNodePort = (nodeBaseUrl: string | null | undefined): number => {
  try {
    const url = new URL(String(nodeBaseUrl ?? ''))
    return url.port ? Number(url.port) : url.protocol === 'https:' ? 443 : 80
  } catch {
    return DEFAULT_PORT
  }
}

const isLoopback = (address: string): boolean => /^(localhost|127\.|\[?::1)/i.test(address.replace(/^https?:\/\//i, ''))

export const usePrivateNetworkNodesStore = defineStore('privateNetworkNodes', () => {
  const overview = ref<PrivateNetworkOverview | null>(null)
  /** The overview was read at least once, so what it says about the owner's account can be relied on (autobyteus-950). */
  const networkRead = ref(false)
  const visibility = ref({ privateNetwork: false, localNetwork: false })
  const foundOnPrivate = ref<FoundOnPrivateNetwork[]>([])
  const foundOnLocal = ref<FoundOnLocalNetwork[]>([])
  const pending = ref<PendingPairRequest[]>([])
  const outstanding = ref<OutstandingPairRequest[]>([])
  const localNetwork = ref<NodeNetwork['localNetwork']>(null)
  const wslNat = ref(false)
  /** This computer's own (embedded) node is on the private network: the desktop reaches private addresses through it. */
  const thisComputerReady = ref(false)
  /**
   * The machines of the network this desktop's own requests take (AR-004: the desktop's PAC lists the embedded node's
   * machines, everything else goes DIRECT): the embedded node's machine list while it is joined, else none. A window's
   * probe is classified only against this list (CR-T5-004), never against another bound node's network.
   */
  const thisComputerMachines = ref<NetworkMachineState[]>([])
  const phases = ref<Record<string, PairPhase>>({})
  const requestOf = ref<Record<string, { requestId: string; address: string; nodeId: string | null }>>({})
  let poll: ReturnType<typeof setInterval> | null = null
  const localLooking = ref(false)
  /** The look at the local network now running; an older one stops when it no longer is this. */
  let localLook = 0

  const state = computed<PrivateNetworkState>(() => overview.value?.state ?? 'notSetUp')
  const joined = computed(() => state.value === 'joined')
  /** Ready for discovery and pairing over the private network: joined and held by no Tailscale condition. */
  const ready = joined
  const thisMachine = computed(() => overview.value?.machine ?? null)
  const ownerAccount = computed(() => thisMachine.value?.account ?? null)
  const possiblyBlocked = computed(() => (joined.value ? overview.value?.possiblyBlocked ?? [] : []))
  const machineOf = (id: string | null) => (id ? overview.value?.machines.find((machine) => machine.id === id) ?? null : null)
  /** "you" for the owner's own account; the account otherwise; '' when not known. */
  const accountLabel = (account: string | null) => (!account ? '' : account === ownerAccount.value ? 'you' : account)
  /**
   * The account to name in a "{{account}}'s node" text (CR-T6-006): someone else's account only. The owner's own account
   * or none gives null, and the text's no-account variant is used, so no text ever reads "you's".
   */
  const othersAccount = (account: string | null | undefined): string | null => (!account || account === ownerAccount.value ? null : account)
  /** An address of a private network this computer may meet: Tailscale's, or one of this node's network. */
  const onPrivateNetwork = (address: string): boolean => isPrivateNetworkAddress(address, null) || isPrivateNetworkAddress(address, overview.value?.range)
  /** An access code whose address only a machine on the private network reaches, while this computer's node is not on it. */
  const needsJoinFor = (address: string | null | undefined) => Boolean(address && onPrivateNetwork(address) && !thisComputerReady.value)
  const localAllowed = computed(() => localNetwork.value?.allowed === true)
  /**
   * This node's address on its local network: what colleagues see. The port is the bound node's (the window's node URL:
   * its port, else its scheme's default), the port other computers reach it on; never the app page's own port.
   */
  const localAddress = computed(() => {
    const address = localNetwork.value?.addresses[0]
    return address ? `${address}:${boundNodePort(useWindowNodeContextStore().nodeBaseUrl)}` : null
  })
  /** Whether `address` is on a local network this node is on, and whether this node accepts connections from there. */
  async function localNetworkOf(address: string): Promise<LocalNetworkAnswer> {
    return (await apiService.get<{ localNetwork: LocalNetworkAnswer }>('/node-access/local-network', { params: { address } })).data.localNetwork
  }
  /**
   * Whether Pair with another node at `address` asks to allow this node's local network first: the other node connects
   * back over it, and this node refuses that now. Never for a private-network or loopback address. In WSL without a
   * local network the prompt says what to set up.
   */
  async function needsLocalAllow(address: string): Promise<boolean> {
    if (onPrivateNetwork(address) || isLoopback(address)) return false
    if (wslNat.value && !localNetwork.value) return true
    return await localNetworkOf(address) === 'notAccepted'
  }
  /** This node's own pair requests by address (Paired nodes, D-5): waiting for the other owner, or declined. */
  const outgoing = computed(() => Object.entries(requestOf.value)
    .filter(([key, request]) => !request.nodeId && phases.value[key] && phases.value[key] !== 'reaching')
    .map(([key, request]) => ({ key, address: request.address.replace(/^https?:\/\//i, ''), phase: phases.value[key] as 'waiting' | 'declined' })))

  async function query<T>(document: DocumentNode): Promise<T | undefined> {
    const { data, errors } = await getApolloClient().query<T>({ query: document, fetchPolicy: 'network-only', errorPolicy: 'all', context: { queryDeduplication: false } })
    throwSettingsErrors(errors)
    return data ?? undefined
  }
  async function mutate<T>(document: DocumentNode, variables: Record<string, unknown>): Promise<T> {
    const { data, errors } = await getApolloClient().mutate<T>({ mutation: document, variables, errorPolicy: 'all' })
    throwSettingsErrors(errors)
    if (!data) throw new Error('The change was not confirmed.')
    return data
  }

  /** PC-F2: this node's machine and its network's machines, read from this node's server now (never from `overview`). */
  async function readMachines(): Promise<PrivateNetworkMachines | null> {
    return privateNetworkMachinesOf(await query(GetPrivateNetworkMachines))
  }

  /** The private network now; a failed read keeps the last answer. */
  const loadOverview = (): Promise<void> => query<{ privateNetwork: PrivateNetworkOverview }>(GetPrivateNetworkOverview)
    .then((data) => { if (data) { overview.value = data.privateNetwork; networkRead.value = true } }).catch(() => undefined)

  /** Reads everything again; a part that cannot be read keeps its last value. */
  async function load(input: Readonly<{ embeddedBaseUrl?: string | null; isEmbeddedWindow?: boolean }> = {}): Promise<void> {
    await Promise.all([
      loadOverview(),
      query<{ nodeVisibility: { privateNetwork: boolean; localNetwork: boolean } }>(GetNodeVisibility).then((data) => { if (data) visibility.value = { ...data.nodeVisibility } }).catch(() => undefined),
      loadFound(),
      loadRequests(),
      apiService.get<{ network: NodeNetwork }>('/remote-access/network').then((response) => {
        localNetwork.value = response.data.network.localNetwork
        wslNat.value = response.data.network.wslNetworking === 'nat'
      }).catch(() => undefined),
    ])
    const embedded = input.isEmbeddedWindow !== false
      ? { state: state.value, machines: overview.value?.machines ?? [] }
      : await embeddedNetwork(input.embeddedBaseUrl ?? null).catch(() => null)
    thisComputerReady.value = embedded?.state === 'joined'
    thisComputerMachines.value = thisComputerReady.value ? embedded!.machines.map(({ ip, online }) => ({ ip, online })) : []
  }

  /** This computer's node's private network (its state and machines), from another node's window (the desktop adds its credential). */
  async function embeddedNetwork(baseUrl: string | null): Promise<{ state: PrivateNetworkState; machines: NetworkMachineState[] } | null> {
    if (!baseUrl) return null
    const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/graphql`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: '{ privateNetwork { state machines { ip online } } }' }),
    })
    const network = (await response.json() as { data?: { privateNetwork?: { state?: string; machines?: unknown } } }).data?.privateNetwork
    if (!EMBEDDED_STATES.includes(network?.state as PrivateNetworkState)) return null
    const machines = (Array.isArray(network!.machines) ? network!.machines : []) as Array<{ ip?: unknown; online?: unknown }>
    return {
      state: network!.state as PrivateNetworkState,
      machines: machines.filter((m) => typeof m.ip === 'string').map((m) => ({ ip: m.ip as string, online: m.online === true })),
    }
  }

  /** The private network's list. */
  async function loadFound(): Promise<void> {
    type Found = Omit<FoundOnPrivateNetwork, 'machine'> & { machine: FoundOnPrivateNetwork['machine'] | null }
    const data = await query<{ foundOnPrivateNetwork: { nodes: Found[] } }>(GetFoundOnPrivateNetwork).catch(() => undefined)
    if (!data) return
    // autobyteus-736: a node found over a routed provider (Your VPN) has no machine: the VPN's own Found card lists it.
    foundOnPrivate.value = data.foundOnPrivateNetwork.nodes.filter((node): node is FoundOnPrivateNetwork => node.machine !== null)
  }

  /** One question on the local network (about 1 s); `undefined` when this node could not be asked. */
  const askLocalNetwork = async (): Promise<FoundOnLocalNetwork[] | undefined> =>
    (await query<{ foundOnLocalNetwork: FoundOnLocalNetwork[] }>(GetFoundOnLocalNetwork).catch(() => undefined))?.foundOnLocalNetwork

  /**
   * The local network's list (autobyteus-944): asks `LOCAL_LOOKS` times, one after the other, and shows each answer. A
   * newer look, or `stopLookingOnLocalNetwork`, ends this one.
   */
  async function lookOnLocalNetwork(): Promise<void> {
    const look = ++localLook
    localLooking.value = true
    for (let asked = 0; asked < LOCAL_LOOKS; asked += 1) {
      const nodes = await askLocalNetwork()
      if (look !== localLook) return
      if (nodes) foundOnLocal.value = nodes
    }
    localLooking.value = false
  }
  function stopLookingOnLocalNetwork(): void {
    localLook += 1
    localLooking.value = false
  }

  async function loadRequests(): Promise<void> {
    const data = await query<{ pendingPairRequests: PendingPairRequest[]; outstandingPairRequests: OutstandingPairRequest[] }>(GetPairRequests).catch(() => undefined)
    if (!data) return
    pending.value = data.pendingPairRequests
    outstanding.value = data.outstandingPairRequests
  }

  /**
   * One look at the waiting requests: declined stays declined; a request no longer outstanding whose node is now a
   * peer has paired (`onPaired` with its node ID).
   */
  async function followWaiting(onPaired?: (nodeId: string) => void): Promise<void> {
    const collaboration = useRemoteCollaborationStore()
    await Promise.all([loadRequests(), collaboration.load().catch(() => undefined)])
    for (const [key, request] of Object.entries(requestOf.value)) {
      const open = outstanding.value.find((entry) => entry.requestId === request.requestId)
      if (open?.state === 'declined') { phases.value = { ...phases.value, [key]: 'declined' }; continue }
      if (open) continue
      const peer = collaboration.peers.find((candidate: PeerNode) => (request.nodeId ? candidate.nodeId === request.nodeId : candidate.address === request.address) && candidate.paired)
      if (!peer) continue
      forget(key)
      onPaired?.(peer.nodeId)
    }
    if (!Object.values(phases.value).includes('waiting')) stopFollowing()
    void loadFound()
    void askLocalNetwork().then((nodes) => { if (nodes) foundOnLocal.value = nodes })
  }

  function startFollowing(onPaired?: (nodeId: string) => void): void {
    if (poll) return
    poll = setInterval(() => void followWaiting(onPaired), WAITING_POLL_MS)
  }
  function stopFollowing(): void {
    if (poll) clearInterval(poll)
    poll = null
  }
  function forget(key: string): void {
    const { [key]: _phase, ...phasesLeft } = phases.value
    const { [key]: _request, ...requestsLeft } = requestOf.value
    phases.value = phasesLeft
    requestOf.value = requestsLeft
  }

  /**
   * Asks a node to pair (contract §3 case 2): it waits for that node's owner. `machine`: a node found on the private
   * network (paired over it). `key` names this Pair on the page. The node asked keeps one request per asking node, so a
   * Pair from another row of the same node withdraws the earlier one first.
   */
  async function requestPair(input: Readonly<{ key: string; address: string; nodeId?: string | null; machine?: string | null; name?: string | null }>,
    onPaired?: (nodeId: string) => void): Promise<'waiting' | 'paired'> {
    phases.value = { ...phases.value, [input.key]: 'reaching' }
    try {
      if (input.nodeId) {
        const others = Object.entries(requestOf.value).filter(([key, request]) => key !== input.key && request.nodeId === input.nodeId)
        for (const [key] of others) await cancel(key)
      }
      const outcome = await useRemoteCollaborationStore().pair({ address: input.address, nodeId: input.nodeId ?? null, machine: input.machine ?? null, name: input.name ?? null })
      if (outcome.state === 'paired') {
        forget(input.key)
        onPaired?.(outcome.peer.nodeId)
        return 'paired'
      }
      phases.value = { ...phases.value, [input.key]: 'waiting' }
      requestOf.value = { ...requestOf.value, [input.key]: { requestId: outcome.requestId, address: input.address, nodeId: input.nodeId ?? null } }
      startFollowing(onPaired)
      return 'waiting'
    } catch (error) {
      forget(input.key)
      throw error
    }
  }

  /** Pair with someone else's node by its address (UXJ-104). The form checks this node, controlled and paired nodes first. */
  async function pairByAddress(text: string, onPaired?: (nodeId: string) => void): Promise<{ ok: true } | { ok: false; error: PairByAddressError; address?: string }> {
    const address = addressFormOf(text)
    if (!address) return { ok: false, error: 'format' }
    try {
      await requestPair({ key: address, address: `http://${address}` }, onPaired)
      return { ok: true }
    } catch (error) {
      const code = error instanceof NodeSettingsError ? error.failure.code : ''
      if (code === 'PEER_PAIRING_REFUSED' || code === 'PEER_HOST_REFUSED') return { ok: false, error: 'refused', address }
      if (code === 'PEER_UNREACHABLE' || code === 'PEER_NOT_AUTOBYTEUS' || code === 'PEER_URL_INVALID') return { ok: false, error: 'noNode', address }
      throw error
    }
  }

  /** Cancel drops the outstanding request: a later Accept is refused, nothing is stored (contract §3). */
  async function cancel(key: string): Promise<void> {
    const request = requestOf.value[key]
    forget(key)
    if (request) await mutate(CancelPairRequest, { requestId: request.requestId }).catch(() => undefined)
    await loadRequests()
  }
  /** Removes a declined row from the page. */
  function dismiss(key: string): void { forget(key) }

  async function accept(id: string, name?: string | null): Promise<PeerNode> {
    const peer = (await mutate<{ acceptPairRequest: PeerNode }>(AcceptPairRequest, { id, name: name ?? null })).acceptPairRequest
    pending.value = pending.value.filter((request) => request.id !== id)
    await useRemoteCollaborationStore().load().catch(() => undefined)
    return peer
  }
  async function reject(id: string): Promise<void> {
    await mutate(RejectPairRequest, { id })
    pending.value = pending.value.filter((request) => request.id !== id)
  }

  /** The two switches; turning the local one on while this network is not accepted asks to allow it first. */
  async function setVisibility(change: Readonly<{ privateNetwork?: boolean; localNetwork?: boolean }>): Promise<'ok' | 'needsAllow'> {
    try {
      visibility.value = { ...(await mutate<{ setNodeVisibility: { privateNetwork: boolean; localNetwork: boolean } }>(SetNodeVisibility, {
        privateNetwork: change.privateNetwork ?? null, localNetwork: change.localNetwork ?? null,
      })).setNodeVisibility }
      return 'ok'
    } catch (error) {
      if (error instanceof NodeSettingsError && error.failure.code === 'LOCAL_NETWORK_NOT_ALLOWED') return 'needsAllow'
      throw error
    }
  }

  /** This node accepts connections from the local network it is on (the existing per-network setting). */
  async function allowLocal(): Promise<void> {
    const network = localNetwork.value
    if (wslNat.value || !network) throw new Error('This node is not on a local network it can allow.')
    await apiService.put(`/remote-access/network/local-networks/${encodeURIComponent(network.networkId)}`, { allowed: true })
    localNetwork.value = { ...network, allowed: true }
  }
  /** "Allow and make visible" (TR-115). */
  async function allowLocalAndShow(): Promise<void> {
    await allowLocal()
    await setVisibility({ localNetwork: true })
  }

  return {
    overview, networkRead, visibility, foundOnPrivate, foundOnLocal, localLooking, pending, outstanding, localNetwork, wslNat, thisComputerReady,
    thisComputerMachines, phases,
    state, joined, ready, thisMachine, ownerAccount, possiblyBlocked, machineOf, accountLabel, othersAccount, needsJoinFor, localAllowed, localAddress,
    localNetworkOf, needsLocalAllow, outgoing, addressFormOf,
    load, loadOverview, loadFound, lookOnLocalNetwork, stopLookingOnLocalNetwork, loadRequests, followWaiting, stopFollowing, requestPair, pairByAddress, cancel,
    dismiss, accept, reject,
    setVisibility, allowLocal, allowLocalAndShow, readMachines,
  }
})
