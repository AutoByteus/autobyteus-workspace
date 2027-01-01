import { beforeEach, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useUserActionAnswersStore } from '~/stores/userActionAnswersStore'
import { useUserActionRequestsStore } from '~/stores/userActionRequestsStore'
import { useWaitingMarks } from '~/composables/userActionRequests/useWaitingMarks'
import { parseUserActionRequestsMessage } from '~/services/userActionRequests/userActionRequestsFeed'
import { partsToSend } from '~/utils/userActionRequests/requestAnswers'
import { withAnswers, readAnswers } from '~/utils/userActionRequests/answerMessage'
import { askedUserActionOf, requestOpenInChat } from '~/utils/userActionRequests/askedUserAction'
import { presentSentUserMessage } from '~/utils/conversation/sentUserMessage'
import { resolveFirstUserMessageSummary } from '~/utils/runTreeSummary'
import type { ToolCallSegment } from '~/types/segments'
import type { Conversation, UserMessage } from '~/types/conversation'

const request = { id: 'ua_1234567890', action: 'other' as const, action_name: 'Confirm' }
const list = (ids: string[]) => parseUserActionRequestsMessage(JSON.stringify({
  type: 'USER_ACTION_REQUESTS', payload: { requests: ids.map(requestId => ({
    agentRunId: 'agent', requestId, runIds: ['agent', 'team', 'parent'],
  })) },
}))!
beforeEach(() => { setActivePinia(createPinia()) })

it('marks only the asking agent and folded ancestors; the local answer wins over a delayed snapshot', () => {
  const store = useUserActionRequestsStore()
  const marks = useWaitingMarks()
  store.applyMessage(list([request.id]))
  expect(marks.handAt('agent')).toBe(true)
  expect(marks.handAt('parent')).toBe(false)
  expect(marks.handAt('parent', true)).toBe(true)
  expect(marks.anyOf(['other', 'team'])).toBe(true)
  store.markAnswered(request.id)
  store.applyMessage(list([request.id]))
  expect(store.anyOpen).toBe(false)
  store.applyMessage(list(['next']))
  expect(store.answeredHere.size).toBe(0)
  expect(store.isWaiting('team')).toBe(true)
})

it('retires drafts by authority, never dropping a peer draft for a local list', () => {
  const store = useUserActionRequestsStore()
  const answers = useUserActionAnswersStore()
  store.applyMessage(list([request.id]))
  answers.draftOf(request, 'agent').review = 'local'
  answers.draftOf({ ...request, id: 'peer' }, 'remote').review = 'still here'
  store.applyMessage(list([]))
  expect(answers.entries.has(request.id)).toBe(false)
  expect(answers.entries.get('peer')?.draft.review).toBe('still here')
  store.markAnswered('peer')
  store.reset()
  expect(answers.entries.size).toBe(0)
  expect(store.answeredHere.size).toBe(0)
})

it('uses only successful, parseable calls with the platform result; queued or read input closes a peer request', () => {
  const segment: ToolCallSegment = {
    type: 'tool_call', toolName: 'request_user_action', status: 'success', invocationId: 'call', error: null, logs: [],
    arguments: { action: 'other', action_name: 'Confirm' },
    result: { provider_state: 'DONE', output: JSON.stringify({ request_id: request.id }) },
  }
  expect(askedUserActionOf(segment)).toEqual(request)
  expect(askedUserActionOf({ ...segment, status: 'error' })).toBeNull()
  expect(askedUserActionOf({ ...segment, arguments: {} })).toBeNull()
  expect(askedUserActionOf({ ...segment, result: { ok: true } })).toBeNull()
  const user: UserMessage = { type: 'user', text: 'answer', timestamp: new Date() }
  const conversation = { messages: [user, { type: 'ai', segments: [segment] }] } as Conversation
  expect(requestOpenInChat({ conversation, pendingMessages: [] })).toBe(request.id)
  expect(requestOpenInChat({ conversation, pendingMessages: [user] })).toBeNull()
  conversation.messages.push(user)
  expect(requestOpenInChat({ conversation, pendingMessages: [] })).toBeNull()
})

const parts = [{ question: 'Where?\nWhy?', answer: 'Here\n\n> quoted\n  > nested' }, { question: 'When?', answer: 'Now' }]
it('reads the ordinary sent message, including quoted-looking lines and blank lines; no answer-only title', () => {
  expect(presentSentUserMessage(withAnswers('Please go.', parts))).toMatchObject({ text: 'Please go.', answers: parts })
  const text = withAnswers('', parts)
  expect(readAnswers(text)).toEqual({ text: '', answers: parts })
  expect(resolveFirstUserMessageSummary({ messages: [{ type: 'user', text, timestamp: new Date() }] })).toBeNull()
  expect(withAnswers('keep', [])).toBe('keep')
})

it.each(['prefix\n[Answers to your request_user_action]\n> q\nA', '[Answers to your request_user_action]\ntext',
  '[Answers to your request_user_action]\n> q\nA\n\n> empty', '[Answers to your request_user_action]\n> q\nA\n> bad'])(
  'leaves malformed or misplaced answers alone: %s', text => expect(readAnswers(text)).toEqual({ text, answers: [] }))

it('keeps places in sent answers, excludes untouched suggestions beside other words and preserves literal quotes', () => {
  const questions = [{ text: 'City?', recommended: 'Bath' }, { text: 'When?', recommended: 'Now' }, { text: 'Why?', optional: true }]
  const ask = { id: request.id, action: 'answer_questions' as const, questions }
  const draft = useUserActionAnswersStore().draftOf(ask, 'agent')
  const parts = (scope: 'all' | 'own') => partsToSend(ask, draft, k => k, scope)
  expect(parts('own')).toEqual([])
  draft.answers[1] = ''
  expect(parts('own')).toEqual([])
  draft.answers[2] = '> That works'
  expect(parts('all').map(p => p.answer)).toEqual(['Bath', null, '> That works'])
  const words = withAnswers('Also', parts('own'))
  expect(words).toContain('> City?\n(no answer)\n\n> When?\n(no answer)')
  expect(readAnswers(words)).toEqual({ text: 'Also', answers: parts('own') })
  draft.answers[0] = 'Bath'
  expect(parts('own')[0]?.answer).toBe('Bath')
})
