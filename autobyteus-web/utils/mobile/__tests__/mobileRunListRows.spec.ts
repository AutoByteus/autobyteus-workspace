import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useRunStatusStore } from '~/stores/runStatusStore'
import type { RunTreeRowDto } from '@autobyteus/collaboration-stream-contracts'
import { buildMobileRunListRows, openAgentRunIdOf, treeDisplayRowsOf, type MobileRunListSources } from '../mobileRunListRows'
import { agentRow, teamRows } from '~/test-support/runTreeFixtures'
import { AgentStatus } from '~/types/agent/AgentStatus'

/**
 * autobyteus-461 SR-084, F-73: the phone's run list shows each listed run's tree as the server built it: the same rows,
 * in the same order and nesting, as the desktop shows; nothing about a run is derived on the phone.
 */
const agentEntry = { kind: 'agent', key: 'agent:host', runId: 'host', name: 'Manager', lastActivityAt: 't',
  run: { runId: 'host', summary: 'Plan', currentStatus: AgentStatus.Idle, hasCollaboration: true } } as never
const peer: RunTreeRowDto = { key: 'peer_agent:pub', parentKey: 'agent:host', depth: 1, kind: 'peer_agent', name: 'publisher', address: '/publisher',
  openTarget: { runKind: 'agent', runId: 'pub', agentRunId: 'pub', nodeId: 'beta' }, statusIds: ['pub'],
  peer: { nodeId: 'beta', nodeName: 'beta-node', title: 'Publish the draft.', reachable: false } }
const tree: RunTreeRowDto[] = [agentRow('host', null, 0), agentRow('writer', 'agent:host', 1), agentRow('helper', 'agent:writer', 2),
  ...teamRows('squad', 'agent:host', 1, ['lead', 'dev']), peer]
/** A definition's picture address, as the definition avatar store answers it (autobyteus-669 W-3). */
const pictureOf = (kind: string, id: string | null | undefined) => id ? `/rest/definition-avatars/${kind}/${id}?v=1` : null
const sources = (expanded: ReadonlySet<string> = new Set()): MobileRunListSources => ({
  entries: [agentEntry], treeRows: () => tree, avatarOf: pictureOf, statusOf: (row, id) => row.kind === 'team' ? 'running' : id === 'writer' ? 'running' : 'idle', turnFailedOf: () => false, backgroundTasksOf: () => 0,
  isTreeRowExpanded: (_entry, row) => row.kind === 'team' ? expanded.has(row.key) : true, taskSummary: () => null,
  isRunExpanded: () => true, isTeamExpanded: () => true, isAgentOrgRunExpanded: () => true,
})

