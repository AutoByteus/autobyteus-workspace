<template>
  <!-- autobyteus-732 (REQ-005): a running application shows "Running" with Stop and Enter (Enter goes
       straight into full mode, REQ-006); otherwise the card opens the application's page ("Open"). The whole card still
       opens the page.
       autobyteus-774 (REQ-001..REQ-004): the installed card also holds what Settings → Applications did, for an owner window:
       where it came from (a folder or a file), "Update to x" in the footer, Reload and Remove… in its ⋯, the busy state
       (Updating…, Removing…, Reloading…, Working…), the node's reason after a failure, and the lines for an update that
       needs a newer AutoByteus and an application no longer in the list. The footer sits at the card's bottom, so the
       footers of a row line up. -->
  <div
    data-testid="application-card"
    :data-application-id="application.id"
    :data-running="isRunning ? 'true' : 'false'"
    class="group relative flex h-full w-full flex-col rounded-xl border bg-white p-5 text-left shadow-sm transition-all duration-200"
    :class="[isRunning ? 'border-emerald-200' : 'border-slate-200', busyLabel ? '' : (isRunning ? 'hover:border-emerald-300 hover:shadow-md' : 'hover:border-slate-300 hover:shadow-md')]"
  >
    <button
      type="button"
      class="absolute inset-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-default"
      :aria-label="$t('applications.fullMode.openPageAria', { name: application.name })"
      :disabled="Boolean(busyLabel)"
      @click="$emit('open', application.id)"
    ></button>

    <div class="flex flex-1 flex-col">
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
          <div class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1" :class="hasMenu ? 'pr-7' : ''">
            <h3 class="max-w-full truncate text-lg font-semibold text-slate-900">{{ application.name }}</h3>
            <ApplicationRunningChip :application-id="application.id" />
          </div>
          <p v-if="sourceLabel" class="mt-0.5 truncate text-xs tabular-nums text-slate-500" :title="sourceTitle" data-testid="application-card-source">{{ sourceLabel }}</p>
          <p class="mt-2 line-clamp-3 text-sm text-slate-600">{{ descriptionText }}</p>
        </div>

        <ApplicationCardMenu
          v-if="hasMenu"
          class="!absolute right-3 top-3"
          :name="application.name"
          :can-info="canInfo"
          :can-reload="canReload"
          :can-remove="canRemove"
          :together="together"
          :disabled="Boolean(busyLabel)"
          @info="infoOpen = true"
          @reload="$emit('reload', application.packageId)"
          @remove="$emit('remove', application)"
        />
        <ApplicationInfoDialog
          v-if="infoOpen"
          :application="application"
          :initials="initials"
          :listing-item="listingItem"
          @close="infoOpen = false"
        />
      </div>

      <!-- What the node said about this application (owner window) -->
      <div
        v-if="failure"
        class="relative z-10 mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-800"
        role="alert"
        data-testid="application-card-failed"
      >
        <Icon icon="heroicons:exclamation-circle" class="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
        <span class="min-w-0 break-words">
          <span lang="en">{{ failure }}</span>
          <span v-if="failureKept" class="mt-1 block text-red-700" data-testid="application-card-still-installed">{{ failureKept }}</span>
        </span>
      </div>
      <p v-else-if="updateNeedsNewer" class="mt-4 text-sm leading-5 text-slate-500" data-testid="application-card-update-needs-newer">
        {{ $t('applicationsPage.card.updateNeedsNewerText', { version: listingItem?.version ?? '' }) }}
      </p>
      <p v-else-if="notListed" class="mt-4 text-sm leading-5 text-slate-500" data-testid="application-card-not-listed">
        {{ $t('applicationsPage.card.notListed') }}
      </p>
    </div>

    <div class="mt-5 flex min-h-[3.1875rem] flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-sm">
      <div class="flex min-w-0 items-center">
        <p v-if="busyLabel" class="flex items-center gap-2 text-sm text-slate-600" role="status" aria-live="polite" data-testid="application-card-busy">
          <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />
          {{ busyLabel }}
        </p>
        <p v-else-if="mark" class="flex items-center gap-1.5 text-sm font-medium text-emerald-700" role="status" data-testid="application-card-mark">
          <Icon icon="heroicons:check-circle-20-solid" class="h-4 w-4 text-emerald-500" aria-hidden="true" />
          {{ $t(`applicationsPage.mark.${mark}`) }}
        </p>
        <button
          v-else-if="canUpdate"
          type="button"
          data-testid="application-card-update"
          :title="$t('applicationsPage.card.updateTitle', { version: listingItem?.version ?? '' })"
          :aria-label="$t('applicationsPage.card.updateTitle', { version: listingItem?.version ?? '' })"
          class="relative z-10 inline-flex items-center rounded-md border border-blue-200 bg-white px-3 py-1.5 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60"
          @click="$emit('update', listingItem!.listingId)"
        >
          {{ $t('applicationsPage.card.update') }}
          <span class="ml-1 tabular-nums">{{ listingItem?.version }}</span>
        </button>
      </div>

      <div class="ml-auto flex items-center gap-2">
        <template v-if="isRunning">
          <button
            type="button"
            data-testid="application-card-stop"
            class="relative z-10 inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
            :disabled="isStopping || Boolean(busyLabel)"
            @click="host.requestStop(application.id)"
          >
            {{ isStopping ? $t('applications.fullMode.stopping') : $t('applications.fullMode.stop') }}
          </button>
          <button
            type="button"
            data-testid="application-card-enter"
            class="relative z-10 inline-flex items-center rounded-md bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            :disabled="isStopping || Boolean(busyLabel)"
            @click="enterApplication(application.id)"
          >
            {{ $t('applications.fullMode.enter') }}
          </button>
        </template>
        <!-- Just installed here: Open is the card's button, so the next step is plain. -->
        <button
          v-else-if="mark === 'installed' || mark === 'replaced'"
          type="button"
          data-testid="application-card-open-button"
          class="relative z-10 inline-flex items-center rounded-md bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          @click="$emit('open', application.id)"
        >
          {{ $t('applications.components.applications.ApplicationCard.continue') }}
        </button>
        <span
          v-else
          class="font-semibold transition-colors"
          :class="busyLabel ? 'text-slate-400' : 'text-blue-700 group-hover:text-blue-800'"
        >
          {{ $t('applications.components.applications.ApplicationCard.continue') }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import ApplicationCardMenu from '~/components/applications/ApplicationCardMenu.vue'
import ApplicationInfoDialog from '~/components/applications/ApplicationInfoDialog.vue'
import ApplicationRunningChip from '~/components/applications/ApplicationRunningChip.vue'
import { useApplicationEntry } from '~/composables/useApplicationEntry'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useLocalization } from '~/composables/useLocalization'
import type { ApplicationCatalogEntry } from '~/stores/applicationStore'
import type { ApplicationPackageListItem } from '~/stores/applicationPackagesStore'
import type { CardMark, PackageAction } from '~/stores/applicationsPageStore'
import type { ApplicationListingItem } from '~/types/applicationListing'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { resolveApplicationAssetUrl } from '~/utils/application/applicationAssetUrl'

