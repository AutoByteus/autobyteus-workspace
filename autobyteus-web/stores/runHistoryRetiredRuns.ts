import { defineStore } from 'pinia';
import type { AgentContext } from '~/types/agent/AgentContext';
import type { AgentTeamContext } from '~/types/agent/AgentTeamContext';
import { normalizeRootPath } from '~/stores/runHistoryReadModel';
import type { RunHistoryWorkspaceGroup } from '~/stores/runHistoryTypes';

/**
 * Where a run was listed. Agent history can have a window; team history lists all runs, and so does agent history for a
 * run of the Agent Builder (autobyteus-927: the server keeps it outside the limit).
 */
type ListedRun = Readonly<{ kind: 'windowed'; groupKey: string; createdAt: string }> | Readonly<{ kind: 'always' }>;
type AgentGroupWindow = Readonly<{ count: number; oldestCreatedAt: string }>;

const agentGroupKey = (workspaceRootPath: string, agentDefinitionId: string): string =>
  `${normalizeRootPath(workspaceRootPath)}\u0000${agentDefinitionId}`;

const readListing = (groups: readonly RunHistoryWorkspaceGroup[], limitPerAgent: number | null) => {
  const runs = new Map<string, ListedRun>();
  const windows = new Map<string, AgentGroupWindow>();
  for (const workspace of groups) {
    for (const agent of workspace.agentDefinitions) {
      const groupKey = agentGroupKey(workspace.workspaceRootPath, agent.agentDefinitionId);
      for (const run of agent.runs) {
        runs.set(run.runId, run.startedInAgentBuilder ? { kind: 'always' } : { kind: 'windowed', groupKey, createdAt: run.createdAt });
      }
      // The window is the newest `limitPerAgent` runs only: extra older rows do not widen it, nor do the Agent Builder's.
      const newestFirst = agent.runs.filter((run) => !run.startedInAgentBuilder).map((run) => run.createdAt)
        .sort((a, b) => b.localeCompare(a));
      const window = limitPerAgent === null ? newestFirst : newestFirst.slice(0, Math.max(limitPerAgent, 1));
      windows.set(groupKey, { count: window.length, oldestCreatedAt: window.at(-1) ?? '' });
    }
    for (const team of workspace.teamDefinitions) {
      for (const run of team.runs) runs.set(run.teamRunId, { kind: 'always' });
    }
  }
  return { runs, windows };
};

/**
 * A run absent from a read has left the history only if the read would have listed it: every run listed `always`, and
 * every agent run when the read had no window (`null`). With a window, only the newest `limitPerAgent` runs are
 * guaranteed to be listed. An older run may just have fallen out of the window, e.g. on switching views.
 */
const leftHistory = (run: ListedRun, windows: ReadonlyMap<string, AgentGroupWindow>, limitPerAgent: number | null): boolean => {
  if (run.kind === 'always' || limitPerAgent === null) return true;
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
  }),
  getters: {
    retiredRunIds: (state): ReadonlySet<string> => new Set(Object.keys(state.departedRunIds)),
  },
  actions: {
    reconcileHistoryRead(groups: readonly RunHistoryWorkspaceGroup[], limitPerAgent: number | null): void {
      const { runs, windows } = readListing(groups, limitPerAgent);
      const departed = { ...this.departedRunIds };
      const listed: Record<string, ListedRun> = {};
      for (const [runId, run] of Object.entries(this.listedRuns)) {
        if (runs.has(runId)) continue;
        if (leftHistory(run, windows, limitPerAgent)) departed[runId] = true;
        else listed[runId] = run;
      }
      for (const [runId, run] of runs) {
        listed[runId] = run;
        delete departed[runId];
      }
      this.listedRuns = listed;
      this.departedRunIds = departed;
    },
  },
});

export type RunHistoryTopLevelSources = Readonly<{
  workspaceGroups: RunHistoryWorkspaceGroup[];
  agentContexts: Map<string, AgentContext>;
  teamContexts: AgentTeamContext[];
}>;

/** The history rows and contexts of the runs `keeps` accepts. */
export const onlyRuns = (
  sources: RunHistoryTopLevelSources,
  keeps: (runId: string) => boolean,
): RunHistoryTopLevelSources => {
  // A group left empty by the filter goes too (a read never lists an empty group).
  const filtered = <G extends { runs: unknown[] }>(groups: G[], idOf: (run: G['runs'][number]) => string): G[] => groups.flatMap((group) => {
    const runs = group.runs.filter((run) => keeps(idOf(run)));
    if (runs.length === group.runs.length) return [group];
    return runs.length > 0 ? [{ ...group, runs }] : [];
  });
  return {
    workspaceGroups: sources.workspaceGroups.map((workspace) => ({
      ...workspace,
      agentDefinitions: filtered(workspace.agentDefinitions, (run) => run.runId),
      teamDefinitions: filtered(workspace.teamDefinitions, (run) => run.teamRunId),
    })),
    agentContexts: new Map([...sources.agentContexts].filter(([runId]) => keeps(runId))),
    teamContexts: sources.teamContexts.filter((context) => keeps(context.view.getRootTeamRunId())),
  };
};

/** The history rows and contexts the sidebar builds its top-level rows from, without the retired runs. */
export const withoutRetiredRuns = (
  sources: RunHistoryTopLevelSources,
  retired: ReadonlySet<string>,
): RunHistoryTopLevelSources => (retired.size === 0 ? sources : onlyRuns(sources, (runId) => !retired.has(runId)));
