import { parseUserActionRequest } from '@autobyteus/agent-presentation-contracts'
import type { AgentRunState } from '~/types/agent/AgentRunState'
import type { ToolCallSegment } from '~/types/segments'
import type { AskedUserAction } from '~/types/userActionRequests'
import { toolResultRecord } from '~/utils/toolResultRecord'

export function requestFromArguments(toolName: string, args: unknown) {
  if (toolName !== 'request_user_action') return null
  try { return parseUserActionRequest(args) } catch { return null }
}

export function askedUserActionOf(segment: ToolCallSegment): AskedUserAction | null {
  if (segment.toolName !== 'request_user_action' || segment.status !== 'success') return null
  const id = toolResultRecord(segment.result)?.request_id
  if (typeof id !== 'string' || !/^ua_[a-f0-9]{10}$/.test(id)) return null
  const request = requestFromArguments(segment.toolName, segment.arguments)
  return request && { id, ...request }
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

/** A running call can stop a history search but cannot carry a form until it has this ID. */
export function requestRow(state: Pick<AgentRunState, 'conversation'>, id: string) {
  let running = false
  for (const message of state.conversation.messages) {
    if (message.type !== 'ai') continue
    for (const segment of message.segments) {
      if (segment.type !== 'tool_call' || segment.toolName !== 'request_user_action') continue
      const request = askedUserActionOf(segment)
      if (request?.id === id) return { kind: 'stands' as const, request }
      if (segment.result == null && !['error', 'denied', 'interrupted', 'success'].includes(segment.status)) running = true
    }
  }
  return { kind: running ? 'running' as const : 'missing' as const }
}

export function userMessageAfter(state: Pick<AgentRunState, 'conversation'>, id: string): boolean {
  let user = false
  for (const message of [...state.conversation.messages].reverse()) {
    if (message.type === 'user') user = true
    if (message.type === 'ai' && message.segments.some(segment => segment.type === 'tool_call' && askedUserActionOf(segment)?.id === id)) return user
  }
  return false
}
