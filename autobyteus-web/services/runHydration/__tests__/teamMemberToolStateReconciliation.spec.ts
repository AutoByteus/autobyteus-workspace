import { describe, expect, it } from 'vitest'
import { reactive } from 'vue'
import type { Conversation } from '~/types/conversation'
import type { ToolActivity } from '~/types/activity/RunActivity'
import type { ToolCallSegment, ToolInvocationStatus } from '~/types/segments'
import { reconcileTeamMemberToolState as reconcile } from '../teamMemberToolStateReconciliation'
const tool = (status: ToolInvocationStatus, extra = {}): ToolCallSegment => ({ type: 'tool_call', invocationId: 'inv', toolName: 'run_bash',
  status, arguments: { message: 'actual' }, logs: ['live log'], result: null, error: null, ...extra })
const conversation = (segment?: ToolCallSegment): Conversation => ({ id: 'task', createdAt: '', updatedAt: '', messages: [
  { type: 'user', text: 'history text', timestamp: new Date(1000), contextFilePaths: [{ kind: 'workspace_path', id: 'file', locator: '/note', displayName: 'note', type: 'Text' }] },
  ...(segment ? [{ type: 'ai' as const, text: '', segments: [segment], timestamp: new Date(2000), isComplete: true }] : []),
] })
const activity = (segment: ToolCallSegment): ToolActivity => ({ ...segment, kind: 'tool', activityId: 'inv', timestamp: new Date(2000) })
const input = (current: ToolCallSegment, projected = tool('parsed', { arguments: { message: 'old' }, logs: [] })) => ({ agentRunId: 'task',
  currentConversation: conversation(current), currentActivities: [activity(current)], projectedConversation: conversation(projected), projectedActivities: [activity(projected)],
  projectedHasEarlier: false })
const selected = (result: ReturnType<typeof reconcile>) => (result.conversation.messages.find(m => m.type === 'ai') as any).segments[0]

