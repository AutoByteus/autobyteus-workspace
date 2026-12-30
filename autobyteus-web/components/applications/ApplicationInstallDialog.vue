<template>
  <!-- autobyteus-940: "Install from file or folder", the Applications page's toolbar dialog (the same shell as the
       Skills page's Sources dialog). One field takes an absolute path on this window's node: a built application folder,
       or an application's .tar.gz file. Before the node installs a file it has not checked, and again before it replaces
       an installed application, it asks; the question takes the field's place and Cancel returns to the
       field. On success the dialog closes and the new application's card on the page says "Installed" (or "Replaced")
       with Open. The node's reason for a refusal shows under the field, which keeps the path. -->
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

      <div class="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-1 sm:px-6">
        <!-- the path of a folder or a .tar.gz file on the node -->
        <form v-if="!question" data-testid="application-install-path" @submit.prevent="install()">
          <label for="application-install-path-field" class="block break-words text-sm font-medium text-slate-900">{{ t('applicationsPage.path.label', { node: nodeName }) }}</label>
          <div class="mt-2 flex flex-wrap gap-2 sm:flex-nowrap">
            <input
              id="application-install-path-field"
              ref="pathInput"
              v-model="path"
              type="text"
              autocomplete="off"
              spellcheck="false"
              class="h-9 min-w-0 flex-1 basis-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-[13px] text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-400 sm:basis-auto"
              :placeholder="t('applicationsPage.path.placeholder')"
              :disabled="working"
              data-testid="application-path-input"
            />
            <button
              type="submit"
              class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="working || path.trim().length === 0"
              data-testid="application-path-install"
            >
              <Icon v-if="working" icon="svg-spinners:ring-resize" class="h-4 w-4" aria-hidden="true" />
              {{ working ? t('applicationsPage.working') : t('applicationsPage.path.install') }}
            </button>
          </div>
          <p v-if="problem" class="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-800" role="alert" lang="en" data-testid="application-install-error">
            <Icon icon="heroicons:exclamation-circle-20-solid" class="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
            <span class="min-w-0 break-words">{{ problem }}</span>
          </p>
          <p class="mt-2 flex items-start gap-1.5 text-xs leading-5 text-slate-500" data-testid="application-path-tip">
            <Icon icon="heroicons:information-circle" class="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{{ t('applicationsPage.path.tip') }}</span>
          </p>
        </form>

        <!-- the warning before anything is installed from a file -->
        <div v-else-if="question.kind === 'unchecked'" class="rounded-lg border border-amber-200 bg-amber-50 p-4" role="alertdialog" aria-labelledby="application-file-warning-title" aria-describedby="application-file-warning-text" data-testid="application-file-warning">
          <p id="application-file-warning-title" class="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <Icon icon="heroicons:exclamation-triangle-20-solid" class="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            {{ t('applicationsPage.file.warningTitle') }}
          </p>
          <p id="application-file-warning-text" class="mt-1 break-words text-sm leading-6 text-amber-900">{{ t('applicationsPage.file.warning', { fileName }) }}</p>
          <div class="mt-3 flex justify-end gap-2">
            <button type="button" class="inline-flex h-9 items-center rounded-lg border border-amber-300 bg-white px-3.5 text-sm font-medium text-amber-900 hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50" :disabled="working" data-testid="application-file-cancel" @click="cancelQuestion">{{ t('applicationsPage.dialog.cancel') }}</button>
            <button type="button" class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 text-sm font-medium text-white hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:opacity-60" :disabled="working" data-testid="application-file-install" @click="install({ acceptUncheckedFile: true })">
              <Icon v-if="working" icon="svg-spinners:ring-resize" class="h-4 w-4" aria-hidden="true" />
              {{ working ? t('applicationsPage.working') : t('applicationsPage.file.install') }}
            </button>
          </div>
        </div>

        <!-- the folder, or the application of the file, is already installed: replace only after a confirmation -->
        <div v-else class="rounded-lg border border-blue-200 bg-blue-50 p-4" role="alertdialog" aria-labelledby="application-file-replace-title" aria-describedby="application-file-replace-text" data-testid="application-file-replace">
          <p id="application-file-replace-title" class="break-words text-sm font-semibold text-blue-900">{{ t('applicationsPage.file.replaceTitle', { name: replacedName }) }}</p>
          <div id="application-file-replace-text" class="mt-1 break-words text-sm leading-6 text-blue-900">
            <p>{{ t('applicationsPage.file.replaceText', { name: replacedName }) }}</p>
            <p v-if="replacesRunning" class="mt-1" data-testid="application-file-replace-stops">{{ t('applicationsPage.file.replaceStops') }}</p>
          </div>
          <div class="mt-3 flex justify-end gap-2">
            <button type="button" class="inline-flex h-9 items-center rounded-lg border border-blue-300 bg-white px-3.5 text-sm font-medium text-blue-900 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50" :disabled="working" data-testid="application-file-replace-cancel" @click="cancelQuestion">{{ t('applicationsPage.dialog.cancel') }}</button>
            <button type="button" class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60" :disabled="working" data-testid="application-file-replace-confirm" @click="install({ acceptUncheckedFile: true, replace: true })">
              <Icon v-if="working" icon="svg-spinners:ring-resize" class="h-4 w-4" aria-hidden="true" />
              {{ working ? t('applicationsPage.working') : t('applicationsPage.file.replace') }}
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationPackagesStore, type ApplicationImportQuestion } from '~/stores/applicationPackagesStore'
import { useApplicationStore } from '~/stores/applicationStore'
import { useApplicationsPageStore } from '~/stores/applicationsPageStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { messageOf } from '~/utils/ownerRefusal'

