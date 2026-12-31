import { gql } from 'graphql-tag';

export const ListWorkspaceRunHistory = gql`
  query ListWorkspaceRunHistory($limitPerAgent: Int = 6) {
    listWorkspaceRunHistory(limitPerAgent: $limitPerAgent) {
      workspaceRootPath
      workspaceName
      application {
        applicationId
        name
      }
      agentDefinitions {
        agentDefinitionId
        agentName
        runs {
          runId
          displayName
          summary
          createdAt
          lastActivityAt
          archivedAt
          terminatedAt
          status
          lastTurnFailed
          isActive
          shouldConnectStream
          statusSource
          hasCollaboration
          startedInAgentBuilder
          application {
            applicationId
            name
          }
        }
      }
      teamDefinitions {
        teamDefinitionId
        teamDefinitionName
        runs {
          teamRunId
          displayName
          teamDefinitionId
          teamDefinitionName
          coordinatorAddress
          workspaceRootPath
          summary
          createdAt
          lastActivityAt
          archivedAt
          terminatedAt
          isActive
          startedInAgentBuilder
          rootTeam
          application {
            applicationId
            name
          }
          members {
            memberAddress
            displayName
            agentRunId
            status
            lastTurnFailed
            runtimeKind
            workspaceRootPath
          }
        }
      }
    }
  }
`;


export const GetWorkspaceRunHistory = gql`
  query GetWorkspaceRunHistory($workspaceId: String!, $limitPerAgent: Int = 6) {
    workspaceRunHistory(workspaceId: $workspaceId, limitPerAgent: $limitPerAgent) {
      workspaceRootPath
      workspaceName
      application {
        applicationId
        name
      }
      agentDefinitions {
        agentDefinitionId
        agentName
        runs {
          runId
          displayName
          summary
          createdAt
          lastActivityAt
          archivedAt
          terminatedAt
          status
          lastTurnFailed
          isActive
          shouldConnectStream
          statusSource
          hasCollaboration
          startedInAgentBuilder
          application {
            applicationId
            name
          }
        }
      }
      teamDefinitions {
        teamDefinitionId
        teamDefinitionName
        runs {
          teamRunId
          displayName
          teamDefinitionId
          teamDefinitionName
          coordinatorAddress
          workspaceRootPath
          summary
          createdAt
          lastActivityAt
          archivedAt
          terminatedAt
          isActive
          startedInAgentBuilder
          rootTeam
          application {
            applicationId
            name
          }
          members {
            memberAddress
            displayName
            agentRunId
            status
            lastTurnFailed
            runtimeKind
            workspaceRootPath
          }
        }
      }
    }
  }
`;

export const GetRunFileChanges = gql`
  query GetRunFileChanges($runId: String!) {
    getRunFileChanges(runId: $runId) {
      id
      runId
      path
      type
      status
      sourceTool
      sourceInvocationId
      content
      createdAt
      updatedAt
    }
  }
`;

export const GetTeamMemberFileChanges = gql`
  query GetTeamMemberFileChanges($teamRunId: String!, $agentRunId: String!) {
    getTeamMemberFileChanges(teamRunId: $teamRunId, agentRunId: $agentRunId) {
      id
      runId
      path
      type
      status
      sourceTool
      sourceInvocationId
      content
      createdAt
      updatedAt
    }
  }
`;

export const GetAgentOrgMemberFileChanges = gql`
  query GetAgentOrgMemberFileChanges($orgRunId: String!, $memberAddress: String!, $agentRunId: String!) {
    getAgentOrgMemberFileChanges(orgRunId: $orgRunId, memberAddress: $memberAddress, agentRunId: $agentRunId) {
      id
      runId
      path
      type
      status
      sourceTool
      sourceInvocationId
      content
      createdAt
      updatedAt
    }
  }
`;

export const GetTeamRunResumeConfig = gql`
  query GetTeamRunResumeConfig($teamRunId: String!) {
    getTeamRunResumeConfig(teamRunId: $teamRunId) {
      teamRunId
      displayName
      isActive
      executionTree
      modelConfigEditability {
        editable
        reason
      }
      liveSequenceId
      baseChangeSequence
      lastMessageChangeSequence
      application {
        applicationId
        name
      }
    }
  }
`;

export const GetTeamRunExecutionCheckpoint = gql`
  query GetTeamRunExecutionCheckpoint($teamRunId: String!) {
    getTeamRunExecutionCheckpoint(teamRunId: $teamRunId) {
      rootTeamRunId
      changeSequence
      hasOpenExecutionWork
    }
  }
`;

export const GetAgentOrgExecutionCheckpoint = gql`
  query GetAgentOrgExecutionCheckpoint($orgRunId: String!) {
    getAgentOrgExecutionCheckpoint(orgRunId: $orgRunId) {
      orgRunId
      changeSequence
      hasOpenExecutionWork
    }
  }
`;





export const GetAgentRunResumeConfig = gql`
  query GetAgentRunResumeConfig($runId: String!) {
    getAgentRunResumeConfig(runId: $runId) {
      runId
      displayName
      isActive
      metadataConfig {
        agentDefinitionId
        workspaceRootPath
        llmModelIdentifier
        llmConfig
        autoExecuteTools
        runtimeKind
        runtimeReference {
          runtimeKind
          sessionId
          threadId
          metadata
        }
      }
      modelConfigEditability {
        editable
        reason
      }
      application {
        applicationId
        name
      }
    }
  }
`;

export const GetAgentOrgRunInspection = gql`
  query GetAgentOrgRunInspection($orgRunId: String!) {
    getAgentOrgRunInspection(orgRunId: $orgRunId)
  }
`;

/**
 * The one read of a run's stored history (autobyteus-688 C-4, DEC-014, DEC-015): no cursor reads its window; a page
 * names its cursor (`before`) and the view's first shown turn (`beforeTurnId`). `root` names a member's Team or Org.
 */
export const AgentRunHistoryPage = gql`
  query AgentRunHistoryPage($agentRunId: String!, $root: AgentRunHistoryRoot, $before: String, $beforeTurnId: String) {
    agentRunHistoryPage(agentRunId: $agentRunId, root: $root, before: $before, beforeTurnId: $beforeTurnId) {
      frames
      earlier
    }
  }
`;
