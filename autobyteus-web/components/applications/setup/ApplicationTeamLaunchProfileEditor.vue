<template>
  <!-- autobyteus-774 (UC-014, REQ-010, REQ-013): the application's team is set up with the run settings card of a normal
       team run: one Model menu (runtime and model together) and Thinking for the team, the Folder row, then the members
       as run settings member rows (each follows the team, or sets its own with Reset). -->
  <div class="min-w-0" data-testid="application-team-run-settings">
    <div class="space-y-0.5">
      <RunSettingsCard
        :values="teamNode.values"
        :fields="APPLICATION_RUN_FIELDS"
        :member="teamNode"
        :locked="disabled ? LOCKED_ALL : undefined"
        :test-suffix="slotKey"
        @change="onTeamChange"
        @reset="onTeamReset"
      />
      <ApplicationFolderRow
        :model-value="draft.defaults.workspaceRootPath"
        :default-path="defaultFolder"
        :disabled="disabled"
        @update:model-value="emitDraft({ ...draft.defaults, workspaceRootPath: $event }, draft.memberProfiles)"
      />
    </div>

    <RunMembersSection
      v-if="memberNodes.length"
      data-testid="application-members"
      :title="$t('runSettings.members.title')"
      :nodes="memberNodes"
      :read-only="disabled"
      narrow-full-width
      @change="onMemberChange"
      @reset="onMemberReset"
      @reset-all="onResetAllMembers"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type {
  ApplicationResolvedLaunchBaselineLeaf,
  ApplicationResolvedTeamLaunchBaselineScope,
} from '@autobyteus/application-sdk-contracts'
import RunSettingsCard from '~/components/run-settings/RunSettingsCard.vue'
import RunMembersSection from '~/components/run-settings/RunMembersSection.vue'
import { useRunSettingsPresentation } from '~/components/run-settings/useRunSettingsPresentation'
import ApplicationFolderRow from '~/components/applications/setup/ApplicationFolderRow.vue'
import { useLocalization } from '~/composables/useLocalization'
import type { RunMemberSettingChange, RunMemberSettingReset, RunSettingFlags, RunSettingsValues } from '~/types/runSettings/RunSettings'
import { memberNode, type RunMemberNode } from '~/utils/runSettings/runMemberTree'
import {
  APPLICATION_RUN_FIELDS,
  applyRunChange,
  applyRunReset,
  baselineValues,
  followTeamModelChange,
  profileValues,
} from '~/utils/application/applicationRunSettings'
import { loadRuntimeCurrentModelDescriptors } from '~/composables/useRuntimeCurrentModelDescriptor'
import { loadRuntimeProviderGroupsForSelection } from '~/composables/useRuntimeScopedModelSelection'
import type {
  ApplicationSlotEditorReadiness,
  ApplicationTeamLaunchProfileDraft,
  ApplicationTeamMemberProfileDraft,
} from '~/utils/application/applicationLaunchProfile'
import { evaluateTeamLaunchProfileReadiness, type TeamLaunchProfileRuntimeModelCatalogs } from '~/utils/teamLaunchReadinessCore'

type TeamDefaults = ApplicationTeamLaunchProfileDraft['defaults']

