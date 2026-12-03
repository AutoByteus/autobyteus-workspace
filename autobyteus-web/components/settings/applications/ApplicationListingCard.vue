<template>
  <section
    class="rounded-xl border border-gray-200 bg-white shadow-sm"
    :aria-labelledby="`application-title-${domId}`"
    :data-testid="`application-card-${item.listingId}`"
  >
    <div class="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-4 p-5">
      <div class="col-start-1 row-span-2 row-start-1">
        <img
          v-if="item.icon"
          :src="item.icon"
          alt=""
          class="h-12 w-12 rounded-lg border border-gray-100 bg-gray-50 object-cover"
          :data-testid="`application-icon-${item.listingId}`"
        />
        <span
          v-else
          class="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 text-lg font-semibold text-gray-500"
          aria-hidden="true"
          :data-testid="`application-icon-fallback-${item.listingId}`"
        >{{ initial }}</span>
      </div>

      <div class="col-start-2 row-start-1 flex min-h-9 min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
        <h3 :id="`application-title-${domId}`" class="text-lg font-semibold leading-7 text-gray-900" :lang="shown.lang">{{ shown.name }}</h3>
        <span v-if="shownVersion" class="text-sm tabular-nums text-gray-500" :data-testid="`application-version-${item.listingId}`">{{ shownVersion }}</span>
        <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5" :class="pill.class" :data-testid="`application-state-${item.listingId}`">
          <span v-if="pill.dot" class="h-1.5 w-1.5 rounded-full" :class="pill.dot" aria-hidden="true" />
          <span v-if="working" class="h-3 w-3 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />
          {{ pill.label }}
        </span>
        <span
          v-if="installed && item.updateAvailable"
          class="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium leading-5 text-blue-700"
          :data-testid="`application-update-badge-${item.listingId}`"
        >{{ t('applicationsSettings.card.updateAvailable', { version: item.version ?? '' }) }}</span>
      </div>

      <div class="col-start-2 col-end-4 row-start-2 min-w-0 sm:col-end-3">
        <p v-if="item.publisher" class="text-sm text-gray-500" :data-testid="`application-publisher-${item.listingId}`">{{ t('applicationsSettings.card.by', { publisher: item.publisher }) }}</p>
        <p v-if="shown.description" class="mt-1.5 max-w-2xl text-sm leading-6 text-gray-600" :lang="shown.lang">{{ shown.description }}</p>

        <button
          v-if="canUpdate"
          type="button"
          class="mt-3 rounded-md border border-blue-200 bg-white px-3.5 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60 sm:hidden"
          :disabled="working || !canInstall"
          :data-testid="`application-update-narrow-${item.listingId}`"
          @click="store.update(item.listingId)"
        >{{ t('applicationsSettings.card.update', { version: item.version ?? '' }) }}</button>

        <p v-if="working" class="mt-3 flex items-center gap-2 text-sm text-gray-600" role="status" aria-live="polite" :data-testid="`application-progress-${item.listingId}`">
          {{ progressText }}
        </p>
        <div
          v-else-if="failure"
          class="mt-3 flex max-w-2xl items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-800"
          role="alert"
          :data-testid="`application-failed-${item.listingId}`"
        >
          <svg class="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /><path d="M10 6.5v4M10 13.5v.01" stroke-linecap="round" /></svg>
          <span>
            <span lang="en">{{ failure }}</span>
            <span v-if="installed" class="block text-red-700" :data-testid="`application-still-installed-${item.listingId}`">{{ t('applicationsSettings.card.stillInstalled', { version: item.installedVersion ?? '' }) }}</span>
          </span>
        </div>
        <p v-else-if="!installed && item.needsNewerAutoByteus" class="mt-3 text-sm text-gray-500" :data-testid="`application-needs-newer-${item.listingId}`">
          {{ t('applicationsSettings.card.needsNewerText', { name: shown.name }) }}
        </p>
        <p v-else-if="installed && item.needsNewerAutoByteus" class="mt-3 text-sm text-gray-500" :data-testid="`application-update-needs-newer-${item.listingId}`">
          {{ t('applicationsSettings.card.updateNeedsNewerText', { version: item.version ?? '' }) }}
        </p>
        <p v-else-if="item.version === null" class="mt-3 text-sm text-gray-500" :data-testid="`application-not-listed-${item.listingId}`">
          {{ t('applicationsSettings.card.notListed') }}
        </p>
      </div>

      <!-- the actions of this state: Install, or Update and Open -->
      <div class="col-start-3 row-start-1 flex flex-shrink-0 flex-wrap items-center justify-end gap-3">
        <button
          v-if="canInstallNow"
          type="button"
          class="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="working || !canInstall"
          :data-testid="`application-install-${item.listingId}`"
          @click="store.install(item.listingId)"
        >{{ t('applicationsSettings.card.install') }}</button>
        <button
          v-else-if="canUpdate"
          type="button"
          class="hidden rounded-md border border-blue-200 bg-white px-3.5 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60 sm:inline-flex"
          :disabled="working || !canInstall"
          :data-testid="`application-update-${item.listingId}`"
          @click="store.update(item.listingId)"
        >{{ t('applicationsSettings.card.update', { version: item.version ?? '' }) }}</button>
        <button
          v-if="installed"
          type="button"
          class="rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          :class="canUpdate ? 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50' : 'bg-blue-600 text-white hover:bg-blue-700'"
          :disabled="!canOpen"
          :data-testid="`application-open-${item.listingId}`"
          @click="open"
        >{{ t('applicationsSettings.card.open') }}</button>
      </div>
    </div>

    <div v-if="installed" class="flex items-center justify-end gap-1 border-t border-gray-100 px-3 py-2">
      <button
        type="button"
        class="rounded-md px-2.5 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-60"
        :disabled="working"
        :data-testid="`application-remove-${item.listingId}`"
        @click="emit('remove', item)"
      >{{ t('applicationsSettings.card.remove') }}</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationListingStore } from '~/stores/applicationListingStore'
