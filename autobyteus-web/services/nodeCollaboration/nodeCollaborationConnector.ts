import type { PeerNode } from '~/stores/remoteCollaborationStore'
import type { NodeCredentialRevocation } from '~/types/node'
import type { LocalNetworkAnswer } from '~/types/remoteAccess'
import type { NodeCollaborationApi } from '~/services/nodeCollaboration/nodeCollaborationApi'
import {
  STOP_ON_FAILURE,
  type NodeChangePlan,
  type NodeChangePlanKind,
  type NodeChangeStep,
  type NodeChangeStepId,
  type NodeChangeTarget,
} from '~/services/nodeCollaboration/nodeChangePlan'
import { asSettingsFailure, NodeSettingsError } from '~/utils/nodeSettingsError'
import { privateNetworkPairRoute, type PrivateNetworkMachines } from '~/utils/privateNetworkMachines'

/**
 * What the connector reads and writes. This node goes through its own stores (one-nodes-tab AR-005: its peers through
 * `remoteCollaborationStore`), the desktop's list through `nodeStore`, and the other node only through its
 * `nodeCollaborationApi`.
 */
export interface NodeCollaborationConnectorDependencies {
  here: {
    /** This node's peers, read again so a plan uses fresh facts. */
    loadPeers(): Promise<PeerNode[]>
    /**
     * autobyteus-661: this node pairs with that node using its grant (one click: both are this app's), at the first of
     * `address` (where this window reaches it) and `addresses` (its own list) that answers as it; with `machine` (PC-F2)
     * over the private network, at that machine.
     */
    pairWith(input: { address: string; addresses: string[]; grant: string; nodeId: string; name: string; machine?: string | null }): Promise<unknown>
    /** autobyteus-944: whether `address` is on a local network this node is on, and whether this node accepts it. */
    localNetworkOf(address: string): Promise<LocalNetworkAnswer>
    /** PC-F2: this node's machine and its network's machines, from this node's server now; `null` when not joined. */
    privateNetworkMachines(): Promise<PrivateNetworkMachines | null>
    renamePeer(nodeId: string, name: string): Promise<unknown>
    /** autobyteus-950: this node's record of that peer says `own`. */
    markPeerOwn(nodeId: string): Promise<unknown>
    /** Unpair here (the other node is told when this node can reach it). */
    unpairPeer(nodeId: string): Promise<void>
    changePeerAddress(nodeId: string, address: string): Promise<unknown>
  }
  list: {
    rename(entryId: string, name: string): Promise<void>
    /** Removes the entry; in the desktop app the answer is how this app's credential on that node was revoked. */
    remove(entryId: string): Promise<NodeCredentialRevocation | null | void>
    /** Whether removing an entry revokes this app's credential on the node (the desktop app keeps one; a browser not). */
    revokesAccess?(): boolean
  }
  there(windowAddress: string): NodeCollaborationApi
}

export type NodeChangeHere = NodeChangePlan['here']

const NAME_MAX = 64

/**
 * The naming rule (design § Naming Rule): an address's `http://` is dropped (the design's example
 * `http://localhost:8003` → `localhost-8003`), runs of characters a node name may not have become `-`, leading
 * characters that are not a letter or digit are dropped, the name is cut to 64 (`node` when nothing is left), then made
 * unique against `taken` (case-insensitive) with " 2", " 3", …
 */
export const registrationName = (wanted: string, taken: readonly string[]): string => {
  const valid = wanted.trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/[^A-Za-z0-9 _.-]+/g, '-').replace(/^[^A-Za-z0-9]+/, '').slice(0, NAME_MAX).trimEnd() || 'node'
  const used = new Set(taken.map((name) => name.toLowerCase()))
  if (!used.has(valid.toLowerCase())) return valid
  for (let number = 2; ; number += 1) {
    const suffix = ` ${number}`
    const candidate = `${valid.slice(0, NAME_MAX - suffix.length).trimEnd()}${suffix}`
    if (!used.has(candidate.toLowerCase())) return candidate
  }
}

