<template>
  <!-- autobyteus-774 (UC-014, REQ-010, REQ-013): the application's agent is set up with the run settings card of a normal
       agent run: one Model menu (runtime and model together), Thinking and the model's other settings. The application's
       own value is the parent; what the owner changes carries Reset. Every row for every application; no Tool approval
       (an application profile has none). The Folder is one more row of the same shape. An unavailable model is said by
       the readiness notice and under Enter, not by the card's run wording ("before this run resumes"). -->
  <div class="min-w-0 space-y-0.5" data-testid="application-run-settings">
    <RunSettingsCard
      :values="node.values"
      :fields="APPLICATION_RUN_FIELDS"
      :member="node"
      :locked="disabled ? LOCKED_ALL : undefined"
      :test-suffix="slotKey"
      @change="onChange"
      @reset="onReset"
    />
    <ApplicationFolderRow
      :model-value="draft.workspaceRootPath"
      :default-path="defaultFolder"
      :disabled="disabled"
      @update:model-value="emit('update:draft', { ...draft, workspaceRootPath: $event })"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import type { ApplicationResolvedLaunchBaselineLeaf } from '@autobyteus/application-sdk-contracts'
import RunSettingsCard from '~/components/run-settings/RunSettingsCard.vue'
import { useRunSettingsPresentation } from '~/components/run-settings/useRunSettingsPresentation'
import ApplicationFolderRow from '~/components/applications/setup/ApplicationFolderRow.vue'
import type { RunMemberSettingChange, RunMemberSettingReset, RunSettingFlags } from '~/types/runSettings/RunSettings'
import { memberNode } from '~/utils/runSettings/runMemberTree'
import { APPLICATION_RUN_FIELDS, applyRunChange, applyRunReset, baselineValues, profileValues } from '~/utils/application/applicationRunSettings'
import { useLocalization } from '~/composables/useLocalization'
import { useRuntimeCurrentModelDescriptor } from '~/composables/useRuntimeCurrentModelDescriptor'
import { useRuntimeScopedModelSelection } from '~/composables/useRuntimeScopedModelSelection'
import type {
  ApplicationAgentLaunchProfileDraft,
  ApplicationSlotEditorReadiness,
} from '~/utils/application/applicationLaunchProfile'

const props = withDefaults(defineProps<{
  slotKey: string
  /** The agent's own name. */
  name: string
  draft: ApplicationAgentLaunchProfileDraft
  /** The application's own values for its agent. */
  baseline: ApplicationResolvedLaunchBaselineLeaf | null
  /** The draft of what is saved now. */
  savedDraft: ApplicationAgentLaunchProfileDraft | null
  /** The application's own folder, shown as "Default folder". */
  defaultFolder?: string | null
  disabled?: boolean
}>(), {
  defaultFolder: null,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:draft', value: ApplicationAgentLaunchProfileDraft): void
  (e: 'readiness-change', value: ApplicationSlotEditorReadiness): void
}>()

const LOCKED_ALL: RunSettingFlags = { model: true, thinking: true }
const { t: $t } = useLocalization()
const presentation = useRunSettingsPresentation()

// The card's rows: the application's own value is the parent; the draft's own fields are what the owner changed.
const parentValues = computed(() => baselineValues(props.baseline))
const node = computed(() => memberNode({
  key: props.slotKey,
  kind: 'agent',
  name: props.name,
  values: profileValues(props.draft, parentValues.value),
  parentValues: parentValues.value,
  fields: APPLICATION_RUN_FIELDS,
}, {
  schemaFor: (runtimeKind, llmModelIdentifier) => presentation.schemaOf({ runtimeKind, llmModelIdentifier }),
  sameWorkspace: () => true,
}))
const onChange = (change: RunMemberSettingChange) => emit('update:draft', applyRunChange(props.draft, parentValues.value, change))
const onReset = (reset: RunMemberSettingReset) =>
  emit('update:draft', applyRunReset(props.draft, parentValues.value, reset, presentation.schemaOf(node.value.values)))

// Readiness: the agent needs a runtime and a model this node offers.
const { availableProviderGroups, effectiveRuntimeKind, hasModelIdentifier } = useRuntimeScopedModelSelection({
  runtimeKind: computed(() => props.draft.runtimeKind),
  inheritedRuntimeKind: computed(() => props.baseline?.runtimeKind),
  allowBlankRuntime: true,
  useDefaultRuntimeFallback: false,
})
const effectiveModelIdentifier = computed(() => node.value.values.llmModelIdentifier)
/** A saved or application model the runtime no longer lists can still be its current model (read exactly). */
const exactCurrentIdentifier = computed(() => {
  const identifier = effectiveModelIdentifier.value
  const runtime = effectiveRuntimeKind.value
  if (!identifier || !runtime) return null
  const saved = props.savedDraft
  const savedCurrent = saved?.llmModelIdentifier === identifier && (saved.runtimeKind || props.baseline?.runtimeKind) === runtime
  const baselineCurrent = props.baseline?.llmModelIdentifier === identifier && props.baseline.runtimeKind === runtime
  return savedCurrent || baselineCurrent ? identifier : null
})
const currentModel = useRuntimeCurrentModelDescriptor(effectiveRuntimeKind, exactCurrentIdentifier)
const selectedModelUnavailable = computed(() => (
  effectiveModelIdentifier.value.length > 0
  && !hasModelIdentifier(effectiveModelIdentifier.value)
  && !currentModel.loading.value
  && !currentModel.descriptor.value
))

watch(
  () => [
    effectiveRuntimeKind.value,
    effectiveModelIdentifier.value,
    availableProviderGroups.value,
    selectedModelUnavailable.value,
    currentModel.loading.value,
  ] as const,
  () => {
    const isReady = Boolean(effectiveRuntimeKind.value)
      && effectiveModelIdentifier.value.length > 0
      && !currentModel.loading.value
      && !selectedModelUnavailable.value
    emit('readiness-change', {
      isReady,
      blockingReason: selectedModelUnavailable.value
        ? $t('applications.components.applications.ApplicationLaunchSetupPanel.unavailableModelBeforeEntry', { model: effectiveModelIdentifier.value })
        : isReady
          ? null
          : $t('applications.components.applications.ApplicationLaunchSetupPanel.requiredModelBeforeEntry', { slot: props.name }),
    })
  },
  { immediate: true },
)
</script>
