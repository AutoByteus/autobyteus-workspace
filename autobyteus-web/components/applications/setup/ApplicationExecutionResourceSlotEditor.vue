<template>
  <!-- autobyteus-774 (REQ-011, REQ-014, REQ-016): every agent or team an application lists is its own and is always used.
       It appears once, by its own name with its initials, as the entry's heading; no job-name heading, tag, chooser or
       switch. Then its run settings. autobyteus-55: what cannot run is said once, by the page's notice. -->
  <div class="space-y-4">
    <h3 class="flex min-w-0 items-center gap-2.5" data-testid="application-slot-resource">
      <span
        class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[0.6875rem] font-semibold text-slate-600"
        aria-hidden="true"
      >{{ initials }}</span>
      <span class="sr-only">{{ kindLabel }}:</span>
      <span class="min-w-0 truncate text-base font-semibold text-slate-900">{{ view.resourceName }}</span>
    </h3>

    <ApplicationAgentLaunchProfileEditor
      v-if="draft.kind === 'AGENT' && baseline"
      :slot-key="view.slot.slotKey"
      :name="view.resourceName"
      :draft="draft"
      :baseline="applicationAgentBaseline(view)"
      :saved-draft="savedDraft.kind === 'AGENT' ? savedDraft : null"
      :default-folder="defaultFolder"
      :disabled="disabled"
      @update:draft="emit('update:draft', $event)"
      @readiness-change="emit('readiness-change', $event)"
    />

    <ApplicationTeamLaunchProfileEditor
      v-else-if="draft.kind === 'AGENT_TEAM' && baseline?.resourceKind === 'AGENT_TEAM'"
      :slot-key="view.slot.slotKey"
      :name="view.resourceName"
      :draft="draft"
      :team-baseline="applicationTeamBaseline(view)"
      :leaves="baseline.leaves"
      :saved-draft="savedDraft.kind === 'AGENT_TEAM' ? savedDraft : null"
      :default-folder="defaultFolder"
      :disabled="disabled"
      @update:draft="emit('update:draft', $event)"
      @readiness-change="emit('readiness-change', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import type { ApplicationLaunchSlotView } from '@autobyteus/application-sdk-contracts'
import ApplicationAgentLaunchProfileEditor from '~/components/applications/setup/ApplicationAgentLaunchProfileEditor.vue'
import ApplicationTeamLaunchProfileEditor from '~/components/applications/setup/ApplicationTeamLaunchProfileEditor.vue'
import { useLocalization } from '~/composables/useLocalization'
import {
  buildDraftFromView,
  type ApplicationSlotDraft,
  type ApplicationSlotEditorReadiness,
} from '~/utils/application/applicationLaunchProfile'
import { applicationAgentBaseline, applicationTeamBaseline } from '~/utils/application/applicationSlotScope'

const props = withDefaults(defineProps<{
  view: ApplicationLaunchSlotView
  draft: ApplicationSlotDraft
  /** The application's own folder, shown as "Default folder" whether or not a custom folder is saved. */
  defaultFolder: string | null
  disabled?: boolean
}>(), {
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:draft', value: ApplicationSlotDraft): void
  (e: 'readiness-change', value: ApplicationSlotEditorReadiness): void
}>()

const { t: $t } = useLocalization()
const baseline = computed(() => props.view.packageBaseline)
const savedDraft = computed(() => buildDraftFromView(props.view))
const kindLabel = computed(() => $t(props.view.slot.defaultExecutionResourceRef.kind === 'AGENT_TEAM'
  ? 'applications.components.applications.ApplicationLaunchSetupPanel.teamLabel'
  : 'applications.components.applications.ApplicationLaunchSetupPanel.agentLabel'))
const initials = computed(() => props.view.resourceName
  .split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]?.toUpperCase()).join(''))

// The node cannot read the agent or team (the page's notice says so): there is nothing to set up.
watch(baseline, (value) => {
  if (!value) emit('readiness-change', { isReady: false, blockingReason: null })
}, { immediate: true })
</script>
