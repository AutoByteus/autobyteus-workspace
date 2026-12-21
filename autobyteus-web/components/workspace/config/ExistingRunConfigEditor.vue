<template>
  <div class="flex min-h-0 flex-1 flex-col" :aria-busy="draftStore.loadingCanonical || draftStore.saving || draftStore.reconciling || delegatedDraft.saving">
    <div v-if="!draft" class="flex-1 overflow-y-auto px-4 py-4">
      <p
        :role="draftStore.feedback?.kind === 'error' ? 'alert' : 'status'"
        class="text-sm"
        :class="draftStore.feedback?.kind === 'error' ? 'text-red-600' : 'text-gray-500'"
        data-test="existing-run-loading"
      >
        {{ draftStore.feedback?.kind === 'error' ? draftStore.feedback.message : t('workspace.runModelConfig.loading') }}
      </p>
      <button v-if="draftStore.reconciliationRequired" type="button" data-test="existing-run-refresh"
        class="mt-2 rounded px-1 text-sm font-medium text-blue-600 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500/40"
        @click="draftStore.retryCanonicalRefresh">{{ t('runSettings.existing.refresh') }}</button>
    </div>

    <ExistingRunSettings
      v-else-if="view"
      :key="view.key"
      :kind="view.kind"
      :name="view.name"
      :is-active="teamLive"
      :root-lock="draft.kind === 'team' ? teamScopeAccess(draft, '/').lock : null"
      :team-change="sequence.teamChange.value"
      :restarted="restarted"
      :team-wide="teamWide"
      @confirm-team="sequence.confirm"
      @cancel-team="sequence.cancel"
      @reset-member="resetMember"
      :can-edit="canEdit"
      :state="state"
      :stop="{ label: stopAction.label.value, pending: stopAction.pending.value, error: stopAction.error.value, forbidden: ownedByApplication && stopSubject?.kind === 'team_member' }"
      :root="view.root"
      :root-locked-models="lockedModelsFor('/')"
      :root-model-unavailable="modelUnavailable('/')"
      :members="view.members"
      :locked-models-for="lockedModelsFor"
      :model-unavailable-for="modelUnavailable"
      :subject="settingsSubject"
      :show-group="showGroup"
      :subject-active="subjectActive"
      :subject-failed="subjectFailed"
      :copies-hint="view.kind === 'agent' && settingsSubject.origin !== 'delegated' && delegatedRows.length > 0"
      :delegated-locked-models-for="delegatedLockedModelsFor"
      :delegated-notice="delegatedNotice"
      :dirty="draftStore.dirty || delegatedDraft.dirty"
      :unsaved-names="unsavedNames"
      :switch-lines="switchLines"
      :can-save="canSave"
      :saving="draftStore.saving || draftStore.reconciling || delegatedDraft.saving"
      :saved="draftStore.feedback?.kind === 'success' || delegatedDraft.feedback?.kind === 'success'"
      :save-error="saveError"
      :runtime-change-pending="runtimeChangePending"
      @stop="stopAction.stop"
      @refresh="refresh"
      @change-root="(change) => changeScope('/', change)"
      @change-member="changeScope"
      @change-delegated="changeDelegated"
      @stop-delegated="stopDelegated"
      @update:show-group="showGroup = $event"
      @cancel="cancel"
      @save="save"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import ExistingRunSettings from '~/components/run-settings/ExistingRunSettings.vue'
