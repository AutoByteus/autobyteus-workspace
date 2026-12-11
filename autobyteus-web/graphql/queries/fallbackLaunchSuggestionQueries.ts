import gql from 'graphql-tag'

/**
 * Where a failed turn's agent could continue (autobyteus-83 REQ-010): the node's fallback choice among what is usable now
 * (this agent's history, then the node's), never the launch that just failed; null when nothing fits. It changes nothing.
 */
export const FallbackLaunchSuggestion = gql`
  query FallbackLaunchSuggestion($agentDefinitionId: String!, $failedRuntimeKind: String!, $failedLlmModelIdentifier: String!) {
    fallbackLaunchSuggestion(
      agentDefinitionId: $agentDefinitionId
      failedRuntimeKind: $failedRuntimeKind
      failedLlmModelIdentifier: $failedLlmModelIdentifier
    ) {
      runtimeKind
      llmModelIdentifier
    }
  }
`
