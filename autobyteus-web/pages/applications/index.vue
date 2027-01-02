<template>
  <!-- autobyteus-774 (REQ-001..REQ-007): one page for the node's applications. Settings → Applications and the Applications
       on/off switch are gone; everything they held is here.
       - Installed: the node's applications, shown at once (Open, or Running with Stop and Enter). An owner window also sees
         Update to x, a ⋯ with Reload (folders) and Remove…, and every state of an install. An application the node
         refused stays here too, with why and what to do (autobyteus-816, ApplicationUnavailableCard).
       - Available to install: the signed list's applications this node has not installed (owner window; the list is
         fetched when the page opens), with Install. Its banners (cannot be reached / not verified, Try again), loading,
         empty and "every application is installed" lines live in this section.
       - Toolbar: "Install from file or folder" (owner window) opens the dialog, like Skills → Sources; Refresh.
       - A window without the owner credential: installed applications only, and the note that names the node. -->
  <div class="h-full flex-1 overflow-auto bg-slate-50">
    <div class="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
      <header class="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <!-- autobyteus-732 (REQ-010): the developer sentence under the title is gone. -->
          <h1 class="text-3xl font-semibold text-slate-900">{{ $t('applications.pages.applications.index.title') }}</h1>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <NuxtLink to="/app-builder" data-testid="applications-build" class="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">{{ $t('appBuilder.buildAnApp') }}</NuxtLink>
          <button
            v-if="owner"
            type="button"
            data-testid="applications-install-your-own"
            class="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            @click="installDialog = {}"
          >
            {{ $t('applicationsPage.installYourOwn') }}
          </button>
          <button
            type="button"
            data-testid="applications-refresh"
            class="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            :disabled="refreshing"
            @click="refresh"
          >
            {{ refreshing
              ? $t('applications.pages.applications.index.refreshingCatalog')
              : $t('applications.pages.applications.index.refreshCatalog') }}
          </button>
        </div>
      </header>

      <!-- No owner credential for this window's node: installing code on it is an owner action -->
      <div v-if="!owner" class="mb-6 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-700" data-testid="applications-owner-note">
        <Icon icon="heroicons:lock-closed" class="mt-1 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <p>
          {{ $t('applicationsPage.ownerOnly', { node: nodeName }) }}
          <NuxtLink to="/nodes?nodeTab=manage" class="font-medium text-blue-700 hover:text-blue-800">{{ $t('applicationsPage.ownerOnlyLink') }}</NuxtLink>
        </p>
      </div>

      <div v-if="initialLoading" class="rounded-xl border border-slate-200 bg-white py-20 text-center shadow-sm">
        <div class="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-b-2 border-blue-600"></div>
        <p class="text-slate-600">{{ $t('applications.pages.applications.index.loadingApplications') }}</p>
      </div>

      <div v-else-if="error" role="alert" class="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p class="font-semibold">{{ $t('applications.pages.applications.index.unableToLoadApplications') }}</p>
        <p class="mt-1">{{ error.message }}</p>
      </div>

      <div v-if="installed.length || (!initialLoading && !error)" class="flex flex-col gap-10">
        <!-- Installed: shown whenever something is installed, or (nothing installed) when there is nothing to install below -->
        <section v-if="installed.length > 0 || !showAvailable" aria-labelledby="applications-installed-title" data-testid="applications-installed">
          <h2 v-if="showAvailable" id="applications-installed-title" class="mb-3 text-base font-semibold text-slate-900">{{ $t('applicationsPage.installed') }}</h2>
          <h2 v-else id="applications-installed-title" class="sr-only">{{ $t('applicationsPage.installed') }}</h2>
          <div v-if="installed.length === 0" class="rounded-xl border border-slate-200 bg-white py-16 text-center shadow-sm" data-testid="applications-nothing-installed">
            <h3 class="text-lg font-semibold text-slate-900">{{ $t('applicationsPage.nothingInstalled') }}</h3>
          </div>
          <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <template v-for="entry in installed" :key="entry.key">
              <ApplicationCard
                v-if="entry.kind === 'runnable'"
                :application="entry.application"
                :owner="owner"
                :pkg="packageOf(entry.application)"
                :listing-item="listingItemOf(entry.application)"
                :together="page.namesOfInstall(entry.application.packageId)"
                :listing-pending="listingPendingOf(entry.application)"
                :package-pending="page.pending[entry.application.packageId] ?? null"
                :failure="failureOf(entry.application)"
                :failed-update="failedUpdateOf(entry.application)"
                :mark="page.marks[entry.application.packageId] ?? null"
                :list-verified="listing.listing?.status === 'VERIFIED'"
                @open="openApplication"
                @settings="openSettings"
                @update="update"
                @reload="page.reload"
                @remove="askRemove"
              />
              <!-- autobyteus-816: an installed application the node refused, with what to do -->
              <ApplicationUnavailableCard
                v-else
                :application="entry.application"
                :owner="owner"
                :listing-item="owner ? listingItemOf(entry.application) : null"
                :list-state="listState"
                :together="page.namesOfInstall(entry.application.packageId)"
                :listing-pending="listingPendingOf(entry.application)"
                :package-pending="page.pending[entry.application.packageId] ?? null"
                :failure="failureOf(entry.application)"
                @update="update"
                @reinstall="reinstall"
                @update-autobyteus="updateAutoByteus"
                @remove="askRemove"
              />
            </template>
          </div>
        </section>

        <!-- Available to install (owner window) -->
        <section v-if="showAvailable" aria-labelledby="applications-available-title" data-testid="applications-available">
          <h2 id="applications-available-title" class="mb-3 text-base font-semibold text-slate-900">{{ $t('applicationsPage.available') }}</h2>

          <div v-if="listing.listing?.status === 'UNVERIFIED'" class="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800" role="alert" data-testid="applications-listing-unverified">
            <Icon icon="heroicons:exclamation-circle" class="mt-1 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
            <p>
              {{ $t('applicationsPage.listing.unverified') }}
              <button type="button" class="ml-1 font-medium underline underline-offset-2 hover:text-red-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500" data-testid="applications-listing-retry" @click="listing.read(true)">{{ $t('applicationsPage.listing.retry') }}</button>
            </p>
          </div>
          <div v-else-if="listing.listing?.status === 'UNREACHABLE'" class="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-700" role="status" data-testid="applications-listing-offline">
            <Icon icon="heroicons:signal-slash" class="mt-1 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <p>
              {{ $t('applicationsPage.listing.unreachable') }}
              <button type="button" class="ml-1 font-medium text-blue-700 underline underline-offset-2 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="applications-listing-retry" @click="listing.read(true)">{{ $t('applicationsPage.listing.retry') }}</button>
            </p>
          </div>
          <div v-else-if="listing.error" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="applications-listing-error">{{ listing.error }}</div>
          <p v-else-if="!listing.listing" class="flex items-center gap-2 text-sm text-slate-500" data-testid="applications-listing-loading">
            <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" aria-hidden="true" />
            {{ $t('applicationsPage.loading') }}
          </p>
          <p v-else-if="listing.items.length === 0" class="text-sm text-slate-500" data-testid="applications-listing-empty">{{ $t('applicationsPage.listing.empty') }}</p>
          <p v-else-if="available.length === 0" class="text-sm text-slate-500" data-testid="applications-all-installed">{{ $t('applicationsPage.allInstalled') }}</p>
          <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <ApplicationAvailableCard
              v-for="item in available"
              :key="item.listingId"
              :item="item"
              :can-install="listing.canInstall"
              :pending="listing.pending[item.listingId] ?? null"
              :failure="listing.failures[item.listingId] ?? null"
              @install="page.install"
            />
          </div>
        </section>
      </div>
    </div>

    <ApplicationInstallDialog
      v-if="owner && installDialog"
      :node-name="nodeName"
      :reinstall-package-id="installDialog.reinstallPackageId"
      @close="installDialog = null"
    />
    <ApplicationRemoveDialog :target="page.removing" @cancel="page.removing = null" @confirm="page.confirmRemove" />
  </div>
