import { defineStore } from 'pinia'
import { reactive } from 'vue'
import type { AskedUserAction, RequestDraft } from '~/types/userActionRequests'

/** What the user typed belongs to the request, not the current view or the message box. */
export const useUserActionAnswersStore = defineStore('userActionAnswers', () => {
  const entries = reactive(new Map<string, { request: AskedUserAction; draft: RequestDraft }>())
  const draftOf = (request: AskedUserAction): RequestDraft => {
    if (!entries.has(request.id)) entries.set(request.id, {
      request, draft: { answers: {}, review: '', changing: false, sending: false, missing: [], failed: null },
    })
    return entries.get(request.id)!.draft
  }
  return { entries, draftOf }
})
