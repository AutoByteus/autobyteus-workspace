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

/** Starts the runtime's own browser sign-in (Codex, Grok). */
export const StartAgentRuntimeSignIn = gql`
  mutation StartAgentRuntimeSignIn($runtimeKind: String!) {
    startAgentRuntimeSignIn(runtimeKind: $runtimeKind)
  }
`

/** Stops a running sign-in. */
export const CancelAgentRuntimeSignIn = gql`
  mutation CancelAgentRuntimeSignIn($runtimeKind: String!) {
    cancelAgentRuntimeSignIn(runtimeKind: $runtimeKind)
  }
`
