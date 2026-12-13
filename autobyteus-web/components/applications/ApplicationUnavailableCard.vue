<template>
  <!-- The neutral tile never loads an asset from the refused package. -->
  <div
    data-testid="application-unavailable-card"
    :data-application-id="application.id"
    :data-refusal="application.refusal"
    class="relative flex h-full w-full flex-col rounded-xl border border-slate-200 bg-slate-100 p-5 text-left shadow-none"
  >
    <div class="flex flex-1 flex-col">
      <div class="flex items-start gap-4">
        <ApplicationIconTile :application="{ name: application.name, iconAssetPath: null }" size="card" class="!bg-slate-200 !text-slate-500" />

        <div class="min-w-0 flex-1" :class="canRemove ? 'pr-7' : ''">
          <div class="flex min-w-0 items-center gap-1">
            <h3 class="min-w-0 truncate text-lg font-semibold text-slate-600">{{ application.name }}</h3>
            <ApplicationRefusalInfo :sentences="sentences" :detail="owner ? application.detail : null" />
          </div>
          <!-- SR-007f: the working card's subtitle rule (ApplicationCard.sourceLabel) -->
          <p v-if="sourceLabel" class="mt-0.5 truncate text-xs tabular-nums text-slate-600" :title="application.sourceKind === 'FILE' ? application.fileName ?? '' : ''" data-testid="application-unavailable-version">
            {{ sourceLabel }}
          </p>
        </div>

        <ApplicationCardMenu
          v-if="canRemove"
          class="!absolute right-3 top-3"
          :name="application.name"
          muted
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

    </div>

    <div class="mt-5 flex min-h-[3.1875rem] flex-wrap items-center gap-2 border-t border-slate-200 pt-4 text-sm">
      <p v-if="busyLabel" class="flex items-center gap-2 text-sm text-slate-600" role="status" aria-live="polite" data-testid="application-unavailable-busy">
        <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />
        {{ busyLabel }}
      </p>
      <!-- SR-008g: the working card's own Update button (outlined white, the only thing on the card that is not grey),
           shown only when clicking it acts now for this viewer. Otherwise the footer is empty; the info icon says why. -->
      <button
        v-else-if="decision.action"
        type="button"
        :data-testid="`application-unavailable-${decision.action}`"
        :aria-label="decision.action === 'update' ? $t('applicationsPage.card.updateTitle', { version: listingItem?.version ?? '' }) : undefined"
        class="relative z-10 inline-flex items-center rounded-md border border-blue-200 bg-white px-3 py-1.5 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        @click="onClick"
      >
        {{ buttonText }}
        <span v-if="buttonVersion" class="ml-1 tabular-nums">{{ buttonVersion }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import ApplicationCardMenu from '~/components/applications/ApplicationCardMenu.vue'
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue'
import ApplicationRefusalInfo from '~/components/applications/ApplicationRefusalInfo.vue'
import { useApplicationRefusalReason } from '~/composables/useApplicationRefusalReason'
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

const emit = defineEmits<{
  (e: 'update', listingId: string): void
  (e: 'reinstall', application: UnavailableApplication): void
  (e: 'update-autobyteus'): void
  (e: 'remove', application: UnavailableApplication): void
}>()

const { t: $t } = useLocalization()

const canRemove = computed(() => props.owner && props.application.removable)
/** SR-007f: as the working card: a folder or file install says where it came from, a listing app shows its version, a
 *  window without the owner's rights shows nothing. */
const sourceLabel = computed(() => {
  if (!props.owner) return ''
  if (props.application.sourceKind === 'LOCAL_PATH') return $t('applicationsPage.card.fromFolder')
  if (props.application.sourceKind === 'FILE') return $t('applicationsPage.card.fromFile')
  return props.application.installedVersion ?? ''
})

type Decision =
  | { action: 'update' | 'reinstall' | 'updateAutoByteus' }
  | { action: null; blocked: 'ownerOnly' | 'cannotReachList' | 'noLongerListed' | 'notOutYet' | null }

/** SR-009: only a verified offer can act. The node orders versions; the card only tests equality. */
const decide = ({ application, listingItem, listState, owner }: Pick<typeof props, 'application' | 'listingItem' | 'listState' | 'owner'>): Decision => {
  if (!owner) return { action: null, blocked: 'ownerOnly' }
  if (application.refusal === 'NEEDS_NEWER_AUTOBYTEUS' || application.sourceKind === 'BUILT_IN') {
    return { action: 'updateAutoByteus' }
  }
  if (application.sourceKind !== 'LISTING') return { action: 'reinstall' }
  if (listState === 'loading') return { action: null, blocked: null }
  if (listState !== 'verified') return { action: null, blocked: 'cannotReachList' }
  if (!listingItem?.version) return { action: null, blocked: 'noLongerListed' }
  if (listingItem.updateAvailable) return { action: 'update' }
  const runnable = !listingItem.needsNewerAutoByteus && !listingItem.madeForOlderAutoByteus
  if (application.refusal === 'INVALID' && runnable && listingItem.version === application.installedVersion) {
    return { action: 'reinstall' }
  }
  return { action: null, blocked: 'notOutYet' }
}
const decision = computed(() => decide(props))

const minimum = computed(() => props.owner && props.application.sourceKind === 'LISTING' && props.listState === 'verified'
  ? props.listingItem?.minimumAutoByteus : null)
const reason = useApplicationRefusalReason()
const sentences = computed(() => {
  const first = reason(props.application.refusal, minimum.value)
  const choice = decision.value
  return choice.action === null && choice.blocked
    ? [first, $t(`applicationsPage.unavailable.reason.${choice.blocked}`)] : [first]
})
const buttonText = computed(() => {
  switch (decision.value.action) {
    case 'update': return $t('applicationsPage.card.update')
    case 'updateAutoByteus': return $t('applicationsPage.unavailable.updateAutoByteus')
    case 'reinstall': return $t('applicationsPage.unavailable.reinstall')
  }
})
const buttonVersion = computed(() => {
  if (decision.value.action === 'update') return props.listingItem?.version
  if (decision.value.action === 'updateAutoByteus' && minimum.value) return `${minimum.value}+`
  return ''
})
const onClick = () => {
  switch (decision.value.action) {
    case 'update': emit('update', props.listingItem!.listingId); break
    case 'updateAutoByteus': emit('update-autobyteus'); break
    case 'reinstall': emit('reinstall', props.application); break
  }
}

const busyLabel = computed(() => {
  if (!props.owner) return ''
  const pending = props.packagePending ?? props.listingPending
  if (!pending && props.listingItem?.busy) {
    if (decision.value.action === 'update') return $t('applicationsPage.state.updating')
    if (decision.value.action === 'reinstall') return $t('applicationsPage.unavailable.reinstalling')
    return $t('applicationsPage.state.busy')
  }
  switch (pending) {
    case null: return ''
    case 'update': return $t('applicationsPage.state.updating')
    case 'reload':
    case 'reinstall': return $t('applicationsPage.unavailable.reinstalling')
    case 'remove': return $t('applicationsPage.state.removing')
    default: return $t('applicationsPage.state.busy')
  }
})
</script>
