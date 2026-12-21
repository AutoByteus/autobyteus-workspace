import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

const mocks = vi.hoisted(() => ({
  terminateRun: vi.fn(),
  terminateTeamRun: vi.fn(), stopTeamRunMember: vi.fn(),
  execute: vi.fn(),
  setups: [] as unknown[],
}))
vi.mock('~/composables/useLocalization', () => ({ useLocalization: () => ({ t: (key: string) => key }) }))
vi.mock('~/stores/agentRunStore', () => ({ useAgentRunStore: () => ({ terminateRun: mocks.terminateRun }) }))
vi.mock('~/stores/agentTeamRunStore', () => ({ useAgentTeamRunStore: () => ({ terminateTeamRun: mocks.terminateTeamRun, stopTeamRunMember: mocks.stopTeamRunMember }) }))
vi.mock('~/composables/useWorkspaceHistorySubjectActions', () => ({
  useWorkspaceHistorySubjectActions: (setup: unknown) => { mocks.setups.push(setup); return { execute: mocks.execute } },
}))

import { useRunStopAction, type RunStopSubject } from '../useRunStopAction'

describe('useRunStopAction (REQ-014, DEC-003)', () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.setups.length = 0 })

  // autobyteus-458 CR-001: the Org stop's route follows the caller's shell (the phone writes its own route).
  it('passes the caller\'s shell to the Org stop; the desktop by default', () => {
    useRunStopAction(ref<RunStopSubject | null>({ kind: 'agent_org', orgRunId: 'org-run' }), { shell: 'mobile' })
    useRunStopAction(ref<RunStopSubject | null>({ kind: 'agent_org', orgRunId: 'org-run' }))
    expect(mocks.setups).toEqual([{ shell: 'mobile' }, { shell: undefined }])
  })

  it('uses the tree’s action and wording per run type, then re-reads the run', async () => {
    const onStopped = vi.fn()
    const subject = ref<RunStopSubject | null>({ kind: 'agent', runId: 'run-1' })
    const stop = useRunStopAction(subject, { onStopped })
    expect(stop.label.value).toBe('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.terminate_run')
    mocks.terminateRun.mockResolvedValue(true)
    await stop.stop()
    expect(mocks.terminateRun).toHaveBeenCalledWith('run-1')
    expect(onStopped).toHaveBeenCalledTimes(1)

    subject.value = { kind: 'team', teamRunId: 'team-1', name: 'review'  }
    expect(stop.label.value).toBe('runSettings.delegated.stop')
    mocks.terminateTeamRun.mockResolvedValue(true)
    await stop.stop()
    expect(mocks.terminateTeamRun).toHaveBeenCalledWith('team-1', expect.any(Function))

    subject.value = { kind: 'agent_org', orgRunId: 'org-run' }
    expect(stop.label.value).toBe('workspace.agentOrg.history.stopLabel')
    mocks.execute.mockResolvedValue({ disposition: 'committed' })
    await stop.stop()
    expect(mocks.execute).toHaveBeenCalledWith({ rootSubjectKind: 'agent_org', rootRunId: 'org-run', action: 'stop' })
  })

  it('shows the pending verb while stopping and the failure copy when it does not stop', async () => {
    const onStopped = vi.fn()
    const stop = useRunStopAction(ref<RunStopSubject | null>({ kind: 'team', teamRunId: 'team-1', name: 'review'  }), { onStopped })
    let finish!: (value: boolean) => void
    mocks.terminateTeamRun.mockReturnValue(new Promise((resolve) => { finish = resolve }))
    const pending = stop.stop()
    expect(stop.pending.value).toBe(true)
    expect(stop.label.value).toBe('runSettings.delegated.stop')
    finish(false)
    await pending
    expect(stop.pending.value).toBe(false)
    expect(stop.error.value).toBe('runSettings.team.stopFailed')
    expect(onStopped).not.toHaveBeenCalled()

    const org = useRunStopAction(ref<RunStopSubject | null>({ kind: 'agent_org', orgRunId: 'org-run' }))
    mocks.execute.mockRejectedValue(new Error('offline'))
    await org.stop()
    expect(org.error.value).toBe('runSettings.existing.stopOrgFailed')
  })
})

it('stops only the focused team member and reports a refusal without reloading', async () => {
  const onStopped = vi.fn()
  const stop = useRunStopAction(ref<RunStopSubject>({ kind: 'team_member', teamRunId: 'team', memberRunId: 'id', name: 'writer' }), { onStopped })
  mocks.stopTeamRunMember.mockRejectedValueOnce(new Error('busy'))
  await stop.stop()
  expect(stop.error.value).toBe('runSettings.team.stopFailed')
  expect(onStopped).not.toHaveBeenCalled()
  await stop.stop()
  expect(mocks.stopTeamRunMember).toHaveBeenLastCalledWith('team', 'id')
  expect(onStopped).toHaveBeenCalledOnce()
})

it('allows B to stop while A is pending, without duplicating either stop', async () => {
  const subject = ref<RunStopSubject>({ kind: 'team_member', teamRunId: 't', memberRunId: 'a', name: 'A' })
  const action = useRunStopAction(subject)
  let resolve!: () => void
  mocks.stopTeamRunMember.mockClear().mockReturnValueOnce(new Promise<void>(done => { resolve = done }))
  const first = action.stop()
  expect(action.pending.value).toBe(true)
  subject.value = { kind: 'team_member', teamRunId: 't', memberRunId: 'b', name: 'B' }
  expect(action.pending.value).toBe(false)
  const second = action.stop()
  await action.stop()
  await second
  expect(action.pending.value).toBe(false)
  subject.value = { kind: 'team_member', teamRunId: 't', memberRunId: 'a', name: 'A' }
  expect(action.pending.value).toBe(true)
  await action.stop()
  expect(mocks.stopTeamRunMember.mock.calls).toEqual([['t', 'a'], ['t', 'b']])
  resolve()
  await first
  expect(action.pending.value).toBe(false)
})
