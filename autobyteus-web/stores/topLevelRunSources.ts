import { useAgentBuilderRunsStore } from '~/stores/agentBuilderRunsStore';
import { useAgentContextsStore } from '~/stores/agentContextsStore';
import { useAgentTeamContextsStore } from '~/stores/agentTeamContextsStore';
import { useDelegatedRunsStore } from '~/stores/delegatedRunsStore';
import { onlyRuns, useRunHistoryRetiredRunsStore, withoutRetiredRuns, type RunHistoryTopLevelSources } from '~/stores/runHistoryRetiredRuns';
import { flattenWorkspaceAgentRuns, flattenWorkspaceTeamRuns } from '~/stores/runHistoryStoreSupport';
import type { RunHistoryWorkspaceGroup } from '~/stores/runHistoryTypes';
import { isFeatureAvailableInRuntime } from '~/utils/mobileFeatureGates';

/** The runs by the place that lists them. */
export type RunSourcesByPlace = Readonly<{
  /** Workspaces, Runs and the phone. */
  ordinary: RunHistoryTopLevelSources;
  /** Below the Agent Builder's menu item. */
  agentBuilder: RunHistoryTopLevelSources;
}>;

/**
 * The history rows and open contexts every run list builds its top-level rows from: the desktop's navigation and the
 * phone's run tree (autobyteus-461 CR-461-053). Without the runs another window or client retired, and without a
 * delegated run opened from its delegator's view (`delegatedRunsStore`): it is listed under that view, so its open
 * context joins the list only when the list itself has the run (DS-11, CR-461-044). A run started in the Agent Builder is
 * in that place's set only (autobyteus-927); the phone has no such page, so there every run is ordinary. Reads stores, so
 * a computed that calls it follows them.
 */
export const topLevelRunSources = (workspaceGroups: RunHistoryWorkspaceGroup[]): RunSourcesByPlace => {
  const delegated = useDelegatedRunsStore();
  const listedAgentRuns = new Set(flattenWorkspaceAgentRuns(workspaceGroups).map((run) => run.runId));
  const listedTeamRuns = new Set(flattenWorkspaceTeamRuns(workspaceGroups).map((team) => team.teamRunId));
  const sources = withoutRetiredRuns({
    workspaceGroups,
    agentContexts: new Map([...useAgentContextsStore().runs].filter(([runId]) => listedAgentRuns.has(runId) || !delegated.ownsAgentRun(runId))),
    teamContexts: (useAgentTeamContextsStore().allTeamRuns ?? []).filter((team) => {
      const teamRunId = team.view.getRootTeamRunId();
      return listedTeamRuns.has(teamRunId) || !delegated.ownsTeamRun(teamRunId);
    }),
  }, useRunHistoryRetiredRunsStore().retiredRunIds);
  const builderRuns = useAgentBuilderRunsStore();
  const pageAvailable = isFeatureAvailableInRuntime('agentBuilder');
  const ofAgentBuilder = (runId: string): boolean => pageAvailable && builderRuns.has(runId);
  return {
    ordinary: onlyRuns(sources, (runId) => !ofAgentBuilder(runId)),
    agentBuilder: onlyRuns(sources, ofAgentBuilder),
  };
};
