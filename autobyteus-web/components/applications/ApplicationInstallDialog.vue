<template>
  <!-- autobyteus-774 (REQ-003): "Install from file or folder", the Applications page's toolbar dialog, like the
       Skills page's Sources dialog (same shell: title and ✕, sections). It holds what Settings → Applications'
       "Install it yourself" did, with as few words as it can (a one-line lead and one folder tip): a file someone sent
       (the warning first; Replace when the same application is already
       installed from a file) and a built folder on this node (developers; Browse… where the desktop app offers the folder
       picker). On success the dialog closes and the new application's card on the page says "Installed" with Open. The
       node's reason for a refusal shows here, and the dialog stays open. -->
  <div class="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4" data-testid="application-install-overlay" @click.self="close">
    <section
      ref="panel"
      class="flex max-h-[min(48rem,90vh)] w-full max-w-[32rem] flex-col overflow-hidden rounded-2xl bg-white shadow-xl focus:outline-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="application-install-title"
      aria-describedby="application-install-lead"
      :aria-busy="working"
      tabindex="-1"
      data-testid="application-install-dialog"
      @keydown.esc.prevent="close"
    >
      <header class="flex shrink-0 items-start justify-between gap-4 py-4 pl-4 pr-3 sm:pl-6 sm:pr-4">
        <div class="min-w-0">
          <h2 id="application-install-title" class="text-lg font-semibold text-slate-900">{{ t('applicationsPage.own.title') }}</h2>
          <p id="application-install-lead" class="mt-0.5 text-sm text-slate-500">{{ t('applicationsPage.own.lead') }}</p>
        </div>
        <button
          type="button"
          :aria-label="t('applicationsPage.own.close')"
          :title="t('applicationsPage.own.close')"
          class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50"
          :disabled="working"
          @click="close"
        >
          <Icon icon="heroicons:x-mark" class="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <div class="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 pb-6 pt-1 sm:px-6">
        <!-- From a file someone sent -->
        <div data-testid="application-install-file">
          <h3 class="text-sm font-medium text-slate-900">{{ t('applicationsPage.file.title') }}</h3>
          <input ref="fileInput" type="file" accept=".gz,.tgz,application/gzip,application/x-gzip" class="sr-only" tabindex="-1" data-testid="application-file-input" @change="chooseFile" />
          <button
            v-if="!chosen"
            type="button"
            class="mt-2 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="working"
            ref="fileChoice"
            data-testid="application-file-choose"
            @click="fileInput?.click()"
          >
            <Icon icon="heroicons:arrow-up-tray" class="h-4 w-4 text-slate-400" aria-hidden="true" />
            {{ t('applicationsPage.file.choose') }}
          </button>

          <!-- the warning before anything is installed -->
          <div v-if="chosen && !replaceFor" class="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-4" role="alertdialog" aria-labelledby="application-file-warning-title" aria-describedby="application-file-warning-text" data-testid="application-file-warning">
            <p id="application-file-warning-title" class="flex items-center gap-2 text-sm font-semibold text-amber-900">
              <Icon icon="heroicons:exclamation-triangle-20-solid" class="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
              {{ t('applicationsPage.file.warningTitle') }}
            </p>
            <p id="application-file-warning-text" class="mt-1 text-sm leading-6 text-amber-900">{{ t('applicationsPage.file.warning', { fileName: chosen.name }) }}</p>
            <div class="mt-3 flex justify-end gap-2">
              <button type="button" class="inline-flex h-9 items-center rounded-lg border border-amber-300 bg-white px-3.5 text-sm font-medium text-amber-900 hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50" :disabled="working" data-testid="application-file-cancel" @click="clearChosen">{{ t('applicationsPage.dialog.cancel') }}</button>
              <button type="button" class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 text-sm font-medium text-white hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:opacity-60" :disabled="working" data-testid="application-file-install" @click="installChosen(false)">
                <Icon v-if="working" icon="svg-spinners:ring-resize" class="h-4 w-4" aria-hidden="true" />
                {{ working ? t('applicationsPage.working') : t('applicationsPage.file.install') }}
              </button>
            </div>
          </div>

          <!-- the same application is already installed from a file: replace only after a confirmation -->
          <div v-if="chosen && replaceFor" class="mt-2 rounded-lg border border-blue-200 bg-blue-50 p-4" role="alertdialog" aria-labelledby="application-file-replace-title" aria-describedby="application-file-replace-text" data-testid="application-file-replace">
            <p id="application-file-replace-title" class="text-sm font-semibold text-blue-900">{{ t('applicationsPage.file.replaceTitle', { name: replaceFor }) }}</p>
            <p id="application-file-replace-text" class="mt-1 text-sm leading-6 text-blue-900">{{ t('applicationsPage.file.replaceText', { name: replaceFor }) }}</p>
            <div class="mt-3 flex justify-end gap-2">
              <button type="button" class="inline-flex h-9 items-center rounded-lg border border-blue-300 bg-white px-3.5 text-sm font-medium text-blue-900 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50" :disabled="working" data-testid="application-file-replace-cancel" @click="clearChosen">{{ t('applicationsPage.dialog.cancel') }}</button>
              <button type="button" class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60" :disabled="working" data-testid="application-file-replace-confirm" @click="installChosen(true)">
                <Icon v-if="working" icon="svg-spinners:ring-resize" class="h-4 w-4" aria-hidden="true" />
                {{ working ? t('applicationsPage.working') : t('applicationsPage.file.replace') }}
              </button>
            </div>
          </div>
          <p v-if="problem && problemFor === 'file'" class="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-800" role="alert" lang="en" data-testid="application-install-error">
            <Icon icon="heroicons:exclamation-circle-20-solid" class="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
            <span class="min-w-0">{{ problem }}</span>
          </p>
        </div>

        <!-- From a folder (developers) -->
        <form data-testid="application-install-folder" @submit.prevent="installFolder">
          <h3 class="text-sm font-medium text-slate-900">
            <label for="application-folder-path">{{ t('applicationsPage.folder.title') }}</label>
            <span class="ml-1.5 font-normal text-slate-400">{{ t('applicationsPage.folder.forDevelopers') }}</span>
          </h3>
          <div class="mt-2 flex flex-wrap gap-2 sm:flex-nowrap">
            <input
              id="application-folder-path"
              ref="folderInput"
              v-model="folderPath"
              type="text"
              autocomplete="off"
              spellcheck="false"
              class="h-9 min-w-0 flex-1 basis-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-[13px] text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-400 sm:basis-auto"
              :placeholder="t('applicationsPage.folder.placeholder')"
              :disabled="working"
              data-testid="application-folder-input"
            />
            <button
              v-if="pickerEligible"
              type="button"
              class="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50"
              :disabled="working || picking"
              data-testid="application-folder-browse"
              @click="browse"
            >{{ t('applicationsPage.folder.browse') }}</button>
            <button
              type="submit"
              class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="working || folderPath.trim().length === 0"
              data-testid="application-folder-install"
            >
              <Icon v-if="working && problemFor === 'folder'" icon="svg-spinners:ring-resize" class="h-4 w-4" aria-hidden="true" />
              {{ working && problemFor === 'folder' ? t('applicationsPage.working') : t('applicationsPage.folder.install') }}
            </button>
          </div>
          <WindowsFolderRefusal v-if="refusedFolder" :path="refusedFolder" @again="browse" />
          <p class="mt-2 flex items-start gap-1.5 text-xs leading-5 text-slate-500" data-testid="application-folder-tip">
            <Icon icon="heroicons:information-circle" class="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{{ t('applicationsPage.folder.tip') }}</span>
          </p>
          <p v-if="problem && problemFor === 'folder'" class="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-800" role="alert" lang="en" data-testid="application-install-error">
            <Icon icon="heroicons:exclamation-circle-20-solid" class="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
            <span class="min-w-0">{{ problem }}</span>
          </p>
        </form>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import WindowsFolderRefusal from '~/components/folderPicker/WindowsFolderRefusal.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import { pickFolderPath } from '~/composables/useNativeFolderDialog'
