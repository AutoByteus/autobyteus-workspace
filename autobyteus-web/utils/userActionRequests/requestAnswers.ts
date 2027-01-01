import type { UserActionQuestion, UserActionRequest } from '@autobyteus/agent-presentation-contracts'
import type { AnswerPart, RequestDraft } from '~/types/userActionRequests'

type Translate = (key: string, values?: Record<string, string | number>) => string

export const requestName = (request: UserActionRequest, t: Translate): string => {
  if (request.action === 'other') return request.action_name
  if (request.action === 'answer_questions') {
    return request.questions.length === 1 ? request.questions[0]!.text : t('userRequest.answer_questions.many', { count: request.questions.length })
  }
  const linkCount = request.links?.length ?? 0
  const fileCount = request.reference_files?.length ?? 0
  const links = linkCount && t(linkCount === 1 ? 'userRequest.oneLink' : 'userRequest.links', { count: linkCount })
  const files = fileCount && t(fileCount === 1 ? 'userRequest.oneFile' : 'userRequest.files', { count: fileCount })
  return links && files ? t('userRequest.reviewBoth', { links, files }) : t('userRequest.review', { items: links || files })
}

/** Only an untouched question shows the suggestion. Empty text and an empty selection are edits. */
export function answerOf(question: UserActionQuestion, draft: RequestDraft, index: number) {
  const suggestion = question.recommended
  return draft.answers[index] ?? (question.choices ? (suggestion ? [suggestion] : []) : suggestion ?? '')
}

export function partsToSend(request: UserActionRequest, draft: RequestDraft, t: Translate, scope: 'all' | 'own'): AnswerPart[] {
  if (request.action === 'answer_questions') {
    const parts = request.questions.map((question, index) => {
      const value = scope === 'own' ? draft.answers[index] : answerOf(question, draft, index)
      const answer = Array.isArray(value) ? value.join(t('userRequest.listSeparator')) : value?.trim()
      return { question: question.text, answer: answer || null }
    })
    return scope === 'all' || parts.some(part => part.answer) ? parts : []
  }
  if (request.action === 'review' && draft.changing && draft.review.trim()) {
    return [{ question: requestName(request, t), answer: draft.review.trim() }]
  }
  return []
}
