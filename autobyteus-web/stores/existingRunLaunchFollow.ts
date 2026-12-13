import type { ExistingRunConfigDraft } from '~/types/agent/ExistingRunConfigDraft'
import type { ExistingAgentRunSelection } from '~/types/agent/ExistingRunModelConfigDraft'
import type { RunResumeConfigPayload } from '~/stores/runHistoryTypes'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import { useAgentOrgContextsStore } from '~/stores/agentOrgContextsStore'
import { parseAgentOrgExecutionTree } from '~/types/collaboration/agentOrgExecution'
import { cloneExistingRunModelConfig, existingAgentRunSelectionsEqual } from '~/services/runConfigEditing/existingAgentModelConfigDraft'
import { createExistingTeamModelConfigDraft } from '~/services/runConfigEditing/existingTeamModelConfigDraft'
import { createExistingAgentOrgModelConfigDraft } from '~/services/runConfigEditing/existingAgentOrgModelConfigDraft'
import type { ExistingHierarchicalModelConfigDraft } from '~/services/runConfigEditing/existingHierarchicalModelConfigDraft'

export type SwitchedUnderEdit = Record<string, ExistingAgentRunSelection>

export const metadataSelection = (metadata: RunResumeConfigPayload['metadataConfig']): ExistingAgentRunSelection => ({
  runtimeKind: metadata.runtimeKind ?? 'autobyteus',
  llmModelIdentifier: metadata.llmModelIdentifier,
  llmConfig: cloneExistingRunModelConfig(metadata.llmConfig),
})

// Read only. The caller checks the node, request and current edits after the await.
export const readRunLaunches = async (draft: ExistingRunConfigDraft): Promise<ExistingRunConfigDraft> => {
  if (draft.kind === 'agent') {
    const { metadataConfig, isActive, modelConfigEditability } = await useRunHistoryStore().refreshAgentResumeConfig(draft.runId)
    return { ...draft, metadata: metadataConfig, isActive, editability: modelConfigEditability, draftSelection: metadataSelection(metadataConfig) }
  }
  if (draft.kind === 'team') {
    const { executionTree, isActive, modelConfigEditability } = await useRunHistoryStore().refreshTeamResumeConfig(draft.teamRunId)
    return { ...draft, executionTree, isActive, editability: modelConfigEditability, planner: createExistingTeamModelConfigDraft(executionTree) }
  }
  const read = await useAgentOrgContextsStore().readRunConfig(draft.orgRunId)
  const executionTree = parseAgentOrgExecutionTree(read.executionTree)
  return { ...draft, executionTree, isActive: read.isActive, editability: read.editability, planner: createExistingAgentOrgModelConfigDraft(executionTree) }
}

/** A notice is about a tree, not necessarily a launch. A different scope's edit is never a reason to block a clean update. */
export const followRunLaunches = (current: ExistingRunConfigDraft, saved: ExistingRunConfigDraft, marks: SwitchedUnderEdit) => {
  let changed = false
  const keepEdit = (key: string, original: ExistingAgentRunSelection, edit: ExistingAgentRunSelection, next: ExistingAgentRunSelection) => {
    const edited = !existingAgentRunSelectionsEqual(original, edit)
    if (!existingAgentRunSelectionsEqual(original, next)) {
      changed = true
      if (edited) marks[key] = next
      else delete marks[key]
    }
    return edited
  }
  const merge = <K extends string>(old: ExistingHierarchicalModelConfigDraft<K>, fresh: ExistingHierarchicalModelConfigDraft<K>) => {
    const scopesByAddress = { ...fresh.scopesByAddress }
    for (const [key, scope] of Object.entries(old.scopesByAddress)) {
      const next = scopesByAddress[key]
      if (!next || !keepEdit(key, scope.originalSelection, scope.draftSelection, next.originalSelection)) continue
      scopesByAddress[key] = { ...next, draftSelection: scope.draftSelection, directlyEdited: scope.directlyEdited }
    }
    return { ...fresh, scopesByAddress }
  }
  let draft: ExistingRunConfigDraft = current
  if (current.kind === 'agent' && saved.kind === 'agent') {
    const edited = keepEdit('/', metadataSelection(current.metadata), current.draftSelection, saved.draftSelection)
    draft = edited ? { ...saved, draftSelection: current.draftSelection } : saved
  } else if (current.kind === 'team' && saved.kind === 'team') {
    draft = { ...saved, planner: merge(current.planner, saved.planner) }
  } else if (current.kind === 'agent_org' && saved.kind === 'agent_org') {
    draft = { ...saved, workspaceDraft: current.workspaceDraft, planner: merge(current.planner, saved.planner) }
  }
  return changed ? draft : null
}

/** Use the last observed saved values. Do not cascade a Team default or discard another member's changes. */
export const refreshMarkedLaunches = (draft: ExistingRunConfigDraft, marks: SwitchedUnderEdit): ExistingRunConfigDraft => {
  if (draft.kind === 'agent') return { ...draft, draftSelection: metadataSelection(draft.metadata) }
  const refresh = <K extends string>(planner: ExistingHierarchicalModelConfigDraft<K>) => {
    const scopesByAddress = { ...planner.scopesByAddress }
    for (const key of Object.keys(marks)) {
      const scope = scopesByAddress[key]
      if (scope) scopesByAddress[key] = { ...scope, draftSelection: scope.originalSelection, directlyEdited: false }
    }
    return { ...planner, scopesByAddress }
  }
  return draft.kind === 'team' ? { ...draft, planner: refresh(draft.planner) } : { ...draft, planner: refresh(draft.planner) }
}
