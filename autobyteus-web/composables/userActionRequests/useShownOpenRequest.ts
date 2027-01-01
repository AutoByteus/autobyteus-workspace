import { computed } from 'vue'
import { useActiveContextStore } from '~/stores/activeContextStore'
import { requestRow } from '~/utils/userActionRequests/askedUserAction'

export type ShownOpenRequest = { id: string; row: 'shown' | 'missing' }

/** Only the monitor needs to locate the request in its loaded pages. */
export function useShownOpenRequest(runId: () => string) {
  const active = useActiveContextStore()
  return computed<ShownOpenRequest | null>(() => {
    const id = active.openRequestId
    const state = active.activeAgentContext?.state
    if (!id || !state || state.runId !== runId()) return null
    return { id, row: requestRow(state, id).kind === 'missing' ? 'missing' : 'shown' }
  })
}
