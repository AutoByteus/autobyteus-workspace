<template>
  <div role="alert" data-testid="windows-folder-refusal" class="my-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-950">
    <strong>{{ t('windowsFolderPick.title') }}</strong>
    <p class="my-1 break-all">{{ path }}</p>
    <p>{{ t('windowsFolderPick.body') }}</p>
    <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1">
      <NuxtLink class="font-medium text-blue-800 underline" to="/settings?section=extensions&extension=computer-engine#shared-folders">{{ t('windowsFolderPick.openList') }}</NuxtLink>
      <button type="button" class="font-medium text-blue-800" @click="emit('again')">{{ t('windowsFolderPick.again') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLocalization } from '~/composables/useLocalization'
defineProps<{ path: string }>()
const emit = defineEmits<{ again: [] }>()
const { t } = useLocalization()
</script>
