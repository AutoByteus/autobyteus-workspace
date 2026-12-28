import gql from 'graphql-tag';
import { RUNTIME_MODEL_USAGE_FIELDS } from './usage_figures_fragment';

export const TOKEN_USAGE_RUN_SUMMARY_FIELDS = gql`
  ${RUNTIME_MODEL_USAGE_FIELDS}
  fragment TokenUsageRunSummaryFields on TokenUsageRunSummaryGraphql {
    runId
    delegatedRunCount
    grossInputTokens
    outputTokens
    cacheReadInputTokenRate
    cacheState
    billedCost
    unbilledApiPriceCost
    otherCost
    unpricedTokens
    runtimeModels {
      ...RuntimeModelUsageFields
    }
    latestPromptTokens
    effectiveContextWindowTokens
    contextWindowUsagePercent
    contextCompactionThresholdTokens
    latestRuntimeKind
    hasCacheWriteRateAssumption
    revision
  }
`;

/** Any agent, with every run it delegated at any depth. */
export const GET_AGENT_RUN_TOKEN_USAGE_SUMMARY = gql`
  ${TOKEN_USAGE_RUN_SUMMARY_FIELDS}
  query GetAgentRunTokenUsageSummary($runId: String!) {
    getAgentRunTokenUsageSummary(runId: $runId) {
      ...TokenUsageRunSummaryFields
    }
  }
`;

/** A Team's total, and each of its own agents with what it delegated. */
export const GET_TEAM_RUN_TOKEN_USAGE = gql`
  ${TOKEN_USAGE_RUN_SUMMARY_FIELDS}
  query GetTeamRunTokenUsage($teamRunId: String!) {
    getTeamRunTokenUsage(teamRunId: $teamRunId) {
      total { ...TokenUsageRunSummaryFields }
      agents { ...TokenUsageRunSummaryFields }
    }
  }
`;

/** An Org's total, and each of its own agents with what it delegated. */
export const GET_AGENT_ORG_RUN_TOKEN_USAGE = gql`
  ${TOKEN_USAGE_RUN_SUMMARY_FIELDS}
  query GetAgentOrgRunTokenUsage($orgRunId: String!) {
    getAgentOrgRunTokenUsage(orgRunId: $orgRunId) {
      total { ...TokenUsageRunSummaryFields }
      agents { ...TokenUsageRunSummaryFields }
    }
  }
`;
