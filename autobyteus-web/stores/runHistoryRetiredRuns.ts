import { defineStore } from 'pinia';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { AgentTeamContext } from '~/types/agent/AgentTeamContext';
import { normalizeRootPath } from '~/stores/runHistoryReadModel';
import { useUserActionRequestsStore } from '~/stores/userActionRequestsStore';
import type { RunHistoryWorkspaceGroup } from '~/stores/runHistoryTypes';

/**
 * Where a run was listed. Agent history lists the newest runs per agent (`limitPerAgent`, or all when `null`) and every
 * older one that waits for the user (autobyteus-1016); team history lists all.
 */
type ListedRun = Readonly<{ kind: 'agent'; groupKey: string; createdAt: string }> | Readonly<{ kind: 'team' }>;
type AgentGroupWindow = Readonly<{ count: number; oldestCreatedAt: string }>;

const agentGroupKey = (workspaceRootPath: string, agentDefinitionId: string): string =>
  `${normalizeRootPath(workspaceRootPath)}\u0000${agentDefinitionId}`;

const readListing = (groups: readonly RunHistoryWorkspaceGroup[], limitPerAgent: number | null) => {
  const runs = new Map<string, ListedRun>();
  const windows = new Map<string, AgentGroupWindow>();
  for (const workspace of groups) {
    for (const agent of workspace.agentDefinitions) {
      const groupKey = agentGroupKey(workspace.workspaceRootPath, agent.agentDefinitionId);
      for (const run of agent.runs) runs.set(run.runId, { kind: 'agent', groupKey, createdAt: run.createdAt });
      // The window is the newest `limitPerAgent` runs only: an older run listed because it waits does not widen it.
      const newestFirst = agent.runs.map((run) => run.createdAt).sort((a, b) => b.localeCompare(a));
      const window = limitPerAgent === null ? newestFirst : newestFirst.slice(0, Math.max(limitPerAgent, 1));
      windows.set(groupKey, { count: window.length, oldestCreatedAt: window.at(-1) ?? '' });
    }
    for (const team of workspace.teamDefinitions) {
      for (const run of team.runs) runs.set(run.teamRunId, { kind: 'team' });
    }
  }
  return { runs, windows };
};

/**
 * A run absent from a read has left the history only if the read would have listed it: every team run is listed, and
 * every agent run when the read had no window (`null`); with a window, an agent run is listed only while it is among
 * the newest `limitPerAgent` runs of its agent (it may just have fallen out of that window, as when the window shrinks
 * from `null` to 6 on a view change), or waits for the user (`retiredRunIds` answers that one).
 */
const leftHistory = (run: ListedRun, windows: ReadonlyMap<string, AgentGroupWindow>, limitPerAgent: number | null): boolean => {
  if (run.kind === 'team' || limitPerAgent === null) return true;
  const window = windows.get(run.groupKey);
  return !window || window.count < Math.max(limitPerAgent, 1) || run.createdAt.localeCompare(window.oldestCreatedAt) > 0;
};

/**
 * Top-level run rows the sidebar no longer shows although this session still holds their contexts: a run a history
 * read listed is retired when a later read no longer lists it (and would have), e.g. deleted or archived from another
 * window or client, and shown again if a read lists it again. Runs no read has listed yet (drafts, runs created this
 * session) are never retired by this.
 */
export const useRunHistoryRetiredRunsStore = defineStore('runHistoryRetiredRuns', {
  state: () => ({
    departedRunIds: {} as Record<string, true>,
    /** Every run a read has listed and that has not left the history since. */
    listedRuns: {} as Record<string, ListedRun>,
    /** Listed runs the last read lacked although they have not left the history, as far as that read tells. */
    lackedRunIds: {} as Record<string, true>,
  }),
  getters: {
    /**
     * The departed runs, and the lacked runs that wait now: a read lists a waiting run whatever its age, so one it lacked
     * has left the history. Not stored: the read and the list of requests arrive apart (autobyteus-1016).
     */
    retiredRunIds: (state): ReadonlySet<string> => {
      const waiting = useUserActionRequestsStore().waitingRunIds;
      return new Set([...Object.keys(state.departedRunIds), ...Object.keys(state.lackedRunIds).filter((runId) => waiting.has(runId))]);
    },
  },
  actions: {
    reconcileHistoryRead(groups: readonly RunHistoryWorkspaceGroup[], limitPerAgent: number | null): void {
      const { runs, windows } = readListing(groups, limitPerAgent);
      const departed = { ...this.departedRunIds };
      const listed: Record<string, ListedRun> = {};
      const lacked: Record<string, true> = {};
      for (const [runId, run] of Object.entries(this.listedRuns)) {
        if (runs.has(runId)) continue;
        if (leftHistory(run, windows, limitPerAgent)) departed[runId] = true;
        else { listed[runId] = run; lacked[runId] = true; }
      }
      for (const [runId, run] of runs) {
        listed[runId] = run;
        delete departed[runId];
      }
      this.listedRuns = listed;
      this.departedRunIds = departed;
      this.lackedRunIds = lacked;
    },
  },
});

export type RunHistoryTopLevelSources = Readonly<{
  workspaceGroups: RunHistoryWorkspaceGroup[];
  agentContexts: Map<string, AgentContext>;
  teamContexts: AgentTeamContext[];
}>;

/** The history rows and contexts the sidebar builds its top-level rows from, without the retired runs. */
export const withoutRetiredRuns = (
  sources: RunHistoryTopLevelSources,
  retired: ReadonlySet<string>,
): RunHistoryTopLevelSources => {
  if (retired.size === 0) return sources;
  // A group left empty by the filter goes too (a read never lists an empty group).
  const withoutRetired = <G extends { runs: unknown[] }>(groups: G[], idOf: (run: G['runs'][number]) => string): G[] => groups.flatMap((group) => {
    const runs = group.runs.filter((run) => !retired.has(idOf(run)));
    if (runs.length === group.runs.length) return [group];
    return runs.length > 0 ? [{ ...group, runs }] : [];
  });
  return {
    workspaceGroups: sources.workspaceGroups.map((workspace) => ({
      ...workspace,
      agentDefinitions: withoutRetired(workspace.agentDefinitions, (run) => run.runId),
      teamDefinitions: withoutRetired(workspace.teamDefinitions, (run) => run.teamRunId),
    })),
    agentContexts: new Map([...sources.agentContexts].filter(([runId]) => !retired.has(runId))),
    teamContexts: sources.teamContexts.filter((context) => !retired.has(context.view.getRootTeamRunId())),
  };
};
