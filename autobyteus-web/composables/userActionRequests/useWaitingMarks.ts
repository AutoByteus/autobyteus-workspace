import { useRunListStore } from '~/stores/runListStore'
import { useUserActionRequestsStore } from '~/stores/userActionRequestsStore'
import { sectionRunIds } from '~/utils/sectionRunIds'

/** Only a folded row speaks for the agents underneath it. */
export function useWaitingMarks() {
  const requests = useUserActionRequestsStore()
  const waitsAt = (id?: string | null) => !!id && requests.isWaiting(id)
  const handAt = (id?: string | null, folded = false) => folded
    ? waitsAt(id)
    : requests.requests.some(request => request.agentRunId === id)
  const anyOf = (runIds: readonly string[]) => runIds.some(waitsAt)
  const sectionWaits = (...args: Parameters<typeof sectionRunIds>) => anyOf(sectionRunIds(...args))
  const anyWaits = (exceptAgentId?: string) => {
    return requests.requests.some(request => request.agentRunId !== exceptAgentId &&
      useRunListStore().entries.some(entry => request.runIds.includes(entry.runId)))
  }
  return { waitsAt, handAt, anyOf, sectionWaits, anyWaits }
}
