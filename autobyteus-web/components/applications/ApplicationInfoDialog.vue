<template>
  <!-- autobyteus-774 (DEC-009/DEC-010): "Info" in the ⋯ of an application installed from
       AutoByteus's list shows only its Version (the installed one, with the newer one when the list has it) and its
       Publisher, both from the signed list. Other installs have neither, so their ⋯ has no Info. Closed with ✕, Esc or a
       click outside; nothing in it changes the application. -->
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" data-testid="application-info-overlay" @click.self="emit('close')">
      <section
        ref="panel"
        class="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl focus:outline-none"
        role="dialog"
        aria-modal="true"
        aria-labelledby="application-info-title"
        tabindex="-1"
        data-testid="application-info-dialog"
        @keydown.esc.prevent="emit('close')"
      >
        <header class="flex items-center gap-4 px-6 pb-4 pt-5">
          <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-base font-semibold tracking-wide text-slate-700" aria-hidden="true">{{ initials }}</span>
          <div class="min-w-0 flex-1">
            <h2 id="application-info-title" class="truncate text-lg font-semibold text-slate-900">{{ application.name }}</h2>
          </div>
          <button
            type="button"
            :aria-label="t('applicationsPage.own.close')"
            :title="t('applicationsPage.own.close')"
            class="-mr-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            @click="emit('close')"
          >
            <Icon icon="heroicons:x-mark" class="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <dl class="mx-6 mb-6 divide-y divide-slate-100 border-t border-slate-100 text-sm" data-testid="application-info-rows">
          <div v-for="row in rows" :key="row.key" class="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2.5" :data-testid="`application-info-${row.key}`">
            <dt class="text-slate-500">{{ row.label }}</dt>
            <dd class="min-w-0 text-slate-900">
              <span :class="row.tabular ? 'tabular-nums' : ''">{{ row.value }}</span>
              <span v-if="row.extra" class="text-slate-400"> · </span><span v-if="row.extra" class="font-medium text-blue-700">{{ row.extra }}</span>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import type { ApplicationCatalogEntry } from '~/stores/applicationStore'
import type { ApplicationListingItem } from '~/types/applicationListing'

const props = defineProps<{
  application: ApplicationCatalogEntry
  initials: string
  listingItem: ApplicationListingItem | null
}>()
const emit = defineEmits<{ close: [] }>()
const { t } = useLocalization()

interface Row { key: string; label: string; value: string; extra?: string; tabular?: boolean }

const rows = computed<Row[]>(() => {
  const list: Row[] = []
  const item = props.listingItem
  if (item?.installedVersion) {
    list.push({
      key: 'version',
      label: t('applicationsPage.info.version'),
      value: item.installedVersion,
      extra: item.updateAvailable && item.version ? t('applicationsPage.info.newer', { version: item.version }) : undefined,
      tabular: true,
    })
  }
  // DEC-010: the publisher of a list application, from the signed list (AutoByteus today; other publishers later).
  if (item?.installedVersion && item.publisher) list.push({ key: 'publisher', label: t('applicationsPage.info.publisher'), value: item.publisher })
  return list
})

const panel = ref<HTMLElement | null>(null)
let returnFocus: HTMLElement | null = null
onMounted(async () => {
  returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  await nextTick()
  panel.value?.focus()
})
onBeforeUnmount(() => { if (returnFocus?.isConnected) returnFocus.focus() })
</script>