const props = defineProps<{ nodeName: string; reinstallPackageId?: string }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useLocalization()
const packages = useApplicationPackagesStore()
const page = useApplicationsPageStore()
const applications = useApplicationStore()
const running = useRunningApplicationsStore()

const panel = ref<HTMLElement | null>(null)
const pathInput = ref<HTMLInputElement | null>(null)
const path = ref('')
/** What the node asked about the typed path; its answer takes the field's place. */
const question = ref<ApplicationImportQuestion | null>(null)
/** What is replaced: the application, as its card names it, or a folder that holds several, by the name the node sent. */
const replacedName = computed(() => {
  if (question.value?.kind !== 'replace') return ''
  const { packageId, name } = question.value.application
  const names = page.namesOfInstall(packageId)
  return names.length === 1 ? names[0] : name
})
const problem = ref('')
const working = ref(false)

/** The last part of the typed path, for the warning; the node may run Windows. */
const fileName = computed(() => path.value.trim().split(/[\\/]/).filter(Boolean).pop() ?? '')

/** Whether an application of the package to replace runs now (starting, ready or stopping): replacing it stops it. */
const replacesRunning = computed(() => {
  if (question.value?.kind !== 'replace') return false
  const { packageId } = question.value.application
  return applications.applications.some((application) => application.packageId === packageId && running.stateOf(application.id) !== null)
})

const close = (): void => { if (!working.value) emit('close') }
const cancelQuestion = (): void => { question.value = null }
const packageIds = (): Set<string> => new Set(packages.applicationPackages.map((row) => row.packageId))

const install = async (answers: { acceptUncheckedFile?: boolean; replace?: boolean } = {}): Promise<void> => {
  const source = path.value.trim()
  if (!source || working.value) return
  problem.value = ''
  packages.clearError()
  working.value = true
  const before = packageIds()
  const replaced = answers.replace && question.value?.kind === 'replace' ? question.value.application.packageId : null
  // Opened by Reinstall, the card shows this install as its own; the node's questions are still asked first.
  const target = props.reinstallPackageId
  if (target) {
    delete page.failures[target]
    if (replaced) page.pending[target] = 'reinstall'
  }
  try {
    const asked = await packages.importApplicationPackage({ sourceKind: 'LOCAL_PATH', source, ...answers })
    if (asked) {
      question.value = asked
      working.value = false
      return
    }
    await page.markNewInstalls(before, replaced ? 'replaced' : 'installed', replaced)
    working.value = false
    emit('close')
  } catch (error) {
    working.value = false
    question.value = null
    problem.value = messageOf(error)
    if (target) page.failures[target] = problem.value
  } finally {
    if (target && replaced) delete page.pending[target]
  }
}

// A question takes the field's place, and the field and the buttons are disabled while the node works: a focused one
// that goes leaves focus on the page, where Esc no longer reaches the dialog. After a refusal the focus returns to the
// field, so the path can be corrected; otherwise to the dialog.
watch([question, working], () => {
  if (working.value || !panel.value || panel.value.contains(document.activeElement)) return
  const field = problem.value ? pathInput.value : null
  ;(field ?? panel.value).focus()
}, { flush: 'post' })

let returnFocus: HTMLElement | null = null
onMounted(async () => {
  returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  await nextTick()
  if (props.reinstallPackageId) pathInput.value?.focus()
  else panel.value?.focus()
})
onBeforeUnmount(() => { if (returnFocus?.isConnected) returnFocus.focus() })
</script>
