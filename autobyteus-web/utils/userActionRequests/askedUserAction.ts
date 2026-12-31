import { parseUserActionRequest } from '@autobyteus/agent-presentation-contracts'
import type { AgentRunState } from '~/types/agent/AgentRunState'
import type { ToolCallSegment } from '~/types/segments'
import type { AskedUserAction } from '~/types/userActionRequests'
import { toolResultRecord } from '~/utils/toolResultRecord'

export function askedUserActionOf(segment: ToolCallSegment): AskedUserAction | null {
  if (segment.toolName !== 'request_user_action' || segment.status !== 'success') return null
  const id = toolResultRecord(segment.result)?.request_id
  if (typeof id !== 'string' || !/^ua_[a-f0-9]{10}$/.test(id)) return null
  try { return { id, ...parseUserActionRequest(segment.arguments) } } catch { return null }
}

/** A peer's chat is the only evidence we have. Its node, not ours, owns its waiting list. */
export function requestOpenInChat(state: Pick<AgentRunState, 'conversation' | 'pendingMessages'>): string | null {
  if (state.pendingMessages.length) return null
  const { messages } = state.conversation
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i]!
    if (message.type === 'user') return null
    if (message.type !== 'ai') continue
    for (let j = message.segments.length - 1; j >= 0; j--) {
      const segment = message.segments[j]!
      if (segment.type !== 'tool_call') continue
      const request = askedUserActionOf(segment)
      if (request) return request.id
    }
  }
  return null
}
