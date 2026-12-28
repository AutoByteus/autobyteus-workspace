import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { NodeEntry } from '~/types/node'
import { useNodeStore } from '~/stores/nodeStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { useRemoteCollaborationStore, type PeerNode } from '~/stores/remoteCollaborationStore'
import { useRemoteCollaborationOffersStore } from '~/stores/remoteCollaborationOffersStore'
import { rowViewOf, type NodeRow, type RowFacts, type RowView } from '~/stores/nodeRowStatus'
import { createNodeCollaborationApi } from '~/services/nodeCollaboration/nodeCollaborationApi'
import { useNodeCollaborationConnector } from '~/services/nodeCollaboration/windowNodeCollaborationConnector'
import type { NodeChangePlan, NodeChangeStep, NodeChangeTarget } from '~/services/nodeCollaboration/nodeChangePlan'
import { normalizeNodeBaseUrl } from '~/utils/nodeEndpoints'
import { hostOf, probeNodeIdentity, type NodeIdentityProbeResult } from '~/utils/nodeIdentityProbe'
import { classifyOnPrivateNetwork } from '~/utils/privateNetworkReachability'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { NODE_CREDENTIAL_INVALID } from '~/utils/nodeCredentialRefusal'
import { asSettingsFailure, type NodeSettingsFailure } from '~/utils/nodeSettingsError'


/** The add button waits at most this long for the node to say who it is (UI/UX spec TR-702). */
export const ADD_PROBE_WAIT_MS = 1_500
const FLASH_MS = 2_500
const NAME_RULE = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,63}$/

export const isValidNodeName = (name: string): boolean => NAME_RULE.test(name.trim())

