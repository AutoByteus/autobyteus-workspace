import { defineStore } from 'pinia';
import type { RunHistoryWorkspaceGroup } from '~/stores/runHistoryTypes';

/**
 * Which runs were started in the Agent Builder (autobyteus-927): their rows stand below its menu item and not in
 * Workspaces or Runs. Told by both history reads (`noteListed`) and by the run stores at a start (`noteStarted`). It
 * asks nobody, so it imports no other store: the run stores and the lists ask it. Where a run was started never
 * changes, so a run once known here stays.
 */
export const useAgentBuilderRunsStore = defineStore('agentBuilderRuns', {
  state: () => ({
    runIds: {} as Record<string, true>,
  }),
  getters: {
    has: (state) => (runId: string): boolean => Boolean(state.runIds[runId]),
  },
  actions: {
    noteStarted(runId: string): void {
      this.runIds[runId] = true;
    },
    /** The rows of a history read, as they came. */
    noteListed(groups: readonly RunHistoryWorkspaceGroup[]): void {
      for (const workspace of groups) {
        for (const agent of workspace.agentDefinitions) {
          for (const run of agent.runs) if (run.startedInAgentBuilder) this.noteStarted(run.runId);
        }
        for (const team of workspace.teamDefinitions) {
          for (const run of team.runs) if (run.startedInAgentBuilder) this.noteStarted(run.teamRunId);
        }
      }
    },
  },
});
