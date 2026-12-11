<template>
  <!-- autobyteus-774 (REQ-007): the Applications on/off switch is gone (Applications is always there). The card keeps
       "Show application runs" (autobyteus-732, DEC-013), always usable, in the look of Basics's other switch cards
       (Show internal agents). -->
  <section class="rounded-3xl border border-slate-200 bg-white px-6 py-5 shadow-sm" data-testid="application-runs-card">
    <div class="mb-4 min-w-0">
      <h3 class="text-2xl font-semibold leading-tight text-gray-900">
        {{ t('settings.components.settings.ApplicationRunsCard.title') }}
      </h3>
    </div>
    <div
      class="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
      data-testid="show-application-runs-row"
    >
      <span class="min-w-0">
        <span class="block text-sm font-semibold text-gray-900">
          {{ t('settings.components.settings.ApplicationRunsCard.showRuns') }}
        </span>
        <span class="mt-1 block text-sm text-gray-600">
          {{ t('settings.components.settings.ApplicationRunsCard.showRunsExplanation') }}
        </span>
      </span>
      <button
        type="button"
        role="switch"
        class="relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
        :class="shown ? 'bg-blue-600' : 'bg-slate-300'"
        :aria-checked="shown"
        :aria-label="t('settings.components.settings.ApplicationRunsCard.showRuns')"
        :disabled="isSaving"
        data-testid="show-application-runs-toggle"
        @click="toggle"
      >
        <span class="sr-only">{{ t('settings.components.settings.ApplicationRunsCard.showRuns') }}</span>
        <span
          aria-hidden="true"
          class="inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform"
          :class="shown ? 'translate-x-5' : 'translate-x-0.5'"
        />
      </button>
    </div>
    <p v-if="errorMessage" class="mt-2 text-sm text-red-600" data-testid="show-application-runs-error">{{ errorMessage }}</p>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import { useServerSettingsStore } from '~/stores/serverSettings'

/** Server setting: the runs applications start are listed in the run history too (hidden by default; DEC-013). */
const SHOW_APPLICATION_RUNS_SETTING_KEY = 'AUTOBYTEUS_SHOW_APPLICATION_RUNS'

const { t } = useLocalization()
const serverSettingsStore = useServerSettingsStore()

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
    errorMessage.value = error?.message || t('settings.components.settings.ApplicationRunsCard.showRunsSaveFailed')
  } finally {
    isSaving.value = false
  }
}
</script>
