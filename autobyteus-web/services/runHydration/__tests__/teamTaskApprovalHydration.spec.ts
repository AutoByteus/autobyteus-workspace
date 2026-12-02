import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { parseTeamStreamServerMessage } from '@autobyteus/team-stream-contracts'
import { createPinia, setActivePinia } from 'pinia'
import { computed, defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures'
import { useAgentTeamContextsStore } from '~/stores/agentTeamContextsStore'
import { useAgentTeamRunStore } from '~/stores/agentTeamRunStore'
import { useAgentSelectionStore } from '~/stores/agentSelectionStore'
import { useAgentActivityStore } from '~/stores/agentActivityStore'
import { inspectMountedTeamMember } from '~/services/runOpen/teamMemberInspectionCoordinator'
import { isProjectableToolSegment } from '~/services/agentStreaming/handlers/toolActivityProjection'
import { foldAgentFrames } from '~/services/agentStreaming/agentStreamMessageProjector'
import { buildToolCardPresentation } from '~/utils/toolCardPresentation'
import ToolCallIndicator from '~/components/conversation/ToolCallIndicator.vue'

const io = vi.hoisted(() => ({ query: vi.fn(), ws: null as any }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: io.query }) }))
// The member's own stream (autobyteus-688 C-6) is replaced: its frames are folded below as it would deliver them.
vi.mock('~/services/agentStreaming/memberAgentStreams', () => ({ MemberOpenSupersededError: class extends Error {}, showMemberStream: vi.fn((_subject: unknown, _context: unknown, options?: { commit?: () => void }) => { options?.commit?.(); return Promise.resolve() }), releaseMemberStream: vi.fn(), shownMemberOf: () => null }))
vi.mock('~/services/agentStreaming/transport', async original => ({ ...await original<any>(), WebSocketClient: class { constructor() { return io.ws } } }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ teamWs: 'ws://fixture.invalid/team' }) }) }))
vi.mock('vue-router', async original => ({ ...await original<any>(), useRoute: () => ({ query: {} }) }))
const ROOT = 'approval-team', TASK = 'approval-task', INV = 'submit-invocation'
let wrapper: ReturnType<typeof mount> | undefined
beforeEach(() => { setActivePinia(createPinia()); vi.clearAllMocks() })
afterEach(() => { wrapper?.unmount(); wrapper = undefined; useAgentTeamRunStore().disconnectTeamStream(ROOT); vi.restoreAllMocks() })
const harness = (subject = TASK, autoExecuteTools = false) => {
  const callbacks = new Map<string, (value?: any) => void>()
  io.ws = { state: 'connected', connect: vi.fn(), disconnect: vi.fn(), send: vi.fn(),
    on: vi.fn((name, fn) => callbacks.set(name, fn)), off: vi.fn() }
  const raw = buildTestTeamContext({ teamRunId: ROOT, coordinatorAddress: '/lead', focusedAgentRunId: 'lead',
    // A member of the Team: a run the Team delegated is reached through its own stream (autobyteus-461 rule 2).
    rootChildren: [testAgentNode('/lead', { agentRunId: 'lead', autoExecuteTools: false }), testAgentNode('/worker', { agentRunId: 'worker', autoExecuteTools }),
      testAgentNode('/task', { agentRunId: TASK, autoExecuteTools })] })
  useAgentTeamContextsStore().teams = new Map([[ROOT, raw]])
  const team = useAgentTeamContextsStore().getTeamContextById(ROOT)!
  useAgentSelectionStore().selectRun(ROOT, 'team')
  const stream = useAgentTeamRunStore().connectToTeamStream(ROOT)!
  const emit = (type: string, payload: any) => { const wire = JSON.stringify({ type, payload }); parseTeamStreamServerMessage(wire); callbacks.get('onMessage')!(wire) }
  emit('CONNECTED', { session_id: 'session', root_team_run_id: ROOT })
  emit('TEAM_EXECUTION_VIEW_SNAPSHOT', { root_team_run_id: ROOT, base_change_sequence: 0, live_sequence_id: 'live-1', last_message_change_sequence: 0,
    execution_tree: team.view.getExecutionTree(),
    agent_statuses: team.view.listAgentContextEntries().map(e => ({ agent_run_id: e.agentRunId, member_address: e.memberAddress, status: 'idle', trigger: null, tool_name: null, error_message: null, error_details: null, background_tasks_running: 0, recoverableBlock: null })),
    agent_input_states: [] }) // recoverableBlock/agent_input_states are required since 6908ccff4
  expect(stream.isReady).toBe(true)
  expect(team.view.getFocusedAgentRunId()).toBe('lead')
  const context = team.view.getAgentContext(subject)!
  /** A frame of the member's own stream, folded into its view as that stream delivers it (C-6). */
  const own = (type: string, payload: Record<string, unknown>) => foldAgentFrames(team.view.getAgentContext(subject)!,
    [{ type, payload: { occurred_at: '2026-11-23T16:55:09.697Z', invocation_id: INV, tool_name: 'run_bash', turn_id: 'task-turn', ...payload } } as never])
  const approval = () => own('TOOL_APPROVAL_REQUESTED', { arguments: { message: 'actual task result' } })
  const select = () => inspectMountedTeamMember({ teamRunId: ROOT, agentRunId: subject, commit: () => useAgentSelectionStore().selectRun(ROOT, 'team') })
  const tools = () => context.conversation.messages.flatMap(m => m.type === 'ai' ? m.segments.filter(isProjectableToolSegment) : [])
  const render = () => {
    const presentations = computed(() => tools().map(buildToolCardPresentation))
    wrapper = mount(defineComponent({ setup: () => () => h('div', presentations.value.map(p => h(ToolCallIndicator, { presentation: p, key: p.invocationId }))) }), { global: { stubs: { Icon: true } } })
  }
  return { team, context, stream, approval, own, select, tools, render, emit }
}

