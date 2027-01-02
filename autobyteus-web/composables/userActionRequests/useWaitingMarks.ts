import type { BuilderPageId } from '~/utils/builder/builderPages'
import { useBuilderRunListStore } from '~/stores/builderRunListStore'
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
  // A list's rows are read only while something waits: building them is not free.
  const waitsIn = (entries: () => readonly { runId: string }[], exceptAgentId?: string) =>
    requests.requests.some(request => request.agentRunId !== exceptAgentId &&
      entries().some(entry => request.runIds.includes(entry.runId)))
  const anyWaits = (exceptAgentId?: string) => waitsIn(() => useRunListStore().entries, exceptAgentId)
  /** The same over the conversations of the Agent Builder, which the run list does not have. */
  const anyBuilderWaits = (page: BuilderPageId, exceptAgentId?: string) => waitsIn(() => useBuilderRunListStore(page).entries, exceptAgentId)
  return { waitsAt, handAt, anyOf, sectionWaits, anyWaits, anyBuilderWaits }
}