import { useApplicationStore } from '~/stores/applicationStore'
import { applicationListingTextOf, type ApplicationListingItem } from '~/types/applicationListing'

/**
 * One card of the application listing (REQ-001): icon, name, version, publisher and description in the app's language,
 * the state (not installed, installed, update available, needs a newer AutoByteus, busy, failed with its reason) and the
 * actions of that state. Install and Update go to the listing store; Remove asks the section for its confirmation; Open
 * goes to the installed application's page, whether or not the listing can be reached.
 */
const props = defineProps<{ item: ApplicationListingItem; canInstall: boolean }>()
const emit = defineEmits<{ remove: [item: ApplicationListingItem] }>()
const { t, resolvedLocale } = useLocalization()
const store = useApplicationListingStore()
const catalog = useApplicationStore()

const domId = computed(() => props.item.listingId.replace(/[^a-z0-9-]/gi, '-'))
const shown = computed(() => applicationListingTextOf(props.item, String(resolvedLocale.value ?? 'en')))
const initial = computed(() => (shown.value.name.trim()[0] ?? '?').toUpperCase())
const installed = computed(() => props.item.installedPackageId !== null)
const pendingAction = computed(() => store.pending[props.item.listingId])
/** This window waits for a request on this card, or the node says another window or action holds the application. */
const working = computed(() => Boolean(pendingAction.value) || props.item.busy)
const failure = computed(() => store.failures[props.item.listingId])
const shownVersion = computed(() => props.item.installedVersion ?? props.item.version)
const canInstallNow = computed(() => !installed.value && !props.item.needsNewerAutoByteus && props.item.version !== null)
const canUpdate = computed(() => installed.value && props.item.updateAvailable)
/** The installed package's application in the catalog; null while the catalog does not hold it (not read yet, or not loaded). */
const applicationId = computed(() => (props.item.installedPackageId ? catalog.applicationIdOfPackage(props.item.installedPackageId) : null))
const canOpen = computed(() => applicationId.value !== null && !working.value)
const open = async (): Promise<void> => {
  if (applicationId.value === null) return
  await navigateTo(`/applications/${encodeURIComponent(applicationId.value)}`)
}
const progressText = computed(() => {
  switch (pendingAction.value) {
    case 'install': return t('applicationsSettings.state.installing')
    case 'update': return t('applicationsSettings.state.updating')
    case 'remove': return t('applicationsSettings.state.removing')
    default: return t('applicationsSettings.state.busy')
  }
})

const pill = computed<{ label: string; class: string; dot?: string }>(() => {
  if (working.value) return { label: progressText.value, class: 'bg-blue-50 text-blue-700' }
  if (failure.value) return { label: t('applicationsSettings.state.failed'), class: 'bg-red-50 text-red-700', dot: 'bg-red-500' }
  if (installed.value) return { label: t('applicationsSettings.state.installed'), class: 'bg-green-50 text-green-700', dot: 'bg-green-500' }
  if (props.item.needsNewerAutoByteus) return { label: t('applicationsSettings.state.needsNewer'), class: 'bg-gray-100 text-gray-600' }
  return { label: t('applicationsSettings.state.notInstalled'), class: 'bg-gray-100 text-gray-700' }
})
</script>
