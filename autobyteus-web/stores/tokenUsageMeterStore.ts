import type { RunStatusRunRef } from '@autobyteus/collaboration-stream-contracts';
import { defineStore } from 'pinia';
import { reactive } from 'vue';
import {
  GET_AGENT_ORG_RUN_TOKEN_USAGE,
  GET_AGENT_RUN_TOKEN_USAGE_SUMMARY,
  GET_TEAM_RUN_TOKEN_USAGE,
} from '~/graphql/queries/token_usage_meter_queries';
import type {
  GetAgentOrgRunTokenUsageQuery,
  GetAgentRunTokenUsageSummaryQuery,
  GetTeamRunTokenUsageQuery,
} from '~/generated/graphql';
import { liveRunSummary, toRunSummary } from '~/services/agentStreaming/tokenUsageRunSummaryMapper';
import { createTokenUsageCompactionMarks } from '~/stores/tokenUsageCompactionMarks';
import { createTokenUsageThroughput } from '~/stores/tokenUsageThroughput';
import type { TokenUsageRunSummary, TokenUsageUpdatedPayload } from '~/types/tokenUsageMeter';
import { getApolloClient } from '~/utils/apolloClient';

/** A node's answer for a run: its total, and the usage of each of its own agents with what that agent delegated. */
interface UsageAnswer { total: TokenUsageRunSummary; agents: Record<string, TokenUsageRunSummary> }

const keyOf = (ref: RunStatusRunRef): string => `${ref.kind}:${ref.runId}`;
/** A run nobody recorded usage of answers with an empty summary. */
const ifUsed = (summary: TokenUsageRunSummary | undefined): TokenUsageRunSummary | null => (summary && summary.revision > 0 ? summary : null);

const askUsage = async (ref: RunStatusRunRef): Promise<UsageAnswer> => {
  const client = getApolloClient();
  const fetchPolicy = 'network-only';
  if (ref.kind === 'agent') {
    const { data } = await client.query<GetAgentRunTokenUsageSummaryQuery>({
      query: GET_AGENT_RUN_TOKEN_USAGE_SUMMARY, variables: { runId: ref.runId }, fetchPolicy });
    const total = toRunSummary(data.getAgentRunTokenUsageSummary);
    return { total, agents: { [ref.runId]: total } };
  }
  const usage = ref.kind === 'agent_team'
    ? (await client.query<GetTeamRunTokenUsageQuery>({
      query: GET_TEAM_RUN_TOKEN_USAGE, variables: { teamRunId: ref.runId }, fetchPolicy })).data.getTeamRunTokenUsage
    : (await client.query<GetAgentOrgRunTokenUsageQuery>({
      query: GET_AGENT_ORG_RUN_TOKEN_USAGE, variables: { orgRunId: ref.runId }, fetchPolicy })).data.getAgentOrgRunTokenUsage;
  return { total: toRunSummary(usage.total), agents: Object.fromEntries(usage.agents.map((agent) => [agent.runId, toRunSummary(agent)])) };
};

/**
 * What the Token tab shows (autobyteus-687). The node makes every sum; this store holds the answer read last for an agent, a
 * Team or an Org, and each agent's own usage as its live events told it. It adds up nothing.
 */
