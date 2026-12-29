<template>
  <!-- autobyteus-732 (DS-002): entered applications live at the layout level, so an app's page survives leaving. The
       route only chooses which kept page is shown (`/applications/:id?view=app`). Pages never move or unmount while
       kept: a hidden page is invisible and inert, not removed. -->
  <div
    data-testid="application-full-mode"
    class="absolute inset-0 z-30 flex flex-col bg-white"
    :class="shownId ? '' : 'invisible pointer-events-none'"
    :inert="!shownId"
    :aria-hidden="shownId ? undefined : 'true'"
  >
    <!-- autobyteus-749: nothing of AutoByteus above or over the app's page (one header, the app's own). Its controls are
         in its navigation row and strip tile (ApplicationControlsMenu); Full screen is the screen's own, left with Esc.
         The exceptions are brief or asked for: the Esc note, and the microphone notice while the app's page dictates. -->
    <div class="relative min-h-0 flex-1 bg-slate-50">
      <template v-for="id in host.keptApplicationIds" :key="id">
        <div
          v-if="host.getLaunchState(id).iframeLaunchId"
          class="absolute inset-0"
          :class="isPageVisible(id) ? '' : 'invisible pointer-events-none'"
          :inert="!isPageVisible(id)"
          :aria-hidden="isPageVisible(id) ? undefined : 'true'"
          :data-testid="`application-kept-page-${id}`"
        >
          <ApplicationKeptPage :application-id="id" :iframe-launch-id="host.getLaunchState(id).iframeLaunchId!" />
        </div>
      </template>

      <div
        v-if="shownId && shownProgress"
        data-testid="application-full-mode-progress"
        :data-status="shownProgress"
        class="absolute inset-0 flex items-center justify-center px-6"
      >
        <div class="flex flex-col items-center gap-3 text-center">
          <span class="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true"></span>
          <p class="text-sm font-medium text-slate-700" role="status">
            {{ shownProgress === 'starting'
              ? t('applications.fullMode.starting', { name: shownName })
              : t('applications.fullMode.stoppingName', { name: shownName }) }}
          </p>
        </div>
      </div>

      <div
        v-else-if="shownId && shownLaunch?.status === 'failed'"
        data-testid="application-full-mode-failed"
        class="absolute inset-0 flex items-center justify-center px-6"
      >
        <div class="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div class="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Icon icon="heroicons:exclamation-triangle" class="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 class="mt-3 text-base font-semibold text-slate-900">{{ t('applications.fullMode.failedTitle', { name: shownName }) }}</h2>
          <p class="mt-1 text-sm text-slate-500" data-testid="application-full-mode-failed-body">{{ t('applications.fullMode.failedBody') }}</p>
          <details v-if="shownLaunch.lastError" class="mt-3 text-left text-xs text-slate-500">
            <summary class="cursor-pointer text-center text-slate-500 hover:text-slate-700">{{ t('applications.fullMode.failedDetails') }}</summary>
            <p class="mt-2 break-words rounded-md bg-slate-50 px-3 py-2 font-mono">{{ shownLaunch.lastError }}</p>
          </details>
          <!-- 749: the user is beside the navigation, so the card points to the likely fix: Configure, then Try again. -->
          <div class="mt-5 flex items-center justify-center gap-2">
            <button
              type="button"
              data-testid="application-full-mode-failed-configure"
              class="inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              @click="host.openSidePanel('configure')"
            >
              {{ t('applications.fullMode.configure') }}
            </button>
            <button
              type="button"
              data-testid="application-full-mode-try-again"
              class="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              @click="tryAgain"
            >
              {{ t('applications.fullMode.tryAgain') }}
            </button>
          </div>
        </div>
      </div>

      <!-- One top-centre column, so the Esc note and the microphone notice never lie on each other. -->
      <div class="pointer-events-none absolute inset-x-0 top-6 z-40 flex flex-col items-center gap-2 px-4">
        <ApplicationFullScreenEscNote :active="Boolean(shownId) && host.fullScreen" />
        <ApplicationMicrophoneNotice :application-name="shownName" placement="over-page" />
      </div>

      <!-- Side panel over the app on the right: Configure (the page's sections) or Agent activity. -->
      <template v-if="shownApplication && host.sidePanel">
        <div class="absolute inset-0 z-10 bg-slate-900/20" aria-hidden="true" @click="host.closeSidePanel()"></div>
        <aside
          ref="sidePanelRef"
          :data-testid="host.sidePanel === 'configure' ? 'application-configure-panel' : 'application-activity-panel'"
          role="dialog"
          aria-modal="true"
          :aria-label="sidePanelTitle"
          tabindex="-1"
          class="absolute inset-y-0 right-0 z-20 flex w-full max-w-xl flex-col border-l border-gray-200 bg-white shadow-xl focus:outline-none"
          @keydown.esc="host.closeSidePanel()"
        >
          <div class="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-5">
            <h2 class="truncate text-sm font-semibold text-gray-900">{{ sidePanelTitle }}</h2>
            <button
              type="button"
              class="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              :aria-label="t('applications.fullMode.closeConfigure')"
              @click="host.closeSidePanel()"
            >
              <Icon icon="heroicons:x-mark" class="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5">
            <ApplicationLaunchSetupPanel v-if="host.sidePanel === 'configure'" :application-id="shownApplication.id" presentation="panel" />
            <template v-else>
              <p class="mb-4 text-sm text-slate-500">{{ t('applications.agentActivity.intro', { name: shownApplication.name }) }}</p>
              <ApplicationAgentActivityList :application-name="shownApplication.name" :rows="activity.rows.value" :loaded="activity.loaded.value" />
            </template>
          </div>
        </aside>
      </template>
    </div>
  </div>

  <ApplicationStopDialog />
  <ApplicationLinkConfirm />
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import ApplicationAgentActivityList from '~/components/applications/ApplicationAgentActivityList.vue'
import ApplicationLaunchSetupPanel from '~/components/applications/ApplicationLaunchSetupPanel.vue'
import ApplicationMicrophoneNotice from '~/components/applications/ApplicationMicrophoneNotice.vue'
import ApplicationFullScreenEscNote from '~/components/applications/fullMode/ApplicationFullScreenEscNote.vue'
import ApplicationLinkConfirm from '~/components/applications/fullMode/ApplicationLinkConfirm.vue'
import ApplicationKeptPage from '~/components/applications/fullMode/ApplicationKeptPage.vue'
import ApplicationStopDialog from '~/components/applications/fullMode/ApplicationStopDialog.vue'
import { useApplicationAgentActivity } from '~/composables/applications/useApplicationAgentActivity'
import { fullModeApplicationIdOf } from '~/composables/useApplicationEntry'
import { useLocalization } from '~/composables/useLocalization'
import { getRunningApplicationsFeed } from '~/services/runningApplications/runningApplicationsFeed'
import { useAppLayoutStore } from '~/stores/appLayoutStore'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useApplicationLinksStore } from '~/stores/applicationLinksStore'
import { useApplicationStore } from '~/stores/applicationStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'

