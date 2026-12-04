import { computed, ref, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { AgentRunHistoryPage } from '~/graphql/queries/runHistoryQueries';
import type { AgentRunHistoryPageQuery } from '~/generated/graphql';
import { getApolloClient } from '~/utils/apolloClient';
import { agentRunIdOf, type AgentRunReadSubject } from '~/types/agent/agentRunReadSubject';
import { parseServerMessage } from './protocol/messageParser';
import { foldAgentFrames } from './agentStreamMessageProjector';
import { firstShownTurnId, putEarlierPageFirst, trimToHistoryWindow } from './historyWindow';
import { renewViewSnapshot } from './agentRunStreamReconnection';

/** The whole turns before a view's first shown turn, as the node answers them (C-4): their frames, and what lies before. */
export type EarlierHistoryPage = Readonly<{ frames: readonly unknown[]; earlier: string | null }>;
export type FetchEarlierHistoryPage = (subject: AgentRunReadSubject, before: string, beforeTurnId: string) => Promise<EarlierHistoryPage>;

/** The read's `root`: a member names its Team or Org (autobyteus-688 C-4, C-6). */
const rootOf = (subject: AgentRunReadSubject) => subject.kind === 'teamMember' ? { kind: 'agent_team', runId: subject.teamRunId }
  : subject.kind === 'agentOrgMember' ? { kind: 'agent_org', runId: subject.orgRunId } : null;

export const fetchEarlierHistoryPage: FetchEarlierHistoryPage = async (subject, before, beforeTurnId) => {
  const response = await getApolloClient().query<AgentRunHistoryPageQuery>({ query: AgentRunHistoryPage, fetchPolicy: 'network-only',
    variables: { agentRunId: agentRunIdOf(subject), root: rootOf(subject), before, beforeTurnId } });
  if (response.errors?.length) throw new Error(response.errors.map((error: { message: string }) => error.message).join(', '));
  const page = response.data.agentRunHistoryPage;
  return { frames: page.frames, earlier: page.earlier ?? null };
};

/** The node's answer when the run's stored history changed since the view read it (rewritten or compacted). */
const isExpired = (error: unknown): boolean => String(error instanceof Error ? error.message : error).includes('HISTORY_PAGE_EXPIRED');

/**
 * Puts an earlier page into a view (C-4): its frames are folded into a fresh view of the same run, by the same handlers,
 * and its rows and Activity are put before the view's. The view keeps its pages until it returns to its latest edge.
 */
export const applyEarlierHistoryPage = (context: AgentContext, page: EarlierHistoryPage): void => {
  const runId = context.state.runId;
  // A fresh view of the run under its own key, so its Activity is collected apart from the run's.
  const pageKey = `${runId}\u0000earlier`;
  const activities = useAgentActivityStore();
  activities.clearActivities(pageKey);
  const fresh = new AgentContext(context.config, new AgentRunState(pageKey, { ...context.state.conversation, id: pageKey, messages: [] }));
  // Every page frame passes the stream's strict message parser, as a snapshot's frames do.
  foldAgentFrames(fresh, page.frames.map((frame) => parseServerMessage(JSON.stringify(frame))));
  putEarlierPageFirst(context.state.conversation, fresh.state.conversation);
  activities.putEarlierActivitiesFirst(runId, activities.getActivities(pageKey));
  activities.clearActivities(pageKey);
  // The cursor has no position (DEC-015): the view keeps its own; a page with nothing before it shows the beginning.
  if (page.earlier) context.state.historyCursor = page.earlier;
  context.state.historyBeginningShown = page.earlier === null;
  context.state.earlierPagesLoaded = true;
  context.state.markEventMonitorPresentationChanged();
};

/** The view returns to its latest edge (the arrow): its pages go and it takes its window again (C-5). */
export const returnToLatestHistory = (context: AgentContext): void => {
  if (!context.state.earlierPagesLoaded) return;
  context.state.earlierPagesLoaded = false;
  context.state.historyBeginningShown = false;
  trimToHistoryWindow(context.state.conversation);
  useAgentActivityStore().returnActivitiesToWindow(context.state.runId);
  context.state.markEventMonitorPresentationChanged();
};

/** `renewing`: the cursor expired and the view's stream is taking a new snapshot (C-4). */
export type EarlierHistoryState = 'idle' | 'loading' | 'error' | 'renewing';

/**
 * A view's earlier history (autobyteus-688 C-4, DEC-006): scrolling up reads the whole turns before its first shown turn
 * and puts them into the one conversation. A run on a peer node keeps its trace there: it has no earlier pages here.
 * A cursor the node calls expired (the run's history changed since: a runtime switch, a compaction) is dropped and the
 * view takes a new snapshot (C-4): its window and a fresh cursor. A view with no stream (a stopped run's is closed) is
 * not renewed here: reopening it reads again.
 */
export const useEarlierHistory = (input: {
  context: MaybeRefOrGetter<AgentContext | null>;
  subject: MaybeRefOrGetter<AgentRunReadSubject>;
  fetchPage?: FetchEarlierHistoryPage;
  renewSnapshot?: (context: AgentContext) => boolean;
}) => {
  const state = ref<EarlierHistoryState>('idle');
  const errorMessage = ref('');
  const fetchPage = input.fetchPage ?? fetchEarlierHistoryPage;
  const renewSnapshot = input.renewSnapshot ?? renewViewSnapshot;
  let request = 0;
  const canLoadEarlier = computed(() => {
    const context = toValue(input.context);
    return Boolean(context && context.state.historyCursor && !context.state.historyBeginningShown && toValue(input.subject).kind !== 'peerRun'
      && firstShownTurnId(context.state.conversation) && state.value !== 'loading');
  });

  const loadEarlier = async (): Promise<void> => {
    const context = toValue(input.context);
    const before = context?.state.historyCursor ?? null;
    const beforeTurnId = context ? firstShownTurnId(context.state.conversation) : null;
    if (!context || !before || !beforeTurnId || !canLoadEarlier.value) return;
    const mine = ++request;
    state.value = 'loading';
    errorMessage.value = '';
    try {
      const page = await fetchPage(toValue(input.subject), before, beforeTurnId);
      if (mine !== request || toValue(input.context) !== context) return;
      applyEarlierHistoryPage(context, page);
      state.value = 'idle';
    } catch (error) {
      if (mine !== request) return;
      errorMessage.value = error instanceof Error ? error.message : String(error);
      if (!isExpired(error)) {
        state.value = 'error';
        return;
      }
      if (context.state.historyCursor === before) context.state.historyCursor = null;
      state.value = renewSnapshot(context) ? 'renewing' : 'idle';
    }
  };

  const backToLatest = (): void => {
    request += 1;
    const context = toValue(input.context);
    if (context) returnToLatestHistory(context);
    if (state.value !== 'renewing') state.value = 'idle';
  };

  // Another view (another run, or the same run's new context): its own history.
  watch(() => toValue(input.context), () => { request += 1; state.value = 'idle'; errorMessage.value = ''; });
  // The new snapshot replaced the view (its window, its cursor): the renewal is done.
  watch(() => toValue(input.context)?.state.conversation, () => { if (state.value === 'renewing') state.value = 'idle'; });

  return { state, errorMessage, canLoadEarlier, loadEarlier, retry: loadEarlier, backToLatest };
};
