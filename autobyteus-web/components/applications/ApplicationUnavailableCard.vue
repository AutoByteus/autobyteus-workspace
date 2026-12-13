<template>
  <!-- autobyteus-816 (UC-001..UC-006, UC-013): an installed application the node refused. It stays in Installed with
       its name, its version when known, a neutral tile (a refused package's icon is not trusted), why it does not open
       and what to do: Update to x when AutoByteus's list has a version this node runs (the page's own update), else
       the plain words of the design's Words table. An owner window also gets the ⋯ Remove… (when the install can be
       removed) and the node's message under Details. No Open, no running state. -->
  <div
    data-testid="application-unavailable-card"
    :data-application-id="application.id"
    :data-refusal="application.refusal"
    class="relative flex h-full w-full flex-col rounded-xl border border-slate-200 bg-slate-50 p-5 text-left shadow-none"
  >
    <div class="flex flex-1 flex-col">
      <div class="flex items-start gap-4">
        <ApplicationIconTile :application="{ name: application.name, iconAssetPath: null }" size="card" class="grayscale opacity-60" />

        <div class="min-w-0 flex-1" :class="canRemove ? 'pr-7' : ''">
          <h3 class="max-w-full truncate text-lg font-semibold text-slate-500">{{ application.name }}</h3>
          <p v-if="application.installedVersion" class="mt-0.5 truncate text-xs tabular-nums text-slate-500" data-testid="application-unavailable-version">
            {{ $t('applicationsPage.unavailable.version', { version: application.installedVersion }) }}
          </p>
          <p class="mt-2 flex items-start gap-1.5 text-sm leading-5 text-amber-800" data-testid="application-unavailable-reason">
            <Icon icon="heroicons:exclamation-triangle-20-solid" class="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <span>
              <template v-if="application.refusal === 'MADE_FOR_OLDER_AUTOBYTEUS'">
                <span class="font-semibold">{{ $t('applicationsPage.unavailable.needsUpdate') }}</span>
                {{ $t('applicationsPage.unavailable.madeForOlder') }}
              </template>
              <span v-else-if="application.refusal === 'NEEDS_NEWER_AUTOBYTEUS'" class="font-semibold">{{ $t('applicationsPage.unavailable.needsNewer') }}</span>
              <span v-else class="font-semibold">{{ $t('applicationsPage.unavailable.invalid') }}</span>
            </span>
          </p>
        </div>

        <ApplicationCardMenu
          v-if="canRemove"
          class="!absolute right-3 top-3"
          :name="application.name"
          :can-info="false"
          :can-reload="false"
          :can-remove="true"
          :together="together"
          :disabled="Boolean(busyLabel)"
          @remove="$emit('remove', application)"
        />
      </div>

      <!-- What the node said after an update or remove failed (owner window) -->
      <div
        v-if="owner && failure"
        class="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-800"
        role="alert"
        data-testid="application-unavailable-failed"
      >
        <Icon icon="heroicons:exclamation-circle" class="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
        <span lang="en">{{ failure }}</span>
      </div>

      <!-- The node's message, for the owner only (it may name this computer's folders) -->
      <details v-if="owner && application.detail" class="mt-3 text-sm text-slate-600" :open="application.refusal === 'INVALID'" data-testid="application-unavailable-details">
        <summary class="cursor-pointer select-none text-xs font-medium text-slate-500 hover:text-slate-700">{{ $t('applicationsPage.unavailable.details') }}</summary>
        <p lang="en" class="mt-1.5 whitespace-pre-wrap break-words rounded-md bg-slate-50 px-2.5 py-2 font-mono text-xs leading-5 text-slate-700" data-testid="application-unavailable-detail">{{ application.detail }}</p>
      </details>
    </div>

    <div class="mt-5 flex min-h-[3.1875rem] flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-sm">
      <p v-if="busyLabel" class="flex items-center gap-2 text-sm text-slate-600" role="status" aria-live="polite" data-testid="application-unavailable-busy">
        <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />
        {{ busyLabel }}
      </p>
      <button
        v-else-if="remedy === 'update'"
        type="button"
        data-testid="application-unavailable-update"
        class="inline-flex items-center rounded-md bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        @click="$emit('update', listingItem!.listingId)"
      >
        {{ $t('applicationsPage.card.updateTitle', { version: listingItem?.version ?? '' }) }}
      </button>
      <p v-else-if="remedy" class="text-sm leading-5 text-slate-600" data-testid="application-unavailable-remedy">{{ $t(`applicationsPage.unavailable.${remedy}`) }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import ApplicationCardMenu from '~/components/applications/ApplicationCardMenu.vue'
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue'
import { useLocalization } from '~/composables/useLocalization'
import type { UnavailableApplication } from '~/stores/applicationStore'
import type { PackageAction } from '~/stores/applicationsPageStore'
import type { ApplicationListingItem } from '~/types/applicationListing'

const props = withDefaults(defineProps<{
  application: UnavailableApplication
  /** This window may update and remove on its node. */
  owner?: boolean
  /** The list's entry for this install (owner window): `installedPackageId` is this application's package. */
  listingItem?: ApplicationListingItem | null
  /** AutoByteus's list for this window: read and verified, read but unverified or unreachable, or not read yet. */
  listState?: 'verified' | 'unavailable' | 'loading'
  /** The names of every application of this install, runnable or refused. */
  together?: string[]
  listingPending?: string | null
  packagePending?: PackageAction | null
  failure?: string | null
}>(), {
  owner: false, listingItem: null, listState: 'loading', together: () => [], listingPending: null, packagePending: null, failure: null,
})

defineEmits<{
  (e: 'update', listingId: string): void
  (e: 'remove', application: UnavailableApplication): void
}>()

const { t: $t } = useLocalization()

const canRemove = computed(() => props.owner && props.application.removable)

/**
 * The Words table's desktop remedy: 'update' is the button; any other value names its text. Null while AutoByteus's
 * list is still being read (it decides between the button and the words), and for an INVALID install (Details says why).
 */
const remedy = computed((): 'update' | 'ownerCanUpdate' | 'updateAutoByteus' | 'newerFile' | 'newerFolder' | 'notOutYet' | 'cannotCheck' | null => {
  const application = props.application
  if (!props.owner) return 'ownerCanUpdate'
  if (application.sourceKind === 'BUILT_IN' || application.refusal === 'NEEDS_NEWER_AUTOBYTEUS') return 'updateAutoByteus'
  if (application.refusal === 'INVALID') return null
  if (application.sourceKind === 'FILE') return 'newerFile'
  if (application.sourceKind === 'LOCAL_PATH') return 'newerFolder'
  if (props.listState === 'unavailable') return 'cannotCheck'
  if (props.listState !== 'verified') return null
  return props.listingItem?.updateAvailable ? 'update' : 'notOutYet'
})

const busyLabel = computed(() => {
  if (!props.owner) return ''
  const pending = props.packagePending ?? props.listingPending
  if (!pending && props.listingItem?.busy) {
    // A verified update button becomes the same status on a poll as on a click (Words, UC-001).
    return remedy.value === 'update' ? $t('applicationsPage.state.updating') : $t('applicationsPage.state.busy')
  }
  switch (pending) {
    case null: return ''
    case 'update': return $t('applicationsPage.state.updating')
    case 'remove': return $t('applicationsPage.state.removing')
    default: return $t('applicationsPage.state.busy')
  }
})
</script>
