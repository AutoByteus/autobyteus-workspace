<template>
  <!-- autobyteus-774 (REQ-010): the application's Folder (Default/Custom, unchanged) as one more row in the shape of the
       run settings card's rows, so Model, Thinking and Folder read as one list. On a phone the two folder choices need
       the full width: the label goes above them. -->
  <div class="flex flex-col gap-1.5 pt-1 sm:flex-row sm:items-start sm:gap-2" data-testid="application-folder-row">
    <span class="flex-shrink-0 text-[0.8125rem] text-gray-900 sm:w-24 sm:pt-1.5">{{ $t('applications.components.applications.ApplicationLaunchSetupPanel.workspaceRootPathLabel') }}</span>
    <ApplicationWorkspaceRootSelector
      class="w-full min-w-0 max-w-2xl flex-1"
      :model-value="modelValue"
      :default-path="defaultPath"
      :disabled="disabled"
      @update:model-value="emit('update:modelValue', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import ApplicationWorkspaceRootSelector from '~/components/applications/setup/ApplicationWorkspaceRootSelector.vue'

defineProps<{
  modelValue: string
  /** The application's own folder, shown as "Default folder". */
  defaultPath: string | null
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()
</script>
