import { teamRunExecutionTreeDtoSchema } from '@autobyteus/team-stream-contracts'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import type { ExistingRunConfigDraft } from '~/types/agent/ExistingRunConfigDraft'
import type { TeamRunResumeConfigPayload } from '~/stores/runHistoryTypes'
import { updateTeamSelections } from '~/services/runConfigEditing/existingRunModelConfigMutationClient'
import { planExistingTeamModelConfigPatches, resetMemberToTeam, teamChangeConfirmation } from '~/services/runConfigEditing/existingTeamModelConfigDraft'
import { askTeamChange, type SaveOutcome, type SavePosition } from '~/services/runConfigEditing/teamChange'
import { teamScopeAccess } from '~/utils/runSettings/teamScopeEditable'

export const existingTeamConfigActions = {
  resetMember(this: any, address: string, reset: Parameters<typeof resetMemberToTeam>[2], deps: Parameters<typeof resetMemberToTeam>[3]) {
    const draft = this.draft
    if (draft?.kind !== 'team' || !teamScopeAccess(draft, address).editable || this.saving || this.reconciling || this.reconciliationRequired) return
    this.draft = { ...draft, planner: resetMemberToTeam(draft.planner, address, reset, deps) }
    this.feedback = null
    this.fieldErrors = []
    this.deriveSchemaStates()
  },
  async saveTeam(this: any, draft: Extract<ExistingRunConfigDraft, { kind: 'team' }>, position: SavePosition): Promise<SaveOutcome> {
    const request = this.canonicalLoadRequestId, binding = useWindowNodeContextStore().bindingRevision
    const confirmation = teamChangeConfirmation(draft.planner)
    if (confirmation) {
      const accepted = await askTeamChange(this, { ...position, confirmation,
        teamRunId: draft.teamRunId, team: draft.executionTree.root_team.team_definition_name })
      if (!accepted) return 'cancelled'
      if (request !== this.canonicalLoadRequestId || binding !== useWindowNodeContextStore().bindingRevision ||
        !teamScopeAccess(this.draft, '/').editable) return 'refused'
    }
    const result = await updateTeamSelections({
      teamRunId: draft.teamRunId,
      selectionPatches: planExistingTeamModelConfigPatches(draft.planner),
    })
    if (request !== this.canonicalLoadRequestId || binding !== useWindowNodeContextStore().bindingRevision) return 'refused'
    if (this.draft?.kind !== 'team' || this.draft.teamRunId !== draft.teamRunId) return 'refused'
    const history = useRunHistoryStore()
    if (result.success) {
      this.applyResultState(result)
      const tree = teamRunExecutionTreeDtoSchema.parse(result.canonicalExecutionTree)
      const payload: TeamRunResumeConfigPayload = {
        teamRunId: draft.teamRunId,
        isActive: result.isActive,
        executionTree: tree,
        modelConfigEditability: result.editability,
      }
      history.teamResumeConfigByTeamRunId[draft.teamRunId] = payload
      this.syncTeamCanonical(payload)
      this.feedback = { kind: 'success', message: result.message }
      return 'saved'
    }
    this.applyTeamFailureCanonical(draft, result)
    this.applyResultState(result)
    await this.reconcileTeamFailure(result.outcome, draft.teamRunId)
    return 'refused'
  },
}
