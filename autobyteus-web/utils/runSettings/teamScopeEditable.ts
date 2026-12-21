import type { ExistingTeamRunModelConfigDraft } from '~/types/agent/ExistingRunModelConfigDraft'
import { useRunStatusStore } from '~/stores/runStatusStore'
import { existingAgentRunSelectionsEqual as equal } from '~/services/runConfigEditing/existingAgentModelConfigDraft'

export type TeamLock = 'team_running' | 'team_started' | 'member_running' | 'member_started'
export const teamScopeEditable = (input: {
  teamEditable: boolean; teamLive: boolean; scope: 'team' | { live: boolean }; edited: boolean
}): { editable: boolean; lock: TeamLock | null } => {
  if (!input.teamEditable) return { editable: false, lock: null }
  if (!input.teamLive || (input.scope !== 'team' && !input.scope.live)) return { editable: true, lock: null }
  return { editable: false, lock: input.scope === 'team'
    ? input.edited ? 'team_started' : 'team_running'
    : input.edited ? 'member_started' : 'member_running' }
}

export const liveTeam = (teamRunId: string, active: boolean): boolean => {
  const state = useRunStatusStore().runStateOf({ kind: 'agent_team', runId: teamRunId })
  return state?.status ? state.status !== 'offline' : active
}

export const teamScopeAccess = (draft: ExistingTeamRunModelConfigDraft, address: string) => {
  const member = draft.executionTree.root_team.members.find(node => node.address === address)
  const scope = draft.planner.scopesByAddress[address]!
  return teamScopeEditable({
    teamEditable: draft.editability.editable, teamLive: liveTeam(draft.teamRunId, draft.isActive),
    scope: member ? { live: useRunStatusStore().statusOf(member.agent_run_id) !== 'offline' } : 'team',
    edited: address === '/' ? !equal(scope.draftSelection, scope.originalSelection) : scope.directlyEdited,
  })
}
