<template>
  <!-- autobyteus-732 (DEC-013): in place of the message box on a run an application started. The user sees everything
       in the run but does not type into it: the application gives the agent its work. -->
  <div
    data-testid="application-owned-run-notice"
    class="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600"
  >
    <Icon icon="heroicons:lock-closed" class="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
    <span class="min-w-0 flex-1">{{ t('applications.agentActivity.ownedNotice', { name }) }}</span>
    <button
      type="button"
      data-testid="application-owned-run-open-app"
      class="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      @click="openApplication"
    >
      {{ t('applications.agentActivity.openApplication', { name }) }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { useRouter } from 'vue-router'
import { useApplicationEntry } from '~/composables/useApplicationEntry'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationStore } from '~/stores/applicationStore'
import type { RunOwnerApplication } from '~/stores/runHistoryTypes'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'

const props = defineProps<{ application: RunOwnerApplication }>()
const { t } = useLocalization()
const running = useRunningApplicationsStore()
const applicationStore = useApplicationStore()
const name = computed(() => applicationStore.nameOf(props.application.applicationId, props.application.name))
const router = useRouter()
const { enterApplication } = useApplicationEntry()

/** A running application is entered as it is; otherwise its page opens, which offers Enter. */
const openApplication = (): void => {
  if (running.isRunning(props.application.applicationId)) void enterApplication(props.application.applicationId)
  else void router.push(`/applications/${encodeURIComponent(props.application.applicationId)}`)
}
</script>
