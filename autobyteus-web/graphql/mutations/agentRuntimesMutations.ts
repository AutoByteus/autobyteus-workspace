import gql from 'graphql-tag'

/** Checks every runtime that is not checking or busy; answers once installed versions are known. */
export const CheckAgentRuntimes = gql`
  mutation CheckAgentRuntimes {
    checkAgentRuntimes
  }
`

/** Runs the runtime's own update command; refused while its agents run. */
export const UpdateAgentRuntime = gql`
  mutation UpdateAgentRuntime($runtimeKind: String!) {
    updateAgentRuntime(runtimeKind: $runtimeKind)
  }
`

/** The server uses the newer channel from its own check. */
export const SwitchAgentRuntimeChannel = gql`
  mutation SwitchAgentRuntimeChannel($runtimeKind: String!) {
    switchAgentRuntimeChannel(runtimeKind: $runtimeKind)
  }
`

/** Node installs: returns to the kept previous version; refused while its agents run. */
export const UseAgentRuntimePreviousVersion = gql`
  mutation UseAgentRuntimePreviousVersion($runtimeKind: String!) {
    useAgentRuntimePreviousVersion(runtimeKind: $runtimeKind)
  }
`

export const AddAgentRuntimeAccount = gql`
  mutation AddAgentRuntimeAccount($runtimeKind: String!, $label: String!) {
    addAgentRuntimeAccount(runtimeKind: $runtimeKind, label: $label) { code accountId }
  }
`

export const RenameAgentRuntimeAccount = gql`
  mutation RenameAgentRuntimeAccount($runtimeKind: String!, $accountId: String!, $label: String!) {
    renameAgentRuntimeAccount(runtimeKind: $runtimeKind, accountId: $accountId, label: $label) { code accountId }
  }
`

export const UseAgentRuntimeAccount = gql`
  mutation UseAgentRuntimeAccount($runtimeKind: String!, $accountId: String!) {
    useAgentRuntimeAccount(runtimeKind: $runtimeKind, accountId: $accountId) { code workingOnPreviousAccount }
  }
`

export const RemoveAgentRuntimeAccount = gql`
  mutation RemoveAgentRuntimeAccount($runtimeKind: String!, $accountId: String!) {
    removeAgentRuntimeAccount(runtimeKind: $runtimeKind, accountId: $accountId) { code accountId }
  }
`

export const StartAgentRuntimeSignIn = gql`
  mutation StartAgentRuntimeSignIn($runtimeKind: String!, $accountId: String!) {
    startAgentRuntimeSignIn(runtimeKind: $runtimeKind, accountId: $accountId) { code accountId }
  }
`

export const CancelAgentRuntimeSignIn = gql`
  mutation CancelAgentRuntimeSignIn($runtimeKind: String!, $accountId: String!) {
    cancelAgentRuntimeSignIn(runtimeKind: $runtimeKind, accountId: $accountId) { code accountId }
  }
`