import { ApplicationPackageFileError } from '~/services/applications/applicationPackageFileClient'
import { useApplicationPackagesStore } from '~/stores/applicationPackagesStore'
import { useApplicationsPageStore } from '~/stores/applicationsPageStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { canUseLocalFolderPicker } from '~/utils/mobileFeatureGates'

const props = defineProps<{ reinstallPackageId?: string }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useLocalization()
const packages = useApplicationPackagesStore()
const page = useApplicationsPageStore()
const nodeContext = useWindowNodeContextStore()

const panel = ref<HTMLElement | null>(null)
const fileChoice = ref<HTMLButtonElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const folderInput = ref<HTMLInputElement | null>(null)
const folderPath = ref('')
const chosen = ref<File | null>(null)
/** The application a chosen file would replace, once the node says it is already installed from a file. */
const replaceFor = ref<string | null>(null)
const problem = ref('')
const problemFor = ref<'file' | 'folder' | null>(null)
const working = ref(false)
const picking = ref(false)

// Browse… as the Skills Sources dialog: the native folder picker, only where the workspace folder picker is offered.
const pickerEligible = computed(() => canUseLocalFolderPicker({
  isEmbeddedWindow: nodeContext.isEmbeddedWindow,
  hasElectronFolderDialog: typeof window !== 'undefined' && typeof window.electronAPI?.showFolderDialog === 'function',
}))

