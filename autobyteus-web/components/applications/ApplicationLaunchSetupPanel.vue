<template>
  <!-- autobyteus-732 (DEC-012, REQ-009): only what is meaningful to users. Removed: the "App setup" pill,
       the heading and its sentence, Refresh setup, the readiness status code, "Required/Optional", the Current selection
       card. Save and Cancel appear only with unsaved changes; Reset to defaults only when the saved choice differs. -->
  <section
    data-testid="application-launch-setup-panel"
    :data-presentation="presentation"
    :class="isPanel ? 'space-y-6' : 'space-y-5'"
  >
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
      >
        <h2 :class="sectionHeadingClasses">
          {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.heading') }}
        </h2>

        <!-- autobyteus-55: when the application cannot run, one plain account of why and how to fix it, in place of the server's sentences. -->
        <ApplicationLaunchReadinessNotice v-if="notice" :notice="notice" :checking="checking" :check-failed="checkFailed" @check-again="checkAgain" />

        <article
          v-for="view in configurationViews"
          :key="view.slot.slotKey"
          data-testid="application-launch-setup-slot"
          class="border-t border-slate-100 pt-5 first-of-type:border-t-0 first-of-type:pt-0"
          :class="configurationViews.length > 1 ? '' : 'border-t-0 pt-0'"
        >
          <!-- autobyteus-732: the slot's manifest description is developer wording ("Team resource used
               when…"), so it is not shown; the agent line below already says what the app uses. The slot name stays as a
               heading only when the app has more than one slot. -->
          <h3 v-if="configurationViews.length > 1" class="mb-4 text-sm font-semibold text-slate-900">{{ view.slot.name }}</h3>

          <ApplicationExecutionResourceSlotEditor
            v-if="drafts[view.slot.slotKey]"
            :view="view"
            :draft="drafts[view.slot.slotKey]"
            :available-resources="availableResources"
            :default-folder="defaultWorkspaceRootPath"
            :selection-preview-state="selectionPreviewBySlot[view.slot.slotKey] ?? null"
            :disabled="isSaving(view.slot.slotKey)"
            @update:selection="updateSelection(view.slot.slotKey, $event)"
            @update:launch-profile="updateLaunchProfile(view.slot.slotKey, $event)"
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
            <!-- Solution Designer review, change 1: while the application runs, Save says when changes take effect. -->
            <p
              v-if="runningNote && (isSlotDirty(view) || isSaving(view.slot.slotKey))"
              data-testid="application-running-changes-note"
              class="basis-full text-sm text-slate-500"
            >
              {{ runningNote }}
            </p>
            <p v-if="saveMessages[view.slot.slotKey]" class="text-sm text-emerald-700">
              {{ saveMessages[view.slot.slotKey] }}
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
import { computed, ref, watch } from 'vue'
import type {
  ApplicationLaunchConfigurationView,
  ApplicationLaunchReadiness,
  ApplicationLaunchSlotView,
  ApplicationLaunchSelectionPreview,
  ApplicationExecutionResourceRef,
  ApplicationExecutionResourceSummary,
} from '@autobyteus/application-sdk-contracts'
import ApplicationConfigurationSection from '~/components/applications/setup/ApplicationConfigurationSection.vue'
import ApplicationExecutionResourceSlotEditor from '~/components/applications/setup/ApplicationExecutionResourceSlotEditor.vue'
import ApplicationLaunchReadinessNotice from '~/components/applications/setup/ApplicationLaunchReadinessNotice.vue'
import ApplicationLinksSection from '~/components/applications/setup/ApplicationLinksSection.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { useApplicationStore } from '~/stores/applicationStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useApplicationConfiguration } from '~/composables/useApplicationConfiguration'
import { useApplicationLaunchSelectionPreviews } from '~/composables/useApplicationLaunchSelectionPreviews'
import { useApplicationLaunchSetupPresentation } from '~/composables/useApplicationLaunchSetupPresentation'
import { fetchApplicationJson } from '~/utils/application/applicationRestClient'
import {
  MANIFEST_DEFAULT_SELECTION,
  adoptCheckedLaunchView,
  buildDraftFromView,
  buildLaunchProfile,
  hasUnsavedDraftChanges,
  resolveSelectedResourceRef,
  type ApplicationSlotDraft,
  type ApplicationSlotEditorReadiness,
} from '~/utils/application/applicationLaunchProfile'
import { buildLaunchReadinessNotice } from '~/utils/application/applicationLaunchReadinessNotice'
import { buildLaunchSetupGateState, type ApplicationLaunchSetupGateState } from '~/utils/application/applicationSetupGate'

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
const windowNodeContextStore = useWindowNodeContextStore()
const runningApplications = useRunningApplicationsStore()
const applicationCatalog = useApplicationStore()
/**
 * Solution Designer review, change 1: an application reads its agent setup and settings each time it starts new work,
 * so changes saved while it runs apply to its new work; agents already working keep theirs. Shown by Save, only then.
 */
