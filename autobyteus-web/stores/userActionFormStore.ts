import { defineStore } from 'pinia'
import { onScopeDispose, ref, watch } from 'vue'
import { useActiveContextStore } from './activeContextStore'
import { useUserActionAnswersStore } from './userActionAnswersStore'
import { requestRow, userMessageAfter } from '~/utils/userActionRequests/askedUserAction'

/** One form in the visible chat. The list and the call result arrive independently. */
export const useUserActionFormStore = defineStore('userActionForm', () => {
  const active = useActiveContextStore()
  const answers = useUserActionAnswersStore()
  const formRequestId = ref<string | null>(null)
  const settling = ref(false)
  const delay = 500
  let opening: ReturnType<typeof setTimeout> | undefined
  let settlingTimer: ReturnType<typeof setTimeout> | undefined
  let run: string | undefined
  let waiting: string | null = null
  let ready = false

  function clearForm() {
    clearTimeout(settlingTimer)
    formRequestId.value = null
    settling.value = false
  }

  function cancelOpening() {
    clearTimeout(opening)
    waiting = null
    ready = false
  }

  function update() {
    const context = active.activeAgentContext
    const runId = context?.state.runId
    const switched = run !== runId
    if (switched) {
      run = runId
      clearForm()
      cancelOpening()
    }
    if (!context || !runId) return
    const open = active.openRequestId
    const form = formRequestId.value
    if (form && answers.entries.get(form)?.draft.sending) return
    // Each form gets its entry before it can render. Delivery can end it independently of the list.
    if (!open || (form && !answers.entries.has(form))) clearForm()
    if (waiting !== open) cancelOpening()
    if (open && formRequestId.value !== open) {
      // Reopening a chat and replacing an existing form are immediate. For a first arrival
      // coalesce adjacent calls; the delay and the row's arrival can finish in either order.
      if (!waiting && !formRequestId.value) {
        waiting = open
        ready = switched
        if (!ready) opening = setTimeout(() => { ready = true; update() }, delay)
      }
      if (ready || formRequestId.value) {
        const row = requestRow(context.state, open)
        if (row.kind === 'stands') {
          cancelOpening()
          clearTimeout(settlingTimer)
          answers.draftOf(row.request, runId)
          formRequestId.value = open
          settling.value = true
          settlingTimer = setTimeout(() => { settling.value = false }, delay)
        }
      }
    }

    const words: string[] = []
    for (const [id, entry] of answers.entries) {
      if (entry.runId !== runId || id === formRequestId.value || id === open || entry.draft.sending) continue
      const typed = answers.end(id)
      if (!active.peer || (open && !userMessageAfter(context.state, id))) words.push(...typed)
    }
    if (words.length) context.requirement = [...words, ...(context.requirement ? [context.requirement] : [])].join('\n')
  }

  watch(() => {
    const state = active.activeAgentContext?.state
    const open = active.openRequestId
    const row = state && open && open !== formRequestId.value ? requestRow(state, open).kind : null
    const drafts = [...answers.entries.values()].filter(e => e.runId === state?.runId).map(e => e.draft.sending)
    return [state?.runId, open, row, drafts]
  }, update, { immediate: true })
  onScopeDispose(() => { cancelOpening(); clearForm() })
  return { formRequestId, settling }
})