it.each(['awaiting-approval', 'approved', 'executing', 'success', 'error', 'denied', 'interrupted'] as ToolInvocationStatus[])('TASK-03: actual %s survives parsed history in both surfaces', status => {
  const current = tool(status, { result: status === 'success' ? { ok: true } : null, error: status === 'error' ? 'failure' : null })
  const result = reconcile(input(current))
  expect(selected(result)).toEqual(current)
  expect(result.activities[0]).toMatchObject({ status, arguments: current.arguments, result: current.result, error: current.error })
  expect(result.conversation.messages[0]).toEqual(conversation().messages[0])
})
it('TASK-03: history terminal wins without losing actual live args, specialized type or routing metadata', () => {
  const current = { ...tool('awaiting-approval'), type: 'terminal_command', command: 'actual command', description: 'safe', toolName: 'run_bash',
    approvalTarget: { agentRunId: 'task' }, _streamSegmentIdentity: { turnId: 'turn', id: 'seg', segmentType: 'run_bash', presentationComplete: false } } as any
  const projected = tool('success', { toolName: 'run_bash', result: 'done' })
  const result = reconcile(input(current, projected))
  expect(selected(result)).toMatchObject({ ...current, status: 'success', result: 'done' })
  expect(result.activities[0]).toMatchObject({ type: 'terminal_command', status: 'success', result: 'done', arguments: current.arguments })
})
it.each(['conversation', 'activity'])('TASK-02: retains current %s-only advanced evidence missing from projection without copying live text', surface => {
  const data = input(tool('awaiting-approval'))
  data.projectedConversation = conversation(); data.projectedActivities = []
  if (surface === 'activity') data.currentConversation = conversation()
  else data.currentActivities = []
  const result = reconcile(data)
  expect(result.conversation.messages.filter(m => m.type === 'user')).toHaveLength(1)
  expect(selected(result).status).toBe('awaiting-approval')
  expect(result.activities).toHaveLength(1)
})
it('TASK-03: late current awaiting remains pending even when history inferred executing; parsed alone cannot invent permission', () => {
  expect(selected(reconcile(input(tool('awaiting-approval'), tool('executing')))).status).toBe('awaiting-approval')
  expect(selected(reconcile(input(tool('parsed')))).status).toBe('parsed')
})
it('TASK-04: prepares detached proxy-safe candidates and preserves all actual metadata without touching sources', () => {
  const data = reactive(input(tool('awaiting-approval', { approvalTarget: null })))
  const before = JSON.stringify(data)
  const result = reconcile(data)
  selected(result).arguments.message = 'mutated candidate'
  expect(JSON.stringify(data)).toBe(before)
})
it.each(['terminal', 'tool', 'target', 'run', 'duplicate'])('TASK-04: rejects conflicting %s evidence before publication', conflict => {
  const data = input(tool('success'))
  if (conflict === 'terminal') data.projectedActivities[0]!.status = 'denied'
  if (conflict === 'tool') data.projectedActivities[0]!.toolName = 'different_tool'
  if (conflict === 'target') data.currentActivities[0]!.approvalTarget = { agentRunId: 'foreign' }
  if (conflict === 'run') data.projectedConversation.id = 'foreign'
  if (conflict === 'duplicate') (data.projectedConversation.messages[1] as any).segments.push(tool('parsed', { arguments: { conflicting: true } }))
  const before = JSON.stringify(data)
  expect(() => reconcile(data)).toThrow()
  expect(JSON.stringify(data)).toBe(before)
})
it('TASK-04: equivalent duplicates normalize to one exact tool and Activity; projected placeholder name is completed', () => {
  const data = input(tool('awaiting-approval'), tool('parsed', { toolName: 'tool' }))
  ;(data.projectedConversation.messages[1] as any).segments.push({ ...(data.projectedConversation.messages[1] as any).segments[0] })
  data.projectedActivities.push({ ...data.projectedActivities[0]! })
  const result = reconcile(data)
  expect((result.conversation.messages[1] as any).segments).toHaveLength(1)
  expect(result.activities).toHaveLength(1)
  expect(selected(result).toolName).toBe('run_bash')
})
it('TASK-04: actual optional routing retained only in Activity fills the copied invocation', () => {
  const data = input(tool('awaiting-approval', { approvalTarget: null }))
  data.currentActivities = [{ ...data.currentActivities[0]!, approvalTarget: { agentRunId: 'task' } }]
  const result = reconcile(data)
  expect(selected(result).approvalTarget).toEqual({ agentRunId: 'task' })
  expect((result.activities[0] as ToolActivity).approvalTarget).toEqual({ agentRunId: 'task' })
})
it('autobyteus-609 D-D2: a member\'s call stopped live meets the node\'s read-back "interrupted" and stays Stopped; the old read-back "error" was a conflict', () => {
  const live = tool('interrupted', { error: 'Tool execution interrupted.' })
  const readBack = tool('interrupted', { arguments: { message: 'actual' }, logs: [], error: 'Tool execution interrupted.' })
  const result = reconcile(input(live, readBack))
  expect(selected(result)).toMatchObject({ status: 'interrupted', error: 'Tool execution interrupted.' })
  expect(result.activities[0]).toMatchObject({ status: 'interrupted' })
  expect(() => reconcile(input(live, tool('error', { error: 'Tool execution interrupted.' })))).toThrow(/Conflicting terminal tool outcomes/)
})

