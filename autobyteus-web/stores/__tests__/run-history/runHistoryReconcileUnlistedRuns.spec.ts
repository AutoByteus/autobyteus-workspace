import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { reconcileDiscoveredActiveRuns, type RunHistoryFetchStoreLike } from '~/stores/runHistoryLoadActions'
import { useAgentContextsStore } from '~/stores/agentContextsStore'
import { useAgentRunStore } from '~/stores/agentRunStore'
import { useAgentTeamContextsStore } from '~/stores/agentTeamContextsStore'
import { useAgentTeamRunStore } from '~/stores/agentTeamRunStore'
import { useDelegatedRunsStore } from '~/stores/delegatedRunsStore'
import { AgentStatus } from '~/types/agent/AgentStatus'
import { buildTestTeamContext, testAgentContext, testAgentNode } from '~/test-support/currentTeamTestFixtures'

/**
 * autobyteus-69: the run list holds only a part of the runs (an application's runs are not in it by default, nor are a
 * user's runs beyond the newest of their agent and folder). The list's refresh acts on the runs and Teams it holds; an
 * open run or Team it does not hold keeps its status and its stream, which tells its state.
 */

/** A list read holding exactly these rows. */
const listOf = (agentRuns: ReadonlyArray<readonly [string, boolean]> = [], teamRuns: ReadonlyArray<readonly [string, boolean]> = []) => ({
  workspaceGroups: [{
    workspaceRootPath: '/tmp/ws', workspaceName: 'ws',
    agentDefinitions: [{ agentDefinitionId: 'worker', agentName: 'Worker', runs: agentRuns.map(([runId, isActive]) => (
      { runId, isActive, status: isActive ? 'running' : 'offline', summary: '', createdAt: '' })) }],
    teamDefinitions: [{ teamDefinitionId: 'team', teamDefinitionName: 'Team', runs: teamRuns.map(([teamRunId, isActive]) => (
      { teamRunId, isActive, coordinatorAddress: '/lead', members: [] })) }],
  }],
}) as unknown as RunHistoryFetchStoreLike

const openRun = (runId: string, status = AgentStatus.Running) => {
  const context = testAgentContext({ runId, status })
  useAgentContextsStore().runs.set(runId, context)
  return () => useAgentContextsStore().getRun(runId)!.state.currentStatus
}

const openTeam = (teamRunId: string, leadStatus = AgentStatus.Running, memberStatus = AgentStatus.Idle) => {
  const team = buildTestTeamContext({
    teamRunId,
    rootChildren: [
      testAgentNode('/lead', { agentRunId: `${teamRunId}-lead`, currentStatus: leadStatus }),
      testAgentNode('/member', { agentRunId: `${teamRunId}-member`, currentStatus: memberStatus }),
    ],
  })
  useAgentTeamContextsStore().addTeamContext(team)
  return {
    rootActive: () => team.view.isRootTeamActive(),
    statuses: () => team.view.listAgentContextEntries().map(({ agentContext }) => agentContext.state.currentStatus),
  }
}

