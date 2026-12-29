<template>
  <!-- autobyteus-732 (DS-002, REQ-004): one entered app's page, kept in the document while the user is elsewhere (only
       hidden), so entering again shows it exactly as left. A new launch ID (Reload page) opens a new page; Stop closes it. -->
  <ApplicationSurface
    v-if="application"
    ref="surface"
    class="h-full"
    :application="application"
    :iframe-launch-id="iframeLaunchId"
    :presentation="presentation"
    @launch-state="emit('launch-state', $event)"
    @computer-viewer="emit('computer-viewer', $event)"
  />
</template>

<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue'
import ApplicationSurface, { type ApplicationComputerViewerCall, type ApplicationSurfaceLaunchState } from '~/components/applications/ApplicationSurface.vue'
import { useApplicationStore, type ApplicationDetailRecord } from '~/stores/applicationStore'

const props = withDefaults(defineProps<{
  applicationId: string
  iframeLaunchId: string
  /** The surface's presentation: the phone's application host draws the launch states itself (autobyteus-781). */
  presentation?: 'window' | 'phone'
}>(), { presentation: 'window' })
const emit = defineEmits<{ 'launch-state': [ApplicationSurfaceLaunchState]; 'computer-viewer': [ApplicationComputerViewerCall] }>()
const applicationStore = useApplicationStore()
const surface = ref<InstanceType<typeof ApplicationSurface> | null>(null)

// The page keeps the record it opened with, so a catalog refresh elsewhere never unmounts it while the user is away.
const application = shallowRef<ApplicationDetailRecord | null>(applicationStore.getApplicationById(props.applicationId))
/** The record could not be loaded: reported as a failed launch, so the phone shows Couldn't open with Try again. */
const loadRecord = (): void => {
  emit('launch-state', { state: 'waiting_for_ready', reason: null })
  void applicationStore.fetchApplicationById(props.applicationId).then(
    (record) => { if (!record) emit('launch-state', { state: 'failed', reason: null }) },
    (cause: unknown) => emit('launch-state', { state: 'failed', reason: cause instanceof Error ? cause.message : String(cause) }),
  )
}
if (!application.value) {
  loadRecord()
  const stop = watch(() => applicationStore.getApplicationById(props.applicationId), (record) => {
    if (!record) return
    application.value = record
    stop()
  })
}

/** Loads the page again (the phone's Try again after a failed page launch, or a record that did not load). */
const retry = (): void => {
  if (application.value) surface.value?.retry()
  else loadRecord()
}
defineExpose({ retry })
</script>
