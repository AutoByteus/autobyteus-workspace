<template>
  <!-- autobyteus-732 (REQ-005, DEC-006): each running application, directly under the Applications row (the pattern of
       kept New chats under Chat). One click enters it as it was left (REQ-006); the one shown is in bold.
       autobyteus-749 (VIS-001…006): there is no bar above an entered application any more; the shown application's row
       carries its controls (one ⋯) from Enter on (starting, couldn't start). The dot pulses while its agents work; the
       count is in the ⋯ menu, and screen readers hear it in the row. -->
  <ul
    v-if="rows.length"
    data-test="running-application-rows"
    :aria-label="t('applications.fullMode.runningApplications')"
  >
    <li v-for="row in rows" :key="row.id" class="mt-px first:mt-0.5">
      <div
        class="relative flex min-w-0 items-center rounded-md transition-colors"
        :class="row.shown ? '' : 'hover:bg-gray-100'"
        :data-test="row.shown ? 'running-application-row-shown' : undefined"
      >
        <button
          type="button"
          data-test="running-application-row"
          :data-application-id="row.id"
          :data-status="row.status"
          class="flex min-w-0 flex-1 items-center gap-2 rounded-md py-1.5 pl-3 text-left text-[0.8125rem] leading-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
          :class="row.shown ? 'pr-1 font-semibold text-gray-900' : 'pr-3 text-gray-700'"
          :aria-current="row.shown ? 'page' : undefined"
          :title="t('applications.fullMode.rowTitle', { name: row.name })"
          @click="enterApplication(row.id)"
        >
          <span class="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
            <span
              v-if="row.status === 'starting' || row.status === 'stopping'"
              data-test="running-application-row-spinner"
              class="h-3 w-3 animate-spin rounded-full border-[1.5px] border-gray-300 border-t-gray-600 motion-reduce:animate-none"
            ></span>
            <span v-else-if="row.status === 'failed'" data-test="running-application-row-failed" class="h-2 w-2 rounded-full bg-red-500"></span>
            <span
              v-else
              data-test="running-application-row-dot"
              class="h-2 w-2 rounded-full bg-emerald-500"
              :class="row.working ? 'animate-pulse motion-reduce:animate-none' : ''"
              :data-working="row.working ? 'true' : undefined"
            ></span>
          </span>
          <span class="min-w-0 truncate">{{ row.name }}</span>
          <span class="sr-only">{{ statusWords(row) }}</span>
        </button>

        <!-- The shown application's controls (what the bar had). None while it stops: nothing can be done. -->
        <div v-if="row.shown && row.application && row.status !== 'stopping'" class="flex shrink-0 items-center pr-1.5">
          <ApplicationControlsMenu :application="row.application" variant="row" />
        </div>
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ApplicationControlsMenu from '~/components/applications/fullMode/ApplicationControlsMenu.vue'
import { useApplicationControlStatus, type ApplicationControlStatus } from '~/composables/useApplicationControls'
import { useApplicationEntry } from '~/composables/useApplicationEntry'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useApplicationStore, type ApplicationCatalogEntry } from '~/stores/applicationStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'

type Row = {
  id: string
  name: string
  shown: boolean
  status: ApplicationControlStatus
  working: number
  application: ApplicationCatalogEntry | null
}

const { t } = useLocalization()
const running = useRunningApplicationsStore()
const host = useApplicationHostStore()
const applicationStore = useApplicationStore()
const { enterApplication } = useApplicationEntry()
const { statusOf } = useApplicationControlStatus()

/** The node's running applications, plus the one this window shows while it starts or couldn't start. */
const rows = computed<Row[]>(() => {
  const ids = [...running.runningIds]
  const shownId = host.shownApplicationId
  if (shownId && !ids.includes(shownId)) ids.push(shownId)
  return ids
    .map((id) => {
      const application = applicationStore.getCatalogEntryById(id) ?? null
      return {
        id,
        name: application?.name ?? '',
        shown: id === shownId,
        status: statusOf(id),
        working: running.workingCountOf(id),
        application,
      }
    })
    .filter((row) => row.name)
})

const workingLabel = (count: number): string => (count === 1
  ? t('applications.agentActivity.workingOne')
  : t('applications.agentActivity.workingMany', { count }))

const statusWords = (row: Row): string => {
  if (row.status === 'starting') return t('applications.fullMode.startingShort')
  if (row.status === 'stopping') return t('applications.fullMode.stopping')
  if (row.status === 'failed') return t('applications.fullMode.couldNotStartShort')
  return row.working ? `${t('applications.fullMode.running')} · ${workingLabel(row.working)}` : t('applications.fullMode.running')
}
</script>