import { useAgentContextsStore } from '~/stores/agentContextsStore'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import { useAgentSelectionStore } from '~/stores/agentSelectionStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { useExistingRunConfigStore } from '~/stores/existingRunConfigStore'
import { useLLMProviderConfigStore } from '~/stores/llmProviderConfig'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import { useAgentTeamContextsStore } from '~/stores/agentTeamContextsStore'
import { useRunTreeStore } from '~/stores/runTreeStore'
import { useAgentRunCollaborationStore } from '~/stores/agentRunCollaborationStore'
import { delegatedRowsByKey, type DelegatedRowControl } from '~/utils/runSettings/delegatedLaunchRows'
import { useDelegatedRunRows } from '~/composables/runSettings/useDelegatedRunRows'
import { useDelegatedLaunchDraftStore } from '~/stores/delegatedLaunchDraftStore'
import { useAgentOrgContextsStore } from '~/stores/agentOrgContextsStore'
import { useExistingSettingsSave } from '~/composables/runSettings/useExistingSettingsSave'
import { memberActivity, savedTeamMembers } from '~/utils/runSettings/teamSettingsActivity'
import { liveTeam, teamScopeAccess } from '~/utils/runSettings/teamScopeEditable'
import { planExistingTeamModelConfigPatches } from '~/services/runConfigEditing/existingTeamModelConfigDraft'
import { planExistingAgentOrgModelConfigPatches } from '~/services/runConfigEditing/existingAgentOrgModelConfigDraft'
import { existingAgentOrgWorkspacesDirty, planExistingAgentOrgWorkspacePatches } from '~/services/runConfigEditing/existingAgentOrgWorkspaceDraft'
import type { DelegatedRoot } from '~/services/runConfigEditing/delegatedLaunchSelectionClient'
import type { RunMemberDelegatedFacts } from '~/utils/runSettings/runMemberTree'
import { useLocalization } from '~/composables/useLocalization'
import { useRunStopAction, type RunStopSubject } from '~/composables/runSettings/useRunStopAction'
import { provideLockedModelOptionsRefresh } from '~/composables/useLockedModelOptionsRefresh'
import { useFollowRunLaunchChanges } from '~/composables/runSettings/useFollowRunLaunchChanges'
import { switchedUnderEditNote } from '~/utils/runSettings/switchedUnderEditNote'
import { useChatModelCatalog, type ChatModelOption } from '~/composables/chat/useChatModelCatalog'
import {
  runWorkspaceChoiceFromRootPath,
  sameRunWorkspaceChoice,
  toWorkspaceSelection,
} from '~/services/workspace/runWorkspaceChoice'
import type { RunMemberSettingChange, RunMemberSettingReset, RunSettingsValues } from '~/types/runSettings/RunSettings'
import type { ExistingRunModelChoice } from '~/types/agent/ExistingRunModelConfigDraft'
import { runtimeChanged } from '~/services/runConfigEditing/existingAgentModelConfigDraft'
import { buildSavedRunMemberTree, findRunMember, type RunMemberNode } from '~/utils/runSettings/runMemberTree'
import { resolveSettingsSubject } from '~/utils/runSettings/settingsSubject'
import { useApplicationRunOwner } from '~/composables/applications/useApplicationRunOwner'
import { useActiveContextStore } from '~/stores/activeContextStore'
import { useRunStatusStore } from '~/stores/runStatusStore'
import { AgentStatus } from '~/types/agent/AgentStatus'
import { displayedRunStatus } from '~/utils/runStatusDisplay'
import {
  existingRunChoiceLabelInput,
  getModelSelectionOptionDescription,
  getModelSelectionOptionLabel,
} from '~/utils/modelSelectionLabel'

/**
 * The saved-run settings container (Edit Config): loads the selected run into
 * `existingRunConfigStore` and maps its state onto `ExistingRunSettings`. Edits, Cancel, Save and
 * Refresh go to the store; the stop icon goes through `useRunStopAction`, then re-reads the run.
 */
const props = defineProps<{ target?: Readonly<{ kind: 'agent_org'; orgRunId: string }> | null }>()

const selection = useAgentSelectionStore()
const history = useRunHistoryStore()
const draftStore = useExistingRunConfigStore()
const windowNode = useWindowNodeContextStore()
const contexts = useAgentContextsStore()
const definitions = useAgentDefinitionStore()
const catalogs = useLLMProviderConfigStore()
const { t } = useLocalization()
const { draft } = storeToRefs(draftStore)
const { modelLabel } = useChatModelCatalog()
useFollowRunLaunchChanges()

type SelectedRunKind = 'agent' | 'team' | 'agent_org'
const selectedKind = computed<SelectedRunKind | null>(() => {
  if (props.target) return 'agent_org'
  const subject = selection.subject
  if (subject?.kind === 'agent_run') return 'agent'
  if (subject?.kind === 'team_run') return 'team'
  return null
})
const selectedRunId = computed(() => {
  if (props.target) return props.target.orgRunId
  const subject = selection.subject
  if (subject?.kind === 'agent_run') return subject.runId
  if (subject?.kind === 'team_run') return subject.rootTeamRunId
  return null
})
const selectedCanonical = computed(() => {
  const subject = selection.subject
  if (subject?.kind === 'agent_run') return history.resumeConfigByRunId[subject.runId] ?? null
  if (subject?.kind === 'team_run') return history.teamResumeConfigByTeamRunId[subject.rootTeamRunId] ?? null
  return null
})

