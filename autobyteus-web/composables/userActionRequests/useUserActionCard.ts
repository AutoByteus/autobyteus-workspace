import { computed, nextTick, reactive, useId, type ComputedRef, type Ref } from 'vue'
import type { UserActionQuestion as RequestQuestion } from '@autobyteus/agent-presentation-contracts'
import type { AskedUserAction } from '~/types/userActionRequests'
import { useActiveContextStore } from '~/stores/activeContextStore'
import { useUserActionAnswersStore } from '~/stores/userActionAnswersStore'
import { MessageNotDeliveredError } from '~/services/runSubmission/messageNotDelivered'
import { withAnswers } from '~/utils/userActionRequests/answerMessage'
import { useUserActionFormStore } from '~/stores/userActionFormStore'
import { answerOf, partsToSend, requestName } from '~/utils/userActionRequests/requestAnswers'
import { useLocalization } from '~/composables/useLocalization'
import { useRightSideTabs } from '~/composables/useRightSideTabs'
import { useComputerFocus } from '~/composables/useComputerFocus'
import { useMobileNavigation } from '~/composables/mobile/useMobileNavigation'
import { useWorkspaceToolReveal } from '~/composables/layout/useWorkspaceToolReveal'
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime'
import { determineFilePreviewType } from '~/utils/fileExplorer/fileTypePolicy'
import type { ConversationFileLink } from '~/utils/eventMonitorFilePaths/absoluteFilePathAction'

/**
 * what the card of an open request does, whatever it looks like: picking, writing, what
 * is missing, Send, the files, the agent's computer. The `…Attrs` give a control its state, its keys and its words for a
 * screen reader; the card gives it its look.
 */
type Options = {
  request: ComputedRef<AskedUserAction>
  runId: () => string
  root: Ref<HTMLElement | null>
  openFile: (action: ConversationFileLink) => void
}

