import gql from 'graphql-tag'

/** autobyteus-661: the private network now (This node's line; the Found section's readiness). */
export const GetPrivateNetworkOverview = gql`
  query GetPrivateNetworkOverview {
    privateNetwork {
      state
      message
      machine { name ip id account }
      machines { name ip id account sharedBy online }
      possiblyBlocked { nodeId name }
    }
  }
`

/** autobyteus-661 PC-F2: a node's own machine and its network's machines, read fresh for one-click Pair. */
export const GetPrivateNetworkMachines = gql`
  query GetPrivateNetworkMachines {
    privateNetwork { state machine { id } machines { id } }
  }
`

/** autobyteus-661 contract §1: "Visible on my private network" and "Visible on my local network". */
export const GetNodeVisibility = gql`
  query GetNodeVisibility {
    nodeVisibility { privateNetwork localNetwork }
  }
`

/** autobyteus-661 contract §4, §4b: the two Found lists (the app leaves out the nodes it controls). */
export const GetFoundNodes = gql`
  query GetFoundNodes {
    foundNodes {
      privateNetwork {
        state
        message
        nodes { nodeId name address mine machine { id name account sharedBy } }
      }
      localNetwork { nodeId name address }
    }
  }
`

/** autobyteus-661 contract §3 case 2: the requests waiting for this node's owner, and this node's own. */
export const GetPairRequests = gql`
  query GetPairRequests {
    pendingPairRequests { id nodeId name address machine account receivedAt }
    outstandingPairRequests { requestId address state createdAt }
  }
`
