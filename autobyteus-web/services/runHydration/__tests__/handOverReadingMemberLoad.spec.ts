import { expect, it } from 'vitest'
import type { Conversation } from '~/types/conversation'
import type { ToolActivity } from '~/types/activity/RunActivity'
import type { ToolCallSegment } from '~/types/segments'
import { reconcileTeamMemberToolState as reconcile } from '../teamMemberToolStateReconciliation'

/**
 * autobyteus-688: the founder's shape, with invented data. A Team member switched runtime; on the new runtime it read
 * its work journal in eleven `sed -n 'N,Mp'` chunks (one turn, the evening before). Its stored conversation window holds
 * only later turns, ending with a text; the stored Activity window (the last tool calls) still holds the eleven reads.
 * The member is opened while its Team runs (a member load with live tool authority), then it is idle.
 */
const EVENING = Date.UTC(2026, 10, 30, 19, 39, 0)
const MORNING = Date.UTC(2026, 11, 1, 6, 0, 0)
const chunk = (i: number): ToolCallSegment => ({ type: 'tool_call', invocationId: `read-${i}`, toolName: 'run_bash', status: 'success',
  arguments: { command: `/bin/bash -lc "sed -n '${i * 1000 + 1},${(i + 1) * 1000}p' /workspace/journal.md"` }, logs: [], result: 'lines', error: null })
const reads = Array.from({ length: 11 }, (_, i) => chunk(i))
const readActivities: ToolActivity[] = reads.map((segment, i) => ({ ...segment, kind: 'tool', activityId: segment.invocationId,
  timestamp: new Date(EVENING + i * 40) }))
const windowCall: ToolCallSegment = { type: 'tool_call', invocationId: 'fetch', toolName: 'run_bash', status: 'success',
  arguments: { command: 'git fetch origin' }, logs: [], result: 'ok', error: null }
const windowActivity: ToolActivity = { ...windowCall, kind: 'tool', activityId: 'fetch', timestamp: new Date(MORNING + 60_000) }
const stored = (): Conversation => ({ id: 'designer', createdAt: '', updatedAt: '', messages: [
  { type: 'user', text: 'Continue with round 1.', timestamp: new Date(MORNING), contextFilePaths: [] },
  { type: 'ai', text: '', segments: [windowCall], timestamp: new Date(MORNING + 60_000), isComplete: true },
  { type: 'ai', text: 'Summary. You are not needed until round 2.', segments: [{ type: 'text', content: 'Summary. You are not needed until round 2.' } as never],
    timestamp: new Date(MORNING + 120_000), isComplete: true },
] })

it('688: the hand-over reading of an earlier turn is not drawn after the newest text on a member load (Activity keeps it)', () => {
  const result = reconcile({ agentRunId: 'designer',
    currentConversation: stored(), currentActivities: [...readActivities, windowActivity],
    projectedConversation: stored(), projectedActivities: [...readActivities, windowActivity],
    projectedHasEarlier: true } as Parameters<typeof reconcile>[0])
  const messages = result.conversation.messages
  const last = messages[messages.length - 1]!
  // The newest text stays the last row: nothing is placed after it.
  expect(last.type === 'ai' && last.text).toBe('Summary. You are not needed until round 2.')
  // No block of a single tool call, and none of the eleven earlier reads in the conversation.
  const toolIds = messages.flatMap((m) => m.type === 'ai' ? m.segments.filter((s): s is ToolCallSegment => s.type === 'tool_call').map((s) => s.invocationId) : [])
  expect(toolIds).toEqual(['fetch'])
  // They stay in the Activity panel.
  expect(result.activities.map((a) => (a as ToolActivity).invocationId)).toEqual(expect.arrayContaining(reads.map((r) => r.invocationId)))
})
