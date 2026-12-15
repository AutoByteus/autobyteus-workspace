import gql from 'graphql-tag'

/**
 * What a failed turn's card preselects (autobyteus-771, contract § 5): ASKING while the Model Router is being asked (at most
 * 40 s after the failure; the history pick meanwhile), else READY; `proposal: null` means nothing is usable now.
 */
export const SwitchProposalQuery = gql`
  query SwitchProposal($root: RunRootInput!, $agentRunId: String!, $turnId: String!) {
    switchProposal(root: $root, agentRunId: $agentRunId, turnId: $turnId) {
      status
      proposal {
        runtimeKind
        llmModelIdentifier
        llmConfig
      }
      proposedBy
      reason
      routerFailure
    }
  }
`
