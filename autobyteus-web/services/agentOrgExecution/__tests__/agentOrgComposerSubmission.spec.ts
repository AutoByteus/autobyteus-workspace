import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ownRuns } from '~/test-support/delegatedRunsFake'
import { withActiveComposerTarget } from '~/test-support/activeComposerTargetHarness'
import { mount, flushPromises } from '@vue/test-utils'
import { reactive } from 'vue'
import AgentOrgWorkspaceView from '~/components/workspace/org/AgentOrgWorkspaceView.vue'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import { createPinia, setActivePinia } from 'pinia'
import AgentUserInputTextArea from '~/components/agentInput/AgentUserInputTextArea.vue'
import { useAgentOrgContextsStore } from '~/stores/agentOrgContextsStore'
import { useActiveContextStore } from '~/stores/activeContextStore'
import { taskBearingTreeRows, taskBearingView } from './taskBearingOrgFixture'
import { createAgentContext } from '../agentOrgMemberContextFactory'
import { parseAgentTeamAddress } from '~/types/agent/AgentTeamAddress'

const mocks = vi.hoisted(() => ({
  query: vi.fn(), mutate: vi.fn(), routeReplace: vi.fn(), activity: vi.fn(), historyRefresh: vi.fn(), navigation: vi.fn(),
  route: { query: { rootSubjectKind: 'agent_org', orgRunId: 'org-run', mode: 'active' } },
}))
// A shown agent's own stream (autobyteus-688 C-6) is not this spec's subject: the call is recorded.
const memberStreams = vi.hoisted(() => ({ show: vi.fn((_subject: unknown, _context: unknown, options?: { commit?: () => void }) => { options?.commit?.(); return Promise.resolve() }), release: vi.fn() }))
vi.mock('~/services/agentStreaming/memberAgentStreams', () => ({ MemberOpenSupersededError: class extends Error {}, showMemberStream: memberStreams.show, releaseMemberStream: memberStreams.release }))
vi.mock('vue-router', async (original) => ({ ...await original<typeof import('vue-router')>(), useRoute: () => reactive(mocks.route), useRouter: () => ({ replace: mocks.routeReplace, push: mocks.navigation }) }))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ orgWs: 'ws://example.test/org' }) }),
}))
vi.mock('~/utils/remoteAccess/authorizedTransport', () => ({ getActiveRemoteAccessCredential: () => null }))
vi.mock('~/utils/remoteAccess/websocketAuth', () => ({ buildAuthenticatedWebSocketUrl: (url: string) => url }))
vi.mock('~/stores/delegatedRunsStore', async () => ({ useDelegatedRunsStore: (await import('~/test-support/delegatedRunsFake')).fakeDelegatedRunsStore }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: mocks.query, mutate: mocks.mutate }) }))
vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => ({
  applyAgentOrgActivity: mocks.activity, refreshAgentOrgHistoryItem: mocks.historyRefresh, applyRunNavigationEffect: mocks.navigation,
  workspaceGroups: [],
}) }))
vi.mock('~/stores/voiceInputStore', () => ({ useVoiceInputStore: () => ({
  isVoiceButtonShownFor() { return this.isAvailable }, isAvailable: false, initialize: vi.fn(), cancelOperationForTarget: vi.fn().mockResolvedValue(undefined),
}) }))