const step = (id: NodeChangeStepId, fields: Partial<NodeChangeStep> = {}): NodeChangeStep => ({ id, status: 'todo', ...fields })

/**
 * A removal step's goal is "the record is absent" (autobyteus-685 E3-1): a node that answers it has no such peer
 * (`PEER_NOT_FOUND`) has it already, for example when this node's unpair told it first. No other refusal is softened.
 */
const absentAlready = async (remove: () => Promise<void>): Promise<void> => {
  try { await remove() } catch (error) {
    if (asSettingsFailure(error).code !== 'PEER_NOT_FOUND') throw error
  }
}

/** A revocation that did not happen, as the failure its step shows (refused with the node's words, or unreachable). */
const revocationFailure = (revocation: NodeCredentialRevocation, address: string | null): NodeSettingsError | null => {
  if (revocation.outcome === 'refused') return new NodeSettingsError({ code: revocation.code, message: revocation.message })
  if (revocation.outcome === 'unreachable') {
    return new NodeSettingsError({ code: 'PEER_UNREACHABLE', message: revocation.message, ...(revocation.reason ? { reason: revocation.reason } : {}),
      ...(address ? { address } : {}) })
  }
  return null
}
const requireId = (nodeId: string | null, what: string): string => {
  if (!nodeId) throw new NodeSettingsError({ code: 'PEER_UNREACHABLE', message: `${what} has not been reached yet.` })
  return nodeId
}

/**
 * Collaboration between this node and another one, as one confirmed plan carried out on both nodes (one-nodes-tab
 * DS-003): `plan` gathers the facts and lists only the needed steps; `run` carries the steps out in order, by the plan
 * kind's run rule (design § Run Rules), and reports each step. Two nodes collaborate exactly when paired (autobyteus-661
 * D-2, D-4): this app controls both, so the other node makes a grant and this node pairs with it at the address this
 * window reaches it at; one step stores both records, each with the other's node key. That address also says which
 * network the pair uses (autobyteus-944): one on this node's own local network is paired over it. Stateless between
 * calls: the plan holds everything.
 */
