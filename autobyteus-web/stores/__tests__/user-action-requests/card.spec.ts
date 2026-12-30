import { beforeEach, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { MessageNotDeliveredError } from '~/services/runSubmission/messageNotDelivered'
import UserRequestSegment from '~/components/conversation/userAction/UserRequestSegment.vue'
import type { AskedUserAction } from '~/types/userActionRequests'
import type { ToolCallSegment } from '~/types/segments'

const id = 'ua_1234567890'
const active = reactive({
  activeAgentContext: { state: { runId: 'agent' } },
  openRequest: { id } as { id: string } | null,
  submissionPending: false,
  peer: false,
  sendAnswer: vi.fn(),
})
vi.mock('~/stores/activeContextStore', () => ({ useActiveContextStore: () => active }))
vi.mock('~/composables/useRightSideTabs', () => ({ useRightSideTabs: () => ({ setActiveTab: vi.fn() }) }))
vi.mock('~/composables/useComputerFocus', () => ({ useComputerFocus: () => ({ openComputer: vi.fn() }) }))
const show = (request: AskedUserAction) => {
  const segment: ToolCallSegment = {
    type: 'tool_call', toolName: 'request_user_action', status: 'success', invocationId: 'call', error: null, logs: [],
    arguments: request, result: { request_id: id },
  }
  return mount(UserRequestSegment, { props: { segment, conversationId: 'agent', request } })
}
beforeEach(() => {
  setActivePinia(createPinia())
  active.openRequest = { id }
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
  expect(active.sendAnswer).toHaveBeenCalledWith('agent', '[Answers to your request_user_action]\n> Which?\nA, B\n\n> Why?\nBoth')
  active.sendAnswer.mockResolvedValueOnce('delivered')
  await view.get('form').trigger('submit')
  active.openRequest = null
  await flushPromises()
  expect(view.find('form').exists()).toBe(false)
  expect(view.text()).toContain('Asked 3 questions')
  view.unmount()
})

it('leaves Send disabled while the box sends, and passes an absolute file to the normal chat opener', async () => {
  active.submissionPending = true
  const view = show({ id, action: 'review_files', reference_files: ['/tmp/example.md'] })
  expect(view.get('[type=submit]').attributes('disabled')).toBeDefined()
  await view.get('[data-testid=user-request-file]').trigger('click')
  expect(view.emitted('file-path-action')?.[0]?.[0]).toMatchObject({ kind: 'absolute', normalizedCandidate: '/tmp/example.md' })
  view.unmount()
})