const { t } = useLocalization()
const route = useRoute()
const router = useRouter()
const host = useApplicationHostStore()
const links = useApplicationLinksStore()
const running = useRunningApplicationsStore()
const applicationStore = useApplicationStore()
const appLayoutStore = useAppLayoutStore()

const sidePanelRef = ref<HTMLElement | null>(null)

const routeApplicationId = computed(() => fullModeApplicationIdOf(route))
const shownId = computed(() => host.shownApplicationId)
const shownApplication = computed(() => (shownId.value ? applicationStore.getCatalogEntryById(shownId.value) : null))
const shownName = computed(() => shownApplication.value?.name ?? '')
const shownLaunch = computed(() => (shownId.value ? host.launches[shownId.value] ?? null : null))
const shownProgress = computed<'starting' | 'stopping' | null>(() => {
  const id = shownId.value
  if (!id) return null
  if (running.stateOf(id) === 'STOPPING' || (host.stopPending && host.stopRequestApplicationId === id)) return 'stopping'
  if (shownLaunch.value?.status === 'preparing' || !shownLaunch.value) return 'starting'
  return null
})
const isPageVisible = (id: string): boolean => id === shownId.value && shownProgress.value === null
const sidePanelTitle = computed(() => {
  if (!shownApplication.value) return ''
  return host.sidePanel === 'activity'
    ? t('applications.agentActivity.panelTitle', { name: shownApplication.value.name })
    : t('applications.fullMode.configureTitle', { name: shownApplication.value.name })
})
const activity = useApplicationAgentActivity(computed(() => (host.sidePanel === 'activity' ? shownId.value : null)))

