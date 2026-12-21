import { gql } from 'graphql-tag'

export const CreateAgentTeamRun = gql`
  mutation CreateAgentTeamRun($input: CreateAgentTeamRunInput!) {
    createAgentTeamRun(input: $input) {
      __typename
      success
      message
      teamRunId
    }
  }
`

export const TerminateAgentTeamRun = gql`
  mutation TerminateAgentTeamRun($teamRunId: String!) {
    terminateAgentTeamRun(teamRunId: $teamRunId) {
      __typename
      success
      message
    }
  }
`

export const UpdateTeamRunSelections = gql`
  mutation UpdateTeamRunSelections($input: UpdateTeamRunSelectionsInput!) {
    updateTeamRunSelections(input: $input) {
      success
      outcome
      message
      isActive
      editability {
        editable
        reason
      }
      canonicalExecutionTree
      fieldErrors {
        path
        message
      }
    }
  }
`

export const StopTeamRunMember = gql`
  mutation StopTeamRunMember($teamRunId: String!, $memberRunId: String!) {
    stopTeamRunMember(teamRunId: $teamRunId, memberRunId: $memberRunId) {
      success
      message
      code
    }
  }
`
