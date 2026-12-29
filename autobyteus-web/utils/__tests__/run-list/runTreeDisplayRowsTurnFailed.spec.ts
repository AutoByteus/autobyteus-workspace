import { describe, expect, it } from 'vitest'
import { runTreeDisplayRows } from '../../runTree/runTreeDisplayRows'

/** autobyteus-83 SR-007/SR-008: a row carries its agent's open failure; a team row follows the Team rule over it. */
const rows = [
  { key: 'team:t', parentKey: null, depth: 0, kind: 'team', name: 'team', address: null, openTarget: { runKind: 'agent_team', runId: 't', agentRunId: 'lead' }, statusIds: ['t'] },
  { key: 'm:lead', parentKey: 'team:t', depth: 1, kind: 'team_member', name: 'lead', address: '/lead', openTarget: { runKind: 'agent_team', runId: 't', agentRunId: 'lead' }, statusIds: ['lead'] },
  { key: 'a:w', parentKey: null, depth: 0, kind: 'agent', name: 'worker', address: null, openTarget: { runKind: 'agent', runId: 'w', agentRunId: 'w' }, statusIds: ['w'] },
] as never

const build = (statuses: Record<string, string | null>, failed: Record<string, boolean>) => runTreeDisplayRows({
  rows, rootKey: null, topRunId: 'top', isExpanded: () => true,
  statusOf: (_row, id) => statuses[id] ?? null, turnFailedOf: (_row, id) => failed[id] ?? false,
})

describe('runTreeDisplayRows with an open failure (autobyteus-83)', () => {
  it('an agent row keeps its raw status (liveness) and carries its flag; the shown word is made from both where it is drawn', () => {
    const [, lead, worker] = build({ t: 'offline', lead: 'offline', w: 'offline' }, { lead: true })
    expect(lead!.row).toMatchObject({ currentStatus: 'offline', lastTurnFailed: true })
    expect(worker!.row).toMatchObject({ currentStatus: 'offline', lastTurnFailed: false })
  })

  it('a team row reads Error when a member is offline with its failure open, and keeps its own word otherwise', () => {
    expect(build({ t: 'offline' }, { t: true })[0]!.teamStatus).toBe('error')
    expect(build({ t: 'idle' }, { t: true })[0]!.teamStatus).toBe('error')
    expect(build({ t: 'idle' }, {})[0]!.teamStatus).toBe('idle')
    // Busy ranks first, as in the Team rule.
    expect(build({ t: 'running' }, { t: true })[0]!.teamStatus).toBe('running')
    // An agent row has no team status; a team row has no agent status.
    expect(build({ t: 'idle' }, {})[2]!.teamStatus).toBeNull()
    expect(build({ t: 'idle' }, { t: true })[0]!.row.currentStatus).toBeNull()
  })
})