// The node's running list, for this window's whole life (the feed is open to phones too since autobyteus-781).
let releaseFeed: (() => void) | null = getRunningApplicationsFeed().retain()
onBeforeUnmount(() => { releaseFeed?.(); releaseFeed = null })

// The catalog names the running and shown apps (rows, strip tile) and every application a run, a computer, a definition
// or a secret names (autobyteus-1001): read once the node's first running list is here, and again whenever a running or
// shown app is missing from it. A failed read is tried again at the next change of either.
const missingIds = computed(() => [...new Set([...running.runningIds, ...(shownId.value ? [shownId.value] : [])])]
  .filter((id) => !applicationStore.getCatalogEntryById(id)).sort().join('\n'))
watch([() => running.received, missingIds], ([received, missing]) => {
  if ((received && !applicationStore.hasFetched) || missing) {
    void applicationStore.fetchApplications(applicationStore.hasFetched).catch(() => undefined)
  }
}, { immediate: true })

// A route alone never enters (SR-004, SR-005): it shows a kept page; without one, once the node's first list is here, it
// attaches a new page to an app the node runs, or otherwise opens the app's page, which offers Enter.
watch([routeApplicationId, () => running.received], ([id, received]) => {
  host.setShownApplication(id)
  if (!id || host.launches[id] || !received) return
  if (running.stateOf(id) === 'RUNNING') host.attach(id)
  else void router.replace(`/applications/${encodeURIComponent(id)}`)
}, { immediate: true })

// A shown page that closes (Stop here or in another window) returns to the screen used before entering.
watch(() => (shownId.value ? Boolean(host.launches[shownId.value]) : null), (kept, wasKept) => {
  if (kept === false && wasKept === true && routeApplicationId.value === shownId.value) void router.push(host.returnRoute)
})

watch(() => host.sidePanel, (open) => { if (open) void nextTick(() => sidePanelRef.value?.focus()) })

// Full screen (749, DS-002) hides the navigation; when it ends (Esc, the browser, leaving), focus returns to the shown
// app's ⋯, or its strip tile when the panel is collapsed: whichever of them is on screen.
const focusControlsTrigger = (): void => {
  const triggers = Array.from(document.querySelectorAll<HTMLElement>('[data-full-screen-return]'))
  triggers.find((element) => element.getClientRects().length > 0)?.focus()
}
// In Full screen, Esc is the screen's (A-02): the press that leaves Full screen also cancels an open link box, and focus
// then goes to the application's page, as after Cancel.
const focusShownPage = (applicationId: string): void => {
  document.querySelector<HTMLIFrameElement>(`[data-testid="application-kept-page-${applicationId}"] iframe`)?.focus()
}
watch(() => Boolean(shownId.value) && host.fullScreen, (fullScreen, wasFullScreen) => {
  if (fullScreen) appLayoutStore.setHostShellPresentation('application_full_screen')
  else appLayoutStore.resetHostShellPresentation()
  if (fullScreen || !wasFullScreen || !shownId.value) return
  const id = shownId.value
  if (links.pending) {
    links.cancel()
    void nextTick(() => focusShownPage(id))
  } else {
    void nextTick(focusControlsTrigger)
  }
}, { immediate: true })

const tryAgain = (): void => { if (shownId.value) host.enter(shownId.value, host.returnRoute) }
</script>
