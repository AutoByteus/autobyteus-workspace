<template>
  <!-- The Remove confirmation of any installed application (Settings → Applications' dialog, moved to the Applications
       page by autobyteus-774): its secrets go, its data stays; a folder is not changed. A folder that holds several
       applications is removed as a whole, so the dialog names the folder and every application in it. -->
  <Teleport to="body">
    <div
      v-if="target"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      data-testid="application-remove-overlay"
      @click.self="emit('cancel')"
      @keydown.esc="emit('cancel')"
    >
      <div
        class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="application-remove-title"
        aria-describedby="application-remove-text"
        data-testid="application-remove-dialog"
      >
        <h3 id="application-remove-title" class="text-lg font-semibold text-gray-900">{{ t('applicationsPage.remove.title', { name: target.name }) }}</h3>
        <p id="application-remove-text" class="mt-2 text-sm leading-6 text-gray-600">
          <template v-if="target.kind === 'folderMany'">{{ t('applicationsPage.remove.manyText', { names: joinApplicationNames(target.applications, String(resolvedLocale ?? 'en')) }) }}</template>
          <template v-else>
            {{ t('applicationsPage.remove.text', { name: target.name }) }}
            <template v-if="target.kind === 'folder'"> {{ t('applicationsPage.remove.folderText') }}</template>
          </template>
        </p>
        <div class="mt-6 flex justify-end gap-2">
          <button ref="cancelButton" type="button" class="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" @click="emit('cancel')">{{ t('applicationsPage.dialog.cancel') }}</button>
          <button type="button" class="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2" data-testid="application-remove-confirm" @click="emit('confirm')">{{ t('applicationsPage.remove.confirm') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { joinApplicationNames } from '~/utils/application/applicationNameList'
import type { RemoveTarget } from '~/stores/applicationsPageStore'

const props = defineProps<{ target: RemoveTarget | null }>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()
const { t, resolvedLocale } = useLocalization()
const cancelButton = ref<HTMLButtonElement | null>(null)


watch(() => props.target, async (value) => { if (value) { await nextTick(); cancelButton.value?.focus() } })
</script>