class Socket {
  static OPEN = 1
  static CONNECTING = 0
  static instances: Socket[] = []
  readyState = 1
  onmessage: ((event: { data: string }) => void) | null = null
  /** As a browser's WebSocket, a close always carries its code and reason (a lost connection: 1006). */
  onclose: ((event: { code: number; reason: string }) => void) | null = null
  onerror = null
  sent: any[] = []
  constructor() { Socket.instances.push(this) }
  send(value: string) { this.sent.push(JSON.parse(value)) }
  close(code?: number) {
    if (code !== undefined && code !== 1000 && (code < 3000 || code > 4999)) throw new Error('Invalid client close code')
    this.readyState = 3
    this.onclose?.({ code: code ?? 1006, reason: '' })
  }
  emit(message: unknown) { this.onmessage?.({ data: JSON.stringify(message) }) }
}
const attachment = (id = 'submitted') => ({
  id, kind: 'workspace_path' as const, locator: `/workspace/${id}.txt`, displayName: `${id}.txt`, type: 'Text' as const,
})
let wrapper: ReturnType<typeof mount> | undefined
let workspace: ReturnType<typeof mount> | undefined
let socket: Socket
let sequence: number
const ack = (state = 'accepted') => {
  const command = socket.sent.at(-1)!
  socket.emit({ type: 'AGENT_COMMAND_ACK', payload: {
    root_subject_kind: 'agent_org', root_run_id: 'org-run',
    command_id: command.payload.command_id, command_type: 'SEND_MESSAGE',
    target_agent_run_id: command.payload.target_agent_run_id, state,
    code: state === 'accepted' ? null : 'REJECTED', message: state === 'accepted' ? null : 'Input was rejected',
  } })
}
// The Org reports a refused command in that member's conversation; a handled send no longer throws.
const expectLocalRejection = (context: Awaited<ReturnType<typeof open>>['context']) => {
  expect(context.conversation.messages.at(-1)).toMatchObject({
    type: 'ai',
    segments: [expect.objectContaining({ code: 'LOCAL_SUBMISSION_ERROR', message: 'Input was rejected' })],
  })
}
const presentation = (message: unknown) => {
  const id = socket.sent.at(-1)!.payload.target_agent_run_id
  const context = useAgentOrgContextsStore().contextFor('org-run')!
  socket.emit({ type: 'ROOT_EXECUTION_EVENT', payload: {
    root_subject_kind: 'agent_org', root_run_id: 'org-run', change_sequence: ++sequence,
    event: { kind: 'agent_presentation', agent_run_id: id, member_address: context.index.requireAgent(id).address, message },
  } })
}
import { foldAgentFrames } from '~/services/agentStreaming/agentStreamMessageProjector'
import { AgentStatus } from '~/types/agent/AgentStatus'
const echo = () => {
  const command = socket.sent.at(-1)!.payload
  // The agent's row, from its own stream (autobyteus-688 C-6): the node's USER_MESSAGE in its turn. The Org's stream
  // carries no member input.
  const agent = useAgentOrgContextsStore().contextFor('org-run')!.getAgentContext(command.target_agent_run_id)!
  foldAgentFrames(agent, [{ type: 'USER_MESSAGE', payload: { turn_id: 'echo-turn', message_id: command.message_id,
    dedupe_key: command.dedupe_key, content: command.content, image_urls: [], sender_peer_node: null,
    context_file_paths: command.context_file_paths.map((uri: string) => ({ uri, file_type: 'Text', file_name: null })),
    occurred_at: '2026-09-11T23:00:00.000Z' } } as never])
}
const status = (value: string) => presentation({ type: 'AGENT_STATUS', payload: {
  status: value, trigger: null, tool_name: null, error_message: null, error_details: null, background_tasks_running: 0, last_turn_failed: false, recoverableBlock: null,
} })

/** The Org's tree at the snapshot's base, as its stream gives it after each snapshot (SR-084). */
const treeSnapshot = (base: number) => socket.emit({ type: 'RUN_TREE_SNAPSHOT', payload: {
  root_subject_kind: 'agent_org', root_run_id: 'org-run', base_change_sequence: base, rows: taskBearingTreeRows() } })
/**
 * Selects one of the Org's own agents, or a run it delegated by its tree row: that run is its own (autobyteus-461 rule 2),
 * with its own context.
 */
const select = (agentRunId: string, own: (agentRunId: string) => void) => {
  const store = useAgentOrgContextsStore()
  const row = taskBearingTreeRows().find((candidate) => candidate.openTarget?.agentRunId === agentRunId
    && (candidate.kind === 'agent' || Boolean(candidate.parentKey?.startsWith('team:'))))
  if (!row) { own(agentRunId); return }
  ownRuns.contexts.set(agentRunId, createAgentContext({ agentRunId, address: parseAgentTeamAddress(row.address!),
    agentDefinitionId: 'delegated-definition', launch: taskBearingView().execution_tree.rootOrg.defaultLaunchConfiguration }, '2026-09-01T00:00:00Z', null))
  expect(store.selectTreeRow('org-run', row)).toBe(true)
}

async function open(agentRunId = 'agent-director') {
  const store = useAgentOrgContextsStore()
  await store.openForInspection('org-run')
  socket = Socket.instances[0]!
  const view = taskBearingView()
  sequence = view.base_change_sequence
  socket.emit({ type: 'CONNECTED', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', session_id: 'session' } })
  socket.emit({ type: 'ROOT_EXECUTION_VIEW_SNAPSHOT', payload: {
    root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: view,
  } })
  await vi.waitFor(() => expect(store.contextFor('org-run')?.phase).toBe('live'))
  treeSnapshot(view.base_change_sequence)
  const org = store.contextFor('org-run')!
  select(agentRunId, (id) => org.select({ kind: 'agent_execution', agentRunId: id }))
  const active = useActiveContextStore()
  wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea), { global: { stubs: { Icon: true } } })
  await flushPromises()
  expect(mocks.historyRefresh).toHaveBeenCalledWith('org-run') // Inspection/snapshot publication observes only this root.
  mocks.historyRefresh.mockClear()
  return { org, active, context: active.activeAgentContext! }
}

beforeEach(() => {
  setActivePinia(createPinia())
  ownRuns.reset()
  vi.clearAllMocks()
  mocks.route.query.mode = 'active'
  Socket.instances = []
  mocks.mutate.mockReset()
  vi.stubGlobal('WebSocket', Socket)
  mocks.query.mockImplementation(async ({ variables }: any) => !variables.agentRunId
    ? { data: { getAgentOrgRunInspection: { root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: taskBearingView() } } }
    : { data: { getAgentOrgMemberFileChanges: [] } })
})
afterEach(async () => {
  workspace?.unmount()
  workspace = undefined
  await localizationRuntime.setPreference('en')
  wrapper?.unmount()
  wrapper = undefined
  useAgentOrgContextsStore().releaseContext('org-run')
  vi.unstubAllGlobals()
})

