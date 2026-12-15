import gql from 'graphql-tag'

/** Turns Model Routing, the one switch of automatic runtime choices (autobyteus-675), on or off; answers the new status. */
export const SetModelRoutingEnabled = gql`
  mutation SetModelRoutingEnabled($enabled: Boolean!) {
    setModelRoutingEnabled(enabled: $enabled)
  }
`

export const SetModelRoutingTimeLimit = gql`
  mutation SetModelRoutingTimeLimit($minutes: Int!) {
    setModelRoutingTimeLimit(minutes: $minutes)
  }
`

/** Auto-approve (autobyteus-771): a run switches to the router's proposal by itself at a usage limit; answers the new status. */
export const SetModelRoutingAutoApprove = gql`
  mutation SetModelRoutingAutoApprove($enabled: Boolean!) {
    setModelRoutingAutoApprove(enabled: $enabled)
  }
`

/** Sets the Model Router agent's launch configuration (runtime, model, model settings); answers the new status. */
export const SetModelRouterLaunch = gql`
  mutation SetModelRouterLaunch($runtimeKind: String!, $llmModelIdentifier: String!, $llmConfig: JSON) {
    setModelRouterLaunch(runtimeKind: $runtimeKind, llmModelIdentifier: $llmModelIdentifier, llmConfig: $llmConfig)
  }
`

/** "Talk to the router": the node's Model Router agent's run ID (created or restored). */
export const OpenModelRouterAgent = gql`
  mutation OpenModelRouterAgent {
    openModelRouterAgent
  }
`
