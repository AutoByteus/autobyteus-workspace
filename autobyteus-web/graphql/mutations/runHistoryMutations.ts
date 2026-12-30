import { gql } from 'graphql-tag';

export const DeleteStoredRun = gql`
  mutation DeleteStoredRun($runId: String!) {
    deleteStoredRun(runId: $runId) {
      success
      message
    }
  }
`;

export const ArchiveStoredRun = gql`
  mutation ArchiveStoredRun($runId: String!) {
    archiveStoredRun(runId: $runId) {
      success
      message
    }
  }
`;

export const ArchiveStoredAgentRunGroup = gql`
  mutation ArchiveStoredAgentRunGroup($workspaceRootPath: String!, $agentDefinitionId: String!) {
    archiveStoredAgentRunGroup(workspaceRootPath: $workspaceRootPath, agentDefinitionId: $agentDefinitionId) {
      archivedRunIds
      activeRunIds
      failedRunIds
      failureReasons
    }
  }
`;

export const DeleteStoredTeamRun = gql`
  mutation DeleteStoredTeamRun($teamRunId: String!) {
    deleteStoredTeamRun(teamRunId: $teamRunId) {
      success
      message
    }
  }
`;

export const ArchiveStoredTeamRun = gql`
  mutation ArchiveStoredTeamRun($teamRunId: String!) {
    archiveStoredTeamRun(teamRunId: $teamRunId) {
      success
      message
    }
  }
`;

export const UpdateStoppedAgentRunSelection = gql`
  mutation UpdateStoppedAgentRunSelection($input: UpdateStoppedAgentRunSelectionInput!) {
    updateStoppedAgentRunSelection(input: $input) {
      success
      outcome
      message
      isActive
      editability {
        editable
        reason
      }
      canonicalSelection { runtimeKind llmModelIdentifier llmConfig }
      fieldErrors {
        path
        message
      }
    }
  }
`;