describe('Org shared composer -> exact interaction -> correlated stream', () => {
  it('rule 2: a message to a task child goes to its own run, never over the Org\'s stream (autobyteus-461)', async () => {
    const { active } = await open('agent-worker-task')
    await wrapper!.find('textarea').setValue('to the child')
    await wrapper!.find('button[title="Send message"]').trigger('click')
    await flushPromises()
    expect(ownRuns.send).toHaveBeenCalledOnce()
    expect(socket.sent).toEqual([])
    expect(active.activeWorkspaceTarget?.access).toBe('live')
  })

  it.each(['agent-director', 'agent-team-worker-configured'])(
    'clears exact %s text/attachments immediately, retains pending and projects one authoritative echo', async (id) => {
      const { context } = await open(id)
      context.contextFilePaths = [attachment()]
      await wrapper!.find('textarea').setValue('hello')
      await wrapper!.find('button[title="Send message"]').trigger('click')
      expect(socket.sent).toHaveLength(1)
      expect(socket.sent[0].payload).toMatchObject({ content: 'hello', target_agent_run_id: id,
        context_file_paths: ['/workspace/submitted.txt'] })
      expect(wrapper!.find('textarea').element.value).toBe('')
      expect(context.requirement).toBe('')
      expect(context.contextFilePaths).toEqual([])
      expect(context.submissionPending).toBe(true)
      // The own send waits in the pending tray until its row comes (autobyteus-688 C-3).
      expect(context.state.pendingMessages).toHaveLength(1)
      expect(context.state.pendingMessages[0]).toMatchObject({ messageId: socket.sent[0].payload.message_id,
        dedupeKey: socket.sent[0].payload.dedupe_key, contextFilePaths: [attachment()] })
      expect(mocks.navigation).not.toHaveBeenCalled()
      expect(mocks.historyRefresh).not.toHaveBeenCalled()
      echo()
      await flushPromises()
      expect(useAgentOrgContextsStore().contextFor('org-run')!.phase).toBe('live')
      expect(context.conversation.messages[0]!.timestamp).toEqual(new Date('2026-09-11T23:00:00.000Z'))
      echo(); ack(); status('running'); status('idle')
      await flushPromises()
      expect(context.conversation.messages.filter((m) => m.type === 'user')).toHaveLength(1)
      expect(context.submissionPending).toBe(false)
      expect(wrapper!.find('textarea').element.value).toBe('')
      expect(mocks.historyRefresh).toHaveBeenCalledTimes(1)
      expect(mocks.navigation).not.toHaveBeenCalled()
      expect(useAgentOrgContextsStore().errorFor('org-run')).toBeNull()
    },
  )

  // autobyteus-925 UC-016: a working member gets the message into its turn; it may send no status for hours.
  const primary = () => wrapper!.find('button[aria-label="Stop generation"], button[aria-label="Send message"]')
  const sendWhileRunning = async (text: string) => {
    await wrapper!.find('textarea').setValue(text)
    await wrapper!.find('button[title="Send message"]').trigger('click')
    await flushPromises()
  }

  it.each(['agent-director', 'agent-team-worker-configured'])(
    'sends two messages in a row to a working %s with no status in between; the box is ready after each', async (id) => {
      const { context } = await open(id)
      context.state.currentStatus = AgentStatus.Running
      await flushPromises()
      expect(primary().attributes('aria-label')).toBe('Stop generation')

      for (const [index, text] of ['first', 'second'].entries()) {
        await sendWhileRunning(text)
        ack()
        await flushPromises()
        expect(context.submissionPending).toBe(false)
        expect(wrapper!.find('textarea').element.value).toBe('')
        expect(primary().attributes('aria-label')).toBe('Stop generation')
        expect(socket.sent).toHaveLength(index + 1)
      }
      expect(socket.sent.map((command: any) => command.payload.content)).toEqual(['first', 'second'])
    },
  )

  it('a refused send to a working member keeps it working, puts the text back and offers Send, then Stop once empty', async () => {
    const { context } = await open()
    context.state.currentStatus = AgentStatus.Running
    await flushPromises()

    await sendWhileRunning('try this')
    ack('rejected')
    await flushPromises()

    expect(context.state.currentStatus).toBe(AgentStatus.Running)
    expect(context.submissionPending).toBe(false)
    expect(context.state.pendingMessages).toEqual([])
    expect(context.conversation.messages.map((message) => message.type)).toEqual(['user', 'ai'])
    expect(wrapper!.find('textarea').element.value).toBe('try this')
    expect(primary().attributes('aria-label')).toBe('Send message')
    await wrapper!.find('textarea').setValue('')
    expect(primary().attributes('aria-label')).toBe('Stop generation')
  })

  it('restores an untouched rejected draft/attachments and shows local error without history or replay', async () => {
    const { active, context } = await open()
    context.requirement = 'retry me'; context.contextFilePaths = [attachment()]
    const outcome = active.send()
    ack('rejected')
    await outcome; await flushPromises()
    expect(context.requirement).toBe('retry me')
    expect(wrapper!.find('textarea').element.value).toBe('retry me')
    expect(context.contextFilePaths).toEqual([attachment()])
    expect(context.submissionPending).toBe(false)
    expectLocalRejection(context)
    expect(mocks.historyRefresh).not.toHaveBeenCalled()
    expect(mocks.navigation).not.toHaveBeenCalled()
    expect(socket.sent).toHaveLength(1)
  })

  it.each(['accepted', 'rejected'])('preserves focus-switched drafts/attachments when ACK is %s', async (state) => {
    const { org, active, context } = await open()
    context.requirement = 'first'; context.contextFilePaths = [attachment()]
    const outcome = active.send().catch((error) => error)
    context.requirement = 'new draft'; context.contextFilePaths = [attachment('new')]
    org.select({ kind: 'agent_execution', agentRunId: 'agent-team-worker-configured' })
    const other = active.activeAgentContext!
    other.requirement = 'other draft'
    other.contextFilePaths = [attachment('other')]
    ack(state)
    await outcome; await flushPromises()
    expect(context.requirement).toBe('new draft')
    expect(context.contextFilePaths).toEqual([attachment('new')])
    expect(other.requirement).toBe('other draft')
    expect(other.contextFilePaths).toEqual([attachment('other')])
    expect(wrapper!.find('textarea').element.value).toBe('other draft')
    expect(socket.sent[0].payload.target_agent_run_id).toBe('agent-director')
  })

  it('commits newer textarea edits before rejection restoration', async () => {
    const { context } = await open()
    context.contextFilePaths = [attachment()]
    await wrapper!.find('textarea').setValue('first')
    await wrapper!.find('button[title="Send message"]').trigger('click')
    await wrapper!.find('textarea').setValue('newer unsaved text')
    expect(context.requirement).toBe('newer unsaved text')
    ack('rejected'); await flushPromises()
    expect(wrapper!.find('textarea').element.value).toBe('newer unsaved text')
    expect(context.requirement).toBe('newer unsaved text')
    expect(context.contextFilePaths).toEqual([])
  })

  it('preserves an actual typed-then-cleared draft and empty attachments when the prior send is rejected', async () => {
    const { context } = await open()
    context.contextFilePaths = [attachment()]
    await wrapper!.find('textarea').setValue('first message')
    await wrapper!.find('button[title="Send message"]').trigger('click')
    await wrapper!.find('textarea').setValue('a newer draft')
    await wrapper!.find('textarea').setValue('')
    ack('rejected'); await flushPromises()
    expect(context.submissionPending).toBe(false)
    expect(context.requirement).toBe('')
    expect(wrapper!.find('textarea').element.value).toBe('')
    expect(wrapper!.find('button[title="Send message"]').attributes('disabled')).toBeDefined()
    expect(context.contextFilePaths).toEqual([])
    expect(socket.sent).toHaveLength(1)
    expect(mocks.historyRefresh).not.toHaveBeenCalled()
    expect(mocks.navigation).not.toHaveBeenCalled()
  })

  it('rejects an already disconnected send without consuming its draft', async () => {
    const { active, context } = await open()
    context.requirement = 'not sent'; context.contextFilePaths = [attachment()]
    socket.readyState = 3
    await expect(active.send()).rejects.toThrow('not ready')
    expect(context.requirement).toBe('not sent')
    expect(context.contextFilePaths).toEqual([attachment()])
    expect(context.submissionPending).toBe(false)
    expect(context.conversation.messages).toEqual([])
    expect(socket.sent).toEqual([])
  })

  it('preserves a newer attachment-only draft after rejection', async () => {
    const { active, context } = await open()
    context.requirement = 'first'; context.contextFilePaths = [attachment()]
    const outcome = active.send().catch((error) => error)
    context.contextFilePaths.push(attachment('new-only'))
    ack('rejected'); await outcome
    expect(context.requirement).toBe('')
    expect(context.contextFilePaths).toEqual([attachment('new-only')])
  })

  it('handles a synchronous transport failure and retires its pending command: the draft comes back with the not-sent notice (autobyteus-540 D-5)', async () => {
    const { active, context } = await open()
    context.requirement = 'retry transport'
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(socket, 'send').mockImplementationOnce(() => { throw new Error('transport failed') })
    await expect(active.send()).resolves.toBeUndefined()
    expect(context.requirement).toBe('retry transport')
    expect(context.submissionPending).toBe(false)
    expect(context.messageNotDelivered).toBe('not_sent')
    expect(context.conversation.messages.filter((message) => message.type === 'user')).toEqual([])
    expect(mocks.historyRefresh).not.toHaveBeenCalled()
    // A subsequent ordinary user send remains possible; no automatic retry.
    const next = active.send()
    ack(); await next
    expect(socket.sent).toHaveLength(1)
    expect(mocks.historyRefresh).toHaveBeenCalledTimes(1)
  })

  it('preserves the exact newer draft and focus through existing verified recovery after a pending disconnect', async () => {
    const { org, active, context } = await open()
    context.requirement = 'submitted'
    const outcome = active.send().catch((error) => error)
    context.requirement = 'unsent next'; context.contextFilePaths = [attachment('next')]
    org.select({ kind: 'agent_execution', agentRunId: 'agent-team-worker-configured' })
    active.activeAgentContext!.requirement = 'mounted draft'
    mocks.query.mockImplementation(async ({ query, variables }: any) => ({ data:
      query.definitions[0].name.value === 'GetAgentOrgRunInspection'
        ? { getAgentOrgRunInspection: { root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: taskBearingView() } }
        : query.definitions[0].name.value === 'GetAgentOrgExecutionCheckpoint'
        ? { getAgentOrgExecutionCheckpoint: { orgRunId: 'org-run', changeSequence: sequence, hasOpenExecutionWork: false } }
        : { getAgentOrgMemberFileChanges: [] },
    }))
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    socket.close()
    // Lost before its ack: it may or may not have reached the node; a newer draft is kept (autobyteus-540 D-4, D-5).
    expect(await outcome).toBeUndefined()
    expect(context.messageNotDelivered).toBe('unknown')
    await vi.waitFor(() => expect(Socket.instances).toHaveLength(2), { timeout: 2_500 }) // the first retry waits 1 s (autobyteus-434)
    socket = Socket.instances[1]!
    socket.emit({ type: 'CONNECTED', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', session_id: 'recovery' } })
    socket.emit({ type: 'ROOT_EXECUTION_VIEW_SNAPSHOT', payload: {
      root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: taskBearingView(),
    } })
    await vi.waitFor(() => expect(useAgentOrgContextsStore().contextFor('org-run')).not.toBe(org))
    const replacement = useAgentOrgContextsStore().contextFor('org-run')!
    expect(replacement.phase).toBe('live')
    expect(replacement.selection).toEqual({ kind: 'agent_execution', agentRunId: 'agent-team-worker-configured' })
    expect(active.activeAgentContext!.requirement).toBe('mounted draft')
    expect(replacement.getAgentContext('agent-director')!.requirement).toBe('unsent next')
    expect(replacement.getAgentContext('agent-director')!.contextFilePaths).toEqual([attachment('next')])
    expect(replacement.getAgentContext('agent-director')!.submissionPending).toBe(false)
    expect(replacement.getAgentContext('agent-director')!.messageNotDelivered).toBe('unknown')
    // The conversation is the agent's own stream's (autobyteus-688 C-6, F-API-8): the Org's rebuild keeps it, and the
    // undecided send in its pending tray (C-3), until that stream's next snapshot decides it.
    expect(replacement.getAgentContext('agent-director')!.state.pendingMessages).toEqual([expect.objectContaining({ type: 'user' })])
    expect(socket.sent).toEqual([])
    expect(mocks.historyRefresh).toHaveBeenCalledOnce() // Accepted recovery snapshot, not an input-frame refresh.
  })


  it('defers view disposal until the exact pending submission finishes without touching another draft', async () => {
    const { org, active, context } = await open()
    context.requirement = 'pending'
    const outcome = active.send()
    org.select({ kind: 'agent_execution', agentRunId: 'agent-team-worker-configured' })
    const other = active.activeAgentContext!
    other.requirement = 'other'
    useAgentOrgContextsStore().releaseContext('org-run')
    expect(useAgentOrgContextsStore().contextFor('org-run')).toBe(org)
    expect(socket.readyState).toBe(Socket.OPEN)
    ack('rejected')
    await outcome
    expect(useAgentOrgContextsStore().contextFor('org-run')).toBeNull()
    expectLocalRejection(context)
    expect(context.submissionPending).toBe(false)
    expect(context.requirement).toBe('pending')
    expect(other.requirement).toBe('other')
    expect(socket.sent).toHaveLength(1)
    expect(mocks.historyRefresh).not.toHaveBeenCalled()
  })
})

// A member's own read here is its file changes (its history comes on its own stream's snapshot, autobyteus-688 C-6).
const memberFileChanges = () => ({ data: { getAgentOrgMemberFileChanges: [] } })
const inspectionResult = (active = false) => {
  const base = taskBearingView()
  const view = { ...base, is_active: active, agent_statuses: active ? base.agent_statuses : [] }
  return { data: { getAgentOrgRunInspection: {
    root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: view } } }
}
async function inactive(id = 'agent-director') {
  mocks.route.query.mode = 'history'
  mocks.query.mockImplementation(async ({ variables }: any) => variables.agentRunId
    ? memberFileChanges() : inspectionResult())
  const store = useAgentOrgContextsStore()
  await store.openForInspection('org-run')
  await connectStored()
  const org = store.contextFor('org-run')!
  select(id, (own) => store.select('org-run', { kind: 'agent_execution', agentRunId: own }))
  const active = useActiveContextStore()
  wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea), { global: { stubs: { Icon: true } } })
  await flushPromises()
  expect(mocks.historyRefresh).toHaveBeenCalledWith('org-run')
  mocks.historyRefresh.mockClear()
  return { store, active, context: active.activeAgentContext! }
}
/** The stopped Org's open view keeps its stream (autobyteus-461 SR-045): its stored-mode snapshot, then its lifecycle (SR-046). */
async function connectStored() {
  await vi.waitFor(() => expect(Socket.instances).toHaveLength(1))
  socket = Socket.instances[0]!
  const view = inspectionResult().data.getAgentOrgRunInspection.root_org
  socket.emit({ type: 'CONNECTED', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', session_id: 'stored' } })
  socket.emit({ type: 'ROOT_EXECUTION_VIEW_SNAPSHOT', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run',
    root_org: { ...view, base_change_sequence: 0, live_sequence_id: 'stored-1', last_message_change_sequence: 0 } } })
  await flushPromises()
  treeSnapshot(0)
  socket.emit({ type: 'ROOT_LIFECYCLE', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', is_active: false } })
  await flushPromises()
}
/** The Org started on the message: the server's in-band live snapshot on the same stream, then its lifecycle (SR-046). */
async function liveInBand() {
  const view = taskBearingView(); sequence = view.base_change_sequence
  socket.emit({ type: 'ROOT_EXECUTION_VIEW_SNAPSHOT', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: view } })
  socket.emit({ type: 'ROOT_LIFECYCLE', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', is_active: true } })
  await vi.waitFor(() => expect(useAgentOrgContextsStore().contextFor('org-run')?.phase).toBe('live'))
}

describe('observational Org history, exact deliberate continuation and retained stop', () => {
  it.each(['agent-director', 'agent-team-worker-configured'])('a deliberate %s Send to the stopped Org goes over its view\'s stream; the Org starts on it and the view continues live after one in-band snapshot that keeps the input state (SR-045, SR-046, ARCH-REV-021)', async (id) => {
    const { store, active, context } = await inactive(id)
    workspace = mount(AgentOrgWorkspaceView, { global: { stubs: { Icon: true, AgentEventMonitor: true } } })
    await flushPromises()
    expect(workspace.find('[role="alert"]').exists()).toBe(false)
    expect(Socket.instances).toHaveLength(1); expect(socket.sent).toEqual([])
    expect(active.activeWorkspaceTarget?.access).toBe('continuable')
    expect('interaction' in active.activeWorkspaceTarget!).toBe(false)
    context.contextFilePaths = [attachment()]
    await wrapper!.get('textarea').setValue('resume exact')
    const sent = active.send()
    expect(context.requirement).toBe(''); expect(context.contextFilePaths).toEqual([]); expect(context.submissionPending).toBe(true)
    await wrapper!.get('textarea').setValue('next while restoring')
    await vi.waitFor(() => expect(socket.sent).toHaveLength(1))
    expect(socket.sent[0].payload).toMatchObject({ target_agent_run_id: id, content: 'resume exact', context_file_paths: ['/workspace/submitted.txt'] })
    const otherId = id === 'agent-director' ? 'agent-team-worker-configured' : 'agent-director'
    store.select('org-run', { kind: 'agent_execution', agentRunId: otherId })
    const other = active.activeAgentContext!
    other.requirement = 'not consumed'
    await flushPromises()
    expect(wrapper!.get('button[title="Send message"]').attributes('disabled')).toBeDefined()
    await expect(active.send()).rejects.toThrow('Cannot send')
    await expect(store.stopAndInspect('org-run')).rejects.toThrow('pending')
    expect(other.requirement).toBe('not consumed')
    store.select('org-run', { kind: 'agent_execution', agentRunId: id })
    // The server posts the message (its answer), then starts the Org's live view on the same stream; the agent's row
    // comes from its own stream (autobyteus-688 C-6), with the echo below.
    mocks.query.mockImplementation(async () => inspectionResult(true))
    ack(); await sent
    await liveInBand()
    expect(workspace.find('[role="alert"]').exists()).toBe(false)
    expect(mocks.routeReplace).toHaveBeenCalledWith({ path: '/workspace', query: { ...mocks.route.query, mode: 'active' } })
    expect(store.contextFor('org-run')!.getAgentContext(id)).toBe(context)
    expect(active.activeAgentContext).toBe(context)
    expect(context.requirement).toBe('next while restoring')
    expect(context.submissionPending).toBe(true)
    echo(); status('idle'); await flushPromises()
    expect(context.conversation.messages.filter((m) => m.type === 'user')).toHaveLength(1)
    expect(context.submissionPending).toBe(false)
    expect(store.activeTargetFor('org-run')?.access).toBe('live')
    expect(Socket.instances).toHaveLength(1); expect(socket.sent).toHaveLength(1)
    expect(mocks.query.mock.calls.some(([request]: any) => request.query?.definitions?.[0]?.name?.value === 'GetAgentOrgExecutionCheckpoint')).toBe(false)
    expect(mocks.mutate).not.toHaveBeenCalled()
    expect(mocks.navigation).not.toHaveBeenCalled()
  })

  it('a stopped Org\'s task child is a run of its own: its message goes to its own run and the Org stays stopped (SR-045; rule 2)', async () => {
    const { store, active } = await inactive('agent-worker-task')
    expect(active.activeWorkspaceTarget?.access).toBe('live')
    await wrapper!.get('textarea').setValue('to the child')
    await active.send()
    expect(ownRuns.send).toHaveBeenCalledOnce()
    expect(socket.sent).toEqual([])
    const org = store.contextFor('org-run')!
    expect(org.isActive).toBe(false); expect(org.phase).toBe('historical')
    expect(mocks.mutate).not.toHaveBeenCalled(); expect(Socket.instances).toHaveLength(1)
    store.select('org-run', { kind: 'agent_execution', agentRunId: 'agent-team-worker-configured' })
    expect(active.activeWorkspaceTarget?.access).toBe('continuable')
  })

  it('a rejected Send to the stopped Org keeps untouched input, keeps a deliberate discard and releases the root guard', async () => {
    const { store, active, context } = await inactive()
    context.contextFilePaths = [attachment()]
    await wrapper!.get('textarea').setValue('untouched')
    const first = active.send()
    await vi.waitFor(() => expect(socket.sent).toHaveLength(1))
    ack('rejected'); await first
    expectLocalRejection(context)
    const firstError = context.conversation.messages.at(-1)
    expect(context.requirement).toBe('untouched'); expect(context.contextFilePaths).toEqual([attachment()])
    expect(context.submissionPending).toBe(false); expect(store.operations).toEqual({})
    const sent = active.send()
    await vi.waitFor(() => expect(socket.sent).toHaveLength(2))
    await wrapper!.get('textarea').setValue('next'); await wrapper!.get('textarea').setValue('')
    ack('rejected'); await sent; await flushPromises()
    expectLocalRejection(context)
    expect(context.conversation.messages.at(-1)).not.toBe(firstError)
    expect(context.requirement).toBe(''); expect(context.contextFilePaths).toEqual([])
    expect(wrapper!.get('textarea').element.value).toBe(''); expect(Socket.instances).toHaveLength(1)
    expect(store.operations).toEqual({})
    expect(mocks.mutate).not.toHaveBeenCalled()
    expect(mocks.historyRefresh).not.toHaveBeenCalled()
  })

  it('does not dispose an explicit continuation on view/root departure before prepared Send completes', async () => {
    const { store, active, context } = await inactive()
    context.requirement = 'continue after leaving'
    const sent = active.send()
    store.releaseContext('org-run')
    expect(store.contextFor('org-run')?.getAgentContext('agent-director')).toBe(context)
    await vi.waitFor(() => expect(socket.sent).toHaveLength(1)); ack(); await sent
    expect(socket.sent).toHaveLength(1); expect(socket.readyState).toBe(3)
    expect(store.contextFor('org-run')).toBeNull()
    expect(mocks.navigation).not.toHaveBeenCalled()
  })

  it('keeps exact conversation Offline after confirmed stop even if final strict inspection fails', async () => {
    const { org, context } = await open()
    context.requirement = 'unsent after stop'
    context.conversation.messages.push({ type: 'user', text: 'last conversation', timestamp: new Date() })
    mocks.mutate.mockResolvedValue({ data: { terminateAgentOrgRun: { success: true } } })
    mocks.query.mockRejectedValue(new Error('final read unavailable'))
    const store = useAgentOrgContextsStore()
    await expect(store.stopAndInspect('org-run')).rejects.toThrow('final read unavailable')
    expect(store.contextFor('org-run')).toBe(org)
    expect(org.phase).toBe('historical'); expect(store.activeTargetFor('org-run')?.context).toBe(context)
    expect(context.state.currentStatus).toBe('offline'); expect(context.requirement).toBe('unsent after stop')
    expect(context.conversation.messages.at(-1)?.text).toBe('last conversation')
    expect(store.activeTargetFor('org-run')?.access).toBe('continuable')
    expect(store.errorFor('org-run')).toBe('final read unavailable')
    expect(socket.readyState).toBe(3); expect(socket.sent).toEqual([])
    socket.emit({ type: 'ROOT_EXECUTION_VIEW_SNAPSHOT', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: taskBearingView() } })
    await flushPromises(); expect(org.phase).toBe('historical')
  })

  it('failed Stop retains last-known identity but requires fresh observation after invalidating the old transport', async () => {
    const { org, context } = await open()
    mocks.mutate.mockRejectedValue(new Error('stop rejected'))
    const store = useAgentOrgContextsStore()
    await expect(store.stopAndInspect('org-run')).rejects.toThrow('stop rejected')
    expect(store.contextFor('org-run')).toBe(org); expect(org.isActive).toBe(true)
    expect(org.selectedTarget()?.context).toBe(context); expect(socket.readyState).toBe(3)
    expect(org.phase).toBe('reopen_required')
    expect(store.operations).toEqual({}); expect(store.activeTargetFor('org-run')?.access).toBe('read_only')
    store.reconcileRetainedHistory(['org-run'])
    await vi.waitFor(() => expect(Socket.instances).toHaveLength(2))
    expect(store.activeTargetFor('org-run')?.access).toBe('read_only')
    const replacement = Socket.instances[1]!
    replacement.emit({ type: 'CONNECTED', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', session_id: 'after-stop-rejection' } })
    replacement.emit({ type: 'ROOT_EXECUTION_VIEW_SNAPSHOT', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: taskBearingView() } })
    await vi.waitFor(() => expect(store.activeTargetFor('org-run')?.access).toBe('live'))
    expect(store.activeTargetFor('org-run')?.context).toBe(context)
  })
})

describe('Org strict candidate and terminal boundaries', () => {

  it('a correlated inactive event stops the Org\'s own agents; its task child keeps its state and the view keeps its stream (SR-045)', async () => {
    const { org, context } = await open('agent-worker-task')
    const childStatus = context.state.currentStatus
    socket.emit({ type: 'ROOT_LIFECYCLE', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', is_active: false } })
    await flushPromises()
    const store = useAgentOrgContextsStore()
    expect(org.phase).toBe('historical'); expect(store.activeTargetFor('org-run')?.context).toBe(context)
    expect(context.state.currentStatus).toBe(childStatus); expect(store.activeTargetFor('org-run')?.access).toBe('live')
    expect(org.getAgentContext('agent-director')!.state.currentStatus).toBe('offline')
    expect(socket.readyState).toBe(Socket.OPEN)
    socket.emit({ type: 'ROOT_LIFECYCLE', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', is_active: true } })
    await flushPromises()
    expect(org.isActive).toBe(true); expect(Socket.instances).toHaveLength(1)
    expect(mocks.mutate).not.toHaveBeenCalled()
  })

  it.each(['en', 'zh-CN'] as const)('renders truthful %s recovery on the retained history route when the stopped Org\'s stream is lost and cannot reopen', async (locale) => {
    await localizationRuntime.setPreference(locale)
    const { store, active, context } = await inactive()
    const org = store.contextFor('org-run')!
    workspace = mount(AgentOrgWorkspaceView, { global: { stubs: { Icon: true, AgentEventMonitor: true } } })
    await flushPromises()
    expect(workspace.find('[role="alert"]').exists()).toBe(false)
    expect(mocks.route.query.mode).toBe('history')
    expect(active.activeWorkspaceTarget?.access).toBe('continuable')
    const savedView = JSON.stringify(org.view)
    vi.useFakeTimers()
    try {
      vi.stubGlobal('WebSocket', class { static OPEN = 1; static CONNECTING = 0; constructor() { throw new Error('socket unavailable') } })
      context.requirement = 'not sent'
      socket.close()
      // The fifth consecutive failure (the loss, then attempts after 1, 2, 4 and 8 s) reports; retrying goes on.
      await vi.advanceTimersByTimeAsync(15_500)
      expect(context.requirement).toBe('not sent'); expect(context.submissionPending).toBe(false)
      expect(store.contextFor('org-run')?.phase).toBe('reopen_required')
      expect(store.activeTargetFor('org-run')?.access).toBe('read_only')
      expect(store.errorFor('org-run')).toBe('socket unavailable')
      expect(store.operations).toEqual({})
      await workspace.vm.$nextTick()
      expect(workspace.get('[role="alert"]').text()).toBe(localizationRuntime.translate('workspace.agentOrg.recovery.exhausted'))
      expect(workspace.text()).not.toContain(localizationRuntime.translate('workspace.agentOrg.inspectionUnavailable'))
      expect(mocks.route.query.mode).toBe('history')
      expect(mocks.routeReplace).not.toHaveBeenCalled()
      expect(active.activeAgentContext).toBe(context)
      expect(org.selectedAddress).toBe('/director')
      expect(JSON.stringify(org.view)).toBe(savedView) // No invented live snapshot or rollback.
      expect(mocks.mutate).not.toHaveBeenCalled()
    } finally { vi.useRealTimers() }
  })
})

describe('autobyteus-684: an Org member\'s composer after an in-band snapshot during its pending send', () => {
  it('is read-only while the send is pending and comes back on its ack: Stop while running, Send when idle', async () => {
    const { active, context } = await open('agent-director')
    const primary = () => wrapper!.find('button[aria-label="Stop generation"], button[aria-label="Send message"]')
    await wrapper!.find('textarea').setValue('start the Org')
    await wrapper!.find('button[title="Send message"]').trigger('click')
    await flushPromises()
    expect(socket.sent).toHaveLength(1)
    expect(active.activeWorkspaceTarget?.access).toBe('read_only')

    // A fresh Org's first message starts its unit: the stream sends a new snapshot before the send's ack (dc9df13941).
    const view = taskBearingView()
    socket.emit({ type: 'ROOT_EXECUTION_VIEW_SNAPSHOT', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: view } })
    await vi.waitFor(() => expect(useAgentOrgContextsStore().contextFor('org-run')?.phase).toBe('live'))
    sequence = view.base_change_sequence
    treeSnapshot(view.base_change_sequence)
    await flushPromises()
    expect(active.activeWorkspaceTarget?.access).toBe('read_only')
    expect(context.submissionPending).toBe(true)

    echo(); ack(); status('running')
    await flushPromises()
    expect(context.submissionPending).toBe(false)
    expect(active.activeWorkspaceTarget?.access).toBe('live')
    expect(primary().attributes('aria-label')).toBe('Stop generation')
    expect(primary().attributes('disabled')).toBeUndefined()

    status('idle')
    await flushPromises()
    await wrapper!.find('textarea').setValue('next message')
    expect(primary().attributes('aria-label')).toBe('Send message')
    expect(primary().attributes('disabled')).toBeUndefined()
    expect(useAgentOrgContextsStore().errorFor('org-run')).toBeNull()
  })
})
