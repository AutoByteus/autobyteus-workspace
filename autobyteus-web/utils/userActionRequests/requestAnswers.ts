import type { UserActionRequest } from '@autobyteus/agent-presentation-contracts'
import type { AnswerPart, RequestDraft } from '~/types/userActionRequests'

type Translate = (key: string, values?: Record<string, string | number>) => string

/** The name on the card: AutoByteus's own words; the question itself when it is the only one; the agent's words for `other`. */
export const requestName = (request: UserActionRequest, t: Translate): string => {
  if (request.action === 'other') return request.action_name
  if (request.action === 'answer_questions' && request.questions.length === 1) return request.questions[0]!.text
  const count = request.action === 'answer_questions' ? request.questions.length : request.reference_files.length
  return t(`userRequest.${request.action}.${count === 1 ? 'one' : 'many'}`, { count })
}

/** The closed line: what the agent asked, without the questions. */
export const askedLine = (request: UserActionRequest, t: Translate): string => {
  if (request.action === 'other') return t('userRequest.asked.other', { name: request.action_name })
  const count = request.action === 'answer_questions' ? request.questions.length : request.reference_files.length
  return t(`userRequest.asked.${request.action}.${count === 1 ? 'one' : 'many'}`, { count })
}

/** One question's answer as he reads it in the message, or '' while it is empty. */
export const answerText = (draft: RequestDraft, index: number, t: Translate): string => {
  const answer = draft.answers[index]
  return Array.isArray(answer) ? answer.join(t('userRequest.listSeparator')) : (answer ?? '').trim()
}

/** What he filled in so far, as the lines of his message; unanswered questions are left out. */
export const filledIn = (request: UserActionRequest, draft: RequestDraft, t: Translate): AnswerPart[] => {
  if (request.action === 'answer_questions') {
    return request.questions.flatMap((question, index) => {
      const answer = answerText(draft, index, t)
      return answer ? [{ question: question.text, answer }] : []
    })
  }
  if (request.action === 'review_files') return draft.changing && draft.review.trim() ? [{ question: requestName(request, t), answer: draft.review.trim() }] : []
  return []
}
