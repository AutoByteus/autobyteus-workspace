import type { BuilderPageId } from '~/utils/builder/builderPages';
import { builderConversationStatus } from './builderConversationStatus';
import { defineStore } from 'pinia';
import { computed, reactive } from 'vue';
import { agentRunBackgroundTasks, teamRunBackgroundTasks, teamRunStatus } from '~/stores/runRowStatus';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import { topLevelRunSources } from '~/stores/topLevelRunSources';
import { useUserActionRequestsStore } from '~/stores/userActionRequestsStore';
import { agentActivityPresentation } from '~/utils/agentActivityPresentation';
import { buildRunListEntries, type RunListEntry } from '~/utils/runListProjection';
import { displayedRunStatus } from '~/utils/runStatusDisplay';
import { teamActivityOf } from '~/utils/workspaceTeamAggregateStatus';

/** How many of the newest conversations stand on the page whatever they do. */
export const BUILDER_ROWS_NEWEST = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

/** From where the rows are looked at. */
export type BuilderRowsView = Readonly<{
  /** The user is in a builder page: on its page, or in one of its conversations. */
  inPlace: boolean;
  /** The open conversation; null when none is open. */
  openRunId: string | null;
  /** He asked for the earlier ones. */
  earlierShown: boolean;
  now: number;
}>;

/** Working is what the row's dot shows: starting, running, or running background tasks. */
const isWorking = (entry: RunListEntry): boolean => {
  if (entry.kind === 'org') return false;
  const activity = entry.kind === 'team'
    ? teamActivityOf(teamRunStatus(entry.team), teamRunBackgroundTasks(entry.team))
    : builderConversationStatus(entry.runId, displayedRunStatus(entry.run.currentStatus, entry.run.lastTurnFailed),
      agentRunBackgroundTasks(entry.runId));
  const { kind } = agentActivityPresentation(activity);
  return kind === 'initializing' || kind === 'running' || kind === 'background';
};

/**
 * The conversations of a builder page (autobyteus-927): the rows below its menu item, newest first, and which of them
 * stand. It has the list's shape the app's disclosure and selection code takes, so opening, folding and members are the
 * app's own. Like the Runs view it reads the history `runHistoryStore` holds and never the server.
 */
const runList = (page: BuilderPageId) => defineStore('builderRunList:' + page, () => {
  const runHistory = useRunHistoryStore();
  const requests = useUserActionRequestsStore();
  // A click can precede delegation. Keep it across parts and drawer remounts, not across restarts.
  const unfolded = reactive(new Set<string>());

  const entries = computed<RunListEntry[]>(() => {
    const builder = topLevelRunSources(runHistory.workspaceGroups).forPage(page);
    return buildRunListEntries({
      workspaceGroups: builder.workspaceGroups,
      agentContexts: builder.agentContexts,
      agentAvatarByDefinitionId: runHistory.agentAvatarByDefinitionId,
      teamNodes: runHistory.getBuilderTeamNodes(page),
      agentOrgHistory: [],
    });
  });

  /**
   * Those that work and those that wait for him, always. In the place also the newest ones and the open one, and all once
   * he asked for the earlier ones; elsewhere also those of the last day.
   */
  const standing = (view: BuilderRowsView): RunListEntry[] => entries.value.filter((entry, index) => {
    if (isWorking(entry) || requests.isWaiting(entry.runId)) return true;
    if (!view.inPlace) return view.now - Date.parse(entry.lastActivityAt) < DAY_MS;
    return view.earlierShown || index < BUILDER_ROWS_NEWEST || entry.runId === view.openRunId;
  });

  /** For the disclosure code: the open conversation always stands, so there is no fold to open. */
  const showRun = (_runId: string): void => undefined;

  return { entries, standing, isWorking, showRun, unfolded };
});

export const useBuilderRunListStore = (page: BuilderPageId) => runList(page)();
