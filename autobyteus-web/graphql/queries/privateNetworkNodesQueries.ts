import gql from 'graphql-tag'

/** autobyteus-661: the private network now (This node's line; the Found section's readiness). */
export const GetPrivateNetworkOverview = gql`
  query GetPrivateNetworkOverview {
    privateNetwork {
      state
      message
      range
      server { name here port devices }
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

/**
 * autobyteus-661 contract §4, §4b: the two Found lists (the app leaves out the nodes it controls). One query per network
 * (autobyteus-944): a node found on both is in both, and neither list waits for the other network.
 */
export const GetFoundOnPrivateNetwork = gql`
  query GetFoundOnPrivateNetwork {
    foundOnPrivateNetwork {
      state
      message
      nodes { nodeId name address mine provider machine { id name account sharedBy } }
    }
  }
`

export const GetFoundOnLocalNetwork = gql`
  query GetFoundOnLocalNetwork {
    foundOnLocalNetwork { nodeId name address }
  }
`

/** autobyteus-661 contract §3 case 2: the requests waiting for this node's owner, and this node's own. */
export const GetPairRequests = gql`
  query GetPairRequests {
    pendingPairRequests { id nodeId name address machine account receivedAt }
    outstandingPairRequests { requestId address state createdAt }
  }
`

/** autobyteus-736 C-5: the Private network card's VPN part (a routed provider such as Your VPN; `notRouted` otherwise). */
export const PrivateNetworkVpnFields = gql`
  fragment PrivateNetworkVpnFields on PrivateNetworkVpnGql {
    state
    vpns { address range interface }
    inUse { address range }
    previous { range address }
  }
`

export const GetPrivateNetworkVpn = gql`
  query GetPrivateNetworkVpn {
    privateNetwork { vpn { ...PrivateNetworkVpnFields } }
  }
  ${PrivateNetworkVpnFields}
`

/** autobyteus-736 DS-3: what a look through the VPN in use found (the private network's list). */
export const GetVpnFoundNodes = gql`
  query GetVpnFoundNodes {
    foundOnPrivateNetwork { state message nodes { nodeId name address provider } }
  }
`