const props = withDefaults(defineProps<{
  application: ApplicationCatalogEntry
  /** This window may install, update and remove on its node. */
  owner?: boolean
  pkg?: ApplicationPackageListItem | null
  listingItem?: ApplicationListingItem | null
  /** The names of every application of this install (a folder may hold several). */
  together?: string[]
  /** A request on this card: the listing's (install, update, remove) or the page's (reload, remove). */
  listingPending?: string | null
  packagePending?: PackageAction | null
  failure?: string | null
  /** The failed action was an update (the installed version still works). */
  failedUpdate?: boolean
  mark?: CardMark | null
  /** The list was read and verified just now. */
  listVerified?: boolean
}>(), {
  owner: false, pkg: null, listingItem: null, together: () => [], listingPending: null, packagePending: null,
  failure: null, failedUpdate: false, mark: null, listVerified: false,
})

defineEmits<{
  (e: 'open', applicationId: string): void
  (e: 'update', listingId: string): void
  (e: 'reload', packageId: string): void
  (e: 'remove', application: ApplicationCatalogEntry): void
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

const source = computed(() => props.pkg?.sourceKind ?? null)
// Only list applications have a version (the listing's installedVersion); a file or folder install says where it came
// from instead.
const sourceLabel = computed(() => {
  if (!props.owner) return ''
  if (source.value === 'LOCAL_PATH') return $t('applicationsPage.card.fromFolder')
  if (source.value === 'FILE') return $t('applicationsPage.card.fromFile')
  // DEC-009: an installed card shows the version only; the publisher is on the Available card and in the list itself.
  return props.listingItem?.installedVersion ?? ''
})
const sourceTitle = computed(() => (source.value === 'LOCAL_PATH' ? props.pkg?.sourceSummary ?? '' : props.pkg?.fileName ?? ''))
const canReload = computed(() => source.value === 'LOCAL_PATH')
const canRemove = computed(() => Boolean(props.pkg?.isRemovable) && source.value !== 'BUILT_IN')
// DEC-009/DEC-010: Info only for an application from AutoByteus's list (it has a version and a publisher).
const canInfo = computed(() => props.owner && Boolean(props.listingItem?.installedVersion))
const hasMenu = computed(() => props.owner && (canInfo.value || canReload.value || canRemove.value))
const infoOpen = ref(false)
const canUpdate = computed(() => props.owner && Boolean(props.listingItem?.updateAvailable))
const updateNeedsNewer = computed(() => props.owner && Boolean(props.listingItem?.needsNewerAutoByteus) && props.listingItem?.installedPackageId !== null && props.listingItem?.version !== props.listingItem?.installedVersion)
/** Said only when the list was read and verified: an unreachable or unverified list does not show what it holds. */
const notListed = computed(() => props.owner && props.listVerified && props.listingItem !== null && props.listingItem.version === null)
const failureKept = computed(() => {
  if (!props.failedUpdate) return ''
  return props.listingItem?.installedVersion
    ? $t('applicationsPage.card.stillInstalled', { version: props.listingItem.installedVersion })
    : $t('applicationsPage.card.stillInstalledPlain')
})
const busyLabel = computed(() => {
  const action = props.packagePending ?? props.listingPending ?? (props.listingItem?.busy ? 'busy' : null)
  switch (action) {
    case null: return ''
    case 'update': return $t('applicationsPage.state.updating')
    case 'remove': return $t('applicationsPage.state.removing')
    case 'reload': return $t('applicationsPage.state.reloading')
    case 'install': return $t('applicationsPage.state.installing')
    default: return $t('applicationsPage.state.busy')
  }
})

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
