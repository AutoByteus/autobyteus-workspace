import { gql } from 'graphql-tag'

const AgentDefinitionMutationFields = gql`
  fragment AgentDefinitionMutationFields on AgentDefinition {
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
`

export const CreateAgentDefinition = gql`
  mutation CreateAgentDefinition($input: CreateAgentDefinitionInput!) {
    createAgentDefinition(input: $input) {
      ...AgentDefinitionMutationFields
    }
  }
  ${AgentDefinitionMutationFields}
`

export const UpdateAgentDefinition = gql`
  mutation UpdateAgentDefinition($input: UpdateAgentDefinitionInput!) {
    updateAgentDefinition(input: $input) {
      ...AgentDefinitionMutationFields
    }
  }
  ${AgentDefinitionMutationFields}
`

export const ResetAgentPersonalSetting = gql`
  mutation ResetAgentPersonalSetting($definitionId: String!, $setting: PersonalSetting!) {
    resetAgentPersonalSetting(definitionId: $definitionId, setting: $setting) {
      ...AgentDefinitionMutationFields
    }
  }
  ${AgentDefinitionMutationFields}
`

export const DeleteAgentDefinition = gql`
  mutation DeleteAgentDefinition($id: String!) {
    deleteAgentDefinition(id: $id) {
      __typename
      success
      message
    }
  }
`
