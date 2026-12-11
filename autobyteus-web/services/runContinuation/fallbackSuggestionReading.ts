import { FallbackLaunchSuggestion } from '~/graphql/queries/fallbackLaunchSuggestionQueries';
import { getApolloClient } from '~/utils/apolloClient';
import type { FailedLaunch } from './nodeReadingCatalog';

/**
 * Where the failed turn's agent could continue, by the node's own fallback choice (autobyteus-83 REQ-010): read when the
 * picker opens, listed first and preselected. Null when nothing fits or the node could not answer; never rejects, so a
 * missing suggestion leaves the picker with its list and no preselection.
 */
export const readFallbackSuggestion = async (agentDefinitionId: string, failed: FailedLaunch): Promise<FailedLaunch | null> => {
  try {
    const { data, errors } = await getApolloClient().query({
      query: FallbackLaunchSuggestion,
      variables: { agentDefinitionId, failedRuntimeKind: failed.runtimeKind, failedLlmModelIdentifier: failed.llmModelIdentifier },
      fetchPolicy: 'network-only',
    });
    if (errors?.length || !data.fallbackLaunchSuggestion) return null;
    const { runtimeKind, llmModelIdentifier } = data.fallbackLaunchSuggestion;
    return { runtimeKind, llmModelIdentifier };
  } catch (error) {
    console.warn(`The suggested model could not be read: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
};
