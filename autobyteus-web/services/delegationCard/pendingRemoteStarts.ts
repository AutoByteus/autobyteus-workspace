import { CancelPendingRemoteStart, StartPendingRemoteStart } from '~/graphql/mutations/pendingRemoteStartsMutations';
import { PendingRemoteStartsQuery, RemoteLaunchOptionsQuery } from '~/graphql/queries/pendingRemoteStartsQueries';
import type { AvailableAgentRuntimesReport } from '~/types/availableAgentRuntimes';
import { getApolloClient } from '~/utils/apolloClient';

export type RemoteLaunchSuggestion = Readonly<{
  runtimeKind: string;
  llmModelIdentifier: string;
  llmConfig: Record<string, unknown> | null;
  /** `model_router`, `agent_history` or `node_fallback`. */
  proposedBy: string;
  reason: string | null;
}>;

export type RemoteLaunchNeed = Readonly<{
  address: string;
  name: string;
  /** `no_usable_default`, `router_failed` or `auto_approve_off`. */
  why: string;
  detail: string;
  suggestion: RemoteLaunchSuggestion | null;
}>;

/** A delegation held at the delegation card (autobyteus-771 UC-007). */
export type PendingRemoteStart = Readonly<{
  id: string;
  at: string;
  node: string;
  address: string;
  target: string;
  status: 'WAITING' | 'STARTING' | 'STARTED' | 'CANCELLED';
  needsLaunch: readonly RemoteLaunchNeed[];
  startedRunId: string | null;
  lastError: string | null;
  noticeUndelivered: string | null;
}>;

/** One launch the person chose for an agent that needs one. */
export type ChosenRemoteLaunch = Readonly<{
  address: string;
  runtimeKind: string;
  llmModelIdentifier: string;
  llmConfig: Record<string, unknown> | null;
}>;

/** What Start or Cancel did: the card as it stands now, or why nothing changed. */
export type PendingStartAction = Readonly<{ pendingStart: PendingRemoteStart | null; refusal: string | null }>;

/** How often a card that is waiting or starting reads again: another screen may act first (the first action wins). */
export const PENDING_START_POLL_MS = 5000;

const messageOf = (error: unknown): string => error instanceof Error ? error.message : String(error);

/** The held delegation by its `pending_start_id`, among the delegating agent's; null when it is not there or unreadable. */
export const readPendingRemoteStart = async (agentRunId: string, pendingStartId: string): Promise<PendingRemoteStart | null> => {
  try {
    const { data, errors } = await getApolloClient().query({
      query: PendingRemoteStartsQuery, variables: { agentRunId }, fetchPolicy: 'network-only',
    });
    if (errors?.length) return null;
    return (data?.pendingRemoteStarts as PendingRemoteStart[] | undefined)?.find((start) => start.id === pendingStartId) ?? null;
  } catch (error) {
    console.warn(`The delegation card could not be read: ${messageOf(error)}`);
    return null;
  }
};

/** The other node's runtimes now, or its words for why they could not be read. */
export const readRemoteLaunchOptions = async (pendingStartId: string, runtime?: string): Promise<Readonly<{ report: AvailableAgentRuntimesReport | null; error: string | null }>> => {
  try {
    const { data, errors } = await getApolloClient().query({
      query: RemoteLaunchOptionsQuery, variables: { pendingId: pendingStartId, runtime }, fetchPolicy: 'network-only',
    });
    if (errors?.length) return { report: null, error: errors.map((error) => error.message).join(' ') };
    const answer = data.remoteLaunchOptions;
    return { report: (answer.report as AvailableAgentRuntimesReport | null) ?? null, error: answer.error ?? null };
  } catch (error) {
    return { report: null, error: messageOf(error) };
  }
};

const act = async (mutation: typeof StartPendingRemoteStart, variables: Record<string, unknown>, field: string): Promise<PendingStartAction> => {
  try {
    const { data } = await getApolloClient().mutate({ mutation, variables });
    return data[field] as PendingStartAction;
  } catch (error) {
    return { pendingStart: null, refusal: messageOf(error) };
  }
};

export const startPendingRemoteStart = (pendingStartId: string, launches: readonly ChosenRemoteLaunch[]): Promise<PendingStartAction> =>
  act(StartPendingRemoteStart, { pendingId: pendingStartId, launches }, 'startPendingRemoteStart');

export const cancelPendingRemoteStart = (pendingStartId: string): Promise<PendingStartAction> =>
  act(CancelPendingRemoteStart, { pendingId: pendingStartId }, 'cancelPendingRemoteStart');
