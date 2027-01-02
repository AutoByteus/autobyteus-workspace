import { useApplicationStore } from '~/stores/applicationStore'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import type { RunningApplication, RunningApplicationState, RunningApplicationsMessage } from '~/types/runningApplications'

/**
 * The node's running applications (autobyteus-732, record F), from `/ws/applications/running`: the running rows, the
 * strip dot, the chips, the bar's count and the Stop dialog's count read it. The web never infers "running" from its own
 * pages (DEC-008).
 */
export const useRunningApplicationsStore = defineStore('runningApplications', () => {
  const applications = ref<Record<string, RunningApplication>>({})
  const stoppedApplicationIds = ref<readonly string[]>([])
  /** Whether this window has the node's first list: until then a route alone decides nothing (SR-005). */
  const received = ref(false)
  /** The node instance of the last list; kept while the feed is released, so a later first list still compares. */
  const lastNodeInstanceId = ref<string | null>(null)
  /**
   * How many times the node restarted since this window knew it (autobyteus-781): a list whose node instance ID differs
   * from the last list's. The first list is not a restart. The phone closes its kept page on it; the desktop ignores it.
   */
  const nodeRestarts = ref(0)
  const catalogRevision = ref<number | null>(null)
  // Revisions start at zero on each node start. A restart can therefore repeat the same number.
  const catalogVersion = computed(() => catalogRevision.value === null ? null : {
    nodeInstanceId: lastNodeInstanceId.value, revision: catalogRevision.value,
  })

  const stateOf = (applicationId: string): RunningApplicationState | null => applications.value[applicationId]?.state ?? null
  /** Running for the marks and Stop: ready or stopping (a starting app has no running row yet). */
  const isRunning = (applicationId: string): boolean => {
    const state = stateOf(applicationId)
    return state === 'RUNNING' || state === 'STOPPING'
  }
  const runningIds = computed(() => Object.keys(applications.value).filter(isRunning))
  /**
   * Shown and running: the app this window shows, with a ready page, running on the node and not being stopped. Only
   * such an app may open outside links or dictate.
   */
  const isShownAndRunning = (applicationId: string): boolean => {
    const host = useApplicationHostStore()
    return host.shownApplicationId === applicationId
      && host.launches[applicationId]?.status === 'ready'
      && stateOf(applicationId) === 'RUNNING'
      && !(host.stopPending && host.stopRequestApplicationId === applicationId)
  }
  const workingCountOf = (applicationId: string): number => applications.value[applicationId]?.workingAgentCount ?? 0
  /**
   * Changes whenever the app's state, working count or Agent activity revision does (a deleted run, autobyteus-80): an
   * open Agent activity list refetches on it.
   */
  const revisionOf = (applicationId: string): string =>
    `${stateOf(applicationId) ?? 'NONE'}:${workingCountOf(applicationId)}:${applications.value[applicationId]?.agentActivityRevision ?? 0}`

  const applyMessage = (message: RunningApplicationsMessage): void => {
    applications.value = Object.fromEntries(message.payload.applications.map((item) => [item.applicationId, item]))
    stoppedApplicationIds.value = [...message.payload.stoppedApplicationIds]
    received.value = true
    const nodeInstanceId = message.payload.nodeInstanceId
    if (lastNodeInstanceId.value !== null && lastNodeInstanceId.value !== nodeInstanceId) nodeRestarts.value += 1
    const revision = message.payload.installedApplicationsRevision
    if (catalogRevision.value !== revision || lastNodeInstanceId.value !== nodeInstanceId) {
      const catalog = useApplicationStore()
      if (catalog.hasFetched || catalog.loading) void catalog.fetchApplications(true).catch(() => { /* catalog holds the error */ })
      catalogRevision.value = revision
    }
    lastNodeInstanceId.value = nodeInstanceId
    // Pages close only for apps the user stopped (SR-004): a failed or crashed backend keeps its page.
    const host = useApplicationHostStore()
    for (const applicationId of stoppedApplicationIds.value) host.closePage(applicationId)
  }

  /** The window was bound to another node: nothing is known until its first list. */
  const reset = (): void => {
    applications.value = {}
    stoppedApplicationIds.value = []
    received.value = false
    lastNodeInstanceId.value = null
    catalogRevision.value = null
  }

  return {
    applications,
    stoppedApplicationIds,
    received,
    nodeRestarts,
    catalogVersion,
    stateOf,
    isRunning,
    isShownAndRunning,
    runningIds,
    workingCountOf,
    revisionOf,
    applyMessage,
    reset,
  }
})