describe('the run list refresh and open runs the list does not hold (autobyteus-69)', () => {
  type RunStore = ReturnType<typeof useAgentRunStore>
  type TeamRunStore = ReturnType<typeof useAgentTeamRunStore>
  let agentStreamReady: MockInstance<RunStore['isAgentStreamReady']>
  let disconnectAgent: MockInstance<RunStore['disconnectAgentStream']>
  let connectAgent: MockInstance<RunStore['connectToAgentStream']>
  let teamStreamReady: MockInstance<TeamRunStore['isTeamStreamReady']>
  let disconnectTeam: MockInstance<TeamRunStore['disconnectTeamStream']>
  let connectTeam: MockInstance<TeamRunStore['connectToTeamStream']>

  beforeEach(() => {
    setActivePinia(createPinia())
    const runs = useAgentRunStore()
    agentStreamReady = vi.spyOn(runs, 'isAgentStreamReady').mockReturnValue(true)
    disconnectAgent = vi.spyOn(runs, 'disconnectAgentStream').mockImplementation(() => undefined)
    connectAgent = vi.spyOn(runs, 'connectToAgentStream').mockImplementation(() => null)
    const teams = useAgentTeamRunStore()
    teamStreamReady = vi.spyOn(teams, 'isTeamStreamReady').mockReturnValue(true)
    vi.spyOn(teams, 'isTeamStreamReopenRequired').mockReturnValue(false)
    disconnectTeam = vi.spyOn(teams, 'disconnectTeamStream').mockImplementation(() => undefined)
    connectTeam = vi.spyOn(teams, 'connectToTeamStream').mockImplementation(() => null)
  })
  afterEach(() => { vi.restoreAllMocks() })

  it.each([['connected', true], ['reconnecting', false]])(
    'keeps the status and the stream of an unlisted run (stream %s)', async (_state, ready) => {
      agentStreamReady.mockReturnValue(ready)
      const working = openRun('unlisted-working')
      const idle = openRun('unlisted-idle', AgentStatus.Idle)

      await reconcileDiscoveredActiveRuns(listOf([['some-other-run', false]]))

      expect(working()).toBe(AgentStatus.Running)
      expect(idle()).toBe(AgentStatus.Idle)
      expect(disconnectAgent).not.toHaveBeenCalled()
      expect(connectAgent).not.toHaveBeenCalled()
    })

  it('keeps a working run live when it drops out of the list after it was listed', async () => {
    const status = openRun('older-run')

    await reconcileDiscoveredActiveRuns(listOf([['older-run', true]]))
    await reconcileDiscoveredActiveRuns(listOf([['newer-run', false]]))

    expect(status()).toBe(AgentStatus.Running)
    expect(disconnectAgent).not.toHaveBeenCalled()
  })

  it.each([['connected', true], ['not connected', false]])(
    'keeps the statuses of an unlisted Team and of its members (stream %s)', async (_state, ready) => {
      teamStreamReady.mockReturnValue(ready)
      const team = openTeam('unlisted-team')

      await reconcileDiscoveredActiveRuns(listOf([], [['some-other-team', false]]))

      expect(team.rootActive()).toBe(true)
      expect(team.statuses()).toEqual([AgentStatus.Running, AgentStatus.Idle])
      expect(disconnectTeam).not.toHaveBeenCalled()
      expect(connectTeam).not.toHaveBeenCalled()
    })

  it('shows a listed run that is not active as Offline, keeps an error an error, and closes the streams', async () => {
    const working = openRun('stopped-run')
    const failed = openRun('failed-run', AgentStatus.Error)

    await reconcileDiscoveredActiveRuns(listOf([['stopped-run', false], ['failed-run', false]]))

    expect(working()).toBe(AgentStatus.Offline)
    expect(failed()).toBe(AgentStatus.Error)
    expect(disconnectAgent.mock.calls).toEqual([['stopped-run'], ['failed-run']])
  })

  it('shows a listed Team that is not active and has no connected stream as Offline, keeping a member error', async () => {
    teamStreamReady.mockReturnValue(false)
    const team = openTeam('stopped-team', AgentStatus.Running, AgentStatus.Error)

    await reconcileDiscoveredActiveRuns(listOf([], [['stopped-team', false]]))

    expect(team.rootActive()).toBe(false)
    expect(team.statuses()).toEqual([AgentStatus.Offline, AgentStatus.Error])
  })

  it('leaves a listed Team that is not active to its connected stream (autobyteus-461 SR-045)', async () => {
    const team = openTeam('stopping-team')

    await reconcileDiscoveredActiveRuns(listOf([], [['stopping-team', false]]))

    expect(team.rootActive()).toBe(true)
    expect(team.statuses()).toEqual([AgentStatus.Running, AgentStatus.Idle])
  })

  it('leaves a delegated run opened from its delegator alone, also when the list holds it as not active', async () => {
    const status = openRun('delegated-run')
    useDelegatedRunsStore().ensureOpen({ kind: 'agent', agentRunId: 'delegated-run' })

    await reconcileDiscoveredActiveRuns(listOf([['delegated-run', false]]))

    expect(status()).toBe(AgentStatus.Running)
    expect(disconnectAgent).not.toHaveBeenCalled()
  })

  it('leaves a new, not yet started run alone', async () => {
    const status = openRun('temp-1', AgentStatus.Offline)
    const initializing = openRun('temp-2', AgentStatus.Initializing)

    await reconcileDiscoveredActiveRuns(listOf())

    expect(status()).toBe(AgentStatus.Offline)
    expect(initializing()).toBe(AgentStatus.Initializing)
    expect(disconnectAgent).not.toHaveBeenCalled()
  })
})