const props = withDefaults(defineProps<{
  slotKey: string
  /** The team's own name. */
  name: string
  /** One member per leaf of the team as it is now (`buildDraftFromView`). */
  draft: ApplicationTeamLaunchProfileDraft
  /** The application's own values for the team itself. */
  teamBaseline: ApplicationResolvedTeamLaunchBaselineScope | null
  /** The application's own values for each member. */
  leaves: readonly ApplicationResolvedLaunchBaselineLeaf[]
  /** The draft of what is saved now. */
  savedDraft: ApplicationTeamLaunchProfileDraft | null
  /** The application's own folder, shown as "Default folder". */
  defaultFolder?: string | null
  disabled?: boolean
}>(), {
  defaultFolder: null,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:draft', value: ApplicationTeamLaunchProfileDraft): void
  (e: 'readiness-change', value: ApplicationSlotEditorReadiness): void
}>()

const LOCKED_ALL: RunSettingFlags = { model: true, thinking: true }
const presentation = useRunSettingsPresentation()
const { t: $t } = useLocalization()
const treeDeps = {
  schemaFor: (runtimeKind: string, llmModelIdentifier: string) => presentation.schemaOf({ runtimeKind, llmModelIdentifier }),
  sameWorkspace: () => true,
}

// Parents. The team's is the application's own team value. A member's is what it runs with when only the team's
// values apply (the node's overlay): the team's own values on top of the application's values for that member.
const teamParent = computed(() => baselineValues(props.teamBaseline))
const leafFor = (member: ApplicationTeamMemberProfileDraft): ApplicationResolvedLaunchBaselineLeaf | null => (
  props.leaves.find((leaf) => (leaf.memberAddress ?? '/') === member.memberAddress && leaf.agentDefinitionId === member.agentDefinitionId) ?? null
)
const memberParent = (member: ApplicationTeamMemberProfileDraft, defaults: TeamDefaults = props.draft.defaults): RunSettingsValues =>
  profileValues(defaults, baselineValues(leafFor(member)))
const memberValues = (member: ApplicationTeamMemberProfileDraft, defaults: TeamDefaults): RunSettingsValues =>
  profileValues(member, memberParent(member, defaults))

const teamNode = computed(() => memberNode({
  key: '/',
  kind: 'team',
  name: props.name,
  values: profileValues(props.draft.defaults, teamParent.value),
  parentValues: teamParent.value,
  fields: APPLICATION_RUN_FIELDS,
}, treeDeps))
const memberNodes = computed<RunMemberNode[]>(() => props.draft.memberProfiles.map((member) => {
  const parent = memberParent(member)
  return memberNode({
    key: member.memberAddress,
    kind: 'agent',
    name: member.displayName,
    values: profileValues(member, parent),
    parentValues: parent,
    fields: APPLICATION_RUN_FIELDS,
  }, treeDeps)
}))

const emitDraft = (defaults: TeamDefaults, memberProfiles: ApplicationTeamMemberProfileDraft[]) =>
  emit('update:draft', { ...props.draft, defaults, memberProfiles })
/** A team edit; members whose parent's model changes with it follow the team (W5). */
const updateTeam = (defaults: TeamDefaults) => emitDraft(defaults, followTeamModelChange(props.draft.memberProfiles, (member) => ({
  previous: memberParent(member),
  next: memberParent(member, defaults),
})))
const onTeamChange = (change: RunMemberSettingChange) => updateTeam(applyRunChange(props.draft.defaults, teamParent.value, change))
const onTeamReset = (reset: RunMemberSettingReset) =>
  updateTeam(applyRunReset(props.draft.defaults, teamParent.value, reset, presentation.schemaOf(teamNode.value.values)))

const updateMember = (key: string, update: (member: ApplicationTeamMemberProfileDraft, parent: RunSettingsValues) => ApplicationTeamMemberProfileDraft) =>
  emitDraft(props.draft.defaults, props.draft.memberProfiles.map((member) => (
    member.memberAddress === key ? update(member, memberParent(member)) : member
  )))
const onMemberChange = (key: string, change: RunMemberSettingChange) => updateMember(key, (member, parent) => applyRunChange(member, parent, change))
const onMemberReset = (key: string, reset: RunMemberSettingReset) => updateMember(key, (member, parent) =>
  applyRunReset(member, parent, reset, presentation.schemaOf(profileValues(member, parent))))
const onResetAllMembers = () => emitDraft(props.draft.defaults, props.draft.memberProfiles.map((member) =>
  applyRunReset(member, memberParent(member), { field: 'all' }, null)))

// Readiness: every member needs a runtime and a model its runtime offers. A model the runtime no longer lists can still
// be its current model when the application or the saved settings name it (read exactly).
const runtimeModelCatalogs = ref<TeamLaunchProfileRuntimeModelCatalogs>({})
const catalogReadError = ref(false)
const pairKey = (values: RunSettingsValues) => `${values.runtimeKind}\u0000${values.llmModelIdentifier}`
const knownPairs = computed(() => new Set([
  ...props.leaves.map((leaf) => pairKey(baselineValues(leaf))),
  pairKey(teamParent.value),
  ...(props.savedDraft?.memberProfiles ?? []).map((member) => pairKey(memberValues(member, props.savedDraft!.defaults))),
]))
const effectiveMembers = computed(() => props.draft.memberProfiles.map((member) => memberValues(member, props.draft.defaults)))
const catalogRuntimeKinds = computed(() => [...new Set(effectiveMembers.value.map((values) => values.runtimeKind).filter(Boolean))])
const currentIdentifiersByRuntime = computed(() => {
  const entries: Record<string, string[]> = {}
  for (const values of effectiveMembers.value) {
    if (values.llmModelIdentifier && knownPairs.value.has(pairKey(values))) (entries[values.runtimeKind] ??= []).push(values.llmModelIdentifier)
  }
  return Object.fromEntries(Object.entries(entries).map(([runtime, identifiers]) => [runtime, [...new Set(identifiers)]]))
})

watch(
  () => [catalogRuntimeKinds.value, currentIdentifiersByRuntime.value] as const,
  async ([runtimeKinds, identifiersByRuntime], _previous, onCleanup) => {
    let active = true
    onCleanup(() => { active = false })
    const nextCatalogs: TeamLaunchProfileRuntimeModelCatalogs = {}
    try {
      await Promise.all(runtimeKinds.map(async (runtimeKind) => {
        const [rows, current] = await Promise.all([
          loadRuntimeProviderGroupsForSelection(runtimeKind as never),
          loadRuntimeCurrentModelDescriptors(runtimeKind, identifiersByRuntime[runtimeKind] ?? []),
        ])
        nextCatalogs[runtimeKind] = [...new Set([
          ...rows.flatMap((row) => row.models.map((model) => model.modelIdentifier)),
          ...Object.entries(current).filter(([, model]) => model).map(([identifier]) => identifier),
        ])]
      }))
      if (active) {
        runtimeModelCatalogs.value = nextCatalogs
        catalogReadError.value = false
      }
    } catch {
      if (active) {
        runtimeModelCatalogs.value = {}
        catalogReadError.value = true
      }
    }
  },
  { deep: true, immediate: true },
)

watch(
  () => [props.draft, props.leaves, runtimeModelCatalogs.value, catalogReadError.value] as const,
  () => {
    if (catalogReadError.value) {
      emit('readiness-change', { isReady: false, blockingReason: $t('applications.components.applications.ApplicationLaunchSetupPanel.modelsNotVerified') })
      return
    }
    const readiness = evaluateTeamLaunchProfileReadiness({
      defaultRuntimeKind: props.draft.defaults.runtimeKind,
      defaultLlmModelIdentifier: props.draft.defaults.llmModelIdentifier,
      memberProfiles: props.draft.memberProfiles.map((member) => ({
        ...member,
        inheritedRuntimeKind: leafFor(member)?.runtimeKind,
        inheritedLlmModelIdentifier: leafFor(member)?.llmModelIdentifier,
      })),
      runtimeModelCatalogs: runtimeModelCatalogs.value,
      requireModel: true,
    })
    emit('readiness-change', { isReady: readiness.canSave, blockingReason: readiness.blockingIssues[0]?.message || null })
  },
  { deep: true, immediate: true },
)
</script>
