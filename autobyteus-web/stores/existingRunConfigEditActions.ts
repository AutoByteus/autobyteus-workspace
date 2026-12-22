import { followRunLaunches, metadataSelection } from '~/stores/existingRunLaunchFollow'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { useWorkspaceStore } from '~/stores/workspace'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import type {
  ExistingRunModelConfigSchemaState,
  ExistingRunModelOptionsState,
  ExistingAgentRunSelection,
} from '~/types/agent/ExistingRunModelConfigDraft'
import { runtimeChanged, selectionAllowed } from '~/services/runConfigEditing/existingAgentModelConfigDraft'
import { createExistingTeamModelConfigDraft } from '~/services/runConfigEditing/existingTeamModelConfigDraft'
import { createExistingAgentOrgModelConfigDraft } from '~/services/runConfigEditing/existingAgentOrgModelConfigDraft'
import { createExistingAgentOrgWorkspaceDraft, existingAgentOrgWorkspacesDirty } from '~/services/runConfigEditing/existingAgentOrgWorkspaceDraft'

/**
 * The saved-run settings edits that are not saving itself (UIS-003): each scope's save readiness,
 * Cancel and the re-read after a lifecycle change. Mixed into `existingRunConfigStore`.
 */
const loadingSchemaState = (): ExistingRunModelConfigSchemaState => ({ status: 'loading', message: null })

/**
 * Whether a scope's chosen model can be saved. The run's own model needs no options (its settings
 * stay editable when the replacement list cannot be read), unless the runtime reports it is no
 * longer offered; another model must be one of the replacements the server allows.
 */
const schemaStateFor = (
  original: ExistingAgentRunSelection,
  selection: ExistingAgentRunSelection,
  options: ExistingRunModelOptionsState | undefined,
): ExistingRunModelConfigSchemaState => {
  // Another agent runtime is a fresh selection: the server validates the pair when it is saved.
  if (runtimeChanged(original, selection)) return { status: 'ready', message: null }
  const offeredOptions = options?.status === 'ready' ? options.options : null
  if (selection.llmModelIdentifier === original.llmModelIdentifier) {
    return offeredOptions && offeredOptions.currentModelIdentifier === original.llmModelIdentifier && !offeredOptions.currentModel
      ? { status: 'invalid', message: offeredOptions.unavailableReason }
      : { status: 'ready', message: null }
  }
  if (!options || options.status === 'loading') return loadingSchemaState()
  if (!offeredOptions) {
    return { status: 'unavailable', message: options.message ?? localizationRuntime.translate('workspace.runModelConfig.optionsUnavailable') }
  }
  return selectionAllowed(original, selection, options)
    ? { status: 'ready', message: null }
    : { status: 'invalid', message: offeredOptions.unavailableReason }
}

export const existingRunConfigEditActions = {
  /** Each scope's save readiness from its model options and its edited model. */
  deriveSchemaStates(this: any): void {
    const draft = this.draft
    if (!draft) return
    type ScopeSelections = { originalSelection: ExistingAgentRunSelection; draftSelection: ExistingAgentRunSelection }
    const scopes: Record<string, ScopeSelections> = draft.kind === 'agent'
      ? { '/': { originalSelection: metadataSelection(draft.metadata), draftSelection: draft.draftSelection } }
      : draft.planner.scopesByAddress
    this.schemaStateByAddress = Object.fromEntries(Object.entries(scopes).map(([address, scope]) => [address,
      schemaStateFor(scope.originalSelection, scope.draftSelection, this.modelOptionsByAddress[address])]))
  },
  /** Cancel: the run's saved model, thinking and placed-team workspaces again (no request). */
  discardChanges(this: any): void {
    const draft = this.draft
    if (!draft || this.saving || this.reconciling) return
    this.switchedUnderEdit = {}
    if (draft.kind === 'agent') {
      this.draft = { ...draft, draftSelection: metadataSelection(draft.metadata) }
    } else if (draft.kind === 'team') {
      this.draft = { ...draft, planner: createExistingTeamModelConfigDraft(draft.executionTree) }
    } else {
      const workspaceDirty = existingAgentOrgWorkspacesDirty(draft.executionTree, draft.workspaceDraft)
      this.draft = { ...draft,
        planner: createExistingAgentOrgModelConfigDraft(draft.executionTree),
        workspaceDraft: createExistingAgentOrgWorkspaceDraft(draft.executionTree, useWorkspaceStore().allWorkspaces) }
      if (workspaceDirty) void this.refreshModelOptions()
    }
    this.feedback = null
    this.fieldErrors = []
    this.deriveSchemaStates()
  },
  /**
   * After a lifecycle change (the stop icon) or a committed Save: read the run's canonical settings again, so
   * editability comes from the server, through the same loader as Refresh. After a Save a hub's view is read again (a
   * stopped hub's is re-read when it stops: `syncRun`).
   */
  async reloadCanonical(this: any, committed = false): Promise<boolean> {
    const target = this.loadTarget
    if (!target || this.saving || this.reconciling) return false
    const held = !committed && this.draft?.kind === 'team' && this.dirty ? this.draft : null
    if (committed) this.discardChanges()
    const binding = useWindowNodeContextStore().bindingRevision
    const loading = target.kind === 'agent' ? this.loadAgentCanonical(target.runId)
      : target.kind === 'team' ? this.loadTeamCanonical(target.teamRunId) : this.loadAgentOrgCanonical(target.orgRunId)
    const request = this.canonicalLoadRequestId
    const loaded = await loading
    if (request !== this.canonicalLoadRequestId || binding !== useWindowNodeContextStore().bindingRevision) return false
    if (loaded && held && this.draft?.kind === 'team' && held.teamRunId === this.draft.teamRunId) {
      this.draft = followRunLaunches(held, this.draft, this.switchedUnderEdit) ?? { ...this.draft, planner: held.planner }
      this.deriveSchemaStates()
    }
    if (!loaded && committed) this.feedback = { kind: 'error', message: localizationRuntime.translate('runSettings.existing.savedRefreshFailed') }
    return loaded
  },
}
