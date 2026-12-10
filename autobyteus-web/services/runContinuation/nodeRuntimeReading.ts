import { AvailableAgentRuntimes } from '~/graphql/queries/availableAgentRuntimesQueries';
import { getApolloClient } from '~/utils/apolloClient';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import type { AvailableAgentRuntimesReport, AvailableModel } from '~/types/availableAgentRuntimes';

/**
 * The node's reading of what each runtime can run now (autobyteus-83 DS-008), read when a failed-turn card is shown and
 * when its model picker opens: one reading serves every card on the screen, and a reading is current for half a minute.
 * A reset time is never stored with the failure (DEC-010), so the card reads it here.
 */
const FRESH_MS = 30_000;

let current: { report: AvailableAgentRuntimesReport; at: number; binding: number } | null = null;
let inFlight: { promise: Promise<AvailableAgentRuntimesReport | null>; binding: number } | null = null;

const fetchReading = async (binding: number): Promise<AvailableAgentRuntimesReport | null> => {
  const node = useWindowNodeContextStore();
  try {
    if (!await node.waitForBoundBackendReady()) return null;
    const { data, errors } = await getApolloClient().query({
      query: AvailableAgentRuntimes, fetchPolicy: 'network-only', context: { queryDeduplication: false },
    });
    if (errors?.length) return null;
    const report = data.availableAgentRuntimes as AvailableAgentRuntimesReport;
    if (node.bindingRevision === binding) current = { report, at: Date.now(), binding };
    return report;
  } catch (error) {
    console.warn(`The node's runtimes could not be read: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
};

/** The node's runtimes now, or null when the node could not answer; never rejects. `force` skips the cached reading. */
export const readNodeRuntimes = (options: Readonly<{ force?: boolean }> = {}): Promise<AvailableAgentRuntimesReport | null> => {
  const binding = useWindowNodeContextStore().bindingRevision;
  if (!options.force && current && current.binding === binding && Date.now() - current.at < FRESH_MS) return Promise.resolve(current.report);
  if (inFlight && inFlight.binding === binding) return inFlight.promise;
  const promise = fetchReading(binding).finally(() => { if (inFlight?.promise === promise) inFlight = null; });
  inFlight = { promise, binding };
  return promise;
};

/** The models a runtime's entry lists, flat: an AutoByteus entry holds them per provider; an unknown reading holds none. */
const modelsOf = (entry: AvailableAgentRuntimesReport['agentRuntimes'][number]): readonly AvailableModel[] => {
  const lists = 'providers' in entry ? entry.providers.map((provider) => provider.models) : [entry.models];
  return lists.flatMap((models) => typeof models === 'string' ? [] : models);
};

/** When the model's block ends (ISO-8601), or null when the node's reading does not know it. */
export const resetOf = (report: AvailableAgentRuntimesReport | null, runtimeKind: string, llmModelIdentifier: string): string | null => {
  if (!report) return null;
  for (const entry of report.agentRuntimes) {
    if (entry.runtime !== runtimeKind) continue;
    const blocked = modelsOf(entry).find((model) => model.id === llmModelIdentifier)?.blocked;
    if (blocked?.until) return blocked.until;
  }
  return null;
};

/** Forgets the cached reading (a test, or a node switch that did not change the binding). */
export const forgetNodeRuntimeReading = (): void => { current = null; inFlight = null; };
