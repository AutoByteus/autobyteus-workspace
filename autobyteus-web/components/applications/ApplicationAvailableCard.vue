<template>
  <!-- autobyteus-774 (REQ-001, REQ-002): an application of AutoByteus's signed list that this node has not installed. Same
       card as an installed one (icon, name, description, footer), not clickable: Install is its one action. Installing…
       or Working… (another window) while the node installs it; the node's reason after a failure, with Install again;
       "Needs a newer AutoByteus" in place of Install when this AutoByteus is too old. Once installed it moves to Installed. -->
  <div
    data-testid="application-available-card"
    :data-listing-id="item.listingId"
    class="flex h-full w-full flex-col rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm"
  >
    <div class="flex flex-1 flex-col">
      <div class="flex items-start gap-4">
        <div class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-slate-700">
          <img
            v-if="item.icon"
            :src="item.icon"
            class="h-full w-full object-cover"
            alt=""
          />
          <span v-else class="text-lg font-semibold tracking-wide" aria-hidden="true">{{ initials }}</span>
        </div>
        <div class="min-w-0 flex-1">
          <h3 class="max-w-full truncate text-lg font-semibold text-slate-900" :lang="shown.lang">{{ shown.name }}</h3>
          <p v-if="meta" class="mt-0.5 truncate text-xs tabular-nums text-slate-500" data-testid="application-available-meta">{{ meta }}</p>
          <p v-if="shown.description" class="mt-2 line-clamp-3 text-sm text-slate-600" :lang="shown.lang">{{ shown.description }}</p>
        </div>
      </div>

      <div
        v-if="failure"
        class="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-800"
        role="alert"
        data-testid="application-available-failed"
      >
        <Icon icon="heroicons:exclamation-circle" class="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
        <span lang="en">{{ failure }}</span>
      </div>
    </div>

    <div class="mt-5 flex min-h-[3.1875rem] items-center justify-end gap-2 border-t border-slate-100 pt-4 text-sm">
      <p v-if="busyLabel" class="flex items-center gap-2 text-sm text-slate-600" role="status" aria-live="polite" data-testid="application-available-busy">
        <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />
        {{ busyLabel }}
      </p>
      <p
        v-else-if="item.madeForOlderAutoByteus"
        class="text-sm text-slate-500"
        :title="$t('applicationsPage.card.madeForOlderTitle', { name: shown.name })"
        data-testid="application-available-made-for-older"
      >
        {{ $t('applicationsPage.card.madeForOlder') }}
      </p>
      <p
        v-else-if="item.needsNewerAutoByteus"
        class="text-sm text-slate-500"
        :title="$t('applicationsPage.card.needsNewerTitle', { name: shown.name })"
        data-testid="application-available-needs-newer"
      >
        {{ item.minimumAutoByteus ? $t('applicationsPage.card.needsMinimum', { minimum: item.minimumAutoByteus }) : $t('applicationsPage.card.needsNewer') }}
      </p>
      <button
        v-else
        type="button"
        data-testid="application-available-install"
        class="inline-flex items-center rounded-md bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="!canInstall"
        @click="$emit('install', item.listingId)"
      >
        {{ $t('applicationsPage.card.install') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import type { ApplicationListingItem } from '~/types/applicationListing'
import { applicationTextOf } from '~/utils/application/applicationText'

const props = defineProps<{ item: ApplicationListingItem; canInstall: boolean; pending: string | null; failure: string | null }>()
defineEmits<{ install: [listingId: string] }>()
const { t: $t, resolvedLocale } = useLocalization()

const shown = computed(() => applicationTextOf(props.item, String(resolvedLocale.value ?? 'en')))
const initials = computed(() => {
  const parts = shown.value.name.trim().split(/\s+/).filter(Boolean).slice(0, 2)
  if (parts.length === 0) return 'AP'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('')
})
/** The version and the publisher, as far as the list has them. */
const meta = computed(() => {
  const { version, publisher } = props.item
  if (version && publisher) return $t('applicationsPage.card.versionBy', { version, publisher })
  return publisher ? $t('applicationsPage.card.by', { publisher }) : version ?? ''
})
const busyLabel = computed(() => {
  if (props.pending === 'install') return $t('applicationsPage.state.installing')
  if (props.pending || props.item.busy) return $t('applicationsPage.state.busy')
  return ''
})
</script>