// autobyteus-681 S-2 (AC-001, REQ-002): run 6's counts. The stored window (it does not start at the run's beginning)
// holds one response: 90 tool calls with a text after each 9, from t=10 s. The live Activity holds the 10 calls before
// the window, the 90 stored, a call awaiting approval and a completed call, the last two not yet stored.
describe('a live member load never makes a block of one tool call (autobyteus-681)', () => {
  const at = (ms: number) => new Date(ms)
  const call = (id: string, status: ToolInvocationStatus): ToolCallSegment => ({ type: 'tool_call', invocationId: id, toolName: 'run_bash',
    status, arguments: { command: id }, logs: [], result: status === 'success' ? 'ok' : null, error: null })
  const toolActivity = (id: string, status: ToolInvocationStatus, ms: number): ToolActivity => ({ ...call(id, status), kind: 'tool', activityId: id, timestamp: at(ms) })
  const storedIds = Array.from({ length: 90 }, (_, index) => `stored-${index}`)
  const olderIds = Array.from({ length: 10 }, (_, index) => `older-${index}`)
  const storedResponse = () => ({ type: 'ai' as const, text: '', isComplete: true, timestamp: at(10_000),
    segments: storedIds.flatMap((id, index) => [call(id, 'success'),
      ...(index % 9 === 8 ? [{ type: 'text' as const, content: `Batch ${Math.floor(index / 9) + 1} done.` }] : [])]) })
  const load = (projectedHasEarlier: boolean) => reconcile({
    agentRunId: 'task',
    currentConversation: { id: 'task', createdAt: '', updatedAt: '', messages: [] },
    currentActivities: [
      ...olderIds.map((id, index) => toolActivity(id, 'success', 1_000 + index)),
      ...storedIds.map((id, index) => toolActivity(id, 'success', 10_000 + index)),
      toolActivity('pending', 'awaiting-approval', 20_000),
      toolActivity('newer-done', 'success', 20_001),
    ],
    projectedConversation: { id: 'task', createdAt: '', updatedAt: '', messages: [storedResponse()] },
    projectedActivities: storedIds.map((id, index) => toolActivity(id, 'success', 10_000 + index)),
    projectedHasEarlier,
  })
  const blocks = (result: ReturnType<typeof reconcile>) => result.conversation.messages.filter((message) => message.type === 'ai') as any[]
  const toolIds = (block: any) => block.segments.filter((segment: any) => segment.invocationId).map((segment: any) => segment.invocationId)

  it('older calls stay in Activity only; the not-yet-stored ones join the response, the pending one still pending; one block', () => {
    const result = load(true)
    const response = blocks(result)
    expect(response).toHaveLength(1)
    expect(toolIds(response[0]).slice(-2)).toEqual(['pending', 'newer-done'])
    expect(response[0].segments.find((segment: any) => segment.invocationId === 'pending').status).toBe('awaiting-approval')
    expect(response.flatMap(toolIds).filter((id: string) => id.startsWith('older-'))).toEqual([])
    const activityIds = result.activities.map((activity: any) => activity.invocationId)
    expect(activityIds).toEqual(expect.arrayContaining([...olderIds, ...storedIds, 'pending', 'newer-done']))
    expect(activityIds).toHaveLength(102)
    expect(blocks(result).some((block) => block.segments.length === 1)).toBe(false)
  })

  it('W-4: a window that starts at the run\'s beginning has nothing older: every missing call joins the response, in time order', () => {
    const response = blocks(load(false))
    expect(response).toHaveLength(1)
    expect(toolIds(response[0]).slice(-12)).toEqual([...olderIds, 'pending', 'newer-done'])
  })

  it('missing calls after a person\'s message, with no agent block after it, go into one new block (never one per call)', () => {
    const result = reconcile({
      agentRunId: 'task',
      currentConversation: { id: 'task', createdAt: '', updatedAt: '', messages: [] },
      currentActivities: [toolActivity('b', 'success', 5_002), toolActivity('a', 'executing', 5_001)],
      projectedConversation: { id: 'task', createdAt: '', updatedAt: '', messages: [
        { type: 'user', text: 'Go on.', timestamp: at(5_000) }] },
      projectedActivities: [],
      projectedHasEarlier: true,
    })
    const response = blocks(result)
    expect(response).toHaveLength(1)
    expect(toolIds(response[0])).toEqual(['a', 'b'])
    expect(response[0].timestamp).toEqual(at(5_001))
  })
})
