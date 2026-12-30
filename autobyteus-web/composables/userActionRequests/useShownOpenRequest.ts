import { computed, type Ref } from 'vue'
import { useUserActionRequestsStore } from '~/stores/userActionRequestsStore'
import type { ActiveAgentWorkspaceTarget } from '~/types/workspace/activeAgentWorkspaceTarget'
import { askedUserActionOf, requestOpenInChat } from '~/utils/userActionRequests/askedUserAction'

export type ShownOpenRequest = { id: string; row: 'shown' | 'missing' }

export function useShownOpenRequest(target: Ref<ActiveAgentWorkspaceTarget | null>) {
  const requests = useUserActionRequestsStore()
  const peer = computed(() => target.value?.browse.kind === 'peerRun')
  const peerRequest = computed(() => peer.value ? requestOpenInChat(target.value!.context.state) : null)
  const openId = computed(() => {
    const current = target.value
    if (!current || current.access === 'read_only') return null
    if (peer.value) return peerRequest.value && !requests.answeredHere.has(peerRequest.value) ? peerRequest.value : null
    return requests.requests.find(r => r.agentRunId === current.context.state.runId)?.requestId ?? null
  })
  const openRequest = computed<ShownOpenRequest | null>(() => {
    const id = openId.value
    if (!id) return null
    const shown = target.value!.context.state.conversation.messages.some(message =>
      message.type === 'ai' && message.segments.some(segment => segment.type === 'tool_call' &&
        segment.toolName === 'request_user_action' && (askedUserActionOf(segment)?.id === id ||
          (segment.result == null && !['error', 'denied', 'interrupted', 'success'].includes(segment.status)))))
    return { id, row: shown ? 'shown' : 'missing' }
  })
  return { peer, peerRequest, openId, openRequest }
}
