<template>
  <!-- application-full-mode-exit-732: the fields join the slot editor's two-column grid; no help sentences; the
       per-member choices are folded under "Different model for each member". -->
  <div class="contents">
    <div class="contents">
      <label v-if="supportsRuntimeKind" class="block">
        <span class="mb-1 block text-sm font-medium text-slate-700">
          {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.runtimeLabel') }}
        </span>
        <div class="relative">
          <select
            :value="normalizedStoredRuntimeKind"
            :disabled="disabled || preserveInvalidSavedOverride"
            class="block w-full appearance-none rounded-md border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
            @change="updateDefaults({ runtimeKind: ($event.target as HTMLSelectElement).value, llmModelIdentifier: '' }, true)"
          >
            <option value="">
              {{ hasMixedInheritedRuntimes
                ? $t('applications.components.applications.ApplicationLaunchSetupPanel.mixedInheritedRuntime')
                : (inheritedRuntimeKind ? agentRuntimeName(inheritedRuntimeKind) : $t('applications.components.applications.ApplicationLaunchSetupPanel.useApplicationDefaultRuntime')) }}
            </option>
            <option
              v-for="option in runtimeOptions.filter((entry) => hasMixedInheritedRuntimes || entry.value !== inheritedRuntimeKind)"
              :key="option.value"
              :value="option.value"
              :disabled="!option.enabled"
            >
              {{ option.label }}
            </option>
          </select>
          <Icon icon="heroicons:chevron-down-20-solid" class="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
        </div>
      </label>

      <div v-if="supportsModelIdentifier">
        <label class="mb-1 block text-sm font-medium text-slate-700">
          {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.modelLabel') }}
        </label>
        <SearchableGroupedSelect
          :model-value="draft.defaults.llmModelIdentifier"
          :options="groupedModelOptions"
          :selected-display="currentDefaultDisplay"
          :disabled="disabled || preserveInvalidSavedOverride || !canSelectTeamModel || !availableProviderGroups.length"
          :placeholder="hasMixedInheritedRuntimes && !draft.defaults.runtimeKind
            ? $t('applications.components.applications.ApplicationLaunchSetupPanel.mixedInheritedRuntime')
            : $t('applications.components.applications.ApplicationLaunchSetupPanel.modelPlaceholder')"
          search-placeholder="Search models..."
          refreshable
          :refreshing="modelListRefreshing"
          :refresh-failed="modelListRefreshFailed"
          @update:model-value="updateDefaults({ llmModelIdentifier: $event }, true)"
          @open="refreshModelsOnOpen"
          @refresh="refreshModels"
        />
      </div>
    </div>

    <!-- application-full-mode-exit-732 (Solution Designer review, change 2): a team's folder offers the application's
         own folder as its default, exactly like an agent's (the server falls back to it for the team and its members). -->
    <div v-if="supportsWorkspaceRootPath" class="min-w-0 md:col-span-2">
      <label class="mb-1 block text-sm font-medium text-slate-700">
        {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.workspaceRootPathLabel') }}
      </label>
      <ApplicationWorkspaceRootSelector
        :model-value="draft.defaults.workspaceRootPath"
        :default-path="defaultFolder"
        :disabled="disabled || preserveInvalidSavedOverride"
        @update:model-value="updateDefaults({ workspaceRootPath: $event })"
      />
    </div>

    <div
      v-if="preserveInvalidSavedOverride"
      data-testid="application-stale-team-override-lock"
      class="md:col-span-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      <p>{{ $t('applications.components.applications.ApplicationTeamLaunchProfileEditor.staleOverrideLocked') }}</p>
      <button
        type="button"
        data-testid="application-replace-stale-team-topology"
        class="mt-3 inline-flex items-center rounded-md border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="disabled || !resolvedMembers.length"
        @click="replaceWithCurrentTopology"
      >
        {{ $t('applications.components.applications.ApplicationTeamLaunchProfileEditor.replaceStaleTopology') }}
      </button>
    </div>

    <div v-else-if="!choiceUnavailable && !resolvedMembers.length" data-testid="application-team-members-loading" class="text-sm text-slate-500 md:col-span-2">
      {{ $t('applications.components.applications.ApplicationTeamLaunchProfileEditor.loadingMembers') }}
    </div>

    <details v-else-if="!choiceUnavailable" class="group md:col-span-2" :open="hasMemberOverride" data-testid="application-member-models">
      <summary class="inline-flex cursor-pointer list-none items-center gap-1.5 rounded text-sm font-medium text-slate-600 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
        <Icon icon="heroicons:chevron-right-20-solid" class="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden="true" />
        {{ $t('applications.components.applications.ApplicationTeamLaunchProfileEditor.memberOverridesHeading') }}
      </summary>
      <div class="mt-3 space-y-2">
      <ApplicationTeamMemberOverrideItem
        v-for="member in draft.memberProfiles"
        :key="`${member.memberAddress}:${member.agentDefinitionId}`"
        :member="member"
        :global-runtime-kind="draft.defaults.runtimeKind"
        :global-llm-model-identifier="draft.defaults.llmModelIdentifier"
        :inherited-runtime-kind="inheritedProfileForMember(member)?.runtimeKind ?? inheritedTeamRuntimeKind"
        :inherited-llm-model-identifier="inheritedProfileForMember(member)?.llmModelIdentifier ?? ''"
        :current-model-descriptor="currentDescriptorForMember(member)"
        :allow-runtime-override="supportsMemberRuntimeOverride"
        :allow-model-override="supportsMemberModelOverride"
        :disabled="disabled || preserveInvalidSavedOverride"
        @update:member="updateMember"
      />
      </div>
    </details>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
// application-full-mode-exit-732
import SearchableGroupedSelect from '~/components/agentTeams/SearchableGroupedSelect.vue'
import ApplicationTeamMemberOverrideItem from '~/components/applications/setup/ApplicationTeamMemberOverrideItem.vue'
import ApplicationWorkspaceRootSelector from '~/components/applications/setup/ApplicationWorkspaceRootSelector.vue'
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'
import { useLocalization } from '~/composables/useLocalization'
import { formatRuntimeCurrentModelDisplay, loadRuntimeCurrentModelDescriptors, type RuntimeCurrentModelDescriptor } from '~/composables/useRuntimeCurrentModelDescriptor'
import {
  loadRuntimeProviderGroupsForSelection,
  useRuntimeScopedModelSelection,
} from '~/composables/useRuntimeScopedModelSelection'
import type {
  ApplicationResolvedLaunchBaselineLeaf,
} from '@autobyteus/application-sdk-contracts'
import type {
  ApplicationSlotEditorReadiness,
  ApplicationTeamLaunchProfileDraft,
  ApplicationTeamMemberProfileDraft,
} from '~/utils/application/applicationLaunchProfile'
import {
  evaluateTeamLaunchProfileReadiness,
  type TeamLaunchProfileRuntimeModelCatalogs,
} from '~/utils/teamLaunchReadinessCore'

const props = withDefaults(defineProps<{
  slot: import('@autobyteus/application-sdk-contracts').ApplicationExecutionResourceSlotDeclaration
  draft: ApplicationTeamLaunchProfileDraft
  inheritedProfiles?: ApplicationResolvedLaunchBaselineLeaf[]
  /** The app's own folder, shown as "Default folder". */
  defaultFolder?: string | null
  serverOriginDraft?: ApplicationTeamLaunchProfileDraft | null
  preserveInvalidSavedOverride?: boolean
  choiceUnavailable?: boolean
  disabled?: boolean
}>(), {
  inheritedProfiles: () => [],
  defaultFolder: null,
  preserveInvalidSavedOverride: false,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:draft', value: ApplicationTeamLaunchProfileDraft): void
  (e: 'readiness-change', value: ApplicationSlotEditorReadiness): void
}>()

const { t: $t } = useLocalization()
// application-full-mode-exit-732: the member choices open by themselves when a member differs from the team.
const hasMemberOverride = computed(() => props.draft.memberProfiles.some((member) => Boolean(member.runtimeKind || member.llmModelIdentifier)))
const runtimeModelCatalogs = ref<TeamLaunchProfileRuntimeModelCatalogs>({})
const exactCurrentByRuntime = ref<Record<string, Record<string, RuntimeCurrentModelDescriptor | null>>>({})
const catalogReadError = ref<string | null>(null)

// Addition 2: the runtime the app sets for the team, by its name (no "App's default"); one runtime shared by every member.
const inheritedRuntimeKind = computed(() => {
  const kinds = new Set(props.inheritedProfiles.map((profile) => profile.runtimeKind?.trim() ?? '').filter(Boolean))
  return kinds.size === 1 ? [...kinds][0] : ''
})
const supportsRuntimeKind = computed(() => props.slot.supportedLaunchConfig?.AGENT_TEAM?.runtimeKind === true)
const supportsModelIdentifier = computed(() => props.slot.supportedLaunchConfig?.AGENT_TEAM?.llmModelIdentifier === true)
const supportsLlmConfig = computed(() => props.slot.supportedLaunchConfig?.AGENT_TEAM?.llmConfig === true)
const supportsWorkspaceRootPath = computed(() => props.slot.supportedLaunchConfig?.AGENT_TEAM?.workspaceRootPath === true)
/** The application's own folder: the folder the team's members use when nothing else is chosen. */
const supportsMemberRuntimeOverride = computed(() => props.slot.supportedLaunchConfig?.AGENT_TEAM?.memberOverrides?.runtimeKind === true)
const supportsMemberModelOverride = computed(() => props.slot.supportedLaunchConfig?.AGENT_TEAM?.memberOverrides?.llmModelIdentifier === true)
const supportsMemberLlmConfig = computed(() => props.slot.supportedLaunchConfig?.AGENT_TEAM?.memberOverrides?.llmConfig === true)
const requiresModelCatalogs = computed(() => supportsModelIdentifier.value || supportsMemberModelOverride.value)
const resolvedMembers = computed(() => props.inheritedProfiles.map((profile) => ({
  displayName: profile.displayName,
  address: profile.memberAddress ?? '/',
  agentDefinitionId: profile.agentDefinitionId,
})))
const inheritedRuntimeKinds = computed(() => new Set(
  props.inheritedProfiles.map((profile) => profile.runtimeKind?.trim() ?? ''),
))
const inheritedTeamRuntimeKind = computed(() => {
  return inheritedRuntimeKinds.value.size === 1
    ? [...inheritedRuntimeKinds.value][0] ?? ''
    : ''
})
const hasMixedInheritedRuntimes = computed(() => (
  inheritedRuntimeKinds.value.size > 1
))
const canSelectTeamModel = computed(() => Boolean(
  props.draft.defaults.runtimeKind.trim() || inheritedTeamRuntimeKind.value,
))

const {
  availableProviderGroups,
  groupedModelOptions,
  modelListRefreshFailed,
  modelListRefreshing,
  normalizedStoredRuntimeKind,
  refreshModels,
  refreshModelsOnOpen,
  runtimeOptions,
} = useRuntimeScopedModelSelection({
  runtimeKind: computed(() => props.draft.defaults.runtimeKind),
  inheritedRuntimeKind: inheritedTeamRuntimeKind,
  allowBlankRuntime: true,
  useDefaultRuntimeFallback: false,
})

const inheritedProfileForMember = (
  member: ApplicationTeamMemberProfileDraft,
): ApplicationResolvedLaunchBaselineLeaf | null => (
  props.inheritedProfiles.find((profile) => (
    profile.memberAddress === member.memberAddress
    && profile.agentDefinitionId === member.agentDefinitionId
  )) ?? null
)

const repairMemberProfiles = (
  currentMembers: Array<{ displayName: string; address: string; agentDefinitionId: string }>,
  memberProfiles: ApplicationTeamMemberProfileDraft[],
): ApplicationTeamMemberProfileDraft[] => currentMembers.map((currentMember) => {
  const exactMatch = memberProfiles.find((memberProfile) => (
    memberProfile.memberAddress === currentMember.address
    && memberProfile.agentDefinitionId === currentMember.agentDefinitionId
  ))
  return {
    memberAddress: currentMember.address,
    displayName: currentMember.displayName,
    agentDefinitionId: currentMember.agentDefinitionId,
    runtimeKind: exactMatch?.runtimeKind ?? '',
    llmModelIdentifier: exactMatch?.llmModelIdentifier ?? '',
    ...(exactMatch && Object.prototype.hasOwnProperty.call(exactMatch, 'llmConfig')
      ? { llmConfig: exactMatch.llmConfig ? structuredClone(exactMatch.llmConfig) : null }
      : {}),
  }
})

const catalogRuntimeKinds = computed(() => Array.from(new Set([
  ...props.draft.memberProfiles
    .map((memberProfile) => (
      memberProfile.runtimeKind
        || props.draft.defaults.runtimeKind
        || inheritedProfileForMember(memberProfile)?.runtimeKind
        || ''
    ).trim())
    .filter(Boolean),
])))

const currentDescriptorForMember = (member: ApplicationTeamMemberProfileDraft): RuntimeCurrentModelDescriptor | null => {
  const runtime = (member.runtimeKind || props.draft.defaults.runtimeKind
    || inheritedProfileForMember(member)?.runtimeKind || '').trim()
  const identifier = (member.llmModelIdentifier || props.draft.defaults.llmModelIdentifier
    || inheritedProfileForMember(member)?.llmModelIdentifier || '').trim()
  return exactCurrentByRuntime.value[runtime]?.[identifier] ?? null
}
const currentDefaultDisplay = computed(() => {
  const runtime = (props.draft.defaults.runtimeKind || inheritedTeamRuntimeKind.value).trim()
  const current = exactCurrentByRuntime.value[runtime]?.[props.draft.defaults.llmModelIdentifier]
  return current ? formatRuntimeCurrentModelDisplay(runtime, current) : null
})
const serverOriginPairs = computed(() => {
  const values = new Set<string>()
  const add = (runtime: string | null | undefined, identifier: string | null | undefined) => {
    if (runtime?.trim() && identifier?.trim()) values.add(`${runtime.trim()}\u0000${identifier.trim()}`)
  }
  props.inheritedProfiles.forEach((profile) => add(profile.runtimeKind, profile.llmModelIdentifier))
  const saved = props.serverOriginDraft
  if (saved) {
    add(saved.defaults.runtimeKind || inheritedTeamRuntimeKind.value, saved.defaults.llmModelIdentifier)
    saved.memberProfiles.forEach((member) => {
      const inherited = inheritedProfileForMember(member)
      add(member.runtimeKind || saved.defaults.runtimeKind || inherited?.runtimeKind,
        member.llmModelIdentifier || saved.defaults.llmModelIdentifier || inherited?.llmModelIdentifier)
    })
  }
  return values
})
const currentIdentifiersByRuntime = computed(() => {
  const entries: Record<string, string[]> = {}
  const defaultRuntime = (props.draft.defaults.runtimeKind || inheritedTeamRuntimeKind.value).trim()
  const defaultIdentifier = props.draft.defaults.llmModelIdentifier.trim()
  if (serverOriginPairs.value.has(`${defaultRuntime}\u0000${defaultIdentifier}`))
    (entries[defaultRuntime] ??= []).push(defaultIdentifier)
  for (const member of props.draft.memberProfiles) {
    const runtime = (member.runtimeKind || props.draft.defaults.runtimeKind
      || inheritedProfileForMember(member)?.runtimeKind || '').trim()
    const identifier = (member.llmModelIdentifier || props.draft.defaults.llmModelIdentifier
      || inheritedProfileForMember(member)?.llmModelIdentifier || '').trim()
    if (runtime && identifier && serverOriginPairs.value.has(`${runtime}\u0000${identifier}`))
      (entries[runtime] ??= []).push(identifier)
  }
  return Object.fromEntries(Object.entries(entries).map(([runtime, identifiers]) =>
    [runtime, [...new Set(identifiers)]]))
})

const memberProfilesAlignedToCurrentMembers = computed(() => (
  resolvedMembers.value.length > 0
  && resolvedMembers.value.length === props.draft.memberProfiles.length
  && resolvedMembers.value.every((member, index) => (
    props.draft.memberProfiles[index]?.memberAddress === member.address
    && props.draft.memberProfiles[index]?.agentDefinitionId === member.agentDefinitionId
  ))
))

watch(
  () => [
    supportsRuntimeKind.value,
    supportsModelIdentifier.value,
    supportsLlmConfig.value,
    supportsWorkspaceRootPath.value,
    supportsMemberRuntimeOverride.value,
    supportsMemberModelOverride.value,
    supportsMemberLlmConfig.value,
    props.draft,
  ] as const,
  () => {
    if (props.preserveInvalidSavedOverride) {
      return
    }
    const sanitizedDraft: ApplicationTeamLaunchProfileDraft = {
      ...props.draft,
      defaults: {
        runtimeKind: supportsRuntimeKind.value ? props.draft.defaults.runtimeKind : '',
        llmModelIdentifier: supportsModelIdentifier.value ? props.draft.defaults.llmModelIdentifier : '',
        workspaceRootPath: supportsWorkspaceRootPath.value ? props.draft.defaults.workspaceRootPath : '',
      },
      memberProfiles: props.draft.memberProfiles.map((memberProfile) => ({
        ...memberProfile,
        runtimeKind: supportsMemberRuntimeOverride.value ? memberProfile.runtimeKind : '',
        llmModelIdentifier: supportsMemberModelOverride.value ? memberProfile.llmModelIdentifier : '',
      })),
    }
    if (!supportsLlmConfig.value) {
      delete sanitizedDraft.defaults.llmConfig
    }
    if (!supportsMemberLlmConfig.value) {
      sanitizedDraft.memberProfiles.forEach((memberProfile) => {
        delete memberProfile.llmConfig
      })
    }
    if (JSON.stringify(sanitizedDraft) !== JSON.stringify(props.draft)) {
      emit('update:draft', sanitizedDraft)
    }
  },
  { deep: true, immediate: true },
)

watch(
  () => [resolvedMembers.value, props.draft.memberProfiles] as const,
  ([currentMembers]) => {
    if (props.preserveInvalidSavedOverride || !currentMembers.length) {
      return
    }
    const repairedProfiles = repairMemberProfiles(currentMembers, props.draft.memberProfiles)
    if (JSON.stringify(repairedProfiles) === JSON.stringify(props.draft.memberProfiles)) {
      return
    }
    emit('update:draft', {
      ...props.draft,
      memberProfiles: repairedProfiles,
    })
  },
  { deep: true, immediate: true },
)

watch(
  () => [requiresModelCatalogs.value, catalogRuntimeKinds.value, currentIdentifiersByRuntime.value] as const,
  async ([nextRequiresModelCatalogs, runtimeKinds, identifiersByRuntime], _previous, onCleanup) => {
    if (!nextRequiresModelCatalogs) {
      runtimeModelCatalogs.value = {}
      exactCurrentByRuntime.value = {}
      catalogReadError.value = null
      return
    }
    let active = true
    onCleanup(() => { active = false })
    const nextCatalogs: TeamLaunchProfileRuntimeModelCatalogs = {}
    const nextCurrent: Record<string, Record<string, RuntimeCurrentModelDescriptor | null>> = {}
    try {
      await Promise.all(runtimeKinds.map(async (runtimeKind) => {
        const [rows, current] = await Promise.all([
          loadRuntimeProviderGroupsForSelection(runtimeKind as never),
          loadRuntimeCurrentModelDescriptors(runtimeKind, identifiersByRuntime[runtimeKind] ?? []),
        ])
        nextCurrent[runtimeKind] = current
        nextCatalogs[runtimeKind] = [...new Set([
          ...rows.flatMap((row) => row.models.map((model) => model.modelIdentifier)),
          ...Object.entries(current).filter(([, model]) => model).map(([id]) => id),
        ])]
      }))
      if (active) {
        runtimeModelCatalogs.value = nextCatalogs
        exactCurrentByRuntime.value = nextCurrent
        catalogReadError.value = null
      }
    } catch {
      if (active) {
        runtimeModelCatalogs.value = {}
        exactCurrentByRuntime.value = {}
        catalogReadError.value = 'Current model descriptors could not be verified.'
      }
    }
  },
  { deep: true, immediate: true },
)

watch(
  () => [
    props.draft.defaults.runtimeKind,
    props.draft.defaults.llmModelIdentifier,
    props.draft.memberProfiles,
    resolvedMembers.value,
    memberProfilesAlignedToCurrentMembers.value,
    runtimeModelCatalogs.value,
    catalogReadError.value,
    requiresModelCatalogs.value,
    props.preserveInvalidSavedOverride,
    props.inheritedProfiles,
  ] as const,
  () => {
    if (catalogReadError.value) {
      emit('readiness-change', { isReady: false, blockingReason: catalogReadError.value, hasEffectiveResource: true })
      return
    }
    if (props.preserveInvalidSavedOverride) {
      emit('readiness-change', {
        isReady: false,
        blockingReason: $t('applications.components.applications.ApplicationTeamLaunchProfileEditor.staleOverrideLocked'),
        hasEffectiveResource: true,
      })
      return
    }

    if (!resolvedMembers.value.length || !memberProfilesAlignedToCurrentMembers.value) {
      emit('readiness-change', {
        isReady: false,
        blockingReason: $t('applications.components.applications.ApplicationTeamLaunchProfileEditor.loadingMembers'),
        hasEffectiveResource: true,
      })
      return
    }

    const readiness = evaluateTeamLaunchProfileReadiness({
      defaultRuntimeKind: props.draft.defaults.runtimeKind,
      defaultLlmModelIdentifier: props.draft.defaults.llmModelIdentifier,
      memberProfiles: props.draft.memberProfiles.map((memberProfile) => ({
        ...memberProfile,
        inheritedRuntimeKind: inheritedProfileForMember(memberProfile)?.runtimeKind,
        inheritedLlmModelIdentifier:
          inheritedProfileForMember(memberProfile)?.llmModelIdentifier,
      })),
      runtimeModelCatalogs: runtimeModelCatalogs.value,
      requireModel: requiresModelCatalogs.value,
    })

    emit('readiness-change', {
      isReady: readiness.canSave,
      blockingReason: readiness.blockingIssues[0]?.message || null,
      hasEffectiveResource: true,
    })
  },
  { deep: true, immediate: true },
)

const updateDefaults = (
  patch: Partial<ApplicationTeamLaunchProfileDraft['defaults']>,
  invalidatesLlmConfig = false,
) => {
  const defaults = {
    ...props.draft.defaults,
    ...patch,
  }
  if (invalidatesLlmConfig) {
    delete defaults.llmConfig
  }
  emit('update:draft', {
    ...props.draft,
    defaults,
  })
}

const updateMember = (member: ApplicationTeamMemberProfileDraft) => {
  emit('update:draft', {
    ...props.draft,
    memberProfiles: props.draft.memberProfiles.map((memberProfile) => (
      memberProfile.memberAddress === member.memberAddress ? member : memberProfile
    )),
  })
}

const replaceWithCurrentTopology = () => {
  if (!resolvedMembers.value.length) {
    return
  }
  emit('update:draft', {
    ...props.draft,
    memberProfiles: repairMemberProfiles(resolvedMembers.value, props.draft.memberProfiles),
  })
}
</script>