/**
 * autobyteus-688 C-6, the contract walk "Tool approval in a member": the card is in the member's own fold, and the
 * decision goes on the root stream with that member's id. No member read reconciles it with the Team's frames.
 */
it.each(['before', 'after'])('TASK-01/02: a member\'s approval %s its inspection renders one exact command, decided for that member', async order => {
  const test = harness()
  const retained = test.context
  retained.requirement = 'unsent task draft'
  if (order === 'before') test.approval()
  expect((await test.select()).disposition).toBe('committed')
  if (order === 'after') test.approval()
  expect(test.team.view.getAgentContext(TASK)).toBe(retained)
  expect(retained.requirement).toBe('unsent task draft')
  expect(test.tools()).toHaveLength(1)
  expect(test.tools()[0]).toMatchObject({ invocationId: INV, status: 'awaiting-approval', arguments: { message: 'actual task result' } })
  test.render()
  const buttons = wrapper!.findAll('button').filter(b => b.text() === 'Approve')
  expect(buttons).toHaveLength(1)
  await buttons[0]!.trigger('click')
  expect(io.ws.send).toHaveBeenCalledTimes(1)
  expect(JSON.parse(io.ws.send.mock.calls[0][0])).toMatchObject({ type: 'APPROVE_TOOL', payload: { agent_run_id: TASK, invocation_id: INV } })
  expect(io.query).not.toHaveBeenCalled()
})

it.each([
  ['TOOL_APPROVED', 'approved', { reason: null }], ['TOOL_EXECUTION_STARTED', 'executing', {}],
  ['TOOL_DENIED', 'denied', { reason: 'not allowed', error: null }],
  ['TOOL_EXECUTION_SUCCEEDED', 'success', { result: 'done' }],
  ['TOOL_EXECUTION_FAILED', 'error', { error: 'failure' }],
  ['TOOL_EXECUTION_INTERRUPTED', 'interrupted', { reason: 'stopped' }],
])('TASK-03: a decided call (%s) shows no Approve button', async (type, status, extra) => {
  const test = harness(); test.approval()
  test.own(type as string, { ...(type === 'TOOL_APPROVED' ? {} : { arguments: null }), ...extra as object })
  expect((await test.select()).disposition).toBe('committed')
  expect(test.tools()[0]?.status).toBe(status)
  test.render()
  expect(wrapper!.findAll('button').filter(b => b.text() === 'Approve')).toHaveLength(0)
  expect(io.ws.send).not.toHaveBeenCalled()
})
