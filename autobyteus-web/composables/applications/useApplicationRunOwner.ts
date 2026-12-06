import { useApplicationRunOwnersStore } from '~/stores/applicationRunOwnersStore'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import type { RunOwnerApplication } from '~/stores/runHistoryTypes'

/**
 * The installed application that started a run (autobyteus-732, G): recorded when the run was opened, else its
 * run-history row. Its run view is read-only and its row has no delete. Agent and team runs (by the team's run ID)
 * alike; null for the user's own runs and after the application is removed.
 */
export const useApplicationRunOwner = () => {
  const owners = useApplicationRunOwnersStore()
  const runHistoryStore = useRunHistoryStore()
  const applicationOwnerOfRun = (runId: string | null | undefined): RunOwnerApplication | null => {
    if (!runId) return null
    if (runId in owners.ownerByRunId) return owners.ownerByRunId[runId] ?? null
    for (const group of runHistoryStore.workspaceGroups) {
      for (const agent of group.agentDefinitions) {
        const run = agent.runs.find((item) => item.runId === runId)
        if (run) return run.application ?? null
      }
      for (const team of group.teamDefinitions) {
        const run = team.runs.find((item) => item.teamRunId === runId)
        if (run) return run.application ?? null
      }
    }
    return null
  }
  /** The installed application whose folder this is (H), from the run history's workspace groups. */
  const applicationOwnerOfFolder = (rootPath: string): RunOwnerApplication | null =>
    runHistoryStore.workspaceGroups.find((group) => group.workspaceRootPath === rootPath)?.application ?? null
  return { applicationOwnerOfRun, applicationOwnerOfFolder }
}