const close = (): void => { if (!working.value) emit('close') }
const begin = (part: 'file' | 'folder'): void => { problem.value = ''; problemFor.value = part; packages.clearError() }
const packageIds = (): Set<string> => new Set(packages.applicationPackages.map((row) => row.packageId))

const clearChosen = (): void => {
  chosen.value = null
  replaceFor.value = null
  if (fileInput.value) fileInput.value.value = ''
}
const chooseFile = (event: Event): void => {
  begin('file')
  replaceFor.value = null
  chosen.value = (event.target as HTMLInputElement).files?.[0] ?? null
}

const installChosen = async (replace: boolean): Promise<void> => {
  const file = chosen.value
  if (!file || working.value) return
  begin('file')
  working.value = true
  const before = packageIds()
  // The card opened the normal file dialog. Never skip the warning or Replace confirmation.
  const target = props.reinstallPackageId
  if (target) {
    delete page.failures[target]
    if (replace) page.pending[target] = 'reinstall'
  }
  try {
    const installed = await packages.installFile(file, replace)
    await page.markNewInstalls(before, installed.replaced ? 'replaced' : 'installed', installed.replaced ? installed.packageId : null)
    working.value = false
    emit('close')
  } catch (error) {
    working.value = false
    if (error instanceof ApplicationPackageFileError && error.code === 'APPLICATION_ALREADY_INSTALLED') {
      replaceFor.value = error.applicationName ?? file.name
      return
    }
    problem.value = error instanceof Error ? error.message : String(error)
    if (target) page.failures[target] = problem.value
    clearChosen()
  } finally {
    if (target && replace) delete page.pending[target]
  }
}

const installFolder = async (): Promise<void> => {
  const path = folderPath.value.trim()
  if (!path || working.value) return
  begin('folder')
  working.value = true
  const before = packageIds()
  try {
    await packages.importApplicationPackage({ sourceKind: 'LOCAL_PATH', source: path })
    await page.markNewInstalls(before, 'installed')
    working.value = false
    emit('close')
  } catch {
    working.value = false
    problem.value = packages.error
  }
}

const refusedFolder = ref('')
async function browse(): Promise<void> {
  if (picking.value || working.value) return
  picking.value = true
  try {
    const picked = await pickFolderPath()
    refusedFolder.value = picked && 'refused' in picked ? picked.windowsPath : ''
    if (picked && 'path' in picked) folderPath.value = picked.path
  } finally {
    picking.value = false
    folderInput.value?.focus()
  }
}

// The file part swaps its content (the warning, the Replace question, a refusal): a pressed button that goes with it
// leaves focus on the page, where Esc no longer reaches the dialog. Focus goes back to the dialog then.
watch([chosen, replaceFor], () => {
  if (panel.value && !panel.value.contains(document.activeElement)) panel.value.focus()
}, { flush: 'post' })

let returnFocus: HTMLElement | null = null
onMounted(async () => {
  returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  await nextTick()
  if (props.reinstallPackageId) fileChoice.value?.focus()
  else panel.value?.focus()
})
onBeforeUnmount(() => { if (returnFocus?.isConnected) returnFocus.focus() })
</script>
