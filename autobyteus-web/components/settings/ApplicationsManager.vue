<template>
  <div class="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 py-8" data-testid="applications-manager">
    <header class="space-y-2">
      <p class="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">{{ t('applicationsSettings.eyebrow') }}</p>
      <h2 class="text-3xl font-semibold text-gray-900">{{ t('applicationsSettings.title') }}</h2>
      <p class="max-w-2xl text-sm leading-6 text-gray-600">{{ t('applicationsSettings.lead') }}</p>
    </header>

    <!-- No owner credential for this window's node: installing code on it is an owner action (REQ-010) -->
    <div v-if="ownerNoteShown" class="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 p-5 text-sm leading-6 text-gray-700" data-testid="applications-owner-note">
      <svg class="mt-1 h-4 w-4 flex-shrink-0 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="1.5" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></svg>
      <p>
        {{ t('applicationsSettings.ownerOnly', { node: nodeName }) }}
        <NuxtLink to="/nodes?nodeTab=manage" class="font-medium text-blue-700 hover:text-blue-800">{{ t('applicationsSettings.ownerOnlyLink') }}</NuxtLink>
      </p>
    </div>

    <p v-else-if="capability.status === 'unknown' || capability.status === 'loading'" class="flex items-center gap-2 text-sm text-gray-500" data-testid="applications-loading">
      <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-200 border-t-gray-500 motion-reduce:animate-none" aria-hidden="true" />
      {{ t('applicationsSettings.loading') }}
    </p>
    <div v-else-if="capability.status === 'error'" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="applications-capability-error">{{ capability.error?.message }}</div>

    <!-- Applications is off on this node: nothing to install until it is on (REQ-001) -->
    <div v-else-if="!capability.isEnabled" class="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-900" data-testid="applications-off-note">
      <svg class="mt-1 h-4 w-4 flex-shrink-0 text-amber-500" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /><path d="M10 6.5v4M10 13.5v.01" stroke-linecap="round" /></svg>
      <p>
        {{ t('applicationsSettings.off.text') }}
        <button type="button" class="font-medium text-blue-700 underline-offset-2 hover:text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="applications-off-link" @click="emit('openServerSettings')">{{ t('applicationsSettings.off.link') }}</button>
      </p>
    </div>

    <template v-else>
      <div v-if="listing.listing?.status === 'UNVERIFIED'" class="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800" role="alert" data-testid="applications-listing-unverified">
        <svg class="mt-1 h-4 w-4 flex-shrink-0 text-red-500" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /><path d="M10 6.5v4M10 13.5v.01" stroke-linecap="round" /></svg>
        <p>
          {{ t('applicationsSettings.listing.unverified') }}
          <button type="button" class="ml-1 font-medium underline underline-offset-2 hover:text-red-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500" data-testid="applications-listing-retry" @click="listing.read(true)">{{ t('applicationsSettings.listing.retry') }}</button>
        </p>
      </div>
      <div v-else-if="listing.listing?.status === 'UNREACHABLE'" class="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm leading-6 text-gray-700" role="status" data-testid="applications-listing-offline">
        <svg class="mt-1 h-4 w-4 flex-shrink-0 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7.5a10 10 0 0 1 14 0M5.5 10.5a6.5 6.5 0 0 1 9 0M8 13.5a3 3 0 0 1 4 0M3 3l14 14" stroke-linecap="round" /></svg>
        <p>
          {{ t('applicationsSettings.listing.unreachable') }}
          <button type="button" class="ml-1 font-medium text-blue-700 underline underline-offset-2 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="applications-listing-retry" @click="listing.read(true)">{{ t('applicationsSettings.listing.retry') }}</button>
        </p>
      </div>
      <div v-if="listing.error" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="applications-error">{{ listing.error }}</div>
      <p v-if="!listing.listing && !listing.error" class="flex items-center gap-2 text-sm text-gray-500" data-testid="applications-listing-loading">
        <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-200 border-t-gray-500 motion-reduce:animate-none" aria-hidden="true" />
        {{ t('applicationsSettings.loading') }}
      </p>

      <p v-if="listing.listing?.status === 'VERIFIED' && listing.items.length === 0" class="rounded-xl border border-gray-200 bg-white px-5 py-8 text-center text-sm text-gray-500" data-testid="applications-listing-empty">{{ t('applicationsSettings.listing.empty') }}</p>
      <ApplicationListingCard v-for="item in listing.items" :key="item.listingId" :item="item" :can-install="listing.canInstall" @remove="askRemove(item.name, 'listing', () => listing.remove(item))" />

      <ApplicationSelfInstallPanel v-if="packagesReady" @remove="(row) => askRemove(row.displayName, row.sourceKind === 'FILE' ? 'file' : 'folder', () => removeRow(row))" />
    </template>

    <ApplicationRemoveDialog :target="removing ? { name: removing.name, kind: removing.kind } : null" @cancel="removing = null" @confirm="confirmRemove" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ApplicationListingCard from '~/components/settings/applications/ApplicationListingCard.vue'
