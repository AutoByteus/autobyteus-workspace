<template>
  <!-- autobyteus-732 (REQ-007, DEC-004): Stop asks once and says how many working agents stop with the app. It is the
       only thing that ends an app; opened from the bar, the Full screen menu, the card or the page. -->
  <ConfirmationModal
    :show="Boolean(applicationId)"
    :title="name ? t('applications.fullMode.stopTitle', { name }) : ''"
    :pending="host.stopPending"
    :confirm-button-text="confirmText"
    variant="danger"
    layer-class="z-[60]"
    @confirm="confirm"
    @cancel="host.cancelStop()"
  >
    <p class="text-sm text-gray-600" data-testid="application-stop-body">{{ body }}</p>
    <p v-if="host.stopFailure" class="mt-3 text-sm text-red-600" data-testid="application-stop-failure">
      {{ t('applications.fullMode.stopFailed', { name }) }}
      <span class="mt-1 block break-words text-xs text-red-500">{{ host.stopFailure }}</span>
    </p>
  </ConfirmationModal>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ConfirmationModal from '~/components/common/ConfirmationModal.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useApplicationStore } from '~/stores/applicationStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'

const { t } = useLocalization()
const host = useApplicationHostStore()
const running = useRunningApplicationsStore()
const applicationStore = useApplicationStore()

const confirm = (): void => { void host.confirmStop() }
const applicationId = computed(() => host.stopRequestApplicationId)
const name = computed(() => (applicationId.value ? applicationStore.getCatalogEntryById(applicationId.value)?.name ?? '' : ''))
const body = computed(() => {
  if (!applicationId.value) return ''
  const count = running.workingCountOf(applicationId.value)
  if (!count) return t('applications.fullMode.stopBodyNone', { name: name.value })
  return count === 1
    ? t('applications.fullMode.stopBodyOne', { name: name.value })
    : t('applications.fullMode.stopBody', { name: name.value, count })
})
const confirmText = computed(() => {
  if (host.stopPending) return t('applications.fullMode.stopping')
  return host.stopFailure ? t('applications.fullMode.tryAgain') : t('applications.fullMode.stopApplication')
})
</script>