describe('buildMobileRunListRows (SR-084, F-73)', () => {
  // autobyteus-669 W-4 (REQ-004, AC-004): each row shows its own definition's picture; a peer's row its fallback.
  it('gives each row its definition\'s picture: the listed run\'s, a tree row\'s by its definition ID, none for a peer', () => {
    const entry = { ...(agentEntry as object), agentDefinitionId: 'manager' } as never
    const withDefinitions: RunTreeRowDto[] = [agentRow('host', null, 0), { ...agentRow('writer', 'agent:host', 1), definitionId: 'writer-def' },
      { ...agentRow('helper', 'agent:host', 1) }, ...teamRows('squad', 'agent:host', 1, ['lead']).map((row) => ({ ...row, definitionId: row.kind === 'team' ? 'squad-def' : 'lead-def' })),
      { ...peer, definitionId: 'their-def' }]
    const rows = buildMobileRunListRows({ ...sources(new Set(['team:squad'])), entries: [entry], treeRows: () => withDefinitions })
    expect(Object.fromEntries(rows.map((row) => [row.key, row.avatarUrl]))).toEqual({
      'agent:host': '/rest/definition-avatars/agent/manager?v=1',
      'agent:host/agent:writer': '/rest/definition-avatars/agent/writer-def?v=1',
      'agent:host/agent:helper': null,
      'agent:host/team:squad': '/rest/definition-avatars/team/squad-def?v=1',
      'agent:host/team_member:squad:lead': '/rest/definition-avatars/agent/lead-def?v=1',
      'agent:host/peer_agent:pub': null,
    })
  })

  // autobyteus-83 SR-007/SR-008: a stopped run, a delegated row and a Team whose latest turn failed read Error on the phone.
  it('shows Error for a not-live run whose latest turn failed: the listed run, a tree row, and a Team with a failed member', () => {
    const failing = (ids: string[]) => (_row: RunTreeRowDto, id: string) => ids.includes(id)
    const stoppedEntry = { ...(agentEntry as object), run: { runId: 'host', summary: 'Plan', currentStatus: AgentStatus.Offline, lastTurnFailed: true, hasCollaboration: true } } as never
    const rows = buildMobileRunListRows({ ...sources(), entries: [stoppedEntry],
      statusOf: () => 'offline', turnFailedOf: failing(['writer', 'squad']) })
    expect(rows.find((row) => row.key === 'agent:host')!.status).toBe('error')
    expect(rows.find((row) => row.key === 'agent:host/agent:writer')!.status).toBe('error')
    expect(rows.find((row) => row.key === 'agent:host/agent:helper')!.status).toBe('offline')
    expect(rows.find((row) => row.key === 'agent:host/team:squad')!.status).toBe('error')
    // A live run that is running shows running whatever the flag says.
    const live = buildMobileRunListRows({ ...sources(), statusOf: () => 'running', turnFailedOf: () => true })
    expect(live.find((row) => row.key === 'agent:host/agent:writer')!.status).toBe('running')
  })

  it('lists the run, then its tree\'s rows under its own row, as the desktop shows them (same keys, order and depth)', () => {
    const rows = buildMobileRunListRows(sources())
    const desktop = treeDisplayRowsOf(agentEntry, sources())
    expect(rows.slice(1).map((row) => [row.key, row.depth])).toEqual(desktop.map((display) => [`agent:host/${display.tree.key}`, display.row.depth + 1]))
    expect(rows.map((row) => row.key)).toEqual(['agent:host', 'agent:host/agent:writer', 'agent:host/agent:helper', 'agent:host/team:squad', 'agent:host/peer_agent:pub'])
    expect(rows[0]).toMatchObject({ depth: 0, avatar: 'agent', hasChildren: true, expanded: true, fold: { kind: 'run', runId: 'host' } })
  })

  it('shows each row its own run\'s status (a team\'s its run\'s), a peer\'s node and title, and folds a team until it is expanded', () => {
    const folded = buildMobileRunListRows(sources())
    expect(folded.find((row) => row.key === 'agent:host/team:squad')).toMatchObject({ avatar: 'team', status: 'running', hasChildren: true, expanded: false })
    expect(folded.find((row) => row.key === 'agent:host/agent:writer')!.status).toBe('running')
    expect(folded.find((row) => row.key === 'agent:host/peer_agent:pub')).toMatchObject({ title: 'Publish the draft.', remote: { nodeName: 'beta-node', reachable: false } })
    const open = buildMobileRunListRows(sources(new Set(['team:squad'])))
    expect(open.filter((row) => row.key.startsWith('agent:host/team_member:squad')).map((row) => row.depth)).toEqual([2, 2])
  })

  it('autobyteus-448: a row carries its run\'s running background tasks; a team row shows its sum by the Team rule', () => {
    const counted: MobileRunListSources = { ...sources(), statusOf: (row) => row.kind === 'team' ? 'error' : 'idle',
      backgroundTasksOf: (row, id) => row.kind === 'team' ? 3 : id === 'writer' ? 2 : 0 }
    const rows = buildMobileRunListRows(counted)
    expect(rows.find((row) => row.key === 'agent:host/agent:writer')).toMatchObject({ status: 'idle', backgroundTasksRunning: 2 })
    expect(rows.find((row) => row.key === 'agent:host/agent:helper')).toMatchObject({ status: 'idle', backgroundTasksRunning: 0 })
    // busy > background > error: an errored team whose agents have background tasks running shows them.
    expect(rows.find((row) => row.key === 'agent:host/team:squad')).toMatchObject({ status: 'idle', backgroundTasksRunning: 3 })
  })

  it('a row opens where the server says: its target\'s agent marks the open row', () => {
    const rows = buildMobileRunListRows(sources(new Set(['team:squad'])))
    expect(openAgentRunIdOf(rows.find((row) => row.key === 'agent:host/agent:helper')!)).toBe('helper')
    expect(openAgentRunIdOf(rows.find((row) => row.key === 'agent:host/team_member:squad:dev')!)).toBe('dev')
    expect(openAgentRunIdOf(rows.find((row) => row.key === 'agent:host/team:squad')!)).toBeNull()
    expect(openAgentRunIdOf(rows[0]!)).toBe('host')
  })
})

// autobyteus-83 DEC-021 (MSP-83-3): the phone's Org row reads Error while a unit's failure is open and none is working.
describe('the Org row\'s state on the phone (DEC-021)', () => {
  const orgEntry = { kind: 'org', key: 'org:o1', runId: 'o1', name: 'Delivery', lastActivityAt: 't', isActive: false, definitionId: 'd',
    orgRun: { rootRunId: 'o1', summary: '', executionTree: { rootOrg: { members: [] } } } }
  const orgRowOf = (isActive: boolean) => buildMobileRunListRows({ ...sources(), entries: [{ ...orgEntry, isActive } as never], treeRows: () => [], isAgentOrgRunExpanded: () => false })[0]!
  const tell = (status: string, lastTurnFailed: boolean) => useRunStatusStore().apply({ type: 'RUN_STATE_CHANGED', payload: {
    kind: 'agent_org', runId: 'o1', answer: 'answered', node: null, status, backgroundTasksRunning: 0, lastTurnFailed, lastActivityAt: null } } as never)
  beforeEach(() => { setActivePinia(createPinia()) })

  it('a stopped Org with a unit\'s open failure reads Error; with none it reads Stopped (offline)', () => {
    tell('offline', true)
    expect(orgRowOf(false).status).toBe('error')
    tell('offline', false)
    expect(orgRowOf(false).status).toBe('offline')
  })

  it('a live Org with a failed unit and another working reads Running; with the failed unit alone it reads Error', () => {
    tell('running', true)
    expect(orgRowOf(true).status).toBe('running')
    tell('error', true)
    expect(orgRowOf(true).status).toBe('error')
    tell('idle', false)
    expect(orgRowOf(true).status).toBe('running') // an active Org's liveness, as before
  })

  it('an Org whose answer has not come reads its liveness: Stopped or Running', () => {
    expect(orgRowOf(false).status).toBe('offline')
    expect(orgRowOf(true).status).toBe('running')
  })
})
