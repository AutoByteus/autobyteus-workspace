<template>
  <MobileBottomSheet :title="t('runSettings.team.confirm.title')" test-id="mobile-team-confirm" @close="cancel">
    <TeamChangeDetails :confirmation="change.confirmation" mobile />
    <template #footer>
      <div class="flex gap-3 font-semibold">
        <button type="button" data-autofocus class="h-12 rounded-xl border border-slate-300 px-5 text-slate-800 disabled:opacity-50" :disabled="change.saving" @click="cancel">{{ t('runSettings.save.cancel') }}</button>
        <button type="button" class="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 text-white disabled:opacity-50" :disabled="change.saving" @click="emit('confirm')">
          <Icon v-if="change.saving" icon="heroicons:arrow-path" class="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          {{ t('mobile.settings.save') }}
        </button>
      </div>
    </template>
  </MobileBottomSheet>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import MobileBottomSheet from '../MobileBottomSheet.vue'
import TeamChangeDetails from '~/components/run-settings/TeamChangeDetails.vue'
import type { TeamChange } from '~/services/runConfigEditing/teamChange'
const props = defineProps<{ change: TeamChange }>()
const emit = defineEmits<{ cancel: []; confirm: [] }>()
const { t } = useLocalization()
const cancel = () => { if (!props.change.saving) emit('cancel') }
</script>
