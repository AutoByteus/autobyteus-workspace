<template>
  <!-- autobyteus-732 (REQ-005): a running application shows "Running" with Stop and Enter (Enter goes
       straight into full mode, REQ-006); otherwise the card opens the application's page ("Open"). The whole card still
       opens the page. -->
  <div
    data-testid="application-card"
    :data-running="isRunning ? 'true' : 'false'"
    class="group relative flex h-full w-full flex-col rounded-xl border bg-white p-5 text-left shadow-sm transition-all duration-200 hover:shadow-md"
    :class="isRunning ? 'border-emerald-200 hover:border-emerald-300' : 'border-slate-200 hover:border-slate-300'"
  >
    <button
      type="button"
      class="absolute inset-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
      :aria-label="$t('applications.fullMode.openPageAria', { name: application.name })"
      @click="$emit('open', application.id)"
    ></button>

    <div class="flex items-start gap-4">
      <div class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-slate-700">
        <img
          v-if="showIcon"
          :src="resolvedIconUrl || ''"
          :alt="$t('applications.components.applications.ApplicationCard.iconAlt', { name: application.name })"
          class="h-full w-full object-cover"
          @error="iconLoadFailed = true"
        />
        <span v-else class="text-lg font-semibold tracking-wide">{{ initials }}</span>
      </div>

      <div class="min-w-0 flex-1">
        <!-- The running mark goes under the name when both do not fit, so the name is never cut short for it. -->
        <div class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <h3 class="max-w-full truncate text-lg font-semibold text-slate-900">{{ application.name }}</h3>
          <ApplicationRunningChip :application-id="application.id" />
        </div>
        <p class="mt-2 line-clamp-3 text-sm text-slate-600">{{ descriptionText }}</p>
      </div>
    </div>

    <div class="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4 text-sm">
      <template v-if="isRunning">
        <button
          type="button"
          data-testid="application-card-stop"
          class="relative z-10 inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
          :disabled="isStopping"
          @click="host.requestStop(application.id)"
        >
          {{ isStopping ? $t('applications.fullMode.stopping') : $t('applications.fullMode.stop') }}
        </button>
        <button
          type="button"
          data-testid="application-card-enter"
          class="relative z-10 inline-flex items-center rounded-md bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
          :disabled="isStopping"
          @click="enterApplication(application.id)"
        >
          {{ $t('applications.fullMode.enter') }}
        </button>
      </template>
      <span v-else class="font-semibold text-blue-700 transition-colors group-hover:text-blue-800">
        {{ $t('applications.components.applications.ApplicationCard.continue') }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ApplicationRunningChip from '~/components/applications/ApplicationRunningChip.vue'
import { useApplicationEntry } from '~/composables/useApplicationEntry'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useLocalization } from '~/composables/useLocalization'
import type { ApplicationCatalogEntry } from '~/stores/applicationStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { resolveApplicationAssetUrl } from '~/utils/application/applicationAssetUrl'

const props = defineProps<{
  application: ApplicationCatalogEntry
}>()

defineEmits<{
  (e: 'open', applicationId: string): void
}>()

const iconLoadFailed = ref(false)
const running = useRunningApplicationsStore()
const host = useApplicationHostStore()
const { enterApplication } = useApplicationEntry()
const isRunning = computed(() => running.isRunning(props.application.id))
const isStopping = computed(() => running.stateOf(props.application.id) === 'STOPPING'
  || (host.stopPending && host.stopRequestApplicationId === props.application.id))
const windowNodeContextStore = useWindowNodeContextStore()
const { t: $t } = useLocalization()

const resolvedIconUrl = computed(() => {
  if (!props.application.iconAssetPath) {
    return null
  }

  try {
    return resolveApplicationAssetUrl(
      props.application.iconAssetPath,
      windowNodeContextStore.getBoundEndpoints().rest,
    )
  } catch {
    return null
  }
})

watch(
  () => resolvedIconUrl.value,
  () => {
    iconLoadFailed.value = false
  },
)

const showIcon = computed(() => Boolean(resolvedIconUrl.value) && !iconLoadFailed.value)
const descriptionText = computed(() => props.application.description?.trim() || $t('applications.shared.noDescriptionProvided'))

const initials = computed(() => {
  const raw = props.application.name.trim()
  if (!raw) {
    return 'AP'
  }

  const parts = raw.split(/\s+/).filter(Boolean).slice(0, 2)
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('') || 'AP'
})
</script>