export const useUserActionCard = ({ request, runId, root, openFile: emitFile }: Options) => {
  const active = useActiveContextStore()
  const answers = useUserActionAnswersStore()
  const { t } = useLocalization()
  const phone = isMobileRemoteAccessRuntime()
  const titleId = `user-request-${useId()}`
  const questionId = (index: number) => `${titleId}-q${index}`
  const fieldId = (index: number) => `${titleId}-f${index}`
  const missingId = (index: number) => `${titleId}-m${index}`

  const questions = computed<RequestQuestion[]>(() => (request.value.action === 'answer_questions' ? request.value.questions : []))
  const review = computed(() => request.value.action === 'review')
  const files = computed(() => request.value.action === 'review' ? request.value.reference_files ?? [] : [])
  const links = computed(() => request.value.action === 'review' ? request.value.links ?? [] : [])
  const description = computed(() => request.value.action === 'answer_questions' ? null : request.value.description)
  const computerId = computed(() => (!active.peer && request.value.action === 'other' ? request.value.computer_id ?? null : null))
  const name = computed(() => requestName(request.value, t))
  const single = computed(() => questions.value.length === 1)
  const form = useUserActionFormStore()
  const draft = computed(() => answers.draftOf(request.value, runId()))
  const sending = computed(() => draft.value.sending === 'answer')
  const busy = computed(() => Boolean(draft.value.sending || active.submissionPending || active.activeWorkspaceTarget?.access === 'read_only'
    || active.openRequestId !== request.value.id))
  const valueOf = (index: number) => answerOf(questions.value[index]!, draft.value, index)
  const suggested = (index: number) => questions.value[index]?.recommended && !(index in draft.value.answers)
  const markId = (index: number) => `${titleId}-recommended${index}`

  const isMissing = (index: number) => draft.value.missing.includes(index)
  const isAnswered = (index: number) => {
    const answer = valueOf(index)
    return Array.isArray(answer) ? answer.length > 0 : Boolean(answer?.trim())
  }
  const isPicked = (index: number, choice: string) => {
    const answer = valueOf(index)
    return Array.isArray(answer) && answer.includes(choice)
  }
  const missing = computed(() => questions.value.flatMap((question, index) => (question.optional || isAnswered(index) ? [] : [index])))
  /** Whether pressing Send sends: every answer that is needed is there. With only optional ones it sends "No answer". */
  const ready = computed(() => {
    if (questions.value.length) return !missing.value.length
    return !draft.value.changing || Boolean(draft.value.review.trim())
  })

  // --- Picking and writing ---
  const answered = (index: number) => { draft.value.missing = draft.value.missing.filter((item) => item !== index); draft.value.failed = null }
  const pick = (index: number, choice: string, keep = false) => {
    const { choices = [], multiple } = questions.value[index]!
    const before = choices.filter((item) => isPicked(index, item))
    if (keep && before.includes(choice)) {
      // Confirming the suggested choice makes it the user's answer even though the pick looks the same.
      draft.value.answers[index] = before
      return
    }
    const next = before.includes(choice) ? before.filter((item) => item !== choice) : multiple ? [...before, choice] : [choice]
    // In the order the agent listed them, whatever the order he picked them in.
    draft.value.answers[index] = choices.filter((item) => next.includes(item))
    answered(index)
  }
  /** A click picks. A second one takes the answer away only where he may leave it out or pick several; the second of a double click does nothing. */
  let last = { choice: '', at: 0 }
  const clickChoice = (event: MouseEvent, index: number, choice: string) => {
    const now = { choice: `${index} ${choice}`, at: Date.now() }
    const double = event.detail > 0 && last.choice === now.choice && (event.detail > 1 || now.at - last.at < 500)
    last = event.detail ? now : { choice: '', at: 0 }
    if (!double) pick(index, choice, !(questions.value[index]!.multiple || questions.value[index]!.optional))
  }
  /** Enter picks, and on a picked choice it goes on as in a field; Space presses the choice. */
  const onChoiceKey = (event: KeyboardEvent, index: number, choice: string) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (event.repeat) return
      if (isPicked(index, choice)) goOn(index)
      else pick(index, choice)
    } else if (!questions.value[index]!.multiple) moveChoice(event, index)
  }
  const moveChoice = (event: KeyboardEvent, index: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    const choices = questions.value[index]?.choices ?? []
    if (!step) return
    event.preventDefault()
    const button = event.currentTarget as HTMLButtonElement
    const buttons = [...(button.closest('[role="radiogroup"]')?.querySelectorAll<HTMLButtonElement>('[role="radio"]') ?? [])]
    const next = (buttons.indexOf(button) + step + choices.length) % choices.length
    pick(index, choices[next]!, true)
    buttons[next]?.focus()
  }
  const grow = (field: HTMLTextAreaElement) => { field.style.height = 'auto'; if (field.scrollHeight) field.style.height = `${field.scrollHeight}px` }
  const vAutoGrow = { mounted: grow, updated: grow }
  let cleared: { index: number; at: number } | null = null
  const fieldAt = (index: number) => root.value?.querySelector<HTMLTextAreaElement>(`textarea[data-question="${index}"]`)
  const clear = (index: number) => {
    draft.value.answers[index] = ''
    answered(index)
    cleared = { index, at: Date.now() }
    fieldAt(index)?.focus({ preventScroll: true })
  }
  const restore = async (index: number, event: MouseEvent) => {
    if (event.detail && cleared?.index === index && Date.now() - cleared.at < 500) return
    delete draft.value.answers[index]
    answered(index)
    if (phone) return
    await nextTick()
    const field = fieldAt(index)
    if (field) {
      field.focus({ preventScroll: true })
      field.setSelectionRange(field.value.length, field.value.length)
    }
  }

  /** To the next question, and from the last one Send. */
  const goOn = (index: number) => {
    const next = [...(root.value?.querySelectorAll<HTMLElement>('textarea, [role="radio"][tabindex="0"], [role="checkbox"]') ?? [])].find((stop) => Number(stop.dataset.question) > index)
    if (next) next.focus()
    else void submit()
  }
  /** Enter in a field goes on; Shift+Enter is a new line. On the phone it is a new line, as in the message box. */
  const onEnter = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || phone) return
    event.preventDefault()
    if (!event.repeat) goOn(Number((event.target as HTMLElement).dataset.question))
  }

  const describedBy = (index: number) => (isMissing(index) ? missingId(index) : undefined)
  const groupAttrs = (index: number) => {
    const question = questions.value[index]!
    if (!question.choices) return { 'data-testid': 'user-request-question' }
    return {
      'role': question.multiple ? 'group' : 'radiogroup', 'aria-labelledby': questionId(index), 'aria-describedby': describedBy(index),
      'aria-invalid': isMissing(index) || undefined, 'aria-required': question.multiple || question.optional ? undefined : true, 'data-testid': 'user-request-question',
    }
  }
  const choiceAttrs = (index: number, choice: string) => {
    const { choices = [], multiple } = questions.value[index]!
    const stop = Math.max(0, choices.findIndex((item) => isPicked(index, item)))
    return {
      'type': 'button' as const, 'role': multiple ? 'checkbox' : 'radio', 'aria-checked': isPicked(index, choice), 'aria-describedby': describedBy(index),
      'tabindex': multiple || choices[stop] === choice ? 0 : -1, 'disabled': Boolean(draft.value.sending), 'data-question': index, 'data-testid': 'user-request-choice',
      'onClick': (event: MouseEvent) => clickChoice(event, index, choice), 'onKeydown': (event: KeyboardEvent) => onChoiceKey(event, index, choice),
    }
  }
  const fieldAttrs = (index: number) => {
    const review = !questions.value.length
    return {
      'id': fieldId(index), 'rows': 1, 'value': review ? draft.value.review : String(valueOf(index)), 'disabled': Boolean(draft.value.sending),
      'aria-invalid': isMissing(index) || undefined, 'aria-describedby': suggested(index) ? markId(index) : describedBy(index), 'aria-required': questions.value[index]?.optional ? undefined : true,
      'data-question': index, 'data-testid': 'user-request-field',
      'onInput': (event: Event) => {
        const field = event.target as HTMLTextAreaElement
        if (review) draft.value.review = field.value
        else draft.value.answers[index] = field.value
        answered(index)
        grow(field)
      },
      'onKeydown': onEnter,
    }
  }

  // --- Files and the computer ---
  const fileName = (path: string) => path.split(/[\\/]/).filter(Boolean).at(-1) ?? path
  const fileAttrs = (path: string) => ({
    'type': 'button' as const, 'title': path, 'aria-label': t('userRequest.openFile', { name: fileName(path) }), 'data-testid': 'user-request-file',
    'onClick': () => emitFile({ kind: 'absolute', id: path, rawCandidate: path, normalizedCandidate: path, sourceKind: 'inline-code', displayLabel: fileName(path), previewType: determineFilePreviewType(path) } as ConversationFileLink),
  })
  const { setActiveTab } = useRightSideTabs()
  const revealTool = useWorkspaceToolReveal()
  const { openComputer } = useComputerFocus()
  const phoneNavigation = phone ? useMobileNavigation() : null
  const show = () => {
    if (!computerId.value) return
    if (phoneNavigation) void phoneNavigation.openComputer(computerId.value)
    else void openComputer(computerId.value, (tab) => (revealTool ? revealTool(tab) : setActiveTab(tab)))
  }

  // --- The two ways of a review ---
  const keepSendInView = async () => {
    await nextTick()
    root.value?.querySelector('[data-send-row]')?.scrollIntoView({ block: 'nearest' })
  }
  /** Opens the field, or goes back to the two ways; what he typed stays until he sends something. */
  const toggleChange = async () => {
    draft.value.changing = !draft.value.changing
    draft.value.missing = []
    draft.value.failed = null
    if (draft.value.changing) await focusQuestion(0)
    else { await nextTick(); root.value?.querySelector<HTMLElement>('[data-testid="user-request-change"]')?.focus({ preventScroll: true }) }
    await keepSendInView()
  }

  // --- Send ---
  const focusQuestion = async (index: number) => {
    await nextTick()
    const field = root.value?.querySelector<HTMLElement>(`textarea[data-question="${index}"], [data-question="${index}"][tabindex="0"]`)
    field?.focus({ preventScroll: true })
    field?.closest('[data-testid="user-request-question"]')?.scrollIntoView({ block: 'nearest' })
  }
  const submit = async () => {
    const asked = request.value
    if (form.settling || busy.value) return
    const parts = partsToSend(asked, draft.value, t, 'all')
    draft.value.missing = asked.action === 'review' && draft.value.changing && !parts.length ? [0] : missing.value
    if (draft.value.missing.length) { void focusQuestion(draft.value.missing[0]!); return }
    if (!parts.length) parts.push({ question: name.value, answer: t(review.value ? 'userRequest.looksGood' : 'userRequest.done') })
    const mine = draft.value
    mine.failed = null
    try {
      const outcome = await active.sendAnswer(runId(), withAnswers('', parts))
      if (outcome !== 'delivered') mine.failed = t('userRequest.notSent')
    } catch (error) {
      mine.failed = error instanceof MessageNotDeliveredError
        ? t(error.certainty === 'unknown' ? 'userRequest.unknown' : 'userRequest.notSent')
        : error instanceof Error && error.message || t('userRequest.notSent')
    } finally {
      if (mine.failed) void keepSendInView()
    }
  }

  return reactive({
    settling: computed(() => form.settling), sending, suggested, clear, restore, markId, valueOf, review, links, description,
    t, phone, busy, titleId, questionId, fieldId, missingId, request, questions, files, computerId, name, single, draft, missing, ready,
    isMissing, isAnswered, isPicked, pick, groupAttrs, choiceAttrs, fieldAttrs, fileAttrs, fileName, vAutoGrow, focusQuestion, show, toggleChange, submit,
  })
}
export type UserActionCard = ReturnType<typeof useUserActionCard>