/** `host:port` with an optional `http://`/`https://`, no path (UI/UX spec § Form And Input Validation). */
export const normalizeTypedAddress = (address: string): string | null => {
  const text = address.trim().replace(/\/+$/, '')
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `http://${text}`
  if (!/^https?:\/\/[^\s/?#]+$/i.test(withScheme)) return null
  try { return normalizeNodeBaseUrl(withScheme) } catch { return null }
}

const sameAddress = (a: string | null | undefined, b: string): boolean => Boolean(a) && hostOf(a!).toLowerCase() === hostOf(b).toLowerCase()

export type AddNodeResult =
  | { ok: true; key: string }
  | { ok: false; error: 'invalid'; address: boolean; name: boolean }
  | { ok: false; error: 'duplicate'; existing: string }

let nextToken = 1

/**
 * Manage Nodes: one list of nodes, each once (one-nodes-tab DS-001, DS-002, DS-004). The rows join the desktop's
 * entries (`nodeStore`) with this node's peers (`remoteCollaborationStore`) by node ID; neither list is changed by
 * joining them. A row's node is asked when the tab opens, when it is added and on Check again (DEC-708); nothing polls. Each ask takes a token per row, and an answer whose token is no longer current
 * is ignored. Asking a node it controls also corrects a pair that says `teammate` (autobyteus-950, through the
 * connector). It keeps each row's unfinished step (a connect or finish run that stopped; TR-704/705/712) and runs the
 * changes that have no confirmation (rename, change address) through the connector; the change dialog uses it. It also
 * keeps what is true only of this visit of the page: a node being taken under control, and a row that just moved.
 */
export const useNodeListStore = defineStore('nodeList', () => {
  const nodeStore = useNodeStore()
  const windowNode = useWindowNodeContextStore()
  const peerStore = useRemoteCollaborationStore()
  const offers = useRemoteCollaborationOffersStore()

  const facts = ref<Record<string, RowFacts>>({})
  const tokens: Record<string, number> = {}
  const thisNodeId = ref<string | null>(null)
  const flashKey = ref<string | null>(null)
  const expanded = ref<Record<string, boolean>>({})
  /** The step a connect or finish run could not do, per row, until a later run finishes it (the "not finished" line). */
  const unfinished = ref<Record<string, NodeChangeStep>>({})
  /**
   * autobyteus-950 (DS-004): the node IDs being taken under control. The desktop needs an entry to exchange an access
   * code, so the entry exists before the node accepted it; the rows leave it out until then.
   */
  const held = ref<string[]>([])
  /** DS-008: the row that just came from Paired nodes and is still to be brought into view; its row clears it. */
  const arrivedKey = ref<string | null>(null)
  /** The rows that came from Paired nodes on this visit: each says once that it is controlled and still paired. */
  const movedFromPaired = ref<Record<string, true>>({})
  let flashTimer: ReturnType<typeof setTimeout> | null = null

  const currentNode = computed<NodeEntry | null>(() => nodeStore.getEntryById(windowNode.entryId))
  const thisName = computed(() => currentNode.value?.name ?? '')
  const hasOpen = computed(() => typeof window !== 'undefined' && Boolean(window.electronAPI?.openNodeWindow))

  const rows = computed<NodeRow[]>(() => {
    const ownId = currentNode.value?.id
    const groups = new Map<string, NodeEntry[]>()
    const entries = [...nodeStore.nodes].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    for (const entry of entries) {
      if (entry.id === ownId || (entry.nodeId && (entry.nodeId === thisNodeId.value || held.value.includes(entry.nodeId)))) continue
      const key = entry.nodeId ?? `d:${entry.id}`
      groups.set(key, [...(groups.get(key) ?? []), entry])
    }
    const peers = new Map<string, PeerNode>(peerStore.peers.map((peer) => [peer.nodeId, peer]))
    const result: NodeRow[] = [...groups.entries()].map(([key, group]) => {
      const first = group[0]!
      const peer = first.nodeId ? peers.get(first.nodeId) ?? null : null
      return {
        key, nodeId: first.nodeId ?? null, entryIds: group.map((entry) => entry.id),
        windowAddress: first.baseUrl, peer, name: peer?.name ?? first.name, isEmbedded: first.nodeType === 'embedded',
      }
    })
    // DEC-706: the peers of this node that are not in the desktop's list.
    for (const peer of peerStore.peers) {
      if (groups.has(peer.nodeId) || peer.nodeId === thisNodeId.value) continue
      result.push({ key: peer.nodeId, nodeId: peer.nodeId, entryIds: [], windowAddress: null, peer, name: peer.name, isEmbedded: false })
    }
    return result
  })

  const rowByKey = (key: string): NodeRow | undefined => rows.value.find((row) => row.key === key)

  const views = computed<Record<string, RowView>>(() => Object.fromEntries(rows.value.map((row) => [row.key, rowViewOf({
    row, thisNodeId: thisNodeId.value, facts: facts.value[row.key],
    offer: row.nodeId ? offers.peers[row.nodeId] : undefined, unfinishedStep: unfinished.value[row.key] ?? null,
  })])))

  const unfinishedStepOf = (key: string): NodeChangeStep | null => unfinished.value[key] ?? null
  const setUnfinishedStep = (key: string, step: NodeChangeStep | null): void => {
    if (step) unfinished.value[key] = step
    else delete unfinished.value[key]
  }

  /** The address at which this window asks the row's node: its desktop entry's, or this node's for a node only this node knows. */
  const probeAddressOf = (row: NodeRow): string | null => row.windowAddress ?? row.peer?.address ?? null
  /** Where this window reaches the row's node now, when it does (the probe answered with the row's node). */
  const reachedAddressOf = (row: NodeRow): string | null => {
    const probe = facts.value[row.key]?.probe
    return probe?.ok && (!row.nodeId || probe.nodeId === row.nodeId) ? probeAddressOf(row) : null
  }

  // ---------------------------------------------------------------- asking a node (DS-001, DS-004)
  const update = (key: string, token: number, change: Partial<RowFacts>): boolean => {
    if (tokens[key] !== token) return false
    facts.value[key] = { ...facts.value[key]!, ...change }
    return true
  }

  /** The window learned the node ID of a desktop entry: it is stored, and the row moves to its node's key. */
  const learn = async (row: NodeRow, result: NodeIdentityProbeResult, token: number): Promise<string> => {
    if (!result.ok || !row.entryIds.length || row.nodeId === result.nodeId) return row.key
    await Promise.all(row.entryIds.map((entryId) => nodeStore.identifyNode(entryId, result.nodeId)))
    if (tokens[row.key] === token) { delete facts.value[row.key]; delete tokens[row.key] }
    return result.nodeId
  }

  const ask = async (row: NodeRow): Promise<void> => {
    const token = nextToken++
    tokens[row.key] = token
    facts.value[row.key] = { probe: null, remote: undefined, availability: undefined, checkedAt: null }
    const offerAsked = row.peer ? offers.ask(row.peer.nodeId) : Promise.resolve()
    const address = probeAddressOf(row)
    const probed: NodeIdentityProbeResult = address ? await probeNodeIdentity(address) : { ok: false, cause: 'unreachable' }
    // autobyteus-661 REQ-017: a node at a private address that does not answer is told apart by its machine's state, on
    // the network the probe took: this computer's node's (the desktop's PAC, AR-004), never the bound node's (CR-T5-004).
    const probe: NodeIdentityProbeResult = probed.ok ? probed
      : { ok: false, cause: classifyOnPrivateNetwork(probed.cause, address, usePrivateNetworkNodesStore().thisComputerMachines) }
    if (!update(row.key, token, { probe, checkedAt: new Date().toISOString() })) return
    const key = await learn(row, probe, token)
    // The entry's node ID was just learned: the row is now the node's row (perhaps joined with its peer); ask that.
    if (key !== row.key) { askAgain(key); return }
    // A desktop entry's own address is authoritative for it (learned above); a peer's address must answer as that peer.
    const reached = probe.ok && (row.entryIds.length > 0 || probe.nodeId === row.nodeId)
    if (!reached || !address) { update(key, token, { remote: null, availability: null }); return }
    const api = createNodeCollaborationApi(address)
    const remote = await api.peers().then((peers) => ({ peers }), (error: unknown) => {
      // autobyteus-661 CR-T6-004: the node refused this desktop's credential: the main process checks it (the row then
      // needs connecting); a window never decides it.
      if (asSettingsFailure(error).code === NODE_CREDENTIAL_INVALID && !row.isEmbedded) void useNodeAccessStore().reportRefused(row.entryIds[0])
      return null
    })
    if (!update(key, token, { remote })) return
    // autobyteus-950: a node read with this app's access, listed here and paired, is the owner's own, whatever made the
    // pair. The records are corrected beside the row, which does not wait for it.
    if (remote && row.entryIds.length && row.peer && thisNodeId.value) {
      void useNodeCollaborationConnector().markOwn({ nodeId: row.peer.nodeId, hereId: thisNodeId.value, windowAddress: address },
        { here: row.peer, there: remote.peers.find((peer) => peer.nodeId === thisNodeId.value) })
    }
    await offerAsked
    const offer = row.nodeId ? offers.peers[row.nodeId] : undefined
    if (!remote || offer?.phase !== 'available' || !thisNodeId.value) { update(key, token, { availability: null }); return }
    const availability = await api.peerNodeAvailability(thisNodeId.value).catch(() => null)
    update(key, token, { availability })
  }

  const askAll = (): void => { rows.value.forEach((row) => { void ask(row) }) }
  const askAgain = (key: string): void => { const row = rowByKey(key); if (row) void ask(row) }

  /**
   * DS-005: both sides of the pair are gone. What the row's node answered before that is no longer true: this node is
   * taken out of its peers, so the row says "Not paired" without asking again. A reading still under way (or none) is
   * asked again instead, which makes its answer void.
   */
  const pairingEnded = (key: string): void => {
    const current = facts.value[key]
    if (!current || current.availability === undefined) { askAgain(key); return }
    facts.value[key] = {
      ...current,
      remote: current.remote && { peers: current.remote.peers.filter((peer) => peer.nodeId !== thisNodeId.value) },
      availability: null,
    }
  }

  // ---------------------------------------------------------------- taking a node under control (DS-004, DS-008)
  const hold = (nodeId: string): void => { held.value = [...held.value, nodeId] }
  const release = (nodeId: string): void => { held.value = held.value.filter((id) => id !== nodeId) }
  /** The user took a paired node under control: its row, now in Controlled nodes, is brought into view and says so. */
  const showMoved = (key: string): void => {
    movedFromPaired.value[key] = true
    arrivedKey.value = key
  }
  /** The row's Unpair starts: what it says about the move is over and does not come back with a later pair. */
  const endMoved = (key: string): void => { delete movedFromPaired.value[key] }
  /** What this visit still had to say about moved rows: not said on another one. */
  const forgetMoves = (): void => {
    arrivedKey.value = null
    movedFromPaired.value = {}
  }

  /** This node's own node ID, from its own address (the window's probe), so its row is "this node". */
  const identifyThisNode = async (): Promise<void> => {
    const own = currentNode.value
    if (!own) return
    const probe = await probeNodeIdentity(own.baseUrl)
    if (!probe.ok) return
    thisNodeId.value = probe.nodeId
    await nodeStore.identifyNode(own.id, probe.nodeId)
  }

  /** The tab opened: every row is asked once (TR-701). */
  const open = async (): Promise<void> => {
    forgetMoves()
    await nodeStore.initializeRegistry()
    // Peers that cannot be read now stay as last read; their rows say what is reachable.
    await Promise.all([peerStore.load().catch(() => undefined), identifyThisNode()])
    offers.clear()
    askAll()
  }

  /** The tab was left: answers on their way are ignored. */
  const close = (): void => {
    for (const key of Object.keys(tokens)) delete tokens[key]
    facts.value = {}
    offers.clear()
    forgetMoves()
  }

  // ---------------------------------------------------------------- add (DS-002)
  const flash = (key: string): void => {
    flashKey.value = key
    if (flashTimer) clearTimeout(flashTimer)
    flashTimer = setTimeout(() => { flashKey.value = null }, FLASH_MS)
  }

  const addNode = async (input: { address: string; name: string }): Promise<AddNodeResult> => {
    const address = normalizeTypedAddress(input.address)
    const nameOk = isValidNodeName(input.name)
    if (!address || !nameOk) return { ok: false, error: 'invalid', address: !address, name: !nameOk }
    // AR-008: the address of every row, whatever its node's state, even when it is down.
    const listed = rows.value.find((row) => sameAddress(probeAddressOf(row), address))
    if (listed) { flash(listed.key); return { ok: false, error: 'duplicate', existing: listed.name } }
    if (sameAddress(currentNode.value?.baseUrl, address)) return { ok: false, error: 'duplicate', existing: thisName.value }
    const probe = await Promise.race([
      probeNodeIdentity(address),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), ADD_PROBE_WAIT_MS)),
    ])
    if (probe?.ok) {
      if (probe.nodeId === thisNodeId.value) return { ok: false, error: 'duplicate', existing: thisName.value }
      const sameNode = rows.value.find((row) => row.nodeId === probe.nodeId)
      if (sameNode) { flash(sameNode.key); return { ok: false, error: 'duplicate', existing: sameNode.name } }
    }
    const added = await nodeStore.addRemoteNode({ name: input.name.trim(), baseUrl: address, nodeId: probe?.ok ? probe.nodeId : undefined })
    const key = added.nodeId ?? `d:${added.id}`
    flash(key)
    askAgain(key)
    return { ok: true, key }
  }

  // ---------------------------------------------------------------- open (TR-714, DEC-706)
  /** Open is for the nodes this app lists, where it can open windows. */
  const canOpen = (key: string): boolean => hasOpen.value && Boolean(rowByKey(key)?.entryIds.length)

  const openNode = async (key: string): Promise<void> => {
    const entryId = rowByKey(key)?.entryIds[0]
    if (entryId) await window.electronAPI?.openNodeWindow?.(entryId)
  }

  // ---------------------------------------------------------------- the changes of a row (DS-003)
  /** The row's node and this node, as a plan needs them; `null` for a row no longer listed. */
  const changeSubjectOf = (key: string): { target: NodeChangeTarget; here: NodeChangePlan['here'] } | null => {
    const row = rowByKey(key)
    if (!row) return null
    return {
      // Where this window reaches the node: its desktop entry's address, or for a node only this node knows, the
      // address this window reached it at.
      target: { rowKey: row.key, name: row.name, nodeId: row.nodeId, entryIds: row.entryIds,
        windowAddress: row.windowAddress ?? reachedAddressOf(row) },
      here: { name: thisName.value, nodeId: thisNodeId.value, windowAddress: currentNode.value?.baseUrl ?? '' },
    }
  }

  /** Rename and change address have no confirmation (UXJ-706, TR-711): the connector runs them, and the row shows the result. */
  const runWithoutConfirmation = async (kind: 'rename' | 'changeAddress', key: string, input: { name?: string; address?: string }):
    Promise<{ ok: true } | { ok: false; failure: NodeSettingsFailure }> => {
    const subject = changeSubjectOf(key)
    if (!subject) return { ok: false, failure: { code: 'PEER_NOT_FOUND', message: key } }
    try {
      const connector = useNodeCollaborationConnector()
      const plan = await connector.plan(kind, subject.target, subject.here, input)
      await connector.run(plan)
      const failed = plan.steps.find((entry) => entry.status === 'failed')
      return failed?.error ? { ok: false, failure: failed.error } : { ok: true }
    } catch (error) {
      return { ok: false, failure: asSettingsFailure(error) }
    }
  }

  const renameNode = async (key: string, next: string): Promise<{ ok: true } | { ok: false; error: 'name' | 'taken'; failure?: NodeSettingsFailure }> => {
    const row = rowByKey(key)
    const name = next.trim()
    if (!row || !isValidNodeName(name)) return { ok: false, error: 'name' }
    const taken = rows.value.some((other) => other.key !== key && other.name.toLowerCase() === name.toLowerCase())
      || thisName.value.toLowerCase() === name.toLowerCase()
    if (taken) return { ok: false, error: 'taken' }
    const result = await runWithoutConfirmation('rename', key, { name })
    if (result.ok) return { ok: true }
    return { ok: false, error: result.failure.code === 'PEER_NAME_TAKEN' ? 'taken' : 'name', failure: result.failure }
  }

  const changeAddress = async (key: string, typed: string): Promise<{ ok: true } | { ok: false; failure: NodeSettingsFailure }> => {
    const address = normalizeTypedAddress(typed)
    if (!address) return { ok: false, failure: { code: 'PEER_URL_INVALID', message: typed } }
    const result = await runWithoutConfirmation('changeAddress', key, { address })
    if (result.ok) askAgain(key)
    return result
  }

  return {
    rows, views, facts, thisNodeId, thisName, currentNode, flashKey, expanded, arrivedKey, movedFromPaired,
    rowByKey, reachedAddressOf, open, close, askAgain, askAll, addNode, canOpen, openNode, renameNode, changeAddress,
    changeSubjectOf, unfinishedStepOf, setUnfinishedStep, flash, pairingEnded, hold, release, showMoved, endMoved,
  }
})
