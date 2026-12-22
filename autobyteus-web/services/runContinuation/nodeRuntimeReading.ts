import { readonly, ref } from 'vue';
import { forgetAccountIdentities } from './nodeAccountIdentities';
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
const JUST_READ_MS = 2_000;
/** Which readings are current: each time they are forgotten, a new one begins. */
const generation = ref(0);
/** Changes when the node's readings are forgotten (a successful Use), so that what shows them reads again. */
export const nodeRuntimeReadingVersion = readonly(generation);
let retriedBinding: number | null = null;

let current: { report: AvailableAgentRuntimesReport; at: number; binding: number } | null = null;
let inFlight: { promise: Promise<AvailableAgentRuntimesReport | null>; binding: number } | null = null;

const fetchReading = async (binding: number, begun: number): Promise<AvailableAgentRuntimesReport | null> => {
  const node = useWindowNodeContextStore();
  try {
    if (!await node.waitForBoundBackendReady()) return null;
    const { data, errors } = await getApolloClient().query({
      query: AvailableAgentRuntimes, fetchPolicy: 'network-only', context: { queryDeduplication: false },
    });
    if (errors?.length) return null;
    const report = data.availableAgentRuntimes as AvailableAgentRuntimesReport;
    if (begun !== generation.value || node.bindingRevision !== binding) return null;
    forgetAccountIdentities();
    current = { report, at: Date.now(), binding };
    return report;
  } catch (error) {
    console.warn(`The node's runtimes could not be read: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
};

/** The node's runtimes now, or null when the node could not answer; never rejects. `force` skips the cached reading. */
export const readNodeRuntimes = (options: Readonly<{ force?: boolean; retryMismatch?: boolean }> = {}): Promise<AvailableAgentRuntimesReport | null> => {
  const binding = useWindowNodeContextStore().bindingRevision;
  if (inFlight && inFlight.binding === binding) return inFlight.promise;
  if (!options.force && current?.binding === binding && Date.now() - current.at < FRESH_MS) {
    // All mismatched cards in this window share one retry, even if mounted while scrolling.
    if (!options.retryMismatch || retriedBinding === binding || Date.now() - current.at < JUST_READ_MS)
      return Promise.resolve(current.report);
  }
  if (options.retryMismatch) retriedBinding = binding;
  const promise = fetchReading(binding, generation.value).finally(() => { if (inFlight?.promise === promise) inFlight = null; });
  inFlight = { promise, binding };
  return promise;
};

/** The models a runtime's entry lists, flat: an AutoByteus entry holds them per provider; an unknown reading holds none. */
const modelsOf = (entry: AvailableAgentRuntimesReport['agentRuntimes'][number]): readonly AvailableModel[] => {
  const lists = 'providers' in entry ? entry.providers.map((provider) => provider.models) : [entry.models];
  return lists.flatMap((models) => typeof models === 'string' ? [] : models);
};

/** ISO deadline, null if unknown, undefined if a card needs a different account's reading. */
export const resetOf = (report: AvailableAgentRuntimesReport | null, runtimeKind: string, llmModelIdentifier: string, identityId?: string, accountCount?: number): string | null | undefined => {
  if (!report) return null;
  for (const entry of report.agentRuntimes) {
    if (entry.runtime !== runtimeKind) continue;
    if (identityId) {
      if (!('accountIdentityId' in entry) || entry.accountIdentityId !== identityId) return undefined;
    } else if (accountCount != null && accountCount > 1) return null;
    const blocked = modelsOf(entry).find((model) => model.id === llmModelIdentifier)?.blocked;
    if (blocked?.until) return blocked.until;
  }
  return null;
};

/** A successful Use also invalidates a request still running on the previous account. */
export const forgetNodeRuntimeReading = (): void => { generation.value++; forgetAccountIdentities(); current = null; inFlight = null; retriedBinding = null; };