watch([selectedKind, selectedRunId, () => windowNode.bindingRevision], ([kind, id]) => {
  if (!kind || !id) {
    draftStore.clear()
    return
  }
  if (kind === 'agent') void draftStore.loadAgentCanonical(id)
  else if (kind === 'team') void draftStore.loadTeamCanonical(id)
  else void draftStore.loadAgentOrgCanonical(id)
}, { immediate: true })

watch(selectedCanonical, (payload) => {
  if (!payload) return
  if ('runId' in payload) draftStore.applyCachedAgentLifecycle(payload)
  else draftStore.applyCachedTeamLifecycle(payload)
}, { deep: true })

const delegatedDraft = useDelegatedLaunchDraftStore()
// The saved run's model menus re-read its options (the run's scopes and its delegated copies) when they open (REQ-010).
provideLockedModelOptionsRefresh(async () => (await Promise.all([draftStore.reloadModelOptions(), delegatedDraft.reloadOptions()])).every(Boolean))
/** The run whose copies are shown (DS-001): their choices are kept per run. */
const delegatedRoot = computed<DelegatedRoot | null>(() => {
  const kind = selectedKind.value, rootRunId = selectedRunId.value
  if (!kind || !rootRunId) return null
  return { rootKind: kind === 'agent' ? 'AGENT' : kind === 'team' ? 'AGENT_TEAM' : 'AGENT_ORG', rootRunId }
})
// Bind to selection, not draft publication: another run/node invalidates in-flight saves immediately.
watch([delegatedRoot, () => windowNode.bindingRevision], ([root]) => delegatedDraft.bind(root), { immediate: true })

onBeforeUnmount(() => { draftStore.clear(); delegatedDraft.bind(null) })

// autobyteus-732 (G): a run an installed application started shows its settings read-only; the application sets them.
const { applicationOwnerOfRun } = useApplicationRunOwner()
const ownedByApplication = computed(() => {
  const current = draft.value
  if (!current || current.kind === 'agent_org') return false
  return Boolean(applicationOwnerOfRun(current.kind === 'agent' ? current.runId : current.teamRunId))
})
const refreshRequired = computed(() => draftStore.reconciliationRequired || draft.value?.editability.reason === 'REFRESH_REQUIRED')
const state = computed<'editable' | 'read_only' | 'refresh_required'>(() => {
  if (refreshRequired.value) return 'refresh_required'
  return draft.value?.editability.editable && !ownedByApplication.value ? 'editable' : 'read_only'
})
const teamLive = computed(() => draft.value?.kind === 'team' ? liveTeam(draft.value.teamRunId, draft.value.isActive) : !!draft.value?.isActive)
const canEdit = computed(() => Boolean(draft.value && draft.value.editability.editable && !ownedByApplication.value && !teamLive.value
  && !refreshRequired.value && !delegatedDraft.saving && !draftStore.saving && !draftStore.reconciling && !draftStore.loadingCanonical))
/** The draft chooses another agent runtime than the saved one for the Agent, a member or a copy (each switches at its next message). */
const runtimeChangePending = computed(() => {
  const current = draft.value
  if (!current) return false
  const own = current.kind === 'agent'
    ? current.draftSelection.runtimeKind !== (current.metadata.runtimeKind ?? 'autobyteus')
    : Object.values(current.planner.scopesByAddress).some((scope) => runtimeChanged(scope.originalSelection, scope.draftSelection))
  return own || delegatedDraft.changes.some(({ key, selection }) => runtimeChanged(delegatedDraft.originals[key]!, selection))
})
const saveError = computed(() => (draftStore.feedback?.kind === 'error' ? draftStore.feedback.message
  : delegatedDraft.feedback?.kind === 'error' ? delegatedDraft.feedback.message : null))

const schemaFor = (runtimeKind: string, llmModelIdentifier: string) => catalogs.modelConfigSchemaByIdentifier(runtimeKind, llmModelIdentifier)

