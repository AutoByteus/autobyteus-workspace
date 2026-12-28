import { computed } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { shownStateOf, useManagedComputersStore } from '~/stores/managedComputersStore'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useNodeChangeDialogStore } from '~/stores/nodeChangeDialogStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import { mayTakeControl, nodeOwnerOf, type NodeOwner, type NodeRow } from '~/stores/nodeRowStatus'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { extensionTextOf } from '~/types/extensions'

/**
 * One row's facts for its parts (autobyteus-950 DS-002), worked out from the stores. It holds, starts and publishes
 * nothing: `NodeRow` places the parts, the dialog store runs the changes, the list store asks the node.
 */
export function useNodeRowState(row: () => NodeRow) {
  const list = useNodeListStore()
  const dialog = useNodeChangeDialogStore()
  const access = useNodeAccessStore()
  const network = usePrivateNetworkNodesStore()
  const computers = useManagedComputersStore()
  const windowNode = useWindowNodeContextStore()
  const extensions = useExtensionsStore()
  const { resolvedLocale } = useLocalization()

  const view = computed(() => list.views[row().key]!)
  /** This app lists the node, so it controls it: the list it stands in, whatever its pairing record says (REQ-001). */
  const controlled = computed(() => row().entryIds.length > 0)
  /** This desktop holds no credential for a remote node it lists (autobyteus-437). */
  const needsConnecting = computed(() => {
    const entryId = row().isEmbedded ? null : row().entryIds[0]
    return Boolean(entryId) && access.stateOf(entryId!) === 'needs_connecting'
  })
  const paired = computed(() => Boolean(row().peer?.paired))
  /** A pair made before node keys, not paired again yet (autobyteus-661 D-3), and what Pair again is doing. */
  const legacy = computed(() => {
    const { key, nodeId, peer } = row()
    if (!peer || peer.paired || !nodeId) return null
    const phase = network.phases[nodeId]
    return {
      phase: dialog.pairing.includes(key) || phase === 'reaching' ? 'pairing' as const : phase === 'waiting' ? 'waiting' as const : null,
    }
  })

  const owner = computed<NodeOwner>(() => (row().peer ? nodeOwnerOf(row().peer!, network.ownerAccount) : 'unknown'))
  /** Control on a paired row (REQ-008): in a desktop window, unless the node is known to be another person's. */
  const canTakeControl = computed(() => !controlled.value && access.supported()
    && mayTakeControl(owner.value, { ownerAccount: network.ownerAccount, networkRead: network.networkRead }))
  const change = computed(() => dialog.changeOf(row().key))
  /** Unpair at the end of a row in Paired nodes, also for a pair made before node keys unless Pair again runs (REQ-012). */
  const canUnpairHere = computed(() => !controlled.value && change.value !== 'unpairing'
    && (paired.value || (Boolean(legacy.value) && !legacy.value!.phase)))

  /** A computer the user made With AutoByteus on this computer (autobyteus-808), when this window's node knows of it. */
  const computer = computed(() => computers.kept.find((item) => item.nodeId === row().nodeId) ?? null)
  /** Only this computer's own window knows which computers were made here; there such a row has no Remove (REQ-011). */
  const madeHere = computed(() => windowNode.isEmbeddedWindow && Boolean(computer.value))
  /** "computer": known here, or told by the pairing record; with its state while it does not run. */
  const computerLabelled = computed(() => Boolean(computer.value || row().peer?.computer))
  const computerState = computed(() => (computer.value && computer.value.state !== 'ready' ? shownStateOf(computer.value) : null))

  /** The network a pair was made over (autobyteus-737 REQ-016), by its extension's name, and whether it is on here. */
  const provider = computed(() => {
    const peer = row().peer
    if (!peer?.paired || !(peer.machine || peer.provider)) return null
    const known = peer.provider ? extensions.peerNetworkProvider(peer.provider) : null
    const name = known?.item ? extensionTextOf(known.item, String(resolvedLocale.value ?? 'en')).name : (peer.provider ?? '')
    return { name, on: known?.on ?? null }
  })

  /** The row's one line, unless its pairing is changing or was made before node keys (REQ-010). */
  const shownLine = computed(() => (change.value || legacy.value || view.value.checking ? null : view.value.line))

  return {
    view, controlled, needsConnecting, paired, legacy, owner, canTakeControl, canUnpairHere,
    computer, madeHere, computerLabelled, computerState, provider, change, shownLine,
  }
}
