import gql from 'graphql-tag'

/** Snapshot on opening a failed turn. Newer revisions arrive on the run stream. */
export const SwitchProposalQuery = gql`
  query SwitchProposal($root: RunRootInput!, $agentRunId: String!, $turnId: String!) {
    switchProposal(root: $root, agentRunId: $agentRunId, turnId: $turnId) {
      status
      askMsLeft
      proposal {
        runtimeKind
        llmModelIdentifier
        llmConfig
      }
      proposedBy
      reason
      revision
      routerFailure { code detail }
    }
  }
`
