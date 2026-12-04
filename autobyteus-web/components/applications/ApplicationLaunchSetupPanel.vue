<template>
  <section
    data-testid="application-launch-setup-panel"
    :data-presentation="presentation"
    :class="panelClasses"
  >
    <div
      data-testid="application-launch-setup-header"
      :class="headerClasses"
    >
      <div class="min-w-0 space-y-2">
        <div class="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <span data-testid="application-launch-setup-title">{{ $t(header.titleKey) }}</span>
        </div>
        <h2 v-if="header.headingKey" data-testid="application-launch-setup-heading" class="text-xl font-semibold text-slate-900">{{ $t(header.headingKey) }}</h2>
        <p v-if="header.descriptionKey" data-testid="application-launch-setup-description" class="max-w-3xl text-sm leading-6 text-slate-600">{{ $t(header.descriptionKey) }}</p>
      </div>

      <button
        type="button"
        class="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
        :class="secondaryActionButtonClasses"
        :disabled="loading"
        @click="loadSetup"
      >
        {{ loading
          ? $t('applications.components.applications.ApplicationLaunchSetupPanel.refreshing')
          : $t('applications.components.applications.ApplicationLaunchSetupPanel.refresh') }}
      </button>
    </div>

    <div
      v-if="loading"
      class="mt-6 rounded-2xl border border-slate-200 bg-slate-50 py-16 text-center"
    >
      <div class="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600"></div>
      <p class="text-sm text-slate-600">
        {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.loading') }}
      </p>
    </div>

    <div
      v-else-if="loadError"
      class="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      <p class="font-semibold">
        {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.unableToLoad') }}
      </p>
      <p class="mt-1">{{ loadError }}</p>
    </div>

    <div
      v-else-if="configurationViews.length === 0 && !configuration.hasFields"
      class="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600"
    >
      <p class="font-semibold text-slate-900">
        {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.noSlotsTitle') }}
      </p>
      <p class="mt-2">
        {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.noSlotsDescription') }}
      </p>
    </div>

    <div v-else class="mt-6 space-y-5">
      <div
        v-if="launchReadiness && launchReadiness.status !== 'RUNNABLE'"
        data-testid="application-launch-readiness"
        class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
      >
        <p class="font-semibold">{{ launchReadiness.status }}</p>
        <ul class="mt-2 list-disc space-y-1 pl-5">
          <li v-for="issue in launchReadiness.issues" :key="`${issue.slotKey}:${issue.scope}:${issue.code}`">
            {{ issue.message }}
          </li>
        </ul>
      </div>
      <article
        v-for="view in configurationViews"
        :key="view.slot.slotKey"
        :class="slotArticleClasses"
      >
        <div
          data-testid="application-launch-setup-slot-header"
          :class="slotHeaderClasses"
        >
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-lg font-semibold text-slate-900">{{ view.slot.name }}</h3>
              <span
                class="rounded-full px-2.5 py-1 text-xs font-semibold"
                :class="view.slot.required ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'"
              >
                {{ view.slot.required
                  ? $t('applications.components.applications.ApplicationLaunchSetupPanel.requiredSlot')
                  : $t('applications.components.applications.ApplicationLaunchSetupPanel.optionalSlot') }}
              </span>
            </div>
            <p v-if="view.slot.description" class="mt-2 text-sm leading-6 text-slate-600">
              {{ view.slot.description }}
            </p>
          </div>

          <div
            data-testid="application-launch-setup-slot-selection"
            :class="slotSelectionCardClasses"
          >
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.currentSelection') }}
            </p>
            <p :class="currentSelectionTextClasses">
              {{ describeCurrentSelectionForView(view) }}
            </p>
            <p class="mt-2 text-xs text-slate-500">
              {{ formatUpdatedAtForView(view.updatedAt) }}
            </p>
          </div>
        </div>

        <div
          data-testid="application-launch-setup-slot-body"
          :class="slotEditorGridClasses"
        >
          <ApplicationExecutionResourceSlotEditor
            v-if="drafts[view.slot.slotKey]"
            :view="view"
            :draft="drafts[view.slot.slotKey]"
            :available-resources="availableResources"
            :selection-preview-state="selectionPreviewBySlot[view.slot.slotKey] ?? null"
            :disabled="isSaving(view.slot.slotKey)"
            @update:selection="updateSelection(view.slot.slotKey, $event)"
            @update:launch-profile="updateLaunchProfile(view.slot.slotKey, $event)"
            @readiness-change="updateSlotReadiness(view.slot.slotKey, $event)"
          />
        </div>

        <div
          data-testid="application-launch-setup-slot-actions"
          :class="slotActionRowClasses"
        >
          <button
            type="button"
            :data-testid="`application-launch-setup-save-${view.slot.slotKey}`"
            class="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
            :class="primaryActionButtonClasses"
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
            class="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
            :class="secondaryActionButtonClasses"
            :disabled="isSaving(view.slot.slotKey)"
            @click="resetDraft(view.slot.slotKey)"
          >
            {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.cancelChanges') }}
          </button>
          <button
            v-if="view.canResetToPackageDefaults"
            type="button"
            :data-testid="`application-launch-setup-package-reset-${view.slot.slotKey}`"
            class="inline-flex items-center rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
            :class="secondaryActionButtonClasses"
            :disabled="isSaving(view.slot.slotKey)"
            @click="resetPackageDefaults(view)"
          >
            {{ $t('applications.components.applications.ApplicationLaunchSetupPanel.resetToPackageDefaults') }}
          </button>
          <p
            v-if="saveMessages[view.slot.slotKey]"
            class="text-sm text-emerald-700"
          >
            {{ saveMessages[view.slot.slotKey] }}
          </p>
          <p
            v-else-if="saveErrors[view.slot.slotKey]"
            class="text-sm text-red-700"
          >
            {{ saveErrors[view.slot.slotKey] }}
          </p>
        </div>
      </article>
      <ApplicationConfigurationSection :configuration="configuration" :presentation="presentation" />
    </div>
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
import { useLocalization } from '~/composables/useLocalization'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { useApplicationConfiguration } from '~/composables/useApplicationConfiguration'
import { buildApplicationSetupHeader, type ApplicationSetupKind } from '~/utils/application/applicationSetupHeader'
import { useApplicationLaunchSelectionPreviews } from '~/composables/useApplicationLaunchSelectionPreviews'
import { useApplicationLaunchSetupPresentation } from '~/composables/useApplicationLaunchSetupPresentation'
import { fetchApplicationJson } from '~/utils/application/applicationRestClient'
import {
  MANIFEST_DEFAULT_SELECTION,
  buildDraftFromView,
  buildLaunchProfile,
  describeCurrentSelection,
  formatUpdatedAt,
  resolveSelectedResourceRef,
  type ApplicationSlotDraft,
  type ApplicationSlotEditorReadiness,
} from '~/utils/application/applicationLaunchProfile'
import { buildLaunchSetupGateState, type ApplicationLaunchSetupGateState } from '~/utils/application/applicationSetupGate'

const props = withDefaults(defineProps<{
  applicationId: string
  presentation?: 'page' | 'panel'
}>(), {
  presentation: 'page',
})
const emit = defineEmits<{
  (e: 'setup-state-change', value: ApplicationLaunchSetupGateState): void
  (e: 'setup-kind-change', value: ApplicationSetupKind): void
}>()

const { t: $t } = useLocalization()
const windowNodeContextStore = useWindowNodeContextStore()

const {
  panelClasses, headerClasses,
  slotArticleClasses, slotHeaderClasses,
  slotSelectionCardClasses, currentSelectionTextClasses,
  slotEditorGridClasses, slotActionRowClasses,
  primaryActionButtonClasses, secondaryActionButtonClasses,
} = useApplicationLaunchSetupPresentation(computed(() => props.presentation))

const loading = ref(false)
const loadError = ref<string | null>(null)
const configurationViews = ref<ApplicationLaunchSlotView[]>([])
const launchReadiness = ref<ApplicationLaunchReadiness | null>(null)
const availableResources = ref<ApplicationExecutionResourceSummary[]>([])
const drafts = ref<Record<string, ApplicationSlotDraft>>({})
const slotReadinessByKey = ref<Record<string, ApplicationSlotEditorReadiness>>({})
const savingSlotKeys = ref<string[]>([])
const saveMessages = ref<Record<string, string | null>>({})
const saveErrors = ref<Record<string, string | null>>({})

const restBaseUrl = computed(() => windowNodeContextStore.getBoundEndpoints().rest.replace(/\/+$/, ''))

const fetchJson = <T>(path: string, init?: RequestInit): Promise<T> => fetchApplicationJson<T>(restBaseUrl.value, path, init)
const configuration = useApplicationConfiguration({ applicationId: computed(() => props.applicationId.trim()), restBaseUrl })
const header = computed(() => buildApplicationSetupHeader({ loaded: !loading.value && !loadError.value && !configuration.loading && !configuration.loadError, slotCount: configurationViews.value.length, hasSettings: configuration.hasFields }))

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

const describeCurrentSelectionForView = (view: ApplicationLaunchSlotView): string => (
  describeCurrentSelection(view, availableResources.value, $t)
)

const formatUpdatedAtForView = (updatedAt: string | null): string => (
  formatUpdatedAt(updatedAt, $t)
)

watch(() => props.applicationId, () => { void loadSetup() }, { immediate: true })
// The setup kind is decided here only; the shell takes its card pill and entry gate texts from it (DEC-009).
watch(() => header.value.kind, (kind) => emit('setup-kind-change', kind), { immediate: true })

watch(
  gateState,
  (value) => {
    emit('setup-state-change', value)
  },
  { immediate: true, deep: true },
)
</script>
