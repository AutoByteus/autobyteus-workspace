import gql from 'graphql-tag'

/** The delegations a delegating agent's run holds at the delegation card (autobyteus-771 UC-007), newest first. */
export const PendingRemoteStartsQuery = gql`
  query PendingRemoteStarts($agentRunId: String!) {
    pendingRemoteStarts(agentRunId: $agentRunId) {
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
  }
`

/** What the other node can run now (its own list_available_agent_runtimes report), read when the card opens. */
export const RemoteLaunchOptionsQuery = gql`
  query RemoteLaunchOptions($pendingId: String!, $runtime: String) {
    remoteLaunchOptions(pendingId: $pendingId, runtime: $runtime) {
      report
      error
    }
  }
`
