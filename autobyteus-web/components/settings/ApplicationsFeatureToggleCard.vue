<template>
  <!-- application-full-mode-exit-732 (REQ-010, DEC-013): plain wording; the setting-source sentence is gone. A second
       switch shows the runs applications start in the run history (the developer view); off by default, and only
       while applications are on. -->
  <FeatureCapabilityToggleCard
    v-slot="{ enabled }"
    :store="applicationsCapabilityStore"
    :title="t('settings.components.settings.ApplicationsFeatureToggleCard.title')"
    :description="t('settings.components.settings.ApplicationsFeatureToggleCard.description')"
    test-id-prefix="applications"
    :status-labels="statusLabels"
  >
    <div
      class="mt-5 flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
      :class="enabled ? '' : 'opacity-60'"
      data-testid="show-application-runs-row"
    >
      <span class="min-w-0">
        <span class="block text-sm font-semibold text-gray-900">
          {{ t('settings.components.settings.ApplicationsFeatureToggleCard.showRuns') }}
        </span>
        <span class="mt-1 block text-sm text-gray-600">
          {{ t('settings.components.settings.ApplicationsFeatureToggleCard.showRunsExplanation') }}
        </span>
      </span>
      <button
        type="button"
        role="switch"
        class="relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed"
        :class="shown && enabled ? 'bg-emerald-500' : 'bg-slate-300'"
        :aria-checked="shown && enabled"
        :aria-label="t('settings.components.settings.ApplicationsFeatureToggleCard.showRuns')"
        :disabled="isSaving || !enabled"
        data-testid="show-application-runs-toggle"
        @click="toggle"
      >
        <span class="sr-only">{{ t('settings.components.settings.ApplicationsFeatureToggleCard.showRuns') }}</span>
        <span
          aria-hidden="true"
          class="inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform"
          :class="shown && enabled ? 'translate-x-5' : 'translate-x-0.5'"
        />
      </button>
    </div>
    <p v-if="errorMessage" class="mt-2 text-sm text-red-600" data-testid="show-application-runs-error">{{ errorMessage }}</p>
  </FeatureCapabilityToggleCard>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import FeatureCapabilityToggleCard from '~/components/settings/FeatureCapabilityToggleCard.vue'
import { useApplicationsCapabilityStore } from '~/stores/applicationsCapabilityStore'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import { useServerSettingsStore } from '~/stores/serverSettings'

/** Server setting: the runs applications start are listed in the run history too (hidden by default; DEC-013). */
const SHOW_APPLICATION_RUNS_SETTING_KEY = 'AUTOBYTEUS_SHOW_APPLICATION_RUNS'

const { t } = useLocalization()
const applicationsCapabilityStore = useApplicationsCapabilityStore()
const serverSettingsStore = useServerSettingsStore()

const statusLabels = computed(() => ({
  loading: t('settings.components.settings.ApplicationsFeatureToggleCard.status.loading'),
  error: t('settings.components.settings.ApplicationsFeatureToggleCard.status.error'),
  enabled: t('settings.components.settings.ApplicationsFeatureToggleCard.status.enabled'),
  disabled: t('settings.components.settings.ApplicationsFeatureToggleCard.status.disabled'),
  saving: t('settings.components.settings.ApplicationsFeatureToggleCard.saving'),
}))

const shown = ref(false)
const isSaving = ref(false)
const errorMessage = ref('')
const isSettingOn = (value: unknown): boolean => typeof value === 'string' && value.trim().toLowerCase() === 'true'
watch(() => serverSettingsStore.settings, () => {
  if (!isSaving.value) shown.value = isSettingOn(serverSettingsStore.getSettingByKey(SHOW_APPLICATION_RUNS_SETTING_KEY)?.value)
}, { deep: true, immediate: true })

const toggle = async (): Promise<void> => {
  if (isSaving.value) return
  const next = !shown.value
  shown.value = next
  isSaving.value = true
  errorMessage.value = ''
  try {
    await serverSettingsStore.updateServerSetting(SHOW_APPLICATION_RUNS_SETTING_KEY, next ? 'true' : 'false')
    // The run history is read from the server, which applies the setting on the next read.
    await useRunHistoryStore().refreshTreeQuietly().catch(() => undefined)
  } catch (error: any) {
    shown.value = !next
    errorMessage.value = error?.message || t('settings.components.settings.ApplicationsFeatureToggleCard.showRunsSaveFailed')
  } finally {
    isSaving.value = false
  }
}
</script>