</template>

<script setup lang="ts">
import { useApplicationOpening } from '~/composables/useApplicationOpening'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { Icon } from '@iconify/vue'
import ApplicationAvailableCard from '~/components/applications/ApplicationAvailableCard.vue'
import ApplicationCard from '~/components/applications/ApplicationCard.vue'
import ApplicationInstallDialog from '~/components/applications/ApplicationInstallDialog.vue'
import ApplicationRemoveDialog from '~/components/applications/ApplicationRemoveDialog.vue'
import ApplicationUnavailableCard from '~/components/applications/ApplicationUnavailableCard.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationListingStore } from '~/stores/applicationListingStore'
import { useApplicationPackagesStore } from '~/stores/applicationPackagesStore'
import { useApplicationStore, type ApplicationCatalogEntry, type UnavailableApplication } from '~/stores/applicationStore'
import { useApplicationsPageStore, type RemovableApplication } from '~/stores/applicationsPageStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { autobyteusUpdateLink } from '~/utils/autobyteusUpdateLink'

const { t: $t, resolvedLocale } = useLocalization()
const applicationStore = useApplicationStore()
const { applications: catalog, unavailableApplications: unavailable, loading, hasFetched, error } = storeToRefs(applicationStore)
// An empty catalog is a result too. Keep Available mounted during subsequent reads.
const initialLoading = computed(() => loading.value && !hasFetched.value)
const listing = useApplicationListingStore()
const packages = useApplicationPackagesStore()
const page = useApplicationsPageStore()
const nodeStore = useNodeStore()
const windowNode = useWindowNodeContextStore()