/** The saved run as run-settings values and member rows. */
const view = computed<{ key: string; kind: 'agent' | 'team' | 'org'; name: string; root: RunSettingsValues; members: readonly RunMemberNode[] } | null>(() => {
  const current = draft.value
  if (!current) return null
  if (current.kind === 'agent') {
    const hydrated = contexts.getConfigForRun(current.runId)
    const definition = definitions.getAgentDefinitionById(current.metadata.agentDefinitionId)
    return {
      key: `agent:${current.runId}`,
      kind: 'agent',
      name: definition?.name ?? hydrated?.agentDefinitionName ?? current.metadata.agentDefinitionId,
      root: {
        workspace: runWorkspaceChoiceFromRootPath(current.metadata.workspaceRootPath)
          ?? (hydrated?.workspaceId ? { kind: 'existing', workspaceId: hydrated.workspaceId } : null),
        runtimeKind: current.draftSelection.runtimeKind,
        llmModelIdentifier: current.draftSelection.llmModelIdentifier,
        llmConfig: current.draftSelection.llmConfig,
        autoExecuteTools: current.metadata.autoExecuteTools,
      },
      members: [],
    }
  }
  const tree = buildSavedRunMemberTree(current.kind === 'team'
    ? { kind: 'team', tree: current.executionTree, planner: current.planner }
    : { kind: 'agent_org', tree: current.executionTree, planner: current.planner, workspaceDraft: current.workspaceDraft },
  { schemaFor, sameWorkspace: sameRunWorkspaceChoice, workspaceFromRootPath: runWorkspaceChoiceFromRootPath })
  return {
    key: current.kind === 'team' ? `team:${current.teamRunId}` : `agent_org:${current.orgRunId}`,
    kind: current.kind === 'team' ? 'team' : 'org',
    name: tree.name,
    root: tree.root,
    members: current.kind === 'team' ? savedTeamMembers(current, tree.nodes, delegatedEditable.value) : tree.nodes,
  }
})

const delegatedEditable = computed(() => Boolean(draft.value && !ownedByApplication.value && !refreshRequired.value && !delegatedDraft.saving && !draftStore.saving && !draftStore.reconciling
  && !draftStore.loadingCanonical
  && (draft.value.editability.editable || (draft.value.isActive && draft.value.editability.reason === 'RUN_ACTIVE'))))
const delegatedControl = computed<DelegatedRowControl>(() => {
  const root = delegatedRoot.value
  return {
    editable: delegatedEditable.value,
    isAgentLive: (agentRunId) => delegated.isAgentLive(agentRunId),
    isStopping: (reference) => Boolean(root && delegatedDraft.isStopping(root, reference)),
    teamLive: liveTeam,
    activity: id => memberActivity(id, delegated.isAgentLive(id)),
    directlyEdited: key => delegatedDraft.directlyEdited(key),
    draftOf: (target) => delegatedDraft.edits[target] ?? null,
  }
})

// The delegated runs' rows from the run's own view, and each one's liveness from its own run (SR-083).
const delegated = useDelegatedRunRows({ draft, control: delegatedControl, schemaFor })
const delegatedRows = delegated.rows
const delegatedByKey = computed(() => delegatedRowsByKey(delegatedRows.value))
watch(delegated.heldRows, () => {
  if (delegatedDraft.dirty) delegatedDraft.followRowChanges([...delegatedByKey.value.values()].flatMap(row => row.delegated ?? []))
})
const delegatedSaveTargets = delegated.saveTargets
watch(delegatedSaveTargets, (targets) => delegatedDraft.setTargets(targets), { immediate: true })

/**
 * The agent focused in the left tree: a hub's selected copy or the hub itself; a Team's or an Org's selected delegated row
 * (its copy, CR-461-110), else the Team's focused member or the Org's selection.
 */
