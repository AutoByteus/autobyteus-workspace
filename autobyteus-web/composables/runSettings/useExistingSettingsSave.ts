import { computed, watch, type Ref } from 'vue'
import { useExistingRunConfigStore } from '~/stores/existingRunConfigStore'
import { useDelegatedLaunchDraftStore } from '~/stores/delegatedLaunchDraftStore'
import { liveTeam } from '~/utils/runSettings/teamScopeEditable'
import { teamChangeConfirmation } from '~/services/runConfigEditing/existingTeamModelConfigDraft'
import type { RunMemberNode } from '~/utils/runSettings/runMemberTree'
import type { DelegatedTargetKey } from '~/services/runConfigEditing/delegatedLaunchSelectionClient'

/** One ordering and confirmation count across the editor's two stores. */
export function useExistingSettingsSave(rows: Ref<ReadonlyMap<string, RunMemberNode>>) {
  const own = useExistingRunConfigStore()
  const copies = useDelegatedLaunchDraftStore()
  const pending = computed(() => own.teamChange ? own : copies)
  const teamChange = computed(() => pending.value.teamChange)
  const rowOf = (key: string) => [...rows.value.values()].find(row => row.delegated?.target === key)
  const running = (key: DelegatedTargetKey) => Boolean(rowOf(key)?.delegated?.running)
  const nameOf = (key: DelegatedTargetKey) => rowOf(key)?.name ?? key
  watch(() => {
    const change = teamChange.value
    if (!change || change.saving) return false
    return liveTeam(change.teamRunId, own.teamChange ? !!own.draft?.isActive : running(`team:${change.teamRunId}`))
  }, live => { if (live) pending.value.cancelTeamChange() })

  const save = async () => {
    const keys = copies.copySaves
    const ownConfirmation = own.draft?.kind === 'team' && teamChangeConfirmation(own.draft.planner)
    const total = Number(!!ownConfirmation) + keys.filter(key => copies.confirmation(key)).length
    let index = 0
    const position = (confirm: unknown) => ({ index: confirm ? ++index : index, total })
    if (own.dirty && !await own.save(position(ownConfirmation))) return
    const completed: string[] = []
    for (const key of keys) {
      const outcome = await copies.save({ nameOf, running }, () => own.reloadCanonical(true), key, position(copies.confirmation(key)))
      if (outcome !== 'saved') {
        if (completed.length && copies.feedback?.kind === 'error') copies.feedback.message += ' Saved: ' + completed.join(', ') + '.'
        return
      }
      completed.push(nameOf(key))
    }
  }
  return { teamChange, confirm: () => pending.value.confirmTeamChange(), cancel: () => pending.value.cancelTeamChange(), save }
}
