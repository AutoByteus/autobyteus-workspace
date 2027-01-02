import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RunningApplicationsFeed, parseRunningApplicationsMessage } from '../runningApplicationsFeed'
import type { RunningApplicationsMessage } from '~/types/runningApplications'

class FakeSocket {
  onmessage: ((event: { data: unknown }) => void) | null = null
  onclose: (() => void) | null = null
  onerror: (() => void) | null = null
  closed = false
  constructor(readonly url: string) {}
  close() { this.closed = true }
  receive(value: unknown) { this.onmessage?.({ data: typeof value === 'string' ? value : JSON.stringify(value) }) }
  drop() { this.onclose?.() }
}

const message = (applications: unknown[], stoppedApplicationIds: string[] = []) => ({
  type: 'RUNNING_APPLICATIONS',
  payload: { applications, stoppedApplicationIds, installedApplicationsRevision: 0, nodeInstanceId: 'node-1' },
})

describe('RunningApplicationsFeed (autobyteus-732, record F)', () => {
  let sockets: FakeSocket[], delivered: RunningApplicationsMessage[]
  const feed = () => new RunningApplicationsFeed({
    endpoint: () => 'ws://node/ws/applications/running',
    deliver: (value) => delivered.push(value),
    createSocket: (url) => { const socket = new FakeSocket(url); sockets.push(socket); return socket },
  })
  beforeEach(() => { vi.useFakeTimers(); sockets = []; delivered = [] })
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

  it('parses the node list and drops malformed entries and frames', () => {
    expect(parseRunningApplicationsMessage(JSON.stringify(message(
      [{ applicationId: 'a', state: 'RUNNING', workingAgentCount: 2, agentActivityRevision: 0 }, { applicationId: 'b', state: 'GONE', workingAgentCount: 0, agentActivityRevision: 0 },
        { applicationId: 'd', state: 'RUNNING', workingAgentCount: 0 }],
      ['c'],
    )))).toEqual(message([{ applicationId: 'a', state: 'RUNNING', workingAgentCount: 2, agentActivityRevision: 0 }], ['c']))
    expect(parseRunningApplicationsMessage('{"type":"connected"}')).toBeNull()
    expect(parseRunningApplicationsMessage(JSON.stringify({ type: 'RUNNING_APPLICATIONS', payload: { applications: [] } }))).toBeNull()
    // autobyteus-781 (AR-017): the node instance ID is part of every list and reaches the store.
    expect(parseRunningApplicationsMessage(JSON.stringify(message([])))?.payload.nodeInstanceId).toBe('node-1')
    for (const nodeInstanceId of [undefined, '', 7]) {
      expect(parseRunningApplicationsMessage(JSON.stringify({ type: 'RUNNING_APPLICATIONS', payload: { applications: [], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId } }))).toBeNull()
    }
    expect(parseRunningApplicationsMessage('not json')).toBeNull()
  })

  it('delivers each list in order', () => {
    feed().retain()
    expect(sockets[0]!.url).toBe('ws://node/ws/applications/running')
    sockets[0]!.receive(message([{ applicationId: 'a', state: 'STARTING', workingAgentCount: 0, agentActivityRevision: 0 }]))
    sockets[0]!.receive(message([], ['a']))
    expect(delivered.map((value) => value.payload.stoppedApplicationIds)).toEqual([[], ['a']])
  })

  it('treats the list a connection opens with as connected: the backoff starts again after it', () => {
    feed().retain()
    sockets[0]!.drop()
    vi.advanceTimersByTime(1000)
    sockets[1]!.drop()
    vi.advanceTimersByTime(2000)
    sockets[2]!.receive(message([]))
    sockets[2]!.drop()
    vi.advanceTimersByTime(999)
    expect(sockets).toHaveLength(3)
    vi.advanceTimersByTime(1)
    expect(sockets).toHaveLength(4)
  })
})
