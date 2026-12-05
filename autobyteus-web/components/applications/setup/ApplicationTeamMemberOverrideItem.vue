<template>
  <!-- application-full-mode-exit-732: one compact row per member: its name, then runtime and model. The member
       address moves to a tooltip; the "Override active" badge goes (a changed choice shows in its own box). -->
  <div class="grid items-start gap-x-4 gap-y-2 md:grid-cols-[minmax(8rem,12rem)_1fr_1fr]">
    <p class="truncate pt-2 text-sm font-medium text-slate-800" :title="member.memberAddress">{{ member.displayName }}</p>
    <div class="space-y-1">
        <div class="relative">
          <select
            :value="member.runtimeKind"
            :disabled="disabled || !allowRuntimeOverride"
            :aria-label="$t('applications.components.applications.ApplicationTeamMemberOverrideItem.runtimeOverride')"
            class="block w-full appearance-none rounded-md border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
            @change="updateRuntimeKind(($event.target as HTMLSelectElement).value)"
          >
            <option value="">
              {{ $t('applications.components.applications.ApplicationTeamMemberOverrideItem.inheritGlobalRuntime') }}
            </option>
            <option
              v-for="option in runtimeOptions"
              :key="option.value"
              :value="option.value"
              :disabled="!option.enabled"
            >
              {{ option.label }}
            </option>
          </select>
          <Icon icon="heroicons:chevron-down-20-solid" class="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
        </div>
      <div v-if="selectedRuntimeUnavailableReason" class="text-xs text-amber-600">
        {{ selectedRuntimeUnavailableReason }}
      </div>

      <div v-if="isUnresolvedInheritedModel" class="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
        {{ unresolvedInheritedModelMessage }}
      </div>

    </div>
      <div :aria-label="$t('applications.components.applications.ApplicationTeamMemberOverrideItem.modelOverride')">
        <SearchableGroupedSelect
          :model-value="member.llmModelIdentifier"
          :options="groupedModelOptions"
          :selected-display="currentModelDescriptor ? formatRuntimeCurrentModelDisplay(effectiveRuntimeKind, currentModelDescriptor) : null"
          :disabled="disabled || !allowModelOverride"
          :placeholder="modelPlaceholder"
          search-placeholder="Search models..."
          refreshable
          :refreshing="modelListRefreshing"
          :refresh-failed="modelListRefreshFailed"
          @update:model-value="updateModel"
          @open="refreshModelsOnOpen"
          @refresh="refreshModels"
        />
      </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed } from 'vue'
import SearchableGroupedSelect from '~/components/agentTeams/SearchableGroupedSelect.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useRuntimeScopedModelSelection } from '~/composables/useRuntimeScopedModelSelection'
import { formatRuntimeCurrentModelDisplay, type RuntimeCurrentModelDescriptor } from '~/composables/useRuntimeCurrentModelDescriptor'
import type { ApplicationTeamMemberProfileDraft } from '~/utils/application/applicationLaunchProfile'
import { buildUnavailableInheritedModelMessage } from '~/utils/teamRunConfigUtils'

const props = withDefaults(defineProps<{
  member: ApplicationTeamMemberProfileDraft
  globalRuntimeKind: string
  globalLlmModelIdentifier: string
  inheritedRuntimeKind: string
  inheritedLlmModelIdentifier: string
  currentModelDescriptor?: RuntimeCurrentModelDescriptor | null
  allowRuntimeOverride?: boolean
  allowModelOverride?: boolean
  disabled?: boolean
}>(), {
  allowRuntimeOverride: false,
  allowModelOverride: false,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:member', value: ApplicationTeamMemberProfileDraft): void
}>()

const { t: $t } = useLocalization()

const selectedRuntimeKind = computed(() => props.member.runtimeKind || props.globalRuntimeKind)
const {
  effectiveRuntimeKind,
  groupedModelOptions,
  hasModelIdentifier,
  modelListRefreshFailed,
  modelListRefreshing,
  refreshModels,
  refreshModelsOnOpen,
  runtimeOptions,
  selectedRuntimeUnavailableReason,
} = useRuntimeScopedModelSelection({
  runtimeKind: selectedRuntimeKind,
  inheritedRuntimeKind: computed(() => props.inheritedRuntimeKind),
  allowBlankRuntime: false,
  useDefaultRuntimeFallback: false,
})

const hasOverride = computed(() => Boolean(
  props.member.runtimeKind
  || props.member.llmModelIdentifier
  || Object.prototype.hasOwnProperty.call(props.member, 'llmConfig'),
))
const isUnresolvedInheritedModel = computed(() => (
  Boolean(props.member.runtimeKind)
  && !props.member.llmModelIdentifier
  && Boolean(props.globalLlmModelIdentifier || props.inheritedLlmModelIdentifier)
  && !hasModelIdentifier(props.globalLlmModelIdentifier || props.inheritedLlmModelIdentifier)
  && !props.currentModelDescriptor
))
const unresolvedInheritedModelMessage = computed(() => buildUnavailableInheritedModelMessage({
  globalLlmModelIdentifier:
    props.globalLlmModelIdentifier || props.inheritedLlmModelIdentifier,
  runtimeKind: effectiveRuntimeKind.value ?? '',
  memberName: props.member.displayName,
}))
const modelPlaceholder = computed(() => (
  isUnresolvedInheritedModel.value
    ? $t('applications.components.applications.ApplicationTeamMemberOverrideItem.chooseCompatibleModel')
    : $t('applications.components.applications.ApplicationTeamMemberOverrideItem.inheritGlobalModel')
))

const updateRuntimeKind = (value: string) => {
  const member = { ...props.member }
  delete member.llmConfig
  emit('update:member', {
    ...member,
    runtimeKind: value,
    llmModelIdentifier: '',
  })
}

const updateModel = (value: string) => {
  const member = { ...props.member }
  delete member.llmConfig
  emit('update:member', {
    ...member,
    llmModelIdentifier: value,
  })
}
</script>
