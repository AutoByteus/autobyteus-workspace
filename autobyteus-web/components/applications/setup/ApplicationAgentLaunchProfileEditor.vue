<template>
  <!-- application-full-mode-exit-732: the fields join the slot editor's two-column grid; no help sentences. -->
  <div class="contents">
    <label v-if="supportsRuntimeKind" class="block">
      <span class="mb-1 block text-sm font-medium text-slate-700">
        {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.runtimeLabel') }}
      </span>
      <div class="relative">
        <select
          :value="normalizedStoredRuntimeKind"
          :disabled="disabled"
          class="block w-full appearance-none rounded-md border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
          @change="updateRuntimeKind(($event.target as HTMLSelectElement).value)"
        >
          <!-- Addition 2: the runtime the app sets, by its name (no "App's default"), and not listed twice. -->
          <option value="">
            {{ inheritedRuntimeName || $t('applications.components.applications.ApplicationLaunchSetupPanel.useApplicationDefaultRuntime') }}
          </option>
          <option
            v-for="option in runtimeOptions.filter((entry) => entry.value !== inheritedProfile?.runtimeKind)"
            :key="option.value"
            :value="option.value"
            :disabled="!option.enabled"
          >
            {{ option.label }}
          </option>
        </select>
        <Icon icon="heroicons:chevron-down-20-solid" class="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
      </div>
      <p v-if="selectedRuntimeUnavailableReason" class="mt-1 text-xs text-amber-600">
        {{ selectedRuntimeUnavailableReason }}
      </p>
    </label>

    <div v-if="supportsModelIdentifier">
      <label class="mb-1 block text-sm font-medium text-slate-700">
        {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.modelLabel') }}
      </label>
      <SearchableGroupedSelect
        :model-value="draft.llmModelIdentifier"
        :options="groupedModelOptions"
        :selected-display="currentModel.selectedDisplay.value"
        :disabled="disabled || !availableProviderGroups.length"
        :placeholder="$t('applications.components.applications.ApplicationLaunchSetupPanel.modelPlaceholder')"
        search-placeholder="Search models..."
        refreshable
        :refreshing="modelListRefreshing"
        :refresh-failed="modelListRefreshFailed"
        @update:model-value="updateModel"
        @open="refreshModelsOnOpen"
        @refresh="refreshModels"
      />
      <p v-if="selectedModelUnavailable" class="mt-1 text-xs text-amber-600">
        {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.unavailableModelBeforeEntry', {
          model: effectiveModelIdentifier,
        }) }}
      </p>
    </div>

    <div v-if="supportsWorkspaceRootPath" class="min-w-0 md:col-span-2">
      <label class="mb-1 block text-sm font-medium text-slate-700">
        {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.workspaceRootPathLabel') }}
      </label>
      <ApplicationWorkspaceRootSelector
        :model-value="draft.workspaceRootPath"
        :default-path="defaultFolder"
        :disabled="disabled"
        @update:model-value="updateWorkspaceRootPath"
      />
    </div>

    <p
      v-if="!supportsRuntimeKind && !supportsModelIdentifier && !supportsWorkspaceRootPath"
      class="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600"
    >
      {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.noAdditionalDefaults') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, watch } from 'vue'
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'
import SearchableGroupedSelect from '~/components/agentTeams/SearchableGroupedSelect.vue'
import ApplicationWorkspaceRootSelector from '~/components/applications/setup/ApplicationWorkspaceRootSelector.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useRuntimeCurrentModelDescriptor } from '~/composables/useRuntimeCurrentModelDescriptor'
import {
  normalizeScopedRuntimeKind,
  useRuntimeScopedModelSelection,
} from '~/composables/useRuntimeScopedModelSelection'
import type {
  ApplicationAgentLaunchProfileDraft,
  ApplicationSlotEditorReadiness,
} from '~/utils/application/applicationLaunchProfile'

const props = withDefaults(defineProps<{
  slot: import('@autobyteus/application-sdk-contracts').ApplicationExecutionResourceSlotDeclaration
  draft: ApplicationAgentLaunchProfileDraft
  inheritedProfile: import('@autobyteus/application-sdk-contracts').ApplicationResolvedLaunchBaselineLeaf | null
  /** The app's own folder, shown as "Default folder". */
  defaultFolder?: string | null
  serverOriginDraft?: ApplicationAgentLaunchProfileDraft | null
  disabled?: boolean
}>(), {
  defaultFolder: null,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:draft', value: ApplicationAgentLaunchProfileDraft): void
  (e: 'readiness-change', value: ApplicationSlotEditorReadiness): void
}>()

const { t: $t } = useLocalization()

const inheritedRuntimeName = computed(() => (props.inheritedProfile?.runtimeKind ? agentRuntimeName(props.inheritedProfile.runtimeKind) : ''))
const supportsRuntimeKind = computed(() => props.slot.supportedLaunchConfig?.AGENT?.runtimeKind === true)
const supportsModelIdentifier = computed(() => props.slot.supportedLaunchConfig?.AGENT?.llmModelIdentifier === true)
const supportsLlmConfig = computed(() => props.slot.supportedLaunchConfig?.AGENT?.llmConfig === true)
const supportsWorkspaceRootPath = computed(() => props.slot.supportedLaunchConfig?.AGENT?.workspaceRootPath === true)

const {
  availableProviderGroups,
  effectiveRuntimeKind,
  groupedModelOptions,
  hasModelIdentifier,
  modelListRefreshFailed,
  modelListRefreshing,
  normalizedStoredRuntimeKind,
  refreshModels,
  refreshModelsOnOpen,
  runtimeOptions,
  selectedRuntimeUnavailableReason,
} = useRuntimeScopedModelSelection({
  runtimeKind: computed(() => props.draft.runtimeKind),
  inheritedRuntimeKind: computed(() => props.inheritedProfile?.runtimeKind),
  allowBlankRuntime: true,
  useDefaultRuntimeFallback: false,
})

const effectiveModelIdentifier = computed(() => (
  props.draft.llmModelIdentifier.trim()
  || props.inheritedProfile?.llmModelIdentifier?.trim()
  || ''
))
const exactCurrentIdentifier = computed(() => {
  const identifier = effectiveModelIdentifier.value
  const runtime = effectiveRuntimeKind.value
  if (!identifier || !runtime) return null
  const saved = props.serverOriginDraft
  const savedRuntime = saved?.runtimeKind || props.inheritedProfile?.runtimeKind
  const savedCurrent = saved?.llmModelIdentifier === identifier && savedRuntime === runtime
  const inheritedCurrent = props.inheritedProfile?.llmModelIdentifier === identifier
    && props.inheritedProfile.runtimeKind === runtime
  return savedCurrent || inheritedCurrent ? identifier : null
})
const currentModel = useRuntimeCurrentModelDescriptor(effectiveRuntimeKind, exactCurrentIdentifier)

const selectedModelUnavailable = computed(() => (
  supportsModelIdentifier.value
  && effectiveModelIdentifier.value.length > 0
  && !hasModelIdentifier(effectiveModelIdentifier.value)
  && !currentModel.loading.value
  && !currentModel.descriptor.value
))

watch(
  () => [
    supportsRuntimeKind.value,
    supportsModelIdentifier.value,
    supportsLlmConfig.value,
    supportsWorkspaceRootPath.value,
    props.draft,
  ] as const,
  () => {
    const sanitizedDraft: ApplicationAgentLaunchProfileDraft = {
      ...props.draft,
      runtimeKind: supportsRuntimeKind.value ? props.draft.runtimeKind : '',
      llmModelIdentifier: supportsModelIdentifier.value ? props.draft.llmModelIdentifier : '',
      workspaceRootPath: supportsWorkspaceRootPath.value ? props.draft.workspaceRootPath : '',
    }
    if (!supportsLlmConfig.value) {
      delete sanitizedDraft.llmConfig
    }
    if (JSON.stringify(sanitizedDraft) !== JSON.stringify(props.draft)) {
      emit('update:draft', sanitizedDraft)
    }
  },
  { immediate: true, deep: true },
)

watch(
  () => [
    props.draft.runtimeKind,
    props.draft.llmModelIdentifier,
    props.inheritedProfile?.runtimeKind,
    props.inheritedProfile?.llmModelIdentifier,
    availableProviderGroups.value,
    selectedModelUnavailable.value,
    currentModel.loading.value,
  ] as const,
  () => {
    const hasRuntime = !supportsRuntimeKind.value || Boolean(effectiveRuntimeKind.value)
    const modelMissing = supportsModelIdentifier.value
      && effectiveModelIdentifier.value.length === 0
    const isReady = hasRuntime
      && !modelMissing
      && !currentModel.loading.value
      && !selectedModelUnavailable.value
    emit('readiness-change', {
      isReady,
      blockingReason: selectedModelUnavailable.value
        ? $t('applications.components.applications.ApplicationLaunchSetupPanel.unavailableModelBeforeEntry', {
          model: effectiveModelIdentifier.value,
        })
        : !isReady
          ? $t('applications.components.applications.ApplicationLaunchSetupPanel.requiredModelBeforeEntry', {
            slot: props.slot.name,
          })
          : null,
      hasEffectiveResource: true,
    })
  },
  { immediate: true },
)

const updateRuntimeKind = (value: string) => {
  const draft = { ...props.draft }
  delete draft.llmConfig
  emit('update:draft', {
    ...draft,
    runtimeKind: normalizeScopedRuntimeKind(value, true),
    llmModelIdentifier: '',
  })
}

const updateModel = (value: string) => {
  const draft = { ...props.draft }
  delete draft.llmConfig
  emit('update:draft', {
    ...draft,
    llmModelIdentifier: value,
  })
}

const updateWorkspaceRootPath = (value: string) => {
  emit('update:draft', {
    ...props.draft,
    workspaceRootPath: value,
  })
}
</script>