const installDialog = ref<{ reinstallPackageId?: string } | null>(null)
const refreshing = ref(false)

const owner = computed(() => page.isOwner)
const nodeName = computed(() => nodeStore.getEntryById(windowNode.entryId)?.name ?? $t('applicationsPage.thisNode'))
/** Installed: the runnable applications and those the node refused (autobyteus-816), together by name. */
type InstalledEntry =
  | { kind: 'runnable'; key: string; application: ApplicationCatalogEntry }
  | { kind: 'unavailable'; key: string; application: UnavailableApplication }
const installed = computed((): InstalledEntry[] => [
  ...catalog.value.map((application) => ({ kind: 'runnable' as const, key: application.id, application })),
  ...unavailable.value.map((application) => ({ kind: 'unavailable' as const, key: `unavailable:${application.id}`, application })),
].sort((a, b) => a.application.name.localeCompare(b.application.name, String(resolvedLocale.value))))
const available = computed(() => listing.items.filter((item) => item.installedPackageId === null && item.version !== null))
/** The Available section shows for an owner, with the list or with what the list could not do. */
const showAvailable = computed(() => owner.value)

/** AutoByteus's list for a refused application's card: read and verified, read without a verified list, or not read yet. */
const listState = computed(() => {
  if (listing.error) return 'unavailable' as const
  if (listing.canInstall) return 'verified' as const
  return listing.listing ? 'unavailable' as const : 'loading' as const
})

const packageOf = (application: RemovableApplication) => packages.applicationPackages.find((row) => row.packageId === application.packageId) ?? null
const listingItemOf = (application: RemovableApplication) => listing.items.find((item) => item.installedPackageId === application.packageId) ?? null
const askRemove = (application: RemovableApplication): void => page.askRemove(application, packageOf(application), listingItemOf(application))
const listingPendingOf = (application: RemovableApplication) => {
  const item = listingItemOf(application)
  return item ? listing.pending[item.listingId] ?? null : null
}
const updateFailed = ref<Record<string, boolean>>({})
const failureOf = (application: RemovableApplication) => {
  const item = listingItemOf(application)
  return (item ? listing.failures[item.listingId] : null) ?? page.failures[application.packageId] ?? null
}
const failedUpdateOf = (application: ApplicationCatalogEntry) => {
  const item = listingItemOf(application)
  return Boolean(item && updateFailed.value[item.listingId] && listing.failures[item.listingId])
}

const update = async (listingId: string): Promise<void> => {
  updateFailed.value[listingId] = true
  await page.update(listingId)
}

const reinstall = async (application: UnavailableApplication): Promise<void> => {
  if (application.sourceKind === 'FILE') {
    installDialog.value = { reinstallPackageId: application.packageId }
  } else if (application.sourceKind === 'LOCAL_PATH') {
    await page.reload(application.packageId)
  } else if (application.listingId) {
    await page.reinstall(application.listingId)
  }
}

const updateAutoByteus = () => navigateTo(autobyteusUpdateLink(windowNode.isEmbeddedWindow))

const refresh = async (): Promise<void> => {
  refreshing.value = true
  try { await page.refresh() } finally { refreshing.value = false }
}

const { openApplication, openSettings } = useApplicationOpening()

// An install the list reports (another window's, or one that finished while the page polled) that the installed
// applications do not hold yet: read them again, so the card moves from Available to Installed. A package the node
// refused is installed too (autobyteus-816): its card is there already.
watch(() => listing.items.map((item) => item.installedPackageId).filter(Boolean).join('|'), () => {
  const held = (packageId: string) => catalog.value.some((app) => app.packageId === packageId) || unavailable.value.some((app) => app.packageId === packageId)
  const missing = listing.items.some((item) => item.installedPackageId && !held(item.installedPackageId))
  if (missing) void applicationStore.fetchApplications(true)
})

const onFocus = () => { void page.readInstalled() }
onMounted(() => {
  window.addEventListener('focus', onFocus)
  void page.open()
  void nodeStore.initializeRegistry().catch(() => undefined)
})
// Another node binding this window opens the page again for that node.
watch(() => windowNode.bindingRevision, () => { installDialog.value = null; void page.open() })
onBeforeUnmount(() => {
  window.removeEventListener('focus', onFocus)
  page.close()
})
</script>
