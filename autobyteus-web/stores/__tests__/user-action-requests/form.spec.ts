import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia, disposePinia } from 'pinia'
import { nextTick, reactive } from 'vue'
import { useUserActionAnswersStore } from '~/stores/userActionAnswersStore'
import { useUserActionRequestsStore } from '~/stores/userActionRequestsStore'
import { useUserActionFormStore } from '~/stores/userActionFormStore'
import { requestOpenInChat } from '~/utils/userActionRequests/askedUserAction'
import type { Conversation } from '~/types/conversation'

const A = 'ua_aaaaaaaaaa', B = 'ua_bbbbbbbbbb'
const context = (runId: string) => ({
  requirement: '', state: { runId, pendingMessages: [], conversation: { messages: [] } as unknown as Conversation },
})
function fixture() {
  const agent = context('agent')
  return reactive({
    peer: false, activeAgentContext: agent,
    get openRequestId(): string | null {
      const state = this.activeAgentContext.state
      return this.peer ? requestOpenInChat(state)
        : useUserActionRequestsStore().requests.find(r => r.agentRunId === state.runId)?.requestId ?? null
    },
  })
}
let active: ReturnType<typeof fixture>
vi.mock('~/stores/activeContextStore', () => ({ useActiveContextStore: () => active }))
const list = (requestId?: string) => useUserActionRequestsStore().applyMessage({ type: 'USER_ACTION_REQUESTS',
  payload: { requests: requestId ? [{ requestId, agentRunId: 'agent', runIds: ['agent'] }] : [] } })
const ask = (id?: string) => active.activeAgentContext.state.conversation.messages.push({
  type: 'ai', segments: [{ type: 'tool_call', toolName: 'request_user_action', status: id ? 'success' : 'executing',
    result: id ? { request_id: id } : null,
    arguments: { action: 'answer_questions', questions: [
      { text: 'First?' }, { text: 'Second?', recommended: 'Untouched' }, { text: 'Third?', choices: ['A', 'B'] }, { text: 'Last?' },
    ] } }],
} as never)
const entries = () => useUserActionAnswersStore().entries
const pinia = () => setActivePinia(createPinia())
let store: ReturnType<typeof pinia>
beforeEach(() => {
  vi.useFakeTimers()
  store = pinia()
  active = fixture()
})
afterEach(() => { disposePinia(store); vi.useRealTimers() })

const opened = () => {
  ask(A)
  if (!active.peer) list(A)
  const form = useUserActionFormStore()
  expect(form.formRequestId).toBe(A)
  const draft = entries().get(A)!.draft
  draft.answers = { 2: ['B'], 0: 'first' }
  return { form, draft }
}

it('opens an existing form at once, blocks for 500 ms, does not restart on a repeated list, closes without words', async () => {
  const { form } = opened()
  expect(form.settling).toBe(true)
  await vi.advanceTimersByTimeAsync(499)
  list(A)
  await nextTick()
  expect(form.settling).toBe(true)
  await vi.advanceTimersByTimeAsync(1)
  expect(form.settling).toBe(false)
  list()
  await nextTick()
  expect(form.formRequestId).toBeNull()
  expect(entries().size).toBe(0)
  expect(active.activeAgentContext.requirement).toBe('')
})

it('coalesces two arrivals, waits from the last one and settles only when its row stands', async () => {
  const form = useUserActionFormStore()
  list(A)
  ask(A)
  await nextTick()
  await vi.advanceTimersByTimeAsync(450)
  list(B)
  await nextTick()
  await vi.advanceTimersByTimeAsync(499)
  expect(form.formRequestId).toBeNull()
  expect(entries().size).toBe(0)
  ask(B)
  await nextTick()
  expect(form.formRequestId).toBeNull()
  await vi.advanceTimersByTimeAsync(1)
  expect(form.formRequestId).toBe(B)
  expect(form.settling).toBe(true)
})

it('waits for the standing row even when the opening delay has expired, cancels on closure', async () => {
  const form = useUserActionFormStore()
  list(A)
  ask()
  await nextTick()
  await vi.advanceTimersByTimeAsync(700)
  expect(form.formRequestId).toBeNull()
  ask(A)
  await nextTick()
  expect(form.formRequestId).toBe(A)
  list()
  await nextTick()
  list(B)
  ask(B)
  await nextTick()
  list()
  await nextTick()
  await vi.advanceTimersByTimeAsync(500)
  expect(form.formRequestId).toBeNull()
})

it.each(['before', 'during', 'after'])('list arrives %s the second call: swap at the first possible moment', async when => {
  const { form, draft } = opened()
  active.activeAgentContext.requirement = 'box'
  if (when === 'before') list(B)
  await nextTick()
  if (when !== 'after') ask()
  if (when === 'during') list(B)
  await nextTick()
  if (when === 'after') ask(B)
  await vi.advanceTimersByTimeAsync(1000)
  expect(form.formRequestId).toBe(A)
  expect(entries().get(A)?.draft).toBe(draft)
  expect(active.activeAgentContext.requirement).toBe('box')
  draft.answers[3] = 'last'
  if (when === 'after') list(B)
  else ask(B)
  await nextTick()
  expect(form.formRequestId).toBe(B)
  expect(form.settling).toBe(true)
  expect(entries().has(A)).toBe(false)
  expect(active.activeAgentContext.requirement).toBe('first\nlast\nbox')
})

it.each(['message', 'answer'] as const)('holds A through %s delivery; B waits a new 500 ms and nothing goes to the box', async kind => {
  const { form, draft } = opened()
  draft.sending = kind
  list(B)
  ask(B)
  await nextTick()
  await vi.advanceTimersByTimeAsync(1000)
  expect(form.formRequestId).toBe(A)
  useUserActionAnswersStore().end(A)
  draft.sending = null
  await nextTick()
  expect(form.formRequestId).toBeNull()
  await vi.advanceTimersByTimeAsync(500)
  expect(form.formRequestId).toBe(B)
  expect(active.activeAgentContext.requirement).toBe('')
})

it('replaces after refusal and gives the words back', async () => {
  const { form, draft } = opened()
  draft.sending = 'message'
  ask(B)
  list(B)
  await nextTick()
  draft.sending = null
  await nextTick()
  expect(form.formRequestId).toBe(B)
  expect(active.activeAgentContext.requirement).toBe('first')
})

it('ends replaced drafts in their own chat when it comes back', async () => {
  const { form } = opened()
  const original = active.activeAgentContext
  active.activeAgentContext = context('other')
  await nextTick()
  list(B)
  await nextTick()
  expect(active.activeAgentContext.requirement).toBe('')
  expect(entries().has(A)).toBe(true)
  active.activeAgentContext = original
  ask(B)
  await nextTick()
  expect(form.formRequestId).toBe(B)
  expect(original.requirement).toBe('first')
})

it.each(['replaced', 'answered', 'answered and asked again'])('peer: %s', async outcome => {
  active.peer = true
  const { form } = opened()
  if (outcome !== 'replaced') active.activeAgentContext.state.conversation.messages.push({ type: 'user', text: 'elsewhere', timestamp: new Date() })
  if (outcome !== 'answered') ask(B)
  await nextTick()
  expect(form.formRequestId).toBe(outcome === 'answered' ? null : B)
  expect(entries().has(A)).toBe(false)
  expect(active.activeAgentContext.requirement).toBe(outcome === 'replaced' ? 'first' : '')
})
