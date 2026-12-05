<template>
  <!-- autobyteus-732 (REQ-005): the running mark on the Applications card and the application page: "Running" and,
       when its agents work, "· 2 agents working"; "Starting…" and "Stopping…" while the node changes it. -->
  <span
    v-if="state"
    data-testid="application-running-chip"
    :data-status="state"
    class="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium"
    :class="state === 'RUNNING' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'"
  >
    <span
      class="h-1.5 w-1.5 rounded-full"
      :class="state === 'RUNNING' ? 'bg-emerald-500' : 'animate-pulse bg-slate-400 motion-reduce:animate-none'"
      aria-hidden="true"
    ></span>
    {{ label }}<template v-if="working"> · {{ working }}</template>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'

const props = defineProps<{ applicationId: string }>()
const { t } = useLocalization()
const running = useRunningApplicationsStore()

const state = computed(() => running.stateOf(props.applicationId))
const working = computed(() => {
  if (state.value !== 'RUNNING') return ''
  const count = running.workingCountOf(props.applicationId)
  if (!count) return ''
  return count === 1 ? t('applications.agentActivity.workingOne') : t('applications.agentActivity.workingMany', { count })
})
const label = computed(() => t({
  RUNNING: 'applications.fullMode.running',
  STARTING: 'applications.fullMode.startingShort',
  STOPPING: 'applications.fullMode.stopping',
}[state.value ?? 'RUNNING']))
</script>