export const createNodeCollaborationConnector = (deps: NodeCollaborationConnectorDependencies) => {
  const api = (plan: NodeChangePlan): NodeCollaborationApi =>
    deps.there(requireId(plan.target.windowAddress, plan.target.name))

  /**
   * Connect and finish: the pair when it is missing or not complete on either side (Pair again also replaces a pair
   * made before node keys). A pair left on one side only is removed there first.
   */
  const planConnect = async (kind: 'connect' | 'finish', target: NodeChangeTarget, here: NodeChangeHere): Promise<NodeChangePlan> => {
    const nodeId = requireId(target.nodeId, target.name)
    const hereId = requireId(here.nodeId, here.name)
    const windowAddress = requireId(target.windowAddress, target.name)
    const other = deps.there(windowAddress)
    const [herePeers, therePeers] = await Promise.all([deps.here.loadPeers(), other.peers()])
    const herePeer = herePeers.find((peer) => peer.nodeId === nodeId)
    const therePeer = therePeers.find((peer) => peer.nodeId === hereId)
    const steps: NodeChangeStep[] = []
    if (!herePeer?.paired || !therePeer?.paired) {
      if (herePeer?.paired) steps.push(step('removeHere'))
      if (therePeer?.paired) steps.push(step('removeThere'))
      const name = herePeer?.name ?? registrationName(target.name, herePeers.map((peer) => peer.name))
      const nameThere = therePeer?.name ?? registrationName(here.name, therePeers.map((peer) => peer.name))
      steps.push(step('pair', { name, nameThere, ...(herePeer ? {} : { wanted: target.name }) }))
    }
    const allowFirst = steps.some((entry) => entry.id === 'pair') && await deps.here.localNetworkOf(windowAddress) === 'notAccepted'
    return { kind, target, here, steps, phase: 'confirm', ...(allowFirst ? { allowLocalNetworkFirst: true as const } : {}) }
  }

  /** Disconnect and remove: this node's registration there is removed when it is there, or when that cannot be read now. */
  const planRemoval = async (kind: 'disconnect' | 'remove', target: NodeChangeTarget, here: NodeChangeHere): Promise<NodeChangePlan> => {
    const herePeers = target.nodeId ? await deps.here.loadPeers() : []
    const registeredHere = herePeers.some((peer) => peer.nodeId === target.nodeId)
    let registeredThere = false
    if (target.nodeId && target.windowAddress && here.nodeId) {
      registeredThere = await deps.there(target.windowAddress).peers()
        .then((peers) => peers.some((peer) => peer.nodeId === here.nodeId), () => registeredHere)
    } else {
      registeredThere = registeredHere && Boolean(here.nodeId)
    }
    const steps: NodeChangeStep[] = []
    if (registeredHere) steps.push(step('removeHere'))
    if (registeredThere) steps.push(step('removeThere'))
    if (kind === 'remove' && target.entryIds.length) {
      steps.push(step('removeFromList'))
      if (deps.list.revokesAccess?.()) steps.push(step('revokeAccess'))
    }
    return { kind, target, here, steps, phase: 'confirm' }
  }

  const planRename = async (target: NodeChangeTarget, here: NodeChangeHere, name: string): Promise<NodeChangePlan> => {
    const herePeers = target.nodeId ? await deps.here.loadPeers() : []
    const steps: NodeChangeStep[] = []
    if (herePeers.some((peer) => peer.nodeId === target.nodeId)) steps.push(step('renameHere', { name }))
    if (target.entryIds.length) steps.push(step('renameInList', { name }))
    return { kind: 'rename', target, here, steps, phase: 'confirm' }
  }

  /**
   * Change address (TR-711): one step. This node's server checks that the pinned node answers at the typed address
   * alone and saves it, so the owner's choice is what is saved; a wrong node or an unreachable (loopback) address
   * comes back with its details (AC-707: the Docker hint, VIS-026) instead of another address being kept quietly.
   */
  const planChangeAddress = async (target: NodeChangeTarget, here: NodeChangeHere, address: string): Promise<NodeChangePlan> => {
    requireId(target.nodeId, target.name)
    return {
      kind: 'changeAddress', target, here, phase: 'confirm',
      steps: [step('changeAddressHere', { address })],
    }
  }

  /** The revocations the last list removal of a plan answered, for its `revokeAccess` step. */
  const revocations = new WeakMap<NodeChangePlan, NodeCredentialRevocation[]>()

  const perform = async (plan: NodeChangePlan, current: NodeChangeStep): Promise<void> => {
    const nodeId = plan.target.nodeId
    switch (current.id) {
      case 'pair': {
        // autobyteus-944: an address on this node's own local network is paired over that network. Any other one (`none`:
        // another network, this computer, a private-network address) keeps contract §3 case 1 (PC-F2): both nodes joined
        // to the same private network pair over it: the grant names this node's machine, and this node asks at the
        // other's machine through its relay. Each machine from its own server.
        const there = api(plan)
        const address = requireId(plan.target.windowAddress, plan.target.name)
        let route: ReturnType<typeof privateNetworkPairRoute> = null
        if (await deps.here.localNetworkOf(address) === 'none') {
          const [hereMachines, thereMachines] = await Promise.all([deps.here.privateNetworkMachines().catch(() => null), there.privateNetworkMachines()])
          route = privateNetworkPairRoute(hereMachines, thereMachines)
        }
        const { grant, addresses } = await there.createGrant({ forNodeId: requireId(plan.here.nodeId, plan.here.name), nameForAsker: current.nameThere!,
          forMachine: route?.forMachine ?? null })
        await deps.here.pairWith({ address, addresses, grant, nodeId: requireId(nodeId, plan.target.name), name: current.name!,
          machine: route?.machine ?? null })
        return
      }
      case 'removeHere': return absentAlready(() => deps.here.unpairPeer(requireId(nodeId, plan.target.name)))
      case 'removeThere': return absentAlready(() => api(plan).unpairPeer(requireId(plan.here.nodeId, plan.here.name)))
      case 'removeFromList': {
        const answered: NodeCredentialRevocation[] = []
        for (const entryId of plan.target.entryIds) {
          const revocation = await deps.list.remove(entryId)
          if (revocation) answered.push(revocation)
        }
        revocations.set(plan, answered)
        return
      }
      case 'revokeAccess': {
        const answered = revocations.get(plan)
        if (!answered) throw new NodeSettingsError({ code: 'REMOTE_COLLABORATION_SETTINGS_FAILED', message: 'The node is still in the list, so its access was not revoked.' })
        const failed = answered.map((revocation) => revocationFailure(revocation, plan.target.windowAddress)).find(Boolean)
        if (failed) throw failed
        return
      }
      case 'renameHere':
        await deps.here.renamePeer(requireId(nodeId, plan.target.name), current.name!)
        return
      case 'renameInList':
        for (const entryId of plan.target.entryIds) await deps.list.rename(entryId, current.name!)
        return
      case 'changeAddressHere':
        await deps.here.changePeerAddress(requireId(nodeId, plan.target.name), current.address!)
    }
  }

  /**
   * autobyteus-950: this app controls both nodes, so each is a node of the other's owner, although a pair made by a
   * request says `teammate` on both. Each side that says so is corrected by itself; a side that cannot be written now
   * keeps its record until the row is read again. Only whose node it is changes, so nothing asks to be confirmed.
   */
  const markOwn = async (pair: { nodeId: string; hereId: string; windowAddress: string },
    records: { here?: PeerNode | null; there?: PeerNode | null }): Promise<void> => {
    const correct = async (record: PeerNode | null | undefined, write: () => Promise<unknown>): Promise<void> => {
      if (!record?.paired || record.relation !== 'teammate') return
      try { await write() } catch { /* the row does not depend on it */ }
    }
    await Promise.all([
      correct(records.here, () => deps.here.markPeerOwn(pair.nodeId)),
      correct(records.there, () => deps.there(pair.windowAddress).markPeerOwn(pair.hereId)),
    ])
  }

  return {
    registrationName,
    markOwn,

    plan(kind: NodeChangePlanKind, target: NodeChangeTarget, here: NodeChangeHere, input: { name?: string; address?: string } = {}): Promise<NodeChangePlan> {
      switch (kind) {
        case 'connect': case 'finish': return planConnect(kind, target, here)
        case 'disconnect': case 'remove': return planRemoval(kind, target, here)
        case 'rename': return planRename(target, here, input.name ?? target.name)
        case 'changeAddress': return planChangeAddress(target, here, input.address ?? '')
      }
    },

    /** Carries out what is not done yet; a failed or not-run step from an earlier run is tried again (Try again). */
    async run(plan: NodeChangePlan): Promise<void> {
      plan.phase = 'running'
      for (const entry of plan.steps) {
        if (entry.status !== 'done') { entry.status = 'todo'; entry.error = undefined }
      }
      let stopped = false
      for (const entry of plan.steps) {
        if (entry.status === 'done') continue
        if (stopped) { entry.status = 'notRun'; continue }
        entry.status = 'running'
        try {
          await perform(plan, entry)
          entry.status = 'done'
        } catch (error) {
          entry.status = 'failed'
          entry.error = asSettingsFailure(error)
          if (STOP_ON_FAILURE[plan.kind]) stopped = true
        }
      }
      plan.phase = plan.steps.some((entry) => entry.status === 'failed') ? 'failed' : 'done'
    },
  }
}

export type NodeCollaborationConnector = ReturnType<typeof createNodeCollaborationConnector>