const applicationName = computed(() => applicationCatalog.getCatalogEntryById(props.applicationId)?.name ?? '')
const runningNote = computed(() => (
  runningApplications.isRunning(props.applicationId) ? $t('applications.fullMode.changesApplyNote', { name: applicationName.value }) : ''
))

// autobyteus-732: one look for the page (cards) and the Configure panel (plain sections).
const isPanel = computed(() => props.presentation === 'panel')
const sectionClasses = computed(() => isPanel.value
  ? 'space-y-5'
  : 'space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm')
const sectionHeadingClasses = 'text-base font-semibold text-slate-900'
const isSlotDirty = (view: ApplicationLaunchSlotView): boolean => hasUnsavedDraftChanges(view, drafts.value[view.slot.slotKey])

const loading = ref(false)
const loadError = ref<string | null>(null)
const configurationViews = ref<ApplicationLaunchSlotView[]>([])
const launchReadiness = ref<ApplicationLaunchReadiness | null>(null)
/** Record L (autobyteus-732, SR-009): the app's own folder, the "Default folder" of its agents and teams. */
const defaultWorkspaceRootPath = ref<string | null>(null)
const availableResources = ref<ApplicationExecutionResourceSummary[]>([])
const drafts = ref<Record<string, ApplicationSlotDraft>>({})
const slotReadinessByKey = ref<Record<string, ApplicationSlotEditorReadiness>>({})
const savingSlotKeys = ref<string[]>([])
const saveMessages = ref<Record<string, string | null>>({})
const saveErrors = ref<Record<string, string | null>>({})

const restBaseUrl = computed(() => windowNodeContextStore.getBoundEndpoints().rest.replace(/\/+$/, ''))

const fetchJson = <T>(path: string, init?: RequestInit): Promise<T> => fetchApplicationJson<T>(restBaseUrl.value, path, init)
const configuration = useApplicationConfiguration({ applicationId: computed(() => props.applicationId.trim()), restBaseUrl })

const {
  stateBySlot: selectionPreviewBySlot,
  clearAll: clearSelectionPreviews,
  clearSlot: clearSelectionPreview,
  requestForSelection,
} = useApplicationLaunchSelectionPreviews({
  applicationId: computed(() => props.applicationId),
  fetchPreview: (applicationId, slotKey, executionResourceRef) =>
    fetchJson<ApplicationLaunchSelectionPreview>(
      `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations/${encodeURIComponent(slotKey)}/selection-preview`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ executionResourceRef } satisfies {
          executionResourceRef: ApplicationExecutionResourceRef
        }),
      },
    ),
})

const resetTransientMessages = (): void => {
  saveMessages.value = {}; saveErrors.value = {}
}

/** autobyteus-55: the plain account of why the application cannot run (null when it can); its reason goes under Enter. */
const notice = computed(() => buildLaunchReadinessNotice({ readiness: launchReadiness.value, views: configurationViews.value, appName: applicationName.value, t: $t }))

const gateState = computed<ApplicationLaunchSetupGateState>(() => buildLaunchSetupGateState({
  loading: loading.value,
  loadError: loadError.value,
  configurationViews: configurationViews.value,
  launchReadiness: launchReadiness.value,
  drafts: drafts.value,
  slotReadinessByKey: slotReadinessByKey.value,
  savingSlotKeys: savingSlotKeys.value,
  saveErrors: saveErrors.value,
  configuration: configuration.gateInput,
  notRunnableReason: notice.value?.entryReason ?? null,
  t: $t,
}))

