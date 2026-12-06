import { gql } from 'graphql-tag'

/** The runs an application started, newest first, with one status word each (autobyteus-732, record E). */
export const GetApplicationAgentActivity = gql`
  query GetApplicationAgentActivity($applicationId: String!) {
    applicationAgentActivity(applicationId: $applicationId) {
      runId
      runKind
      name
      request
      status
      lastActivityAt
    }
  }
`
