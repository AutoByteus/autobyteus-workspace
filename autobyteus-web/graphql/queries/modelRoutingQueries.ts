import gql from 'graphql-tag'

/** Model Routing (autobyteus-32): the switch, the router's launch and whether it is active (one JSON value). */
export const ModelRoutingStatusQuery = gql`
  query ModelRoutingStatus {
    modelRoutingStatus
  }
`

/** One page of completed requests. The cursor is opaque and filters are applied by the server. */
export const ModelRoutingRequestsQuery = gql`
  query ModelRoutingRequests($limit: Int!, $before: String, $kind: String, $outcome: String) {
    modelRoutingRequests(limit: $limit, before: $before, kind: $kind, outcome: $outcome)
  }
`