const loadSetup = async (): Promise<void> => {
  const normalizedApplicationId = props.applicationId.trim()
  if (!normalizedApplicationId) {
    loadError.value = $t('applications.components.applications.ApplicationLaunchSetupPanel.applicationIdMissing')
    configurationViews.value = []
    launchReadiness.value = null
    availableResources.value = []
    drafts.value = {}
    slotReadinessByKey.value = {}
    return
  }

  loading.value = true
  loadError.value = null
  void configuration.load()
  clearSelectionPreviews()
  resetTransientMessages()

  try {
    const [launchView, resources] = await Promise.all([
      fetchJson<ApplicationLaunchConfigurationView>(
        `/applications/${encodeURIComponent(normalizedApplicationId)}/execution-resource-configurations`,
      ),
      fetchJson<ApplicationExecutionResourceSummary[]>(
        `/applications/${encodeURIComponent(normalizedApplicationId)}/available-execution-resources`,
      ),
    ])

    configurationViews.value = launchView.slots
    launchReadiness.value = launchView.readiness
    defaultWorkspaceRootPath.value = launchView.defaultWorkspaceRootPath
    availableResources.value = resources
    drafts.value = Object.fromEntries(
      launchView.slots.map((view) => [view.slot.slotKey, buildDraftFromView(view)]),
    )
    slotReadinessByKey.value = Object.fromEntries(
      launchView.slots.map((view) => [view.slot.slotKey, {
        isReady: false,
        blockingReason: null,
        hasEffectiveResource: false,
      }]),
    )
  } catch (error) {
    launchReadiness.value = null
    loadError.value = error instanceof Error ? error.message : String(error)
  } finally {
    loading.value = false
  }
}

/** autobyteus-55 "Check again": re-reads only the agents' setup, keeping unsaved changes and the settings; a failed read adopts nothing. */
const checking = ref(false); const checkFailed = ref(false)
watch(launchReadiness, () => { checkFailed.value = false }) // a newer reading (load, save, reset) supersedes a failed check
const checkAgain = async (): Promise<void> => {
  if (checking.value) return
  checking.value = true
  checkFailed.value = false
  const readingBefore = launchReadiness.value
  try {
    const next = await fetchJson<ApplicationLaunchConfigurationView>(
      `/applications/${encodeURIComponent(props.applicationId.trim())}/execution-resource-configurations`,
    )
    if (launchReadiness.value !== readingBefore) return // a save or reset answered meanwhile: its reading is the newer one
    const adopted = adoptCheckedLaunchView({ views: configurationViews.value, drafts: drafts.value, next: next.slots })
    configurationViews.value = adopted.views
    drafts.value = adopted.drafts
    adopted.refreshedSlotKeys.forEach((slotKey) => clearSelectionPreview(slotKey))
    launchReadiness.value = next.readiness
    defaultWorkspaceRootPath.value = next.defaultWorkspaceRootPath
  } catch {
    checkFailed.value = true
  } finally {
    checking.value = false
  }
}

const updateDraft = (slotKey: string, updater: (draft: ApplicationSlotDraft) => ApplicationSlotDraft): void => {
  const currentDraft = drafts.value[slotKey]
  if (!currentDraft) {
    return
  }
  drafts.value = {
    ...drafts.value,
    [slotKey]: updater(currentDraft),
  }
  saveMessages.value = {
    ...saveMessages.value,
    [slotKey]: null,
  }
  saveErrors.value = {
    ...saveErrors.value,
    [slotKey]: null,
  }
}

const updateSelection = (slotKey: string, selection: string): void => {
  const currentDraft = drafts.value[slotKey]
  const view = configurationViews.value.find((candidate) => candidate.slot.slotKey === slotKey)
  if (!currentDraft || !view) return
  const nextDraft = {
    ...currentDraft,
    selection,
  }
  updateDraft(slotKey, () => ({
    ...nextDraft,
  }))
  void requestForSelection(view, nextDraft, availableResources.value)
}

const updateLaunchProfile = (
  slotKey: string,
  launchProfile: ApplicationSlotDraft['launchProfile'],
): void => {
  updateDraft(slotKey, (draft) => ({
    ...draft,
    launchProfile,
  }))
}

