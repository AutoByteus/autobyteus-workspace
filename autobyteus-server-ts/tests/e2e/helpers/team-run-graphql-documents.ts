export const E2E_TEAM_RUN_RESUME_CONFIG_DOCUMENT = `
  query E2eTeamRunResumeConfig($teamRunId: String!) {
    getTeamRunResumeConfig(teamRunId: $teamRunId) {
      teamRunId
      isActive
      executionTree
    }
  }
`;

/** A run's stored window, read as a view reads it (autobyteus-688 DEC-014); a Team member names its Team as its `root`. */
export const E2E_AGENT_RUN_HISTORY_WINDOW_DOCUMENT = `
  query E2eAgentRunHistoryWindow($agentRunId: String!, $root: AgentRunHistoryRoot) {
    agentRunHistoryPage(agentRunId: $agentRunId, root: $root) {
      frames
      earlier
    }
  }
`;

export const E2E_TEAM_MEMBER_RUN_MEMORY_VIEW_DOCUMENT = `
  query E2eTeamMemberRunMemoryView(
    $teamRunId: String!
    $agentRunId: String!
    $rawTraceLimit: Int = 300
  ) {
    getTeamMemberRunMemoryView(
      teamRunId: $teamRunId
      agentRunId: $agentRunId
      includeRawTraces: true
      rawTraceLimit: $rawTraceLimit
    ) {
      rawTraces {
        traceType
        sourceEvent
        toolName
        toolCallId
        toolArgs
        toolResult
        toolError
      }
    }
  }
`;
