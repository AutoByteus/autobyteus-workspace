import { isFeatureAvailableInRuntime } from '~/utils/mobileFeatureGates';
import { pageForMark, type BuilderPageId } from '~/utils/builder/builderPages';
import { defineStore } from 'pinia';
import type { RunHistoryWorkspaceGroup } from '~/stores/runHistoryTypes';

/**
 * Which runs were started in a builder page: their rows stand below its menu item and not in
 * Workspaces or Runs. Told by both history reads (`noteListed`) and by the run stores at a start (`noteStarted`). It
 * asks nobody, so it imports no other store: the run stores and the lists ask it. Where a run was started never
 * changes, so a run once known here stays.
 */
export const useBuilderRunsStore = defineStore('builderRuns', {
  state: () => ({
    runIds: {} as Record<string, BuilderPageId>,
  }),
  getters: {
    pageOf: (state) => (runId: string): BuilderPageId | null => {
      const page = state.runIds[runId];
      return page && isFeatureAvailableInRuntime(page) ? page : null;
    },
  },
  actions: {
    noteStarted(runId: string, page: BuilderPageId): void {
      this.runIds[runId] = page;
    },
    /** The rows of a history read, as they came. */
    noteListed(groups: readonly RunHistoryWorkspaceGroup[]): void {
      for (const workspace of groups) {
        for (const agent of workspace.agentDefinitions) {
          for (const run of agent.runs) if (run.builderPage) this.noteStarted(run.runId, pageForMark(run.builderPage));
        }
        for (const team of workspace.teamDefinitions) {
          for (const run of team.runs) if (run.builderPage) this.noteStarted(run.teamRunId, pageForMark(run.builderPage));
        }
      }
    },
  },
});
