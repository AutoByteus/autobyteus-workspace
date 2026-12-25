import gql from 'graphql-tag';
import { USAGE_FIGURES_FIELDS } from './usage_figures_fragment';

/** The runs with usage in these UTC days, a Team with its members; each with the figures of its whole life. */
export const GET_TOKEN_USAGE_TASK_STATISTICS = gql`
  ${USAGE_FIGURES_FIELDS}
  fragment TokenUsageTaskStatisticsRowFields on TokenUsageTaskStatisticsRowGraphql {
    rowId
    rowKind
    runId
    rootTeamRunId
    displayName
    summary
    createdAt
    createdTimeSource
    figures { ...UsageFiguresFields }
  }
  query GetTokenUsageTaskStatisticsInPeriod($startDate: String!, $endDate: String!) {
    tokenUsageTaskStatisticsInPeriod(startDate: $startDate, endDate: $endDate) {
      countsFrom
      rows {
        ...TokenUsageTaskStatisticsRowFields
        children { ...TokenUsageTaskStatisticsRowFields }
      }
    }
  }
`;