const updateSlotReadiness = (slotKey: string, readiness: ApplicationSlotEditorReadiness): void => {
  slotReadinessByKey.value = {
    ...slotReadinessByKey.value,
    [slotKey]: readiness,
  }
}

const saveConfiguration = async (view: ApplicationLaunchSlotView): Promise<void> => {
  const draft = drafts.value[view.slot.slotKey]
  if (!draft) {
    return
  }

  savingSlotKeys.value = [...savingSlotKeys.value, view.slot.slotKey]
  saveMessages.value = {
    ...saveMessages.value,
    [view.slot.slotKey]: null,
  }
  saveErrors.value = {
    ...saveErrors.value,
    [view.slot.slotKey]: null,
  }

  try {
    const nextLaunchView = await fetchJson<ApplicationLaunchConfigurationView>(
      `/applications/${encodeURIComponent(props.applicationId)}/execution-resource-configurations/${encodeURIComponent(view.slot.slotKey)}`,
      {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({
          executionResourceRef: draft.selection === ''
            ? null
            : draft.selection === MANIFEST_DEFAULT_SELECTION
              ? null
              : resolveSelectedResourceRef(draft.selection, availableResources.value),
          launchOverride: buildLaunchProfile(draft.launchProfile),
        }),
      },
    )

    configurationViews.value = nextLaunchView.slots
    launchReadiness.value = nextLaunchView.readiness
    clearSelectionPreviews()
    drafts.value = Object.fromEntries(
      nextLaunchView.slots.map((slotView) => [slotView.slot.slotKey, buildDraftFromView(slotView)]),
    )
    saveMessages.value = {
      ...saveMessages.value,
      [view.slot.slotKey]: $t('applications.components.applications.ApplicationLaunchSetupPanel.saved'),
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await loadSetup()
    saveErrors.value = {
      ...saveErrors.value,
      [view.slot.slotKey]: message,
    }
  } finally {
    savingSlotKeys.value = savingSlotKeys.value.filter((slotKey) => slotKey !== view.slot.slotKey)
  }
}

const resetPackageDefaults = async (view: ApplicationLaunchSlotView): Promise<void> => {
  savingSlotKeys.value = [...savingSlotKeys.value, view.slot.slotKey]
  try {
    const nextLaunchView = await fetchJson<ApplicationLaunchConfigurationView>(
      `/applications/${encodeURIComponent(props.applicationId)}/execution-resource-configurations/${encodeURIComponent(view.slot.slotKey)}`,
      { method: 'DELETE', headers: { accept: 'application/json' } },
    )
    configurationViews.value = nextLaunchView.slots
    launchReadiness.value = nextLaunchView.readiness
    clearSelectionPreviews()
    drafts.value = Object.fromEntries(
      nextLaunchView.slots.map((slotView) => [slotView.slot.slotKey, buildDraftFromView(slotView)]),
    )
    saveMessages.value = {
      ...saveMessages.value,
      [view.slot.slotKey]: $t('applications.components.applications.ApplicationLaunchSetupPanel.packageDefaultsRestored'),
    }
  } catch (error) {
    saveErrors.value = {
      ...saveErrors.value,
      [view.slot.slotKey]: error instanceof Error ? error.message : String(error),
    }
  } finally {
    savingSlotKeys.value = savingSlotKeys.value.filter((slotKey) => slotKey !== view.slot.slotKey)
  }
}

const resetDraft = (slotKey: string): void => {
  const view = configurationViews.value.find((candidate) => candidate.slot.slotKey === slotKey)
  if (!view) {
    return
  }
  drafts.value = {
    ...drafts.value,
    [slotKey]: buildDraftFromView(view),
  }
  clearSelectionPreview(slotKey)
  saveMessages.value = {
    ...saveMessages.value,
    [slotKey]: null,
  }
  saveErrors.value = {
    ...saveErrors.value,
    [slotKey]: null,
  }
}

const isSaving = (slotKey: string): boolean => savingSlotKeys.value.includes(slotKey)

watch(() => props.applicationId, () => { void loadSetup() }, { immediate: true })

watch(
  gateState,
  (value) => {
    emit('setup-state-change', value)
  },
  { immediate: true, deep: true },
)
</script>
