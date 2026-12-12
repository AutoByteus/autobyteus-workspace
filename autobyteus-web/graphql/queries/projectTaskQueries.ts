import gql from 'graphql-tag'

export const TaskRootFields = gql`
  fragment TaskRootFields on TaskRoot {
    kind
    recipientAddress
    displayName
    ingressAgentRunId
    teamRunId
    delegatingRun { kind runId }
    topRun { kind runId }
    openTarget { runKind runId agentRunId nodeId }
    start
    startError { code message }
    closed
    status
    lastTurnFailed
  }
`

export const ProjectTaskFields = gql`
  fragment ProjectTaskFields on ProjectTask {
    taskId
    projectId
    title
    description
    status
    createdAt
    contextFiles { storedFilename displayName mimeType sizeBytes locator }
    updatedAt
    root { ...TaskRootFields }
    taskKey
    dependsOnTaskIds
    partOfTaskId
    comments { id createdAt text }
  }
  ${TaskRootFields}
`

export const GetProjectTasks = gql`
  query GetProjectTasks($projectId: String!) {
    projectTasks(projectId: $projectId) {
      ...ProjectTaskFields
    }
  }
  ${ProjectTaskFields}
`

export const GetTaskWorkerTasks = gql`
  query GetTaskWorkerTasks($agentRunIds: [String!]!, $teamRunIds: [String!]!) {
    taskWorkerTasks(agentRunIds: $agentRunIds, teamRunIds: $teamRunIds) {
      workerKind
      workerRunId
      task { taskId projectId title description status }
    }
  }
`

export const GetTasksWithoutProject = gql`
  query GetTasksWithoutProject {
    tasksWithoutProject {
      taskId
      description
      status
      referenceFiles
      createdAt
      updatedAt
      root { ...TaskRootFields }
    }
  }
  ${TaskRootFields}
`
