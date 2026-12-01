import gql from 'graphql-tag'
import { PeerNodeFields } from '~/graphql/queries/remoteCollaborationQueries'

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
