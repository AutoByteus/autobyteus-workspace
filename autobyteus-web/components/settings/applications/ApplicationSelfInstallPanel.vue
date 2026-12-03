<template>
  <section class="rounded-xl border border-gray-200 bg-white shadow-sm" aria-labelledby="application-self-title" data-testid="application-self-install">
    <div class="p-5">
      <h3 id="application-self-title" class="text-lg font-semibold text-gray-900">{{ t('applicationsSettings.self.title') }}</h3>
      <p class="mt-1 max-w-2xl text-sm leading-6 text-gray-600">{{ t('applicationsSettings.self.lead') }}</p>
    </div>

    <!-- From a folder (developers) -->
    <div class="border-t border-gray-100 p-5">
      <h4 class="text-sm font-semibold text-gray-900">{{ t('applicationsSettings.folder.title') }}</h4>
      <p class="mt-1 max-w-2xl text-sm leading-6 text-gray-600">{{ t('applicationsSettings.folder.text') }}</p>
      <label class="mt-3 block text-sm font-medium text-gray-700" for="application-folder-path">{{ t('applicationsSettings.folder.label') }}</label>
      <div class="mt-1 flex gap-2">
        <input
          id="application-folder-path"
          v-model.trim="folderPath"
          type="text"
          class="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          :placeholder="t('applicationsSettings.folder.placeholder')"
          :disabled="packages.loading"
          data-testid="application-folder-input"
          @keyup.enter="installFolder"
        />
        <button
          type="button"
          class="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="packages.loading || folderPath.length === 0"
          data-testid="application-folder-install"
          @click="installFolder"
        >{{ packages.loading && folderPath ? t('applicationsSettings.working') : t('applicationsSettings.folder.install') }}</button>
      </div>
    </div>

    <!-- From a file someone sent -->
    <div class="border-t border-gray-100 p-5">
      <h4 class="text-sm font-semibold text-gray-900">{{ t('applicationsSettings.file.title') }}</h4>
      <p class="mt-1 max-w-2xl text-sm leading-6 text-gray-600">{{ t('applicationsSettings.file.text') }}</p>
      <input ref="fileInput" type="file" accept=".gz,.tgz,application/gzip,application/x-gzip" class="sr-only" tabindex="-1" data-testid="application-file-input" @change="chooseFile" />
      <button
        type="button"
        class="mt-3 rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="packages.loading || chosen !== null"
        data-testid="application-file-choose"
        @click="fileInput?.click()"
      >{{ t('applicationsSettings.file.choose') }}</button>

      <!-- the warning before anything is installed (REQ-016) -->
      <div v-if="chosen && !replaceFor" class="mt-3 max-w-2xl rounded-lg border border-amber-200 bg-amber-50 p-4" role="alertdialog" aria-labelledby="application-file-warning-title" aria-describedby="application-file-warning-text" data-testid="application-file-warning">
        <p id="application-file-warning-title" class="text-sm font-semibold text-amber-900">{{ t('applicationsSettings.file.warningTitle') }}</p>
        <p id="application-file-warning-text" class="mt-1 text-sm leading-6 text-amber-900">{{ t('applicationsSettings.file.warning', { fileName: chosen.name }) }}</p>
        <div class="mt-3 flex gap-2">
          <button type="button" class="rounded-md border border-amber-300 bg-white px-3.5 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500" data-testid="application-file-cancel" @click="clearChosen">{{ t('applicationsSettings.dialog.cancel') }}</button>
          <button type="button" class="rounded-md bg-amber-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:opacity-60" :disabled="packages.loading" data-testid="application-file-install" @click="installChosen(false)">{{ packages.loading ? t('applicationsSettings.working') : t('applicationsSettings.file.install') }}</button>
        </div>
      </div>

      <!-- the same application is already installed from a file: replace only after a confirmation (REQ-016) -->
      <div v-if="chosen && replaceFor" class="mt-3 max-w-2xl rounded-lg border border-blue-200 bg-blue-50 p-4" role="alertdialog" aria-labelledby="application-file-replace-title" aria-describedby="application-file-replace-text" data-testid="application-file-replace">
        <p id="application-file-replace-title" class="text-sm font-semibold text-blue-900">{{ t('applicationsSettings.file.replaceTitle', { name: replaceFor }) }}</p>
        <p id="application-file-replace-text" class="mt-1 text-sm leading-6 text-blue-900">{{ t('applicationsSettings.file.replaceText', { name: replaceFor }) }}</p>
        <div class="mt-3 flex gap-2">
          <button type="button" class="rounded-md border border-blue-300 bg-white px-3.5 py-2 text-sm font-medium text-blue-900 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="application-file-replace-cancel" @click="clearChosen">{{ t('applicationsSettings.dialog.cancel') }}</button>
          <button type="button" class="rounded-md bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60" :disabled="packages.loading" data-testid="application-file-replace-confirm" @click="installChosen(true)">{{ packages.loading ? t('applicationsSettings.working') : t('applicationsSettings.file.replace') }}</button>
        </div>
      </div>
    </div>

    <p v-if="problem" class="mx-5 mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-800" role="alert" lang="en" data-testid="application-self-error">{{ problem }}</p>
    <p v-else-if="done" class="mx-5 mb-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm leading-5 text-green-800" role="status" data-testid="application-self-done">{{ done }}</p>

    <!-- what was installed this way -->
    <div class="border-t border-gray-100">
      <ul v-if="rows.length" class="divide-y divide-gray-100" data-testid="application-self-rows">
        <li v-for="row in rows" :key="row.packageId" class="flex items-center justify-between gap-4 px-5 py-3" :data-testid="`application-row-${row.sourceKind.toLowerCase()}`">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="truncate text-sm font-semibold text-gray-900" :title="row.displayName">{{ row.displayName }}</span>
              <span class="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">{{ row.sourceKind === 'FILE' ? t('applicationsSettings.row.file') : t('applicationsSettings.row.folder') }}</span>
            </div>
            <p class="mt-0.5 break-all text-xs text-gray-500" :data-testid="`application-row-source-${row.packageId}`">{{ row.sourceKind === 'FILE' ? t('applicationsSettings.row.fromFile', { fileName: row.fileName ?? '' }) : row.sourceSummary }}</p>
          </div>
          <div class="flex shrink-0 items-center gap-1">
            <button v-if="row.sourceKind === 'LOCAL_PATH'" type="button" class="rounded-md px-2.5 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60" :disabled="packages.loading" :data-testid="`application-row-reload-${row.packageId}`" @click="reload(row)">{{ t('applicationsSettings.row.reload') }}</button>
            <button type="button" class="rounded-md px-2.5 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-60" :disabled="packages.loading" :data-testid="`application-row-remove-${row.packageId}`" @click="emit('remove', row)">{{ t('applicationsSettings.row.remove') }}</button>
          </div>
        </li>
      </ul>
      <p v-else class="px-5 py-4 text-sm text-gray-500" data-testid="application-self-empty">{{ t('applicationsSettings.rows.empty') }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { ApplicationPackageFileError } from '~/services/applications/applicationPackageFileClient'
import { useApplicationPackagesStore, type ApplicationPackageListItem } from '~/stores/applicationPackagesStore'

/**
 * "Install it yourself" (REQ-011, REQ-016): a built application folder on the node (developers) and a released
 * application file someone sent, installed only after a warning; and the applications installed these two ways, with
 * Reload (folders) and Remove. Remove asks the section for its confirmation.
 */
const emit = defineEmits<{ remove: [row: ApplicationPackageListItem] }>()
const { t } = useLocalization()
const packages = useApplicationPackagesStore()

const folderPath = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const chosen = ref<File | null>(null)
/** The application a chosen file would replace, once the node says it is already installed from a file. */
const replaceFor = ref<string | null>(null)
const problem = ref('')
const done = ref('')

const rows = computed(() => packages.applicationPackages
  .filter((row) => row.sourceKind === 'LOCAL_PATH' || row.sourceKind === 'FILE')
  .sort((left, right) => left.displayName.localeCompare(right.displayName)))

const begin = (): void => { problem.value = ''; done.value = ''; packages.clearError() }

const installFolder = async (): Promise<void> => {
  if (!folderPath.value || packages.loading) return
  begin()
  try {
    await packages.importApplicationPackage({ sourceKind: 'LOCAL_PATH', source: folderPath.value })
    folderPath.value = ''
    done.value = t('applicationsSettings.folder.installed')
  } catch {
    problem.value = packages.error
  }
}

const reload = async (row: ApplicationPackageListItem): Promise<void> => {
  begin()
  try {
    await packages.reloadApplicationPackage(row.packageId)
    done.value = t('applicationsSettings.row.reloaded', { name: row.displayName })
  } catch {
    problem.value = packages.error
  }
}

const clearChosen = (): void => {
  chosen.value = null
  replaceFor.value = null
  if (fileInput.value) fileInput.value.value = ''
}

const chooseFile = (event: Event): void => {
  begin()
  replaceFor.value = null
  chosen.value = (event.target as HTMLInputElement).files?.[0] ?? null
}

const installChosen = async (replace: boolean): Promise<void> => {
  const file = chosen.value
  if (!file || packages.loading) return
  begin()
  try {
    const installed = await packages.installFile(file, replace)
    done.value = installed.replaced
      ? t('applicationsSettings.file.replaced', { name: installed.applicationName })
      : t('applicationsSettings.file.installed', { name: installed.applicationName })
    clearChosen()
  } catch (error) {
    if (error instanceof ApplicationPackageFileError && error.code === 'APPLICATION_ALREADY_INSTALLED') {
      replaceFor.value = error.applicationName ?? file.name
      return
    }
    problem.value = error instanceof Error ? error.message : String(error)
    clearChosen()
  }
}
</script>
