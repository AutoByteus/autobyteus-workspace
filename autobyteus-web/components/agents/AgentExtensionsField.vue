<template>
  <fieldset v-if="rows.length || (personal && personalBase)" class="border-t border-gray-200 pt-8" data-test="agent-extensions">
    <legend class="text-xl font-semibold text-gray-900">{{ t('extensions.agent.title') }}</legend>
    <div class="mt-1 flex flex-wrap items-center gap-3">
      <p class="text-sm text-gray-500">{{ t('extensions.agent.help') }}</p>
      <PersonalSettingMark :base="personalBase" :active="Boolean(personal)" :busy="resetting" @reset="$emit('reset')" />
    </div>
    <ul class="mt-3 space-y-2.5">
      <li
        v-for="row in rows"
        :key="row.id"
        class="rounded-lg border"
        :class="row.ticked ? 'border-indigo-400 bg-indigo-50/40' : 'border-gray-300 bg-white'"
        :data-test="`agent-extension-row-${row.id}`"
      >
        <div class="flex items-start gap-3.5 px-4 py-4">
          <input
            :id="`agent-extension-${row.id}`"
            type="checkbox"
            class="mt-1 h-[18px] w-[18px] flex-shrink-0 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            :checked="row.ticked"
            :disabled="!row.ticked && row.status !== null"
            :aria-describedby="`agent-extension-text-${row.id}`"
            :data-test="`agent-extension-check-${row.id}`"
            @change="tick(row.id, ($event.target as HTMLInputElement).checked)"
          />
          <div class="min-w-0 flex-1">
            <label
              :for="`agent-extension-${row.id}`"
              class="block text-base font-semibold"
              :class="row.status === null ? 'text-gray-800' : 'text-gray-400'"
              :lang="row.lang"
            >{{ row.name }}</label>
            <p
              :id="`agent-extension-text-${row.id}`"
              class="text-sm"
              :class="row.status === null ? 'text-gray-600' : 'text-gray-400'"
              :lang="row.status === null ? row.lang : undefined"
              :data-test="`agent-extension-text-${row.id}`"
            >{{ row.status ?? row.description }}</p>
          </div>
          <button
            v-if="row.status === null && row.summary"
            type="button"
            class="inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded pt-0.5 text-[13px] font-semibold text-indigo-600 hover:text-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            :aria-expanded="isOpen(row)"
            :aria-controls="`agent-extension-details-${row.id}`"
            :aria-label="t('extensions.agent.details', { name: row.name, summary: row.summary })"
            :data-test="`agent-extension-expand-${row.id}`"
            @click="opened[row.id] = !isOpen(row)"
          >
            {{ row.summary }}
            <Icon :icon="isOpen(row) ? 'heroicons:chevron-up-20-solid' : 'heroicons:chevron-down-20-solid'" class="h-4 w-4" aria-hidden="true" />
          </button>
          <span v-else-if="row.summary" class="flex-shrink-0 whitespace-nowrap pt-0.5 text-[13px] font-semibold text-gray-400">{{ row.summary }}</span>
        </div>
        <ExtensionKitChips
          v-if="row.status === null && row.summary && isOpen(row)"
          :id="`agent-extension-details-${row.id}`"
          class="border-t border-indigo-100 py-3 pl-[50px] pr-4"
          :kit="row"
        />
      </li>
    </ul>
  </fieldset>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive } from 'vue'
import { Icon } from '@iconify/vue'
import ExtensionKitChips from '~/components/agents/ExtensionKitChips.vue'
import PersonalSettingMark from '~/components/definitions/PersonalSettingMark.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { extensionTextOf, type ExtensionItem } from '~/types/extensions'
import type { PersonalSettingsBase } from '~/types/personalSettings'
import { bringsAgentKit, extensionKitCounts, extensionUnusableText } from '~/utils/extensionKit'

/**
 * The agent editor's "Extensions": the installed extensions that give agents something, and the ticked ones that are
 * not there. The agent keeps the ticked ids in the order ticked; one that is off or not installed stays ticked and can
 * be unticked, not newly ticked.
 */
const props = defineProps<{
  modelValue: string[]
  personalBase?: PersonalSettingsBase | null
  personal?: boolean
  resetting?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [ids: string[]]; reset: [] }>()
const { t, resolvedLocale } = useLocalization()
const store = useExtensionsStore()
/** The rows the user opened or closed; a ticked one is open until then, so it shows what the agent gets. */
const opened = reactive<Record<string, boolean>>({})

onMounted(() => { void store.readList() })

type Row = {
  id: string; name: string; description: string; lang: string; ticked: boolean
  /** Why the agent cannot use it now; null when it can. */
  status: string | null
  summary: string
  agentTools: string[]; agentSkills: string[]
}

const rowOf = (item: ExtensionItem): Row => {
  const shown = extensionTextOf(item, String(resolvedLocale.value ?? 'en'))
  return {
    id: item.id, name: shown.name, description: shown.description, lang: shown.lang,
    ticked: props.modelValue.includes(item.id),
    status: extensionUnusableText(t, store.list, item.id),
    summary: extensionKitCounts(t, item).join(t('extensions.kit.separator')),
    agentTools: item.agentTools, agentSkills: item.agentSkills,
  }
}

const rows = computed<Row[]>(() => {
  const listed = store.items.filter((item) => props.modelValue.includes(item.id)
    || (bringsAgentKit(item) && (item.state === 'installed' || item.state === 'updating')))
  // A ticked extension the node's list does not name, also while there is no list, is shown by its id.
  const unknown = props.modelValue.filter((id) => !store.items.some((item) => item.id === id)).map((id): Row => ({
    id, name: id, description: '', lang: 'en', ticked: true,
    status: extensionUnusableText(t, store.list, id), summary: '', agentTools: [], agentSkills: [],
  }))
  return [...listed.map(rowOf), ...unknown]
})

const isOpen = (row: Row): boolean => opened[row.id] ?? row.ticked

const tick = (id: string, ticked: boolean): void => {
  const others = props.modelValue.filter((other) => other !== id)
  emit('update:modelValue', ticked ? [...others, id] : others)
}
</script>
