<template>
  <!-- autobyteus-732 (DS-002, REQ-004): one entered app's page, kept in the document while the user is elsewhere (only
       hidden), so entering again shows it exactly as left. A new launch ID (Reload page) opens a new page; Stop closes it. -->
  <ApplicationSurface
    v-if="application"
    class="h-full"
    :application="application"
    :iframe-launch-id="iframeLaunchId"
  />
</template>

<script setup lang="ts">
import { shallowRef, watch } from 'vue'
import ApplicationSurface from '~/components/applications/ApplicationSurface.vue'
import { useApplicationStore, type ApplicationDetailRecord } from '~/stores/applicationStore'

const props = defineProps<{ applicationId: string; iframeLaunchId: string }>()
const applicationStore = useApplicationStore()

// The page keeps the record it opened with, so a catalog refresh elsewhere never unmounts it while the user is away.
const application = shallowRef<ApplicationDetailRecord | null>(applicationStore.getApplicationById(props.applicationId))
if (!application.value) {
  void applicationStore.fetchApplicationById(props.applicationId).catch(() => null)
  const stop = watch(() => applicationStore.getApplicationById(props.applicationId), (record) => {
    if (!record) return
    application.value = record
    stop()
  })
}
</script>
