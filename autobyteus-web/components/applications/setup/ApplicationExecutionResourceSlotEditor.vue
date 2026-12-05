<template>
  <!-- application-full-mode-exit-732 (DEC-012): only the choices a user makes. The baseline / override / effective grid,
       the issue scope and code, and "Use manifest default ·" are gone; the fields share one two-column grid. -->
  <div class="grid gap-x-6 gap-y-4 md:grid-cols-2">
    <div
      v-if="view.issues.length"
      data-testid="application-launch-slot-issues"
      class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 md:col-span-2"
    >
      <p v-for="(issue, issueIndex) in view.issues" :key="`${issue.scope}:${issue.code}:${issueIndex}`">{{ issue.message }}</p>
    </div>

    <!-- Addition 2 (founder): the application uses the agent or team it names; the line only says which, with no chooser.
         Rare cases on the same line: an earlier saved choice of the user's own ("your earlier choice", one-way back to the
         app's), a saved choice that is gone (warning, back to the app's), an optional slot (on/off switch). Only a slot
         whose app names none shows a plain "Choose an agent" dropdown. -->
    <div class="min-w-0 md:col-span-2" data-testid="application-slot-resource">
      <span class="mb-1 block text-sm font-medium text-slate-700">{{ $t(resourceLabelKey) }}</span>

      <div
        v-if="hasAppResource"
        class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-md border px-3 py-2"
        :class="unavailableSavedSelection ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-slate-50'"
      >
        <span class="flex min-w-0 flex-1 basis-56 items-center gap-2">
          <span
            class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[0.625rem] font-semibold ring-1 ring-slate-200"
            :class="slotOff ? 'text-slate-400' : 'text-slate-600'"
            aria-hidden="true"
          >{{ initialsOf(currentName) }}</span>
          <span class="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
            <span class="min-w-0 max-w-full truncate text-sm font-medium" :class="slotOff ? 'text-slate-400' : 'text-slate-900'">{{ currentName }}</span>
            <span
              data-testid="application-slot-resource-tag"
              class="whitespace-nowrap text-xs"
              :class="unavailableSavedSelection ? 'text-amber-800' : usingAppResource || slotOff ? 'text-slate-500' : 'text-blue-700'"
            >{{ currentTag }}</span>
          </span>
        </span>
        <button
          v-if="!usingAppResource && !slotOff"
          type="button"
          data-testid="application-slot-use-app-resource"
          class="-mx-2 shrink-0 rounded-md px-2 py-1 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="disabled"
          @click="updateSelection(MANIFEST_DEFAULT_SELECTION)"
        >
          {{ $t(useAppResourceKey) }}
        </button>
        <button
          v-if="!view.slot.required"
          type="button"
          role="switch"
          data-testid="application-slot-switch"
          class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
          :class="slotOff ? 'bg-slate-300' : 'bg-emerald-500'"
          :aria-checked="!slotOff"
          :aria-label="$t(useSlotKey, { name: currentName })"
          :disabled="disabled"
          @click="updateSelection(slotOff ? MANIFEST_DEFAULT_SELECTION : '')"
        >
          <span aria-hidden="true" class="inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform" :class="slotOff ? 'translate-x-0.5' : 'translate-x-5'" />
        </button>
      </div>

      <div v-else class="relative">
        <select
          data-testid="application-slot-chooser"
          :value="draft.selection || '__choose__'"
          class="block w-full appearance-none rounded-md border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
          :disabled="disabled"
          @change="updateSelection(($event.target as HTMLSelectElement).value)"
        >
          <option value="__choose__" disabled>{{ $t(choosePlaceholderKey) }}</option>
          <option
            v-for="resource in slotResources"
            :key="buildResourceRefKey(summaryToResourceRef(resource))"
            :value="buildResourceRefKey(summaryToResourceRef(resource))"
          >
            {{ resource.name }}
          </option>
          <option v-if="!view.slot.required" value="">
            {{ $t('applications.components.applications.ApplicationExecutionResourceSlotEditor.dontUse') }}
          </option>
        </select>
        <Icon icon="heroicons:chevron-down-20-solid" class="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
      </div>
    </div>

    <p
      v-if="selectionProjectionPending"
      data-testid="application-selection-preview-pending"
      class="self-end pb-2 text-sm text-slate-500"
    >
      {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.loading') }}
    </p>
    <p
      v-else-if="selectionProjectionError"
      data-testid="application-selection-preview-error"
      class="self-end pb-2 text-sm text-red-700"
    >
      {{ selectionProjectionError }}
    </p>

    <ApplicationAgentLaunchProfileEditor
      v-if="selectedResourceRef?.kind === 'AGENT' && agentDraft"
      :key="buildResourceRefKey(selectedResourceRef)"
      :slot="view.slot"
      :draft="agentDraft"
      :inherited-profile="agentInheritedProfile"
      :default-folder="defaultFolder"
      :server-origin-draft="serverOriginAgentDraft"
      :disabled="editorDisabled"
      @update:draft="emit('update:launchProfile', $event)"
      @readiness-change="profileReadiness = $event"
    />

    <ApplicationTeamLaunchProfileEditor
      v-else-if="selectedResourceRef?.kind === 'AGENT_TEAM' && teamDraft"
      :key="buildResourceRefKey(selectedResourceRef)"
      :slot="view.slot"
      :draft="teamDraft"
      :inherited-profiles="selectedBaseline?.leaves ?? []"
      :default-folder="defaultFolder"
      :server-origin-draft="serverOriginTeamDraft"
      :preserve-invalid-saved-override="preserveInvalidSavedTeamOverride"
      :disabled="editorDisabled"
      @update:draft="emit('update:launchProfile', $event)"
      @readiness-change="profileReadiness = $event"
    />

    <p
      v-else-if="selectedResourceRef"
      class="hidden"
    >
      {{ $t('applications.components.applications.ApplicationExecutionResourceSlotEditor.noEditorForSelection') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, ref, watch } from 'vue'
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'
import type {
  ApplicationExecutionResourceRef,
  ApplicationExecutionResourceSummary,
  ApplicationLaunchSlotView,
  ApplicationLaunchValueSource,
  ApplicationResolvedResourceLaunchBaseline,
} from '@autobyteus/application-sdk-contracts'
import ApplicationAgentLaunchProfileEditor from '~/components/applications/setup/ApplicationAgentLaunchProfileEditor.vue'
import ApplicationTeamLaunchProfileEditor from '~/components/applications/setup/ApplicationTeamLaunchProfileEditor.vue'
import { useLocalization } from '~/composables/useLocalization'
import {
  MANIFEST_DEFAULT_SELECTION,
  buildEmptyLaunchProfileDraft,
  buildDraftFromView,
  buildResourceRefKey,
  describeResourceRef,
  describeResourceSummary,
  isSameResourceRef,
  resourcesForSlot,
  resolveEffectiveResourceRef,
  resolveSelectedResourceRef,
  summaryToResourceRef,
  type ApplicationAgentLaunchProfileDraft,
  type ApplicationSlotDraft,
  type ApplicationSlotEditorReadiness,
  type ApplicationTeamLaunchProfileDraft,
} from '~/utils/application/applicationLaunchProfile'
import type { ApplicationSelectionPreviewState } from '~/composables/useApplicationLaunchSelectionPreviews'

/** A leaf's runtime by its name; a baseline leaf without one (`runtimeKind: null`) shows nothing, like its model. */
const runtimeLabel = (runtimeKind: string | null): string => (runtimeKind ? agentRuntimeName(runtimeKind) : '')

const props = withDefaults(defineProps<{
  view: ApplicationLaunchSlotView
  draft: ApplicationSlotDraft
  availableResources: ApplicationExecutionResourceSummary[]
  selectionPreviewState?: ApplicationSelectionPreviewState | null
  disabled?: boolean
}>(), {
  selectionPreviewState: null,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:selection', value: string): void
  (e: 'update:launchProfile', value: import('~/utils/application/applicationLaunchProfile').ApplicationLaunchProfileDraft): void
  (e: 'readiness-change', value: ApplicationSlotEditorReadiness): void
}>()

const { t: $t } = useLocalization()
const slotResources = computed(() => resourcesForSlot(props.view.slot, props.availableResources))
// application-full-mode-exit-732: each choice once. The app's default is the "(default)" entry; the same resource is not
// listed a second time, and a saved selection equal to the default shows as the default.
const defaultRefKey = computed(() => (props.view.slot.defaultExecutionResourceRef ? buildResourceRefKey(props.view.slot.defaultExecutionResourceRef) : null))
const choosableResources = computed(() => slotResources.value.filter((resource) => buildResourceRefKey(summaryToResourceRef(resource)) !== defaultRefKey.value))
const displayedSelection = computed(() => (defaultRefKey.value && props.draft.selection === defaultRefKey.value ? MANIFEST_DEFAULT_SELECTION : props.draft.selection))
const resourceNameForRef = (ref: ApplicationExecutionResourceRef): string => (
  props.availableResources.find((resource) => buildResourceRefKey(summaryToResourceRef(resource)) === buildResourceRefKey(ref))?.name
  ?? describeResourceRefForView(ref)
)
/** Addition 2: what the slot uses now, said plainly. */
const hasAppResource = computed(() => Boolean(defaultRefKey.value))
const usingAppResource = computed(() => hasAppResource.value && displayedSelection.value === MANIFEST_DEFAULT_SELECTION)
/** An optional slot switched off (the app runs without it). */
const slotOff = computed(() => hasAppResource.value && !props.view.slot.required && !props.draft.selection && !unavailableSavedSelection.value)
const isTeamSlot = computed(() => resourceLabelKey.value.endsWith('teamLabel'))
const appResourceName = computed(() => (props.view.slot.defaultExecutionResourceRef ? resourceNameForRef(props.view.slot.defaultExecutionResourceRef) : ''))
const currentName = computed(() => {
  if (usingAppResource.value || slotOff.value) return appResourceName.value
  if (unavailableSavedSelection.value) return describeResourceRefForView(unavailableSavedSelection.value)
  const ref = selectedResourceRef.value
  return ref ? resourceNameForRef(ref) : appResourceName.value
})
const currentTag = computed(() => {
  if (unavailableSavedSelection.value) return $t(`${editorKey}.notAvailable`)
  if (slotOff.value) return $t(`${editorKey}.notUsed`)
  return usingAppResource.value ? $t(`${editorKey}.comesWithApp`) : $t(`${editorKey}.yourEarlierChoice`)
})
const editorKey = 'applications.components.applications.ApplicationExecutionResourceSlotEditor'
const useAppResourceKey = computed(() => `${editorKey}.${isTeamSlot.value ? 'useAppTeam' : 'useAppAgent'}`)
const choosePlaceholderKey = computed(() => `${editorKey}.${isTeamSlot.value ? 'chooseTeam' : 'chooseAgent'}`)
const useSlotKey = computed(() => `${editorKey}.${isTeamSlot.value ? 'useTeamSwitch' : 'useAgentSwitch'}`)
const initialsOf = (name: string): string => name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('')

const resourceLabelKey = computed(() => {
  const kinds = new Set(slotResources.value.map((resource) => resource.kind))
  if (kinds.size === 1 && kinds.has('AGENT_TEAM')) return 'applications.components.applications.ApplicationLaunchSetupPanel.teamLabel'
  if (kinds.size === 1 && kinds.has('AGENT')) return 'applications.components.applications.ApplicationLaunchSetupPanel.agentLabel'
  return 'applications.components.applications.ApplicationLaunchSetupPanel.resourceLabel'
})
const selectedResourceRef = computed(() => resolveEffectiveResourceRef(props.view, props.draft, props.availableResources))
const agentDraft = computed(() => props.draft.launchProfile?.kind === 'AGENT' ? props.draft.launchProfile as ApplicationAgentLaunchProfileDraft : null)
const teamDraft = computed(() => props.draft.launchProfile?.kind === 'AGENT_TEAM' ? props.draft.launchProfile as ApplicationTeamLaunchProfileDraft : null)
const serverOriginProfile = computed(() => isPersistedSelection.value ? buildDraftFromView(props.view).launchProfile : null)
const serverOriginAgentDraft = computed(() => serverOriginProfile.value?.kind === 'AGENT' ? serverOriginProfile.value : null)
const serverOriginTeamDraft = computed(() => serverOriginProfile.value?.kind === 'AGENT_TEAM' ? serverOriginProfile.value : null)
const unavailableSavedSelection = computed(() => {
  const savedRef = props.view.savedOverride?.executionResourceRef ?? null
  if (!savedRef || props.draft.selection !== buildResourceRefKey(savedRef)) return null
  return props.availableResources.some((resource) => (
    isSameResourceRef(summaryToResourceRef(resource), savedRef)
  )) ? null : savedRef
})
const persistedSelectionRef = computed(() => (
  props.view.savedOverride?.executionResourceRef
    ?? props.view.slot.defaultExecutionResourceRef
    ?? null
))
const isPersistedSelection = computed(() => (
  isSameResourceRef(selectedResourceRef.value, persistedSelectionRef.value)
))
const selectedBaseline = computed<ApplicationResolvedResourceLaunchBaseline | null>(() => {
  const selectedRef = selectedResourceRef.value
  if (!selectedRef) return null
  if (isPersistedSelection.value) {
    return props.view.selectedResourceBaseline
      && isSameResourceRef(props.view.selectedResourceBaseline.executionResourceRef, selectedRef)
      ? props.view.selectedResourceBaseline
      : null
  }
  const preview = props.selectionPreviewState?.preview
  return preview?.status === 'RESOLVED'
    && isSameResourceRef(preview.executionResourceRef, selectedRef)
    ? preview.selectedResourceBaseline
    : null
})
const selectionProjectionPending = computed(() => (
  !isPersistedSelection.value && props.selectionPreviewState?.status === 'PENDING'
))
const selectionProjectionError = computed(() => (
  isPersistedSelection.value
    ? selectedResourceRef.value && !selectedBaseline.value
      ? props.view.issues[0]?.message ?? null
      : null
    : props.selectionPreviewState?.status === 'INVALID'
      ? props.selectionPreviewState.error
      : null
))
const selectionProjectionReady = computed(() => (
  !selectedResourceRef.value
    ? props.view.slot.required !== true
    : Boolean(selectedBaseline.value)
))
const editorDisabled = computed(() => props.disabled || !selectionProjectionReady.value)
const agentInheritedProfile = computed(() => selectedBaseline.value?.leaves[0] ?? null)
/** The app's own folder for runs (REQ-012): the effective folder of any part of the slot not set to a custom folder. */
const defaultFolder = computed<string | null>(() => {
  const effective = props.view.effectiveConfiguration
  if (!effective) return null
  const profiles = [...effective.leaves, ...(effective.resourceKind === 'AGENT_TEAM' ? effective.teamScopes : [])]
  return profiles.find((profile) => profile.provenance.workspaceRootPath === 'APPLICATION_RUNTIME')?.workspaceRootPath ?? null
})
const profileReadiness = ref<ApplicationSlotEditorReadiness>({
  isReady: false,
  blockingReason: null,
  hasEffectiveResource: false,
})
const preserveInvalidSavedOverride = computed(() => {
  if (
    props.view.savedOverrideState !== 'INVALID'
    || !props.view.savedOverride
  ) {
    return false
  }
  const originalDraft = buildDraftFromView(props.view)
  return (
    props.draft.selection === originalDraft.selection
    && JSON.stringify(props.draft.launchProfile) === JSON.stringify(originalDraft.launchProfile)
  )
})
const preserveInvalidSavedTeamOverride = computed(() => (
  preserveInvalidSavedOverride.value
  && props.view.savedOverride?.launchOverride?.kind === 'AGENT_TEAM'
  && props.view.issues.some((issue) => issue.code === 'SAVED_MEMBER_TOPOLOGY_STALE')
))
const hasKindSpecificEditor = computed(() => {
  if (!selectedResourceRef.value) {
    return false
  }
  return selectedResourceRef.value.kind === 'AGENT'
    ? Boolean(props.view.slot.supportedLaunchConfig?.AGENT)
    : Boolean(props.view.slot.supportedLaunchConfig?.AGENT_TEAM)
})

watch(
  () => selectedResourceRef.value?.kind ?? null,
  (resourceKind) => {
    if (!resourceKind) {
      if (props.draft.launchProfile && !preserveInvalidSavedOverride.value) {
        emit('update:launchProfile', null)
      }
      return
    }
    if (!hasKindSpecificEditor.value) {
      if (props.draft.launchProfile) {
        emit('update:launchProfile', null)
      }
      return
    }
    if (props.draft.launchProfile?.kind !== resourceKind) {
      emit('update:launchProfile', buildEmptyLaunchProfileDraft(resourceKind))
    }
  },
  { immediate: true },
)

watch(
  () => [
    selectedResourceRef.value,
    props.view.slot.required,
    selectionProjectionReady.value,
    selectionProjectionPending.value,
    selectionProjectionError.value,
    profileReadiness.value,
  ] as const,
  () => {
    if (!selectedResourceRef.value) {
      emit('readiness-change', {
        isReady: props.view.slot.required !== true,
        blockingReason: props.view.slot.required
          ? $t('applications.components.applications.ApplicationLaunchSetupPanel.requiredResourceBeforeEntry', {
            slot: props.view.slot.name,
          })
          : null,
        hasEffectiveResource: false,
      })
      return
    }

    if (!selectionProjectionReady.value) {
      emit('readiness-change', {
        isReady: false,
        blockingReason: selectionProjectionError.value
          ?? $t('applications.components.applications.ApplicationLaunchSetupPanel.loading'),
        hasEffectiveResource: true,
      })
      return
    }

    if (!hasKindSpecificEditor.value) {
      emit('readiness-change', {
        isReady: true,
        blockingReason: null,
        hasEffectiveResource: true,
      })
      return
    }

    emit('readiness-change', profileReadiness.value)
  },
  { deep: true, immediate: true },
)

const updateSelection = (value: string) => {
  emit('update:selection', value)
  const nextResourceRef = value === MANIFEST_DEFAULT_SELECTION
    ? props.view.slot.defaultExecutionResourceRef ?? null
    : resolveSelectedResourceRef(value, props.availableResources)
  emit(
    'update:launchProfile',
    nextResourceRef && (
      nextResourceRef.kind === 'AGENT'
        ? Boolean(props.view.slot.supportedLaunchConfig?.AGENT)
        : Boolean(props.view.slot.supportedLaunchConfig?.AGENT_TEAM)
    )
      ? buildEmptyLaunchProfileDraft(nextResourceRef.kind)
      : null,
  )
}

const describeResourceRefForView = (executionResourceRef: ApplicationExecutionResourceRef): string => (
  describeResourceRef(executionResourceRef, props.availableResources, $t)
)

const describeResourceSummaryForView = (resource: ApplicationExecutionResourceSummary): string => (
  describeResourceSummary(resource, $t)
)

const formatProvenance = (source: ApplicationLaunchValueSource): string => (
  source.kind === 'HOST_MEMBER_OVERRIDE'
    ? `${source.kind}:${source.memberAddress}`
    : source.kind === 'PACKAGE_TEAM_DEFAULT' || source.kind === 'SELECTED_RESOURCE_TEAM_DEFAULT'
      ? `${source.kind}:${source.teamDefinitionId}`
      : source.kind === 'PACKAGE_AGENT_DEFAULT' || source.kind === 'SELECTED_RESOURCE_AGENT_DEFAULT'
        ? `${source.kind}:${source.agentDefinitionId}`
        : source.kind
)

const formatOptionalProvenance = (source: ApplicationLaunchValueSource | null): string => (
  source ? formatProvenance(source) : 'none'
)

const formatStaleMemberReason = (
  reason: 'MISSING_FROM_TEAM' | 'AGENT_CHANGED',
): string => (
  reason === 'AGENT_CHANGED'
    ? $t('applications.components.applications.ApplicationLaunchSetupPanel.staleMemberAgentChanged')
    : $t('applications.components.applications.ApplicationLaunchSetupPanel.staleMemberMissing')
)
</script>
