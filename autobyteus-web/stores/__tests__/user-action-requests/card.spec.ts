import { beforeEach, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { MessageNotDeliveredError } from '~/services/runSubmission/messageNotDelivered'
import UserRequestSegment from '~/components/conversation/userAction/UserRequestSegment.vue'
import type { AskedUserAction } from '~/types/userActionRequests'
import type { ToolCallSegment } from '~/types/segments'

import { partsToSend } from '~/utils/userActionRequests/requestAnswers'
import { buildToolCardPresentation } from '~/utils/toolCardPresentation'
import { useUserActionFormStore } from '~/stores/userActionFormStore'
import { useUserActionAnswersStore } from '~/stores/userActionAnswersStore'

const id = 'ua_1234567890'
const active = reactive({
  activeAgentContext: { state: { runId: 'agent', conversation: { messages: [] as { type: 'ai'; segments: ToolCallSegment[] }[] } } },
  openRequestId: id as string | null,
  submissionPending: false,
  peer: false,
  activeWorkspaceTarget: { access: 'live' },
  sendAnswer: vi.fn(),
})
vi.mock('~/stores/activeContextStore', () => ({ useActiveContextStore: () => active }))
vi.mock('~/composables/useRightSideTabs', () => ({ useRightSideTabs: () => ({ setActiveTab: vi.fn() }) }))
vi.mock('~/composables/useComputerFocus', () => ({ useComputerFocus: () => ({ openComputer: vi.fn() }) }))
const show = (request: AskedUserAction) => {
  const { id: requestId, ...args } = request
  const segment: ToolCallSegment = {
    type: 'tool_call', toolName: 'request_user_action', status: 'success', invocationId: 'call', error: null, logs: [],
    arguments: args, result: { request_id: requestId },
  }
  active.activeAgentContext.state.conversation.messages = [{ type: 'ai', segments: [segment] }]
  useUserActionFormStore().settling = false
  return mount(UserRequestSegment, { attachTo: document.body, props: { presentation: buildToolCardPresentation(segment), conversationId: 'agent', request } })
}
beforeEach(() => {
  setActivePinia(createPinia())
  active.activeWorkspaceTarget.access = 'live'
  active.openRequestId = id
  active.submissionPending = false
  active.sendAnswer.mockReset()
})

it('validates, keeps answers across navigation and refusal, sends in question and choice order, then closes', async () => {
  const request: AskedUserAction = { id, action: 'answer_questions', questions: [
    { text: 'Which?', choices: ['A', 'B'], multiple: true }, { text: 'Why?' }, { text: 'Anything else?', optional: true },
  ] }
  let view = show(request)
  await view.get('form').trigger('submit')
  expect(view.findAll('[aria-invalid=true]')).toHaveLength(2)
  const choices = view.findAll('[role=checkbox]')
  await choices[1]!.trigger('click')
  await choices[0]!.trigger('click')
  await view.get('textarea').setValue('Both')
  view.unmount()
  view = show(request)
  expect(view.get('textarea').element.value).toBe('Both')
  active.sendAnswer.mockRejectedValueOnce(new MessageNotDeliveredError('unknown', 'connection'))
  await view.get('form').trigger('submit')
  await flushPromises()
  expect(view.get('[role=alert]').text()).toContain('connection')
  expect(active.sendAnswer).toHaveBeenCalledWith('agent', '[Answers to your request_user_action]\n> Which?\nA, B\n\n> Why?\nBoth\n\n> Anything else?\n(no answer)')
  active.sendAnswer.mockResolvedValueOnce('delivered')
  await view.get('form').trigger('submit')
  active.openRequestId = null
  await flushPromises()
  expect(view.find('form').exists()).toBe(false)
  expect(view.text()).toContain('request_user_action')
  expect(view.text()).not.toContain('Asked 3 questions')
  view.unmount()
})

it('leaves Send disabled while the box sends, and passes an absolute file to the normal chat opener', async () => {
  active.submissionPending = true
  const view = show({ id, action: 'review', reference_files: ['/tmp/example.md'] })
  expect(view.get('[type=submit]').attributes('disabled')).toBeDefined()
  await view.get('[data-testid=user-request-file]').trigger('click')
  expect(view.emitted('file-path-action')?.[0]?.[0]).toMatchObject({ kind: 'absolute', normalizedCandidate: '/tmp/example.md' })
  view.unmount()
})

it('sends recommendations unchanged with Send, but not during settling or read-only, even with Enter', async () => {
  const view = show({ id, action: 'answer_questions', questions: [
    { text: 'Which?', choices: ['A', 'B'], recommended: 'B' }, { text: 'Reason?', recommended: 'Fast' },
  ] })
  expect(view.findAll('[role=radio]')[1]!.attributes('aria-checked')).toBe('true')
  expect(view.get('textarea').element.value).toBe('Fast')
  expect(view.text().match(/\(recommended\)/g)).toHaveLength(2)
  const form = useUserActionFormStore()
  form.settling = true
  await view.get('form').trigger('submit')
  form.settling = false
  active.activeWorkspaceTarget.access = 'read_only'
  await view.get('textarea').trigger('keydown', { key: 'Enter' })
  expect(view.get('[type=submit]').attributes('disabled')).toBeDefined()
  active.activeWorkspaceTarget.access = 'live'
  active.openRequestId = 'new'
  await view.get('form').trigger('submit')
  expect(active.sendAnswer).not.toHaveBeenCalled()
  active.openRequestId = id
  active.sendAnswer.mockResolvedValue('delivered')
  await view.get('textarea').trigger('keydown', { key: 'Enter' })
  expect(active.sendAnswer).toHaveBeenCalledWith('agent', '[Answers to your request_user_action]\n> Which?\nB\n\n> Reason?\nFast')
  view.unmount()
})

it('clears without losing focus, ignores the next tap of a double tap, restores to untouched', async () => {
  const view = show({ id, action: 'answer_questions', questions: [{ text: 'Where?', recommended: 'Here' }] })
  const field = view.get('textarea')
  const draft = useUserActionAnswersStore().entries.get(id)!.draft
  expect(field.attributes('aria-describedby')).toBeDefined()
  await field.setValue('There')
  expect(field.attributes('aria-describedby')).toBeUndefined()
  await view.get('[aria-label=Clear]').trigger('click')
  expect(field.element.value).toBe('')
  expect(document.activeElement).toBe(field.element)
  const restore = view.get<HTMLButtonElement>('button[type=button]')
  expect(restore.text()).toBe('Use recommended')
  await restore.trigger('click', { detail: 2 })
  expect(draft.answers[0]).toBe('')
  restore.element.focus()
  await restore.trigger('click')
  expect(field.element.value).toBe('Here')
  expect(document.activeElement).toBe(field.element)
  expect([field.element.selectionStart, field.element.selectionEnd]).toEqual([4, 4])
  expect(draft.answers).toEqual({})
  view.unmount()
})

it('counts an explicit click on the preselected choice as an answer alongside a chat message', async () => {
  const request: AskedUserAction = { id, action: 'answer_questions', questions: [
    { text: 'Which?', choices: ['A', 'B'], recommended: 'A' },
  ] }
  const view = show(request)
  const draft = useUserActionAnswersStore().entries.get(id)!.draft
  const own = () => partsToSend(request, draft, () => ', ', 'own')
  expect(own()).toEqual([])
  const choice = view.get('[role=radio][aria-checked=true]')
  await choice.trigger('click')
  expect(choice.attributes('aria-checked')).toBe('true')
  expect(own()).toEqual([{ question: 'Which?', answer: 'A' }])
  view.unmount()
})

it('keeps recommendations marked on choices as the user changes single and multiple picks', async () => {
  const q = { text: 'Which?', choices: ['A', 'B'], recommended: 'A' }
  const view = show({ id, action: 'answer_questions', questions: [q, { ...q, multiple: true }] })
  const buttons = view.findAll('[data-testid=user-request-choice]')
  for (const index of [1, 0, 3]) await buttons[index]!.trigger('click')
  expect(useUserActionAnswersStore().entries.get(id)?.draft.answers).toEqual({ 0: ['A'], 1: ['A', 'B'] })
  expect(buttons[0]!.text()).toContain('(recommended)')
  await buttons[2]!.trigger('click')
  expect(buttons[2]!.attributes('aria-checked')).toBe('false')
  expect(buttons[2]!.text()).toContain('(recommended)')
  view.unmount()
})

it('puts links before files, with a description, and sends review changes', async () => {
  const view = show({ id, action: 'review', links: ['https://example.com/p?q=1'], reference_files: ['/tmp/example.md'], description: 'Check the title' })
  expect(view.get('h3').text()).toBe('Review 1 link and 1 file')
  expect(view.text()).toContain('Check the title')
  expect(view.get('li a').attributes('href')).toBe('https://example.com/p?q=1')
  expect(view.findAll('li')[1]!.text()).toContain('example.md')
  await view.get('[data-testid=user-request-change]').trigger('click')
  await view.get('textarea').setValue('Use a smaller title')
  active.sendAnswer.mockResolvedValue('delivered')
  await view.get('form').trigger('submit')
  expect(active.sendAnswer).toHaveBeenCalledWith('agent', expect.stringContaining('> Review 1 link and 1 file\nUse a smaller title'))
  view.unmount()
})

it('puts the description under the act and leaves room for Show and Done', () => {
  const view = show({ id, action: 'other', action_name: 'Sign in', description: 'Use your own account.', computer_id: 'c' })
  expect(view.get('h3').text()).toBe('Sign in')
  expect(view.text()).toContain('Use your own account.')
  expect(view.get('[data-testid=user-request-show]').text()).toBe('Show')
  expect(view.get('[type=submit]').text()).toBe('Done')
  view.unmount()
})
