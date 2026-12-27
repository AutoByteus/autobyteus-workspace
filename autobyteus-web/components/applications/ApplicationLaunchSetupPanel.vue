<template>
  <!-- autobyteus-732 (DEC-012, REQ-009): only what is meaningful to users. Removed: the "App setup" pill,
       the heading and its sentence, Refresh setup, the readiness status code, "Required/Optional", the Current selection
       card. Save and Cancel appear only with unsaved changes; Reset to defaults only when the saved choice differs. -->
  <section
    data-testid="application-launch-setup-panel"
    :data-presentation="presentation"
    :class="isPanel ? 'space-y-6' : 'space-y-5'"
  >
    <!-- autobyteus-72: first, and apart from the setup's own loading: what the application needs of the node's extensions. -->
    <ApplicationRequiredExtensionsNotice
      :application-id="applicationId"
      :app-name="applicationName"
      :node-name="otherNodeName"
      links-to-settings
    />

    <div v-if="loading" class="flex items-center gap-3 px-1 py-6 text-sm text-slate-500">
      <span class="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" aria-hidden="true"></span>
      {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.loading') }}
    </div>

    <div
      v-else-if="loadError"
      class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      <p class="font-semibold">
        {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.unableToLoad') }}
      </p>
      <p class="mt-1">{{ loadError }}</p>
      <button type="button" class="mt-3 font-medium text-red-800 underline-offset-2 hover:underline" @click="loadSetup">
        {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.refresh') }}
      </button>
    </div>

    <p
      v-else-if="configurationViews.length === 0 && !configuration.hasFields"
      class="text-sm text-slate-500"
      :class="isPanel ? '' : 'hidden'"
    >
      {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.noSlotsTitle') }}
    </p>

    <template v-else>
      <section
        v-if="configurationViews.length"
        data-testid="application-agents-section"
        :class="sectionClasses"
        :aria-label="$t('applications.components.applications.ApplicationLaunchSetupPanel.heading')"
      >
        <!-- autobyteus-774 (UI spec): no "Agents" title; each agent or team is named once, as its entry's heading. -->

        <!-- autobyteus-55: when the application cannot run, one plain account of why and how to fix it, in place of the server's sentences. -->
        <ApplicationLaunchReadinessNotice v-if="notice" :notice="notice" :checking="checking" :check-failed="checkFailed" @check-again="checkAgain" />

        <!-- autobyteus-86, autobyteus-98: always here, once: which conversations saved settings reach. -->
        <p data-testid="application-new-conversations-note" class="text-sm text-slate-500">
          {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.newConversationsNote') }}
        </p>

        <article
          v-for="view in configurationViews"
          :key="view.slot.slotKey"
          data-testid="application-launch-setup-slot"
          class="border-t border-slate-100 pt-5 first-of-type:border-t-0 first-of-type:pt-0"
          :class="configurationViews.length > 1 ? '' : 'border-t-0 pt-0'"
        >
          <ApplicationExecutionResourceSlotEditor
            v-if="drafts[view.slot.slotKey]"
            :view="view"
            :draft="drafts[view.slot.slotKey]"
            :default-folder="defaultWorkspaceRootPath"
            :disabled="isSaving(view.slot.slotKey)"
            @update:draft="updateDraft(view.slot.slotKey, $event)"
            @readiness-change="updateSlotReadiness(view.slot.slotKey, $event)"
          />

          <div
            v-if="isSlotDirty(view) || saveMessages[view.slot.slotKey] || saveErrors[view.slot.slotKey] || view.canResetToPackageDefaults"
            data-testid="application-launch-setup-slot-actions"
            class="mt-4 flex flex-wrap items-center gap-3" :class="(isSlotDirty(view) || isSaving(view.slot.slotKey)) && ['sticky z-10 -mx-1 border-t border-slate-200 bg-white px-1 py-3', isPanel ? '-bottom-5' : 'bottom-0']"
          >
            <template v-if="isSlotDirty(view) || isSaving(view.slot.slotKey)">
              <button
                type="button"
                :data-testid="`application-launch-setup-save-${view.slot.slotKey}`"
                class="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
                :disabled="isSaving(view.slot.slotKey) || !slotReadinessByKey[view.slot.slotKey]?.isReady"
                @click="saveConfiguration(view)"
              >
                {{ isSaving(view.slot.slotKey)
                  ? $t('applications.components.applications.ApplicationLaunchSetupPanel.saving')
                  : $t('applications.components.applications.ApplicationLaunchSetupPanel.save') }}
              </button>
              <button
                type="button"
                :data-testid="`application-launch-setup-reset-${view.slot.slotKey}`"
                class="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400"
                :disabled="isSaving(view.slot.slotKey)"
                @click="resetDraft(view.slot.slotKey)"
              >
                {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.cancelChanges') }}
              </button>
            </template>
            <!-- autobyteus-98: what happened to the conversations already there; a failed switch is not a success. -->
            <p
              v-if="saveMessages[view.slot.slotKey]"
              class="text-sm"
              :class="saveMessages[view.slot.slotKey]!.failed ? 'text-amber-700' : 'text-emerald-700'"
              role="status"
              :data-testid="`application-launch-setup-message-${view.slot.slotKey}`"
            >
              {{ saveMessages[view.slot.slotKey]!.text }}
            </p>
            <p v-else-if="saveErrors[view.slot.slotKey]" class="text-sm text-red-700">
              {{ saveErrors[view.slot.slotKey] }}
            </p>
            <button
              v-if="view.canResetToPackageDefaults && !isSlotDirty(view)"
              type="button"
              :data-testid="`application-launch-setup-package-reset-${view.slot.slotKey}`"
              class="text-sm font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline disabled:opacity-50"
              :disabled="isSaving(view.slot.slotKey)"
              @click="resetPackageDefaults(view)"
            >
              {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.resetToPackageDefaults') }}
            </button>
          </div>
        </article>
      </section>

      <ApplicationConfigurationSection :configuration="configuration" :presentation="presentation" :running-note="runningNote" />
    </template>
    <ApplicationLinksSection v-if="!loading && !loadError" :application-id="applicationId" :presentation="presentation" />
  </section>
</template>

<script setup lang="ts">
import { computed, toRefs, watch } from 'vue'
import ApplicationConfigurationSection from '~/components/applications/setup/ApplicationConfigurationSection.vue'
import ApplicationExecutionResourceSlotEditor from '~/components/applications/setup/ApplicationExecutionResourceSlotEditor.vue'
import ApplicationLaunchReadinessNotice from '~/components/applications/setup/ApplicationLaunchReadinessNotice.vue'
import ApplicationLinksSection from '~/components/applications/setup/ApplicationLinksSection.vue'
import ApplicationRequiredExtensionsNotice from '~/components/applications/setup/ApplicationRequiredExtensionsNotice.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationStore } from '~/stores/applicationStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { useApplicationLaunchSetup } from '~/composables/useApplicationLaunchSetup'
import type { ApplicationLaunchSetupGateState } from '~/utils/application/applicationSetupGate'

const props = withDefaults(defineProps<{
  applicationId: string
  presentation?: 'page' | 'panel'
}>(), {
  presentation: 'page',
})
const emit = defineEmits<{
  (e: 'setup-state-change', value: ApplicationLaunchSetupGateState): void
}>()

const { t: $t } = useLocalization()
const runningApplications = useRunningApplicationsStore()
const applicationCatalog = useApplicationStore()
/**
 * Solution Designer review, change 1: an application reads its settings each time it starts new work, so settings saved
 * while it runs apply to its new work. Shown by the Settings' Save, only then. Agents and teams have their own sentence
 * above them (autobyteus-86, autobyteus-98): their runtime and model reach conversations that go on too.
 */
const applicationName = computed(() => applicationCatalog.getCatalogEntryById(props.applicationId)?.name ?? '')
const nodes = useNodeStore()
const windowNode = useWindowNodeContextStore()
/** Another node's window names that node (`null` would mean this computer, so an unknown name is still a name). */
const otherNodeName = computed(() => (windowNode.isEmbeddedWindow
  ? null
  : nodes.getEntryById(windowNode.entryId)?.name ?? $t('applicationsPage.thisNode')))
const runningNote = computed(() => (
  runningApplications.isRunning(props.applicationId) ? $t('applications.fullMode.changesApplyNote', { name: applicationName.value }) : ''
))

// autobyteus-732: one look for the page (cards) and the Configure panel (plain sections).
const isPanel = computed(() => props.presentation === 'panel')
const sectionClasses = computed(() => isPanel.value
  ? 'space-y-5'
  : 'space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm')

// The setup sequence is the shared one (autobyteus-781): this panel saves one agent or team at a time.
const setup = useApplicationLaunchSetup({ applicationId: computed(() => props.applicationId), appName: applicationName })
const {
  configuration, loading, loadError, configurationViews, defaultWorkspaceRootPath, drafts, slotReadinessByKey,
  saveMessages, saveErrors, notice, gateState, checking, checkFailed,
} = toRefs(setup)
const loadSetup = (): Promise<void> => setup.load()
const checkAgain = (): Promise<void> => setup.checkAgain()
const updateDraft = setup.updateDraft
const updateSlotReadiness = setup.updateSlotReadiness
const resetDraft = setup.resetDraft
const isSaving = setup.isSaving
const isSlotDirty = setup.isSlotDirty
const saveConfiguration = setup.saveSlot
const resetPackageDefaults = setup.resetPackageDefaults

watch(
  gateState,
  (value) => {
    emit('setup-state-change', value)
  },
  { immediate: true, deep: true },
)
</script>
