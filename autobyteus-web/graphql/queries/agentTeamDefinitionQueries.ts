import { gql } from 'graphql-tag'

export const GetAgentTeamDefinitions = gql`
  query GetAgentTeamDefinitions {
    agentTeamDefinitions {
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
      ownerTeamId
      ownerTeamName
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
      loadIssues { kind definitionId name code reason definitionPath packageRoot usingLastGood }
    }
  }
`
