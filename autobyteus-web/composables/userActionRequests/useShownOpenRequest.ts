import { computed } from 'vue'
import { useActiveContextStore } from '~/stores/activeContextStore'
import { askedUserActionOf } from '~/utils/userActionRequests/askedUserAction'

export type ShownOpenRequest = { id: string; row: 'shown' | 'missing' }

/** Only the monitor needs to locate the request in its loaded pages. */
export function useShownOpenRequest(runId: () => string) {
  const active = useActiveContextStore()
  return computed<ShownOpenRequest | null>(() => {
    const id = active.openRequestId
    const state = active.activeAgentContext?.state
    if (!id || !state || state.runId !== runId()) return null
    const shown = state.conversation.messages.some(message =>
      message.type === 'ai' && message.segments.some(segment => {
        if (segment.type !== 'tool_call' || segment.toolName !== 'request_user_action') return false
        if (segment.result != null) return askedUserActionOf(segment)?.id === id
        return !['error', 'denied', 'interrupted', 'success'].includes(segment.status)
      }))
    return { id, row: shown ? 'shown' : 'missing' }
  })
}
