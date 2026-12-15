import gql from 'graphql-tag'

const PENDING_START_FIELDS = `
  pendingStart {
    id
    at
    node
    address
    target
    status
    needsLaunch {
      address
      name
      why
      detail
      suggestion {
        runtimeKind
        llmModelIdentifier
        llmConfig
        proposedBy
        reason
      }
    }
    startedRunId
    lastError
    noticeUndelivered
  }
  refusal
`

/** The person's Start on the delegation card: the other node starts with the chosen launches (the first action wins). */
export const StartPendingRemoteStart = gql`
  mutation StartPendingRemoteStart($pendingId: String!, $launches: [RemoteLaunchInput!]!) {
    startPendingRemoteStart(pendingId: $pendingId, launches: $launches) {${PENDING_START_FIELDS}}
  }
`

/** The person's Cancel on the delegation card: nothing starts; the delegating agent is told. */
export const CancelPendingRemoteStart = gql`
  mutation CancelPendingRemoteStart($pendingId: String!) {
    cancelPendingRemoteStart(pendingId: $pendingId) {${PENDING_START_FIELDS}}
  }
`
