import { defineStore } from 'pinia'
import type { RunOwnerApplication } from '~/stores/runHistoryTypes'

/**
 * The application owner of each run this window opened (autobyteus-732, G), recorded where a run's configuration is
 * read to open it, so the run view is read-only however the run was opened: Agent activity, the run history or a link.
 */
export const useApplicationRunOwnersStore = defineStore('applicationRunOwners', {
  state: () => ({
    ownerByRunId: {} as Record<string, RunOwnerApplication | null>,
  }),
  actions: {
    record(runId: string, owner: RunOwnerApplication | null | undefined): void {
      this.ownerByRunId[runId] = owner ? { applicationId: owner.applicationId, name: owner.name } : null
    },
  },
})
