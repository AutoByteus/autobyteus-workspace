import type { UserActionRequest } from '@autobyteus/agent-presentation-contracts'

export type ListedUserActionRequest = { requestId: string; agentRunId: string; runIds: string[] }
export type UserActionRequestsMessage = {
  type: 'USER_ACTION_REQUESTS'
  payload: { requests: ListedUserActionRequest[] }
}
export type AskedUserAction = UserActionRequest & { id: string }
export type AnswerPart = { question: string; answer: string | null }
export type RequestDraft = {
  answers: Record<number, string | string[]>
  review: string
  changing: boolean
  sending: 'message' | 'answer' | null
  missing: number[]
  failed: string | null
}
