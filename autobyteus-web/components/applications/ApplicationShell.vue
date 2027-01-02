<template>
  <!-- autobyteus-732 (DEC-012, REQ-009): an application's page before entering, only what is meaningful
       to users: the app, its state with Enter (and Stop when running), the plain reason when it cannot be entered yet, its
       agents and its settings. Full mode itself is drawn by the layout (ApplicationFullModeHost); this page renders
       nothing while its application is in front (`?view=app`). Removed: the "App setup" pill, the developer notice,
       technical details, the separate entry box at the bottom. -->
  <div v-if="!inFullMode" class="h-full flex-1 overflow-auto bg-slate-50" data-testid="application-setup-phase">
    <div class="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <button
        type="button"
        class="mb-4 inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-slate-500 transition-colors hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        @click="goBack"
      >
        <Icon icon="heroicons:arrow-left" class="h-4 w-4" aria-hidden="true" />
        {{ $t('applications.components.applications.ApplicationShell.backToApplications') }}
      </button>

      <div v-if="refused" role="alert" class="break-words rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p class="font-semibold">{{ refused.name }}</p>
        <p class="mt-1">{{ refusalReason(refused.refusal) }}</p>
        <!-- The node supplies the diagnostic only to an owner window. -->
        <p v-if="refused.detail" lang="en" class="mt-2 font-mono text-xs leading-5">{{ refused.detail }}</p>
      </div>

      <div v-else-if="loading && !application" class="rounded-xl border border-slate-200 bg-white py-20 text-center shadow-sm">
        <div class="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-b-2 border-blue-600"></div>
        <p class="text-slate-600">{{ $t('applications.components.applications.ApplicationShell.loadingApplication') }}</p>
      </div>

      <div v-else-if="loadError" class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p class="font-semibold">{{ $t('applications.components.applications.ApplicationShell.unableToLoadApplication') }}</p>
        <p class="mt-1">{{ loadError }}</p>
      </div>

      <div v-else-if="!application" class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p class="font-semibold">{{ $t('applications.components.applications.ApplicationShell.applicationNotFound') }}</p>
      </div>

      <template v-else>
        <section
          data-testid="application-page-header"
          class="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:flex-wrap sm:items-start"
        >
          <div class="flex min-w-0 flex-1 items-start gap-4">
            <ApplicationIconTile :application="application" size="page" />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <h1 class="truncate text-2xl font-semibold tracking-tight text-slate-900">{{ application.name }}</h1>
                <ApplicationRunningChip :application-id="application.id" />
              </div>
              <p class="mt-1 text-sm leading-6 text-slate-600">
                {{ application.description || $t('applications.shared.noDescriptionProvided') }}
              </p>
            </div>
          </div>

          <div class="flex shrink-0 flex-col gap-2 sm:items-end">
            <div class="flex items-center gap-2">
              <button
                v-if="isRunning"
                type="button"
                data-testid="application-page-stop"
                class="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                :disabled="isStopping"
                @click="host.requestStop(application.id)"
              >
                {{ isStopping
                  ? $t('applications.fullMode.stopping')
                  : $t('applications.fullMode.stop') }}
              </button>
              <button
                type="button"
                data-testid="application-page-enter"
                class="inline-flex items-center rounded-md bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
                :disabled="!canEnter"
                @click="enter"
              >
                {{ $t('applications.components.applications.ApplicationShell.enterApplication') }}
              </button>
            </div>
          </div>
          <p v-if="entryReason" data-testid="application-page-entry-reason" class="text-sm text-amber-700 sm:basis-full sm:text-right">{{ entryReason }}</p>
        </section>

        <!-- DEC-013: the agents this application started (they are not in the run list). Only when there are any. -->
        <section
          v-if="activity.rows.value.length"
          data-testid="application-page-activity"
          class="mt-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 class="mb-3 text-base font-semibold text-slate-900">{{ $t('applications.agentActivity.title') }}</h2>
          <ApplicationAgentActivityList :application-name="application.name" :rows="activity.rows.value" :loaded="activity.loaded.value" />
        </section>

        <ApplicationLaunchSetupPanel
          class="mt-5"
          :application-id="application.id"
          presentation="page"
          @setup-state-change="launchSetupGateState = $event"
        />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import ApplicationAgentActivityList from '~/components/applications/ApplicationAgentActivityList.vue'
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue'
import ApplicationLaunchSetupPanel from '~/components/applications/ApplicationLaunchSetupPanel.vue'
import ApplicationRunningChip from '~/components/applications/ApplicationRunningChip.vue'
import { fullModeApplicationIdOf, useApplicationEntry } from '~/composables/useApplicationEntry'
import { useApplicationRefusalReason } from '~/composables/useApplicationRefusalReason'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationAgentActivity } from '~/composables/applications/useApplicationAgentActivity'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useApplicationStore } from '~/stores/applicationStore'
import type { ApplicationLaunchSetupGateState } from '~/utils/application/applicationSetupGate'

const route = useRoute()
const router = useRouter()
const applicationStore = useApplicationStore()
const running = useRunningApplicationsStore()
const host = useApplicationHostStore()
const { enterApplication } = useApplicationEntry()
const { t: $t } = useLocalization()

const loading = ref(false)
const loadError = ref<string | null>(null)
const launchSetupGateState = ref<ApplicationLaunchSetupGateState>({ phase: 'loading', isLaunchReady: false, blockingReason: null })

const applicationId = computed(() => String(route.params.id || '').trim())
const application = computed(() => applicationStore.getApplicationById(applicationId.value))
const refused = computed(() => applicationStore.unavailableApplications.find(app => app.id === applicationId.value))
const refusalReason = useApplicationRefusalReason()
const inFullMode = computed(() => fullModeApplicationIdOf(route) !== null)
const isRunning = computed(() => running.isRunning(applicationId.value))
const isStopping = computed(() => running.stateOf(applicationId.value) === 'STOPPING'
  || (host.stopPending && host.stopRequestApplicationId === applicationId.value))
const activity = useApplicationAgentActivity(computed(() => (inFullMode.value ? null : application.value?.id ?? null)))

/** A running application is entered as it is (REQ-006); otherwise its setup must be ready. */
const canEnter = computed(() => isRunning.value || launchSetupGateState.value.isLaunchReady)
/** The plain reason Enter is off; nothing while the setup loads. */
const entryReason = computed(() => (
  !canEnter.value && launchSetupGateState.value.phase !== 'loading' ? launchSetupGateState.value.blockingReason : null
))

// A refused version has no detail record. Its repair must load one even though the URL did not change.
watch([applicationId, () => Boolean(refused.value)], async ([id, isRefused], _, onCleanup) => {
  loading.value = false
  loadError.value = null
  if (!id || isRefused) return
  let current = true
  onCleanup(() => { current = false })
  loading.value = true
  try {
    const record = await applicationStore.fetchApplicationById(id, true)
    // A cold link may have no list yet. A null detail alone cannot distinguish refusal from removal.
    if (current && !record) await applicationStore.fetchApplications(true)
  } catch (error) {
    if (current) loadError.value = error instanceof Error ? error.message : String(error)
  } finally {
    if (current) loading.value = false
  }
}, { immediate: true })

const enter = (): void => {
  if (application.value && canEnter.value) void enterApplication(application.value.id)
}
const goBack = (): void => { void router.push('/applications') }
</script>
