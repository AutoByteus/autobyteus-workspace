import { gql } from 'graphql-tag'

export const GetAgentDefinitions = gql`
  query GetAgentDefinitions {
    agentDefinitions {
      __typename
      id
      name
      role
      description
      instructions
      category
      avatarUrl
      userAvatarUrl
      toolNames
      inputProcessorNames
      llmResponseProcessorNames
      toolExecutionResultProcessorNames
      toolInvocationPreprocessorNames
      lifecycleProcessorNames
      skillNames
      skillScope
      extensionIds
      ownershipScope
      ownerTeamId
      ownerTeamName
      ownerApplicationId
      ownerApplicationName
      ownerPackageId
      ownerLocalApplicationId
      internal
      semanticMemoryPath
      personalSettings
      personalSettingsBase
      defaultLaunchConfig {
        llmModelIdentifier
        runtimeKind
        llmConfig
      }
      loadIssue { code reason definitionPath packageRoot }
    }
  }
`