export const useTokenUsageMeterStore = defineStore('tokenUsageMeter', () => {
  /** An agent's own usage, without what it delegated: of all its events, the one with the highest revision. */
  const live = reactive<Record<string, { summary: TokenUsageRunSummary; at: number }>>({});
  const answers = reactive<Record<string, UsageAnswer & { askedAt: number }>>({});
  /** `reading`, or `failed` when the last read failed; a run that was read has none. */
  const readStates = reactive<Record<string, 'reading' | 'failed'>>({});
  const reads = new Map<string, { again: boolean; done: Promise<void> }>();
  /** How many times an agent's view was replaced by its stream's snapshot. */
  const viewRevisions = reactive<Record<string, number>>({});
  /** Orders the live events and the questions of this page. */
  let clock = 0;
  const { clearOnLiveModelCall, ...compactionMarks } = createTokenUsageCompactionMarks();
  const throughput = createTokenUsageThroughput();

  /** Keeps an agent's own usage. An event that comes twice, late or on a second stream changes nothing. */
  function keep(summary: TokenUsageRunSummary): boolean {
    if (summary.revision <= (live[summary.runId]?.summary.revision ?? 0)) return false;
    live[summary.runId] = { summary, at: ++clock };
    return true;
  }

  function applyTokenUsageUpdated(update: TokenUsageUpdatedPayload): boolean {
    // TPS is decided per call on the server, whether the usage could be saved or not.
    throughput.record(update.run_id, update.output_throughput);
    if (!update.run_summary_after_event) return false;
    clearOnLiveModelCall(update.run_id, update.reports_model_call);
    return keep(liveRunSummary(update.run_summary_after_event));
  }

  /** Reads a run's usage. One question at a time per run: asked meanwhile, it asks once more afterwards. */
  function read(ref: RunStatusRunRef): Promise<void> {
    const key = keyOf(ref);
    const running = reads.get(key);
    if (running) { running.again = true; return running.done; }
    const entry = { again: true, done: Promise.resolve() };
    reads.set(key, entry);
    entry.done = (async () => {
      while (entry.again) {
        entry.again = false;
        readStates[key] = 'reading';
        const askedAt = clock;
        try {
          answers[key] = { ...await askUsage(ref), askedAt };
          delete readStates[key];
        } catch (error) {
          console.warn(`The usage of run '${ref.runId}' could not be read.`, error);
          readStates[key] = 'failed';
        }
      }
      reads.delete(key);
    })();
    return entry.done;
  }

  const totalOf = (ref: RunStatusRunRef): TokenUsageRunSummary | null => ifUsed(answers[keyOf(ref)]?.total);

  /**
   * What an agent of this run used with what it delegated: the node's sum. The agent's own live usage is newer than that sum
   * when nothing was delegated and its revision is higher. With delegated runs it is not the whole, and gives only the
   * latest prompt, which is always the agent's own.
   */
  function agentUsageOf(ref: RunStatusRunRef, agentRunId: string): TokenUsageRunSummary | null {
    const answer = answers[keyOf(ref)];
    if (!answer) return null;
    const sum = ifUsed(answer.agents[agentRunId]);
    const own = live[agentRunId];
    if (!own) return sum;
    if (!sum?.delegatedRunCount) return own.summary.revision > (sum?.revision ?? 0) ? own.summary : sum;
    if (own.at <= answer.askedAt) return sum;
    const { latestPromptTokens, effectiveContextWindowTokens, contextWindowUsagePercent, contextCompactionThresholdTokens, latestRuntimeKind } = own.summary;
    return { ...sum, latestPromptTokens, effectiveContextWindowTokens, contextWindowUsagePercent, contextCompactionThresholdTokens, latestRuntimeKind };
  }

  /** Why there is nothing to show for this run yet; `null` once it was read: older figures stay while it is read again. */
  const pendingStateOf = (ref: RunStatusRunRef): 'reading' | 'failed' | null => (answers[keyOf(ref)] ? null : readStates[keyOf(ref)] ?? null);

  /** An agent's view was replaced by its stream's snapshot: events may have been missed, so its usage is read again. */
  function viewReplaced(agentRunId: string): void { viewRevisions[agentRunId] = viewRevisionOf(agentRunId) + 1; }
  function viewRevisionOf(agentRunId: string): number { return viewRevisions[agentRunId] ?? 0; }

  return {
    ...compactionMarks,
    getRunTps: throughput.getRunTps,
    applyTokenUsageUpdated,
    read,
    totalOf,
    agentUsageOf,
    pendingStateOf,
    viewReplaced,
    viewRevisionOf,
  };
});
