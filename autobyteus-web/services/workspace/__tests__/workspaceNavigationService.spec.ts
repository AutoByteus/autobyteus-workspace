import { describe, expect, it, vi } from 'vitest'
import type { LocationQuery } from 'vue-router'
import { TeamMountedElsewhereError } from '~/services/runOpen/teamMountedElsewhereError'

const {
  openAgentRunMock,
  openTeamRunMock,
  ensureWorkspaceByRootPathMock,
  resolveWorkspaceMetadataByRootPathMock,
  getTeamContextByIdMock,
  openTeamMemberRunMock,
  inspectTeamMemberMock,
  selectRunMock,
  isReopenRequiredMock,
} = vi.hoisted(() => ({
  isReopenRequiredMock: vi.fn(() => false),
  openAgentRunMock: vi.fn(),
  openTeamRunMock: vi.fn(),
  ensureWorkspaceByRootPathMock: vi.fn(),
  resolveWorkspaceMetadataByRootPathMock: vi.fn(),
  getTeamContextByIdMock: vi.fn(),
  openTeamMemberRunMock: vi.fn(),
  inspectTeamMemberMock: vi.fn(),
  selectRunMock: vi.fn(),
}))

vi.mock('~/services/runOpen/agentRunOpenCoordinator', () => ({
  openAgentRun: openAgentRunMock,
}))

vi.mock('~/services/runOpen/teamRunOpenCoordinator', () => ({
  openTeamRun: openTeamRunMock,
}))

vi.mock('~/stores/runHistoryLoadActions', () => ({
  ensureRunHistoryWorkspaceByRootPath: ensureWorkspaceByRootPathMock,
  resolveRunHistoryWorkspaceMetadataByRootPath: resolveWorkspaceMetadataByRootPathMock,
}))

vi.mock('~/stores/agentTeamContextsStore', () => ({
  useAgentTeamContextsStore: () => ({ getTeamContextById: getTeamContextByIdMock }),
}))

vi.mock('~/stores/agentTeamRunStore', () => ({
  useAgentTeamRunStore: () => ({ isTeamStreamReopenRequired: isReopenRequiredMock }),
}))
vi.mock('~/stores/runHistoryStore', () => ({
  useRunHistoryStore: () => ({
    openTeamMemberRun: openTeamMemberRunMock,
    inspectTeamMember: inspectTeamMemberMock,
  }),
}))

vi.mock('~/stores/agentSelectionStore', () => ({
  useAgentSelectionStore: () => ({
    beginSelectionIntent: () => ({ isCurrent: () => true }), selectRun: selectRunMock }),
}))

import {
  buildAgentOrgActiveRoute,
  buildAgentOrgLaunchRoute,
  buildAgentRunChatRoute,
  buildWorkspaceExecutionRoute,
  chatRouteRunId,
  isAgentOrgLaunchRoute,
  isAgentOrgRunRoute,
  resolveSelectionRoute,
  createWorkspaceExecutionLinkSignature,
  openWorkspaceExecutionLink,
  parseWorkspaceExecutionLinkQuery,
  stripWorkspaceExecutionLinkQuery,
} from '../workspaceNavigationService'

