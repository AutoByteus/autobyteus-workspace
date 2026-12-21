import { computed, ref, watch, type Ref } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useWorkspaceHistorySubjectActions } from '~/composables/useWorkspaceHistorySubjectActions'
import type { WorkspaceHistoryShell } from '~/composables/useWorkspaceHistorySelectionActions'
import { useAgentRunStore } from '~/stores/agentRunStore'
import { useAgentTeamRunStore } from '~/stores/agentTeamRunStore'

/** The saved run whose settings are open: an Agent run, a Team run or an Org run. */
export type RunStopSubject =
  | Readonly<{ kind: 'agent'; runId: string }>
  | Readonly<{ kind: 'team'; teamRunId: string; name: string }>
  | Readonly<{ kind: 'team_member'; teamRunId: string; memberRunId: string; name: string }>
  | Readonly<{ kind: 'agent_org'; orgRunId: string }>

/**
 * REQ-014: stop the subject shown in Settings. The Team and the focused member are different targets.
 * `onStopped` re-reads the run so editability comes from
 * the server. `shell` is the caller's: an Org stop navigates on the desktop only (the phone's Settings stays open).
 */
export function useRunStopAction(subject: Ref<RunStopSubject | null>, options: { onStopped?: () => Promise<void> | void; shell?: WorkspaceHistoryShell } = {}) {
  const { t } = useLocalization()
  const subjectActions = useWorkspaceHistorySubjectActions({ shell: options.shell })
  const stopping = ref(new Set<string>())
  const failed = ref<string | null>(null)
  const targetKey = computed(() => JSON.stringify(subject.value, ['kind', 'runId', 'orgRunId', 'teamRunId', 'memberRunId']))
  const pending = computed(() => stopping.value.has(targetKey.value))
  watch(targetKey, () => { failed.value = null })

  const isOrg = computed(() => subject.value?.kind === 'agent_org')
  const label = computed(() => {
    const current = subject.value
    if (current && 'name' in current) return t('runSettings.delegated.stop', { name: current.name })
    if (pending.value) return isOrg.value ? t('runSettings.existing.stopping') : t('runSettings.existing.terminating')
    return isOrg.value ? t('workspace.agentOrg.history.stopLabel')
      : t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.terminate_run')
  })
  const error = computed(() => {
    if (!failed.value) return null
    const current = subject.value
    return current && 'name' in current
      ? t('runSettings.team.stopFailed', { name: current.name, reason: failed.value.replace(/[.。]$/, '') })
      : t(isOrg.value ? 'runSettings.existing.stopOrgFailed' : 'runSettings.existing.terminateFailed')
  })

  const terminate = async (current: RunStopSubject): Promise<boolean> => {
    if (current.kind === 'agent') return useAgentRunStore().terminateRun(current.runId)
    if (current.kind === 'team_member') {
      await useAgentTeamRunStore().stopTeamRunMember(current.teamRunId, current.memberRunId)
      return true
    }
    if (current.kind === 'team') {
      let reason = ''
      const stopped = await useAgentTeamRunStore().terminateTeamRun(current.teamRunId, message => { reason = message })
      if (!stopped && reason) throw new Error(reason)
      return stopped
    }
    const outcome = await subjectActions.execute({ rootSubjectKind: 'agent_org', rootRunId: current.orgRunId, action: 'stop' })
    return outcome.disposition === 'committed'
  }

  const stop = async (): Promise<void> => {
    const current = subject.value
    if (!current || pending.value) return
    const target = targetKey.value
    stopping.value.add(target)
    failed.value = null
    try {
      if (!(await terminate(current))) throw new Error('The run did not stop.')
      if (targetKey.value === target) await options.onStopped?.()
    } catch (cause) {
      console.warn('Failed to stop the run from its settings:', cause)
      if (targetKey.value === target) failed.value = cause instanceof Error ? cause.message : String(cause)
    } finally {
      stopping.value.delete(target)
    }
  }

  return { pending, error, label, stop }
}
