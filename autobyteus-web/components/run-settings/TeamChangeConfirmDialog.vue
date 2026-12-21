<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" @keydown.esc.stop.prevent="cancel" @keydown.tab.prevent="cycle">
      <div role="dialog" aria-modal="true" :aria-labelledby="title" :aria-describedby="body" class="max-h-full w-full max-w-md overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
        <h2 :id="title" class="break-words text-lg font-semibold text-gray-900">{{ change.total > 1
          ? t('runSettings.team.confirm.titleOfTeam', { team: change.team, index: change.index, total: change.total })
          : t('runSettings.team.confirm.title') }}</h2>
        <TeamChangeDetails :id="body" :confirmation="change.confirmation" />
        <div class="mt-5 flex justify-end gap-3 text-sm font-medium">
          <button ref="cancelButton" type="button" class="min-h-9 rounded-md border border-gray-300 px-4 text-gray-700 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50" :disabled="change.saving" @click="cancel">{{ t('runSettings.save.cancel') }}</button>
          <button ref="saveButton" type="button" class="flex min-h-9 items-center gap-2 rounded-md bg-indigo-600 px-4 text-white hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50" :disabled="change.saving" @click="emit('confirm')">
            <Icon v-if="change.saving" icon="heroicons:arrow-path" class="h-4 w-4 animate-spin" aria-hidden="true" />
            {{ t('runSettings.save.save') }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { onMounted, ref, useId } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import type { TeamChange } from '~/services/runConfigEditing/teamChange'
import TeamChangeDetails from './TeamChangeDetails.vue'
const props = defineProps<{ change: TeamChange }>()
const emit = defineEmits<{ cancel: []; confirm: [] }>()
const { t } = useLocalization()
const title = useId(), body = useId()
const cancelButton = ref<HTMLButtonElement>(), saveButton = ref<HTMLButtonElement>()
const cancel = () => { if (!props.change.saving) emit('cancel') }
const cycle = () => (document.activeElement === cancelButton.value ? saveButton : cancelButton).value?.focus()
onMounted(() => cancelButton.value?.focus())
</script>
