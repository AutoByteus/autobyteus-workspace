import { gql } from 'graphql-tag'

const AgentTeamDefinitionMutationFields = gql`
  fragment AgentTeamDefinitionMutationFields on AgentTeamDefinition {
    __typename
    id
    name
    description
    instructions
    category
    avatarUrl
    userAvatarUrl
    coordinatorMemberName
    revision
    handoffs { from to rules }
    toolNames
    ownershipScope
    ownerApplicationId
    ownerApplicationName
    ownerPackageId
    ownerLocalApplicationId
    personalSettings
    personalSettingsBase
    defaultLaunchConfig {
      llmModelIdentifier
      runtimeKind
      llmConfig
    }
    nodes {
      __typename
      memberName
      ref
      refScope
    }
  }
`

export const CreateAgentTeamDefinition = gql`
  mutation CreateAgentTeamDefinition($input: CreateAgentTeamDefinitionInput!) {
    createAgentTeamDefinition(input: $input) {
      ...AgentTeamDefinitionMutationFields
    }
  }
  ${AgentTeamDefinitionMutationFields}
`

export const UpdateAgentTeamDefinition = gql`
  mutation UpdateAgentTeamDefinition($input: UpdateAgentTeamDefinitionInput!) {
    updateAgentTeamDefinition(input: $input) {
      ...AgentTeamDefinitionMutationFields
    }
  }
  ${AgentTeamDefinitionMutationFields}
`

export const ResetAgentTeamPersonalSetting = gql`
  mutation ResetAgentTeamPersonalSetting($definitionId: String!, $setting: PersonalSetting!) {
    resetAgentTeamPersonalSetting(definitionId: $definitionId, setting: $setting) {
      ...AgentTeamDefinitionMutationFields
    }
  }
  ${AgentTeamDefinitionMutationFields}
`

export const DeleteAgentTeamDefinition = gql`
  mutation DeleteAgentTeamDefinition($id: String!) {
    deleteAgentTeamDefinition(id: $id) {
      __typename
      success
      message
    }
  }
`
