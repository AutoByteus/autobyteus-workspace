import { liveTeam, teamScopeAccess } from './teamScopeEditable'
import { existingAgentRunSelectionsEqual } from '~/services/runConfigEditing/existingAgentModelConfigDraft'
import type { ExistingTeamRunModelConfigDraft } from '~/types/agent/ExistingRunModelConfigDraft'
import type { RunMemberNode } from './runMemberTree'
import { useRunStatusStore } from '~/stores/runStatusStore'
import { agentActivityPresentation, type AgentActivity } from '~/utils/agentActivityPresentation'
import { foldLiveTeamStatus } from '@autobyteus/collaboration-stream-contracts'
import { displayedRunStatus } from '~/utils/runStatusDisplay'
import { AgentStatus } from '~/types/agent/AgentStatus'
import { teamActivityOf, type TeamStatus } from '~/utils/workspaceTeamAggregateStatus'

type MemberActivity = AgentActivity & { lastTurnFailed?: boolean }
export const memberActivity = (id: string, live: boolean): MemberActivity => {
  const feed = useRunStatusStore()
  return { status: live ? feed.statusOf(id) ?? 'idle' : 'offline', backgroundTasksRunning: live ? feed.backgroundTasksOf(id) : 0,
    lastTurnFailed: feed.lastTurnFailedOf(id) }
}

export const settingsTeamActivity = (members: readonly AgentActivity[], live: boolean) => {
  const status = live ? foldLiveTeamStatus(members.map(activity => activity.status)) : AgentStatus.Offline
  return teamActivityOf(status === 'initializing' ? AgentStatus.Running : status as TeamStatus,
    members.reduce((n, activity) => n + (activity.status === 'offline' ? 0 : activity.backgroundTasksRunning ?? 0), 0))
}

export const settingsBadge = (activity: MemberActivity, stopping = false, failed = false) => {
  const status = displayedRunStatus(activity.status, failed || activity.lastTurnFailed)
  const result = agentActivityPresentation({ ...activity, status })
  if (stopping) return { ...result, labelKey: 'runSettings.existing.stopping', dotClass: 'bg-gray-400 animate-pulse motion-reduce:animate-none', badge: 'bg-gray-100 text-gray-600' }
  const badge = result.kind === 'error' ? 'bg-red-50 text-red-700' : result.kind === 'idle' ? 'bg-green-50 text-green-700'
    : result.kind === 'offline' ? 'bg-gray-100 text-gray-600' : 'bg-blue-50 text-blue-700'
  return { ...result, badge, dotClass: result.dotClass + ' motion-reduce:animate-none', labelKey: result.kind === 'offline' ? 'runSettings.status.stopped' : result.labelKey }
}

export const savedTeamMembers = (draft: ExistingTeamRunModelConfigDraft, nodes: readonly RunMemberNode[], editing: boolean) => {
  const live = liveTeam(draft.teamRunId, draft.isActive)
  return nodes.map(node => {
    const scope = draft.planner.scopesByAddress[node.key]!
    const { editable, lock } = teamScopeAccess(draft, node.key)
    const locked = !editable || !editing
    return { ...node, locked: { model: locked, thinking: locked, approval: true, workspace: true },
      teamScope: { lock, preview: !existingAgentRunSelectionsEqual(scope.originalSelection, scope.draftSelection),
        activity: memberActivity(node.agentRunId!, live) } }
  })
}