import ApplicationRemoveDialog, { type ApplicationRemoveTarget } from '~/components/settings/applications/ApplicationRemoveDialog.vue'
import ApplicationSelfInstallPanel from '~/components/settings/applications/ApplicationSelfInstallPanel.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationListingStore } from '~/stores/applicationListingStore'
import { useApplicationStore } from '~/stores/applicationStore'
import { useApplicationPackagesStore, type ApplicationPackageListItem } from '~/stores/applicationPackagesStore'
import { useApplicationsCapabilityStore } from '~/stores/applicationsCapabilityStore'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

/**
 * Settings → Applications (REQ-001): the applications AutoByteus offers from its signed listing, with Install, Update,
 * Remove and Open, then "Install it yourself" (a folder, a file). With Applications off it only says so and links to the switch.
 * Every operation is an owner action of this window's node.
 */
const emit = defineEmits<{ openServerSettings: [] }>()
const { t } = useLocalization()
const capability = useApplicationsCapabilityStore()
const listing = useApplicationListingStore()
const packages = useApplicationPackagesStore()
const catalog = useApplicationStore()
const nodeStore = useNodeStore()
const access = useNodeAccessStore()
const windowNode = useWindowNodeContextStore()

const nodeName = computed(() => nodeStore.getEntryById(windowNode.entryId)?.name ?? t('applicationsSettings.thisNode'))
/** This desktop holds no owner credential for the window's node, or the node refused one of the section's requests (REQ-010). */
const needsConnecting = computed(() => !windowNode.isEmbeddedWindow && access.stateOf(windowNode.entryId) === 'needs_connecting')
const ownerNoteShown = computed(() => needsConnecting.value || (capability.isEnabled && (listing.notOwner || packages.notOwner)))
/** The packages list answered once, so the rows of "Install it yourself" do not flash empty. */
const packagesReady = ref(false)

const removing = ref<(ApplicationRemoveTarget & { run: () => Promise<unknown> }) | null>(null)
const askRemove = (name: string, kind: ApplicationRemoveTarget['kind'], run: () => Promise<unknown>): void => {
  removing.value = { name, kind, run }
}
const confirmRemove = async (): Promise<void> => {
  const target = removing.value
  removing.value = null
  try { await target?.run() } catch { /* the stores show the reason beside the card or the row */ }
}
const removeRow = async (row: ApplicationPackageListItem): Promise<void> => {
  await packages.removeApplicationPackage(row.packageId)
  await listing.read(false)
}

const open = async (): Promise<void> => {
  await access.initialize()
  if (needsConnecting.value) return
  await capability.ensureResolved()
  if (!capability.isEnabled) return
  await Promise.all([
    listing.open(),
    packages.fetchApplicationPackages().catch(() => undefined),
    // The cards' Open finds an installed package's application in this catalog; it may be older than another window's install.
    catalog.fetchApplications(true).catch(() => undefined),
  ])
  packagesReady.value = true
}

onMounted(open)
// Turning Applications on in Server Settings and coming back, or another node binding, opens the section again.
watch(() => windowNode.bindingRevision, () => { packagesReady.value = false; void open() })
onBeforeUnmount(() => listing.close())
</script>