const focusedAgentRunId = computed<string | null>(() => {
  const current = draft.value
  if (!current) return null
  if (current.kind === 'agent') return useAgentRunCollaborationStore().selectedChild(current.runId) ?? current.runId
  if (current.kind === 'team') {
    const teams = useAgentTeamContextsStore()
    return teams.delegatedFocusOf(current.teamRunId)?.agentRunId ?? teams.getTeamContextById(current.teamRunId)?.view.getFocusedAgentRunId() ?? null
  }
  const orgContexts = useAgentOrgContextsStore()
  const delegatedKey = orgContexts.selectedRowKey(current.orgRunId)
  if (delegatedKey) {
    return useRunTreeStore().rowsOf({ kind: 'agent_org', runId: current.orgRunId }).find((row) => row.key === delegatedKey)?.openTarget?.agentRunId ?? null
  }
  const org = orgContexts.contextFor(current.orgRunId)
  if (!org?.selection) return null
  return org.selection.kind === 'agent_execution' ? org.selection.agentRunId : org.index.selectedAgent(org.selection)?.agentRunId ?? null
})
const settingsSubject = computed(() => resolveSettingsSubject({
  rootAgentRunId: draft.value?.kind === 'agent' ? draft.value.runId : null,
  members: view.value?.members ?? [],
  delegated: delegatedRows.value,
  focusedAgentRunId: focusedAgentRunId.value,
}))
/** The switch (DEC-002): another focus starts at that agent's own settings. */
const showGroup = ref(false)
const stopSubject = computed<RunStopSubject | null>(() => {
  const current = draft.value
  if (!current) return null
  if (current.kind === 'agent') return { kind: 'agent', runId: current.runId }
  if (current.kind === 'team') {
    const focus = settingsSubject.value
    if (!showGroup.value && focus.origin === 'member' && focus.subject.agentRunId) {
      return { kind: 'team_member', teamRunId: current.teamRunId, memberRunId: focus.subject.agentRunId, name: focus.subject.name }
    }
    return { kind: 'team', teamRunId: current.teamRunId, name: current.executionTree.root_team.team_definition_name }
  }
  return { kind: 'agent_org', orgRunId: current.orgRunId }
})
const stopAction = useRunStopAction(stopSubject, { onStopped: async () => { await draftStore.reloadCanonical() } })

watch(focusedAgentRunId, () => { showGroup.value = false })
/** Displayed failures are separate from raw liveness. */
const subjectFailed = computed(() => {
  const id = focusedAgentRunId.value
  if (!id) return false
  const context = useActiveContextStore().activeAgentContext
  if (context && context.state.runId === id) return displayedRunStatus(context.state.currentStatus, context.state.lastTurnFailed) === AgentStatus.Error
  const feed = useRunStatusStore()
  return displayedRunStatus(feed.statusOf(id), feed.lastTurnFailedOf(id)) === AgentStatus.Error
})
const subjectActive = computed(() => {
  const subject = settingsSubject.value
  if (subject.origin === 'member' && subject.subject.teamScope && !showGroup.value) return subject.subject.teamScope.activity.status !== 'offline'
  if (subject.origin !== 'delegated') return teamLive.value
  if (showGroup.value && subject.group) return !!subject.group.delegated?.running
  return subject.subject.delegated?.running ?? delegated.isAgentLive(subject.subject.agentRunId ?? '')
})
const switchLines = computed(() => {
  const current = draft.value, tree = view.value
  if (!current || !tree) return []
  const focused = settingsSubject.value
  const shown = focused.origin === 'delegated' ? focused.subject.delegated?.target
    : focused.origin === 'member' ? focused.subject.key : '/'
  const own = (current.kind === 'agent' ? ['/'] : Object.keys(current.planner.scopesByAddress)).flatMap(key => {
    const launch = draftStore.switchedUnderEdit[key]
    if (!launch) return []
    const name = current.kind === 'agent' ? null : key === '/' ? tree.name : findRunMember(tree.members, key)?.name ?? key
    return [{ key, name, launch }]
  })
  const others = [...delegatedByKey.value.values()].flatMap(row => {
    const key = row.delegated?.target
    const launch = key && delegatedDraft.switchedUnderEdit[key]
    return key && launch ? [{ key, name: row.name, launch }] : []
  })
  return switchedUnderEditNote(own, others, shown ?? null, modelLabel)
})
const refresh = () => {
  if (refreshRequired.value) return draftStore.retryCanonicalRefresh()
  draftStore.refreshSwitched()
  delegatedDraft.refreshSwitched()
}

/**
 * REQ-005: whose edits one Save commits, since they may be off screen. A Team-wide edit names the Team, not the
 * members that follow it.
 */
