import { defineStore } from 'pinia'
import { reactive } from 'vue'
import type { AskedUserAction, RequestDraft } from '~/types/userActionRequests'

/** What the user typed belongs to the request, not the current view or the message box. */
export const useUserActionAnswersStore = defineStore('userActionAnswers', () => {
  const entries = reactive(new Map<string, { runId: string; request: AskedUserAction; draft: RequestDraft }>())
  const draftOf = (request: AskedUserAction, runId: string): RequestDraft => {
    if (!entries.has(request.id)) entries.set(request.id, {
      runId, request, draft: { answers: {}, review: '', changing: false, sending: null, missing: [], failed: null },
    })
    return entries.get(request.id)!.draft
  }
  /** A replacement preserves typed words only. Picks and untouched suggestions are not text edits. */
  function end(id: string): string[] {
    const entry = entries.get(id)
    if (!entry) return []
    entries.delete(id)
    const { request, draft } = entry
    if (request.action === 'review' && draft.changing && draft.review.trim()) return [draft.review]
    if (request.action !== 'answer_questions') return []
    return request.questions.flatMap((_, i) => {
      const answer = draft.answers[i]
      return typeof answer === 'string' && answer.trim() ? [answer] : []
    })
  }
  return { entries, draftOf, end }
})
