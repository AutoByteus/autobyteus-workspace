import { describe, expect, it } from 'vitest'
import { presentTaskRoot } from '../taskRootPresentation'
import type { TaskRootView } from '~/types/project'

const root = (overrides: Partial<TaskRootView>): TaskRootView => ({
  kind: 'agent', recipientAddress: '/w', displayName: 'worker', ingressAgentRunId: 'w', teamRunId: null,
  delegatingRun: { kind: 'agent', runId: 'm' }, topRun: { kind: 'agent', runId: 'm' }, openTarget: { runKind: 'agent', runId: 'w', agentRunId: 'w' },
  start: 'started', lastTurnFailed: false, startError: null, closed: false, status: 'offline', ...overrides,
} as TaskRootView)

/** autobyteus-83: an open Task's worker that is not live and whose latest turn failed reads Error, not Offline. */
describe('presentTaskRoot with an open failure (autobyteus-83)', () => {
  it('a not-live worker with its failure open is Error', () => {
    expect(presentTaskRoot(root({ lastTurnFailed: true }), true).state).toBe('error')
  })

  it('a not-live worker with no open failure stays Offline; a live worker shows its own status whatever the flag', () => {
    expect(presentTaskRoot(root({}), true).state).toBe('offline')
    expect(presentTaskRoot(root({ status: 'running', lastTurnFailed: true }), true).state).toBe('running')
  })

  it('a closed Task is Offline (muted) and a start that failed is "failed"', () => {
    expect(presentTaskRoot(root({ closed: true, lastTurnFailed: true }), true).state).toBe('offline')
    expect(presentTaskRoot(root({ start: 'failed', lastTurnFailed: true }), true).state).toBe('failed')
  })
})
