import gql from 'graphql-tag'
import { PeerNodeFields } from '~/graphql/queries/remoteCollaborationQueries'
import { PrivateNetworkVpnFields } from '~/graphql/queries/privateNetworkNodesQueries'

/** autobyteus-661 contract §1: changes one or both visibility switches. */
export const SetNodeVisibility = gql`
  mutation SetNodeVisibility($privateNetwork: Boolean, $localNetwork: Boolean) {
    setNodeVisibility(privateNetwork: $privateNetwork, localNetwork: $localNetwork) { privateNetwork localNetwork }
  }
`

/** autobyteus-661 contract §3: Accept a waiting request (B stores the asking node as a teammate). */
export const AcceptPairRequest = gql`
  mutation AcceptPairRequest($id: String!, $name: String) {
    acceptPairRequest(id: $id, name: $name) {
      ...PeerNodeFields
    }
  }
  ${PeerNodeFields}
`

export const RejectPairRequest = gql`
  mutation RejectPairRequest($id: String!) {
    rejectPairRequest(id: $id)
  }
`

/** Withdraws this node's own request; a later acceptance is refused. */
export const CancelPairRequest = gql`
  mutation CancelPairRequest($requestId: String!) {
    cancelPairRequest(requestId: $requestId)
  }
`

/** autobyteus-736 C-5: "Use this network": the routed provider in use uses the VPN at `address`. */
export const UseVpnNetwork = gql`
  mutation UseVpnNetwork($address: String!) {
    useVpnNetwork(address: $address) { ...PrivateNetworkVpnFields }
  }
  ${PrivateNetworkVpnFields}
`

/** autobyteus-736 C-5: "Stop using this network". */
export const StopUsingVpnNetwork = gql`
  mutation StopUsingVpnNetwork {
    stopUsingVpnNetwork { ...PrivateNetworkVpnFields }
  }
  ${PrivateNetworkVpnFields}
`
