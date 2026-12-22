<template>
  <div class="break-words" :class="mobile ? 'px-4 pb-2 text-[0.9375rem] text-slate-600' : 'mt-2 text-sm text-gray-600'">
    <p>{{ lead }}</p>
    <h3 class="mt-5 text-xs font-medium text-gray-500" :class="{ 'uppercase tracking-wide': mobile }">{{ t('runSettings.team.confirm.overridden') }}</h3>
    <ul class="mt-2 space-y-2">
      <li v-for="row in confirmation.overridden" :key="row.address" class="flex items-center gap-2.5">
        <span v-if="!mobile" class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-100" aria-hidden="true">{{ initialsFor(name(row.address)) }}</span>
        <div class="min-w-0">
          <div class="truncate font-medium text-gray-900">{{ name(row.address) }}</div>
          <div :class="mobile ? 'text-sm text-slate-500' : 'text-xs text-gray-500'">{{ settingSummary(row.selection) }}</div>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { initialsFor } from '~/utils/chat/chatComposerMenus'
import { useLocalization } from '~/composables/useLocalization'
import type { TeamChange } from '~/services/runConfigEditing/teamChange'
import { useRunSettingsPresentation } from './useRunSettingsPresentation'
const props = defineProps<{ confirmation: TeamChange['confirmation']; mobile?: boolean }>()
const { t } = useLocalization()
const { settingSummary, ensureCatalog } = useRunSettingsPresentation()
// A replaced setting may belong to a different runtime than the one the open card loaded.
watch(() => props.confirmation, ({ setting, overridden }) => {
  for (const runtime of new Set([setting.runtimeKind, ...overridden.map(row => row.selection.runtimeKind)])) ensureCatalog(runtime)
}, { immediate: true })
const name = (address: string) => address.split('/').at(-1) ?? address
const lead = computed(() => {
  const { setting, kept } = props.confirmation
  const label = settingSummary(setting)
  return kept.length ? t('runSettings.team.confirm.leadExcept', { setting: label, names: kept.map(name).join(', ') })
    : t('runSettings.team.confirm.lead', { setting: label })
})
</script>