describe('workspaceNavigationService', () => {
  it('routes agent execution links to the chat view and never parses them from /workspace', () => {
    const route = buildWorkspaceExecutionRoute({
      kind: 'agent',
      runId: 'agent-run-1',
    })

    expect(route).toEqual({ path: '/chat', query: { id: 'agent-run-1' } })
    expect(buildAgentRunChatRoute('agent-run-1')).toEqual(route)
    expect(parseWorkspaceExecutionLinkQuery({
      workspaceExecutionKind: 'agent',
      workspaceExecutionRunId: 'agent-run-1',
    })).toBeNull()
    expect(createWorkspaceExecutionLinkSignature({ kind: 'agent', runId: 'agent-run-1' })).toBe('agent:agent-run-1')
  })

  // collapsed-left-panel-expand-keeps-run (D-7): one meaning of the run routes for the center and the highlight.
  it('reads the run id a /chat route opens, or none on New chat', () => {
    expect(chatRouteRunId((buildAgentRunChatRoute('run-1') as any).query)).toBe('run-1')
    expect(chatRouteRunId({ id: ' run-2 ' })).toBe('run-2')
    expect(chatRouteRunId({ id: ['run-3', 'run-4'] })).toBe('run-3')
    expect(chatRouteRunId({ id: '  ' })).toBeNull()
    expect(chatRouteRunId({})).toBeNull()
  })

  it('tells an Org run route from the Org launch page', () => {
    const active = (buildAgentOrgActiveRoute('org-def', 'org-run') as any).query as LocationQuery
    const launch = (buildAgentOrgLaunchRoute('org-def', 'org-run') as any).query as LocationQuery
    expect(isAgentOrgRunRoute(active)).toBe(true)
    expect(isAgentOrgRunRoute({ ...active, mode: 'history' })).toBe(true)
    expect(isAgentOrgRunRoute(launch)).toBe(false)
    expect(isAgentOrgRunRoute({ ...active, orgRunId: '' })).toBe(false)
    expect(isAgentOrgRunRoute({})).toBe(false)
    expect(isAgentOrgLaunchRoute(launch)).toBe(true)
    expect(isAgentOrgLaunchRoute(active)).toBe(false)
    expect(isAgentOrgLaunchRoute({})).toBe(false)
  })

  it('resolves committed selections to the chat view for agents and the workspace for teams', () => {
    expect(resolveSelectionRoute({ type: 'agent', runId: 'run-9' })).toEqual({ path: '/chat', query: { id: 'run-9' } })
    expect(resolveSelectionRoute({ type: 'team', runId: 'team-1' })).toBe('/workspace')
  })

  it('builds and parses team execution routes with member focus', () => {
    const route = buildWorkspaceExecutionRoute({
      kind: 'team',
      teamRunId: 'team-run-1',
      agentRunId: 'writer-run-1',
    })

    expect(parseWorkspaceExecutionLinkQuery((route as any).query as LocationQuery)).toEqual({
      kind: 'team',
      teamRunId: 'team-run-1',
      agentRunId: 'writer-run-1',
    })
    expect(createWorkspaceExecutionLinkSignature({ kind: 'team', teamRunId: 'team-run-1', agentRunId: 'writer-run-1' })).toBe('team:team-run-1:writer-run-1')
  })

  it('strips workspace execution query params without disturbing others', () => {
    expect(stripWorkspaceExecutionLinkQuery({
      workspaceExecutionKind: 'team',
      workspaceExecutionRunId: 'team-run-1',
      workspaceExecutionAgentRunId: 'writer-run-1',
      preserved: 'value',
    })).toEqual({
      preserved: 'value',
    })
  })

  it('routes agent execution links through the agent open coordinator', async () => {
    await openWorkspaceExecutionLink({
      kind: 'agent',
      runId: 'agent-run-1',
    })

    expect(openAgentRunMock).toHaveBeenCalledWith({
      selectionIntent: expect.objectContaining({ isCurrent: expect.any(Function) }),
      runId: 'agent-run-1',
      fallbackAgentName: null,
      resolveWorkspaceMetadataByRootPath: resolveWorkspaceMetadataByRootPathMock,
      ensureWorkspaceByRootPath: ensureWorkspaceByRootPathMock,
    })
    expect(openTeamRunMock).not.toHaveBeenCalled()
  })

  it('routes an absent exact team execution link through the history facade', async () => {
    await openWorkspaceExecutionLink({
      kind: 'team',
      teamRunId: 'team-run-1',
      agentRunId: 'writer-run-1',
    })

    expect(openTeamMemberRunMock).toHaveBeenCalledWith('team-run-1', 'writer-run-1', expect.objectContaining({ selectionIntent: expect.any(Object) }))
    expect(openTeamRunMock).not.toHaveBeenCalled()
  })

  // autobyteus-654 H2: a mounted Team whose stream needs recovery opens the linked member through the recovery's
  // reopen (which retries once around a recovery commit), as the tree does; a healthy mounted Team is inspected.
  it('routes a member link of a mounted Team in recovery through the history facade, a healthy one through inspection', async () => {
    openTeamMemberRunMock.mockReset()
    inspectTeamMemberMock.mockReset()
    getTeamContextByIdMock.mockReturnValue({})
    isReopenRequiredMock.mockReturnValue(true)
    openTeamMemberRunMock.mockResolvedValue({ disposition: 'committed' })
    await openWorkspaceExecutionLink({ kind: 'team', teamRunId: 'team-run-1', agentRunId: 'writer-run-1' })
    expect(openTeamMemberRunMock).toHaveBeenCalledWith('team-run-1', 'writer-run-1', expect.objectContaining({ selectionIntent: expect.any(Object) }))
    expect(inspectTeamMemberMock).not.toHaveBeenCalled()

    isReopenRequiredMock.mockReturnValue(false)
    inspectTeamMemberMock.mockResolvedValue({ disposition: 'committed' })
    await openWorkspaceExecutionLink({ kind: 'team', teamRunId: 'team-run-1', agentRunId: 'writer-run-1' })
    expect(inspectTeamMemberMock).toHaveBeenCalledTimes(1)
    expect(openTeamMemberRunMock).toHaveBeenCalledTimes(1)
    getTeamContextByIdMock.mockReset()
  })

  it('a Team-only link whose Team another caller mounted meanwhile selects that Team (autobyteus-685 C-1)', async () => {
    getTeamContextByIdMock.mockReturnValue(undefined)
    selectRunMock.mockClear()
    openTeamRunMock.mockRejectedValueOnce(new TeamMountedElsewhereError('team-run-2', 'while_loading'))
    await expect(openWorkspaceExecutionLink({ kind: 'team', teamRunId: 'team-run-2', agentRunId: null })).resolves.toEqual({ disposition: 'committed' })
    expect(selectRunMock).toHaveBeenCalledExactlyOnceWith('team-run-2', 'team')

    let current = true
    openTeamRunMock.mockImplementationOnce(async () => { current = false; throw new TeamMountedElsewhereError('team-run-2', 'while_loading') })
    await expect(openWorkspaceExecutionLink({ kind: 'team', teamRunId: 'team-run-2', agentRunId: null }, { isCurrent: () => current } as never))
      .resolves.toEqual({ disposition: 'superseded' })
    expect(selectRunMock).toHaveBeenCalledTimes(1)
    openTeamRunMock.mockRejectedValueOnce(new Error('projection unavailable'))
    await expect(openWorkspaceExecutionLink({ kind: 'team', teamRunId: 'team-run-2', agentRunId: null })).rejects.toThrow('projection unavailable')
    getTeamContextByIdMock.mockReset()
  })
})
