import { AgentStatus } from '~/types/agent/AgentStatus'
import { useRunTreeStore } from './runTreeStore'
import { useRunStatusStore } from './runStatusStore'
import { runTreeDisplayRows } from '~/utils/runTree/runTreeDisplayRows'
import { displayedRunStatus } from '~/utils/runStatusDisplay'
import { resolveTeamStatus, teamActivityOf } from '~/utils/workspaceTeamAggregateStatus'

/** One level only. A team's own state includes its members. */
export function builderChildren(runId: string) {
  const states = useRunStatusStore()
  return runTreeDisplayRows({
    rows: useRunTreeStore().rowsOf({ kind: 'agent', runId }),
    rootKey: 'agent:' + runId, topRunId: runId,
    isExpanded: () => false,
    statusOf: (row, id) => row.kind === 'team' || row.kind === 'peer_team'
      ? states.runStateOf({ kind: 'agent_team', runId: id })?.status ?? null
      : states.statusOf(id),
    turnFailedOf: states.treeRowLastTurnFailedOf,
  }).filter(({ tree }) => !tree.leaving)
}

/** The dot and heading only. Never change which run the composer interrupts. */
export function builderConversationStatus(runId: string, own: AgentStatus | string, count: number) {
  const children = builderChildren(runId)
  if (!children.length) return { status: own, backgroundTasksRunning: count }
  const states = useRunStatusStore()
  const statuses = children.map(({ row, teamStatus }) => teamStatus ?? displayedRunStatus(row.currentStatus, row.lastTurnFailed))
  const background = children.reduce((sum, { tree }) => sum +
    (tree.statusIds[0] ? states.treeRowBackgroundTasksOf(tree, tree.statusIds[0]) : 0), count)
  const activity = teamActivityOf(resolveTeamStatus([own, ...statuses], true), background)
  return { status: activity.status ?? AgentStatus.Offline, backgroundTasksRunning: activity.backgroundTasksRunning ?? 0 }
}