const unsavedNames = computed<readonly string[]>(() => {
  const current = draft.value, tree = view.value
  if (!current || !tree) return []
  const nameAt = (address: string) => (address === '/' ? tree.name : findRunMember(tree.members, address)?.name ?? address)
  const own: string[] = []
  if (current.kind === 'agent') { if (draftStore.dirty) own.push(tree.name) } else {
    const patches = current.kind === 'team' ? planExistingTeamModelConfigPatches(current.planner) : planExistingAgentOrgModelConfigPatches(current.planner)
    own.push(...patches.filter((patch) => current.planner.scopesByAddress[patch.scopeAddress]?.directlyEdited).map((patch) => nameAt(patch.scopeAddress)))
    if (current.kind === 'agent_org') own.push(...planExistingAgentOrgWorkspacePatches(current.executionTree, current.workspaceDraft).map((patch) => nameAt(patch.teamAddress)))
  }
  const rows = [...delegatedByKey.value.values()]
  if (current.kind === 'team' && !own.includes(tree.name)) {
    for (const patch of planExistingTeamModelConfigPatches(current.planner)) own.push(nameAt(patch.scopeAddress))
  }
  const copies = delegatedDraft.changes.filter(({ key }) => {
    const target = delegatedDraft.targets.get(key)
    return target?.kind !== 'team_member' || !delegatedDraft.edits[`team:${target.teamRunId}`]
  }).map(({ key }) => rows.find((row) => row.delegated?.target === key)?.name ?? key)
  return [...new Set([...own, ...copies])]
})
const teamWide = computed(() => (draft.value?.kind === 'team' && draftStore.patches.some(p => p.scopeAddress === '/'))
  || delegatedDraft.changes.some(c => c.key.startsWith('team:')))
const restarted = computed(() => {
  const current = draft.value
  if (current?.kind === 'team' && teamScopeAccess(current, '/').lock === 'team_started') return view.value?.name
  return [...view.value?.members ?? [], ...delegatedByKey.value.values()].find(row => row.teamScope?.lock?.endsWith('_started'))?.name
})
const delegatedNotice = computed(() => delegatedDraft.stopFeedback
  ? { tone: delegatedDraft.stopFeedback.kind, text: delegatedDraft.stopFeedback.message } : null)

const delegatedLockedModelsFor = (key: string): readonly ChatModelOption[] | null => {
  const node = delegatedByKey.value.get(key)
  const options = node?.delegated ? delegatedDraft.optionsByKey[node.delegated.target]?.options : null
  if (!node || !options) return []
  const rows = [...(options.currentModel ? [options.currentModel] : []), ...options.replacements]
  const seen = new Set<string>()
  return rows.filter((row) => !seen.has(row.llmModelIdentifier) && seen.add(row.llmModelIdentifier))
    .map((row) => toChatModelOption(node.values.runtimeKind, row))
}

/** A model or thinking change on a stopped copy row becomes this edit's choice for its target. */
const copyRows = () => [...delegatedByKey.value.values()].flatMap(row => row.delegated ?? [])
const resetMember = (key: string, reset: RunMemberSettingReset) => {
  const node = delegatedByKey.value.get(key)
  if (node?.delegated) delegatedDraft.resetMember(node.delegated.target, copyRows(), reset, { schemaFor })
  else draftStore.resetMember(key, reset, { schemaFor })
}
const changeDelegated = (key: string, change: RunMemberSettingChange): void => {
  const node = delegatedByKey.value.get(key)
  if (!node?.delegated || node.locked?.model !== false) return
  const current = delegatedDraft.edits[node.delegated.target]
    ?? { runtimeKind: node.values.runtimeKind, llmModelIdentifier: node.values.llmModelIdentifier, llmConfig: node.values.llmConfig }
  if (change.field === 'model') {
    delegatedDraft.edit(node.delegated.target, node.delegated.original,
      { runtimeKind: change.choice.runtimeKind, llmModelIdentifier: change.choice.llmModelIdentifier, llmConfig: null }, copyRows())
  } else if (change.field === 'thinking') {
    delegatedDraft.edit(node.delegated.target, node.delegated.original, { ...current, llmConfig: change.llmConfig }, copyRows())
  }
}

const stopDelegated = (reference: NonNullable<RunMemberDelegatedFacts['stop']>): void => {
  const root = delegatedRoot.value
  const subject = settingsSubject.value
  const row = subject.origin === 'delegated' && (showGroup.value ? subject.group : subject.subject)
  if (root) void delegatedDraft.stop(root, reference, row && row.teamScope ? row.name : undefined)
}

const orgWorkspaceDirty = computed(() => draft.value?.kind === 'agent_org'
  && existingAgentOrgWorkspacesDirty(draft.value.executionTree, draft.value.workspaceDraft))
