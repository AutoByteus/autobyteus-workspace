import { useNodeStore } from '~/stores/nodeStore'
import { useRemoteCollaborationStore } from '~/stores/remoteCollaborationStore'
import { useRemoteCollaborationOffersStore } from '~/stores/remoteCollaborationOffersStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { createNodeCollaborationApi } from '~/services/nodeCollaboration/nodeCollaborationApi'
import {
  createNodeCollaborationConnector,
  type NodeCollaborationConnector,
} from '~/services/nodeCollaboration/nodeCollaborationConnector'

let connector: NodeCollaborationConnector | null = null

/**
 * This window's connector (one-nodes-tab DS-003), wired to the stores that own each state (AR-005): this node's peers
 * through `remoteCollaborationStore`, the desktop's list through `nodeStore`,
 * and the other node through its own settings API. Stateless: every plan holds its own facts.
 */
export const useNodeCollaborationConnector = (): NodeCollaborationConnector => {
  connector ??= createNodeCollaborationConnector({
    here: {
      loadPeers: async () => { const store = useRemoteCollaborationStore(); await store.load(); return store.peers },
      pairWith: (input) => useRemoteCollaborationStore().pair(input),
      privateNetworkMachines: () => usePrivateNetworkNodesStore().readMachines(),
      localNetworkOf: (address) => usePrivateNetworkNodesStore().localNetworkOf(address),
      renamePeer: (nodeId, name) => useRemoteCollaborationStore().rename(nodeId, name),
      markPeerOwn: (nodeId) => useRemoteCollaborationStore().markOwn(nodeId),
      unpairPeer: async (nodeId) => { await useRemoteCollaborationStore().unpair(nodeId); useRemoteCollaborationOffersStore().forget(nodeId) },
      changePeerAddress: (nodeId, address) => useRemoteCollaborationStore().changeAddress(nodeId, address),
    },
    list: {
      rename: (entryId, name) => useNodeStore().renameNode(entryId, name),
      remove: (entryId) => useNodeStore().removeRemoteNode(entryId),
      // The desktop app keeps this app's credential for each node and revokes it on removal (autobyteus-685 E3-1).
      revokesAccess: () => Boolean(window.electronAPI?.upsertNodeRegistry),
    },
    there: (windowAddress) => createNodeCollaborationApi(windowAddress),
  })
  return connector
}