const canSave = computed(() => {
  if (switchLines.value.length) return false
  if (!delegatedDraft.dirty) return draftStore.canSave
  // A workspace change is saved on its own; the copies' choices can join model changes only.
  return delegatedEditable.value && delegatedDraft.changesAllowed && !orgWorkspaceDirty.value
    && (!draftStore.dirty || draftStore.canSave)
})
/** One Save (SR-064): the run's own settings by its own save, then each delegated run's by its own, in row order. */
const sequence = useExistingSettingsSave(delegatedByKey)
const save = async () => { if (canSave.value) await sequence.save() }
const cancel = (): void => {
  draftStore.discardChanges()
  delegatedDraft.discard()
}

const runtimeOf = (address: string): string => selectionOf(address)?.runtimeKind ?? ''

const toChatModelOption = (runtimeKind: string, choice: ExistingRunModelChoice): ChatModelOption => {
  const labelInput = existingRunChoiceLabelInput(choice)
  return {
    runtimeKind,
    llmModelIdentifier: choice.llmModelIdentifier,
    label: getModelSelectionOptionLabel(labelInput, runtimeKind),
    secondary: getModelSelectionOptionDescription(labelInput, runtimeKind),
    recommended: choice.recommended,
    providerName: choice.providerName,
    displayName: choice.displayName || null,
    canonicalName: choice.canonicalName || null,
  }
}

/** REQ-017: the saved-run model menu lists the run's runtime's models the server allows for this scope. */
const lockedModelsFor = (address: string): readonly ChatModelOption[] | null => {
  const options = draftStore.modelOptionsByAddress[address]?.options
  if (!options) return []
  const runtimeKind = runtimeOf(address)
  const rows = [...(options.currentModel ? [options.currentModel] : []), ...options.replacements]
  const seen = new Set<string>()
  return rows.filter((row) => !seen.has(row.llmModelIdentifier) && seen.add(row.llmModelIdentifier))
    .map((row) => toChatModelOption(runtimeKind, row))
}

/** REQ-016: the run's model is no longer offered by its runtime (and is still chosen). */
const modelUnavailable = (address: string): boolean => {
  const current = draft.value
  const options = draftStore.modelOptionsByAddress[address]
  if (!current || options?.status !== 'ready' || !options.options) return false
  // The options are the saved agent runtime's; another agent runtime chosen in the draft has its own catalog.
  const scope = current.kind === 'agent'
    ? { originalSelection: { runtimeKind: current.metadata.runtimeKind ?? 'autobyteus' }, draftSelection: current.draftSelection }
    : current.planner.scopesByAddress[address]
  if (!scope || runtimeChanged(scope.originalSelection, scope.draftSelection)) return false
  return scope.draftSelection.llmModelIdentifier === options.options.currentModelIdentifier && !options.options.currentModel
}

const selectionOf = (address: string) => {
  const current = draft.value
  if (!current) return null
  return current.kind === 'agent' ? current.draftSelection : current.planner.scopesByAddress[address]?.draftSelection ?? null
}

const updateScope = (address: string, llmModelIdentifier: string, llmConfig: Record<string, unknown> | null, runtimeKind?: string) => {
  const current = draft.value
  if (!current) return
  const next = { runtimeKind: runtimeKind ?? runtimeOf(address), llmModelIdentifier, llmConfig }
  if (current.kind === 'agent') draftStore.updateAgentModelConfig(next, next.runtimeKind)
  else if (current.kind === 'team') draftStore.updateTeamScopeModelConfig(address, next)
  else draftStore.updateAgentOrgScopeModelConfig(address, next)
}

const changeScope = (address: string, change: RunMemberSettingChange) => {
  const current = selectionOf(address)
  if (!current || !(draft.value?.kind === 'team' && address !== '/' ? delegatedEditable.value : canEdit.value)) return
  if (change.field === 'model') {
    // A saved-run replacement commits the target with its own defaults (`null`), as before. The choice also names the
    // agent runtime: a stopped Agent, member or copy can switch it (the switch happens at its next message).
    updateScope(address, change.choice.llmModelIdentifier, null, change.choice.runtimeKind)
  } else if (change.field === 'thinking') {
    updateScope(address, current.llmModelIdentifier, change.llmConfig)
  } else if (change.field === 'workspace' && draft.value?.kind === 'agent_org') {
    draftStore.updateAgentOrgWorkspaceSelection(address, toWorkspaceSelection(change.choice))
  }
}
</script>
