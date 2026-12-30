<template>
  <div v-if="visible" class="fixed inset-0 z-50 overflow-y-auto bg-white text-slate-900" data-testid="windows-setup">
    <div v-if="first && setup.state" class="flex min-h-full items-center justify-center">
      <WindowsFirstStartView class="w-full" :state="setup.state" :conflict="conflict" @copy="copy" />
    </div>
    <div v-else-if="!failed" class="flex min-h-full flex-col items-center justify-center gap-4" role="status" aria-live="polite" data-testid="windows-starting">
      <p class="text-base font-medium text-slate-700">{{ line }}</p>
      <div class="h-1 w-40 overflow-hidden rounded-full bg-slate-200" aria-hidden="true"><div class="ws-indeterminate h-full w-1/3 rounded-full bg-blue-600" /></div>
      <p v-if="note" class="px-6 text-center text-sm text-slate-500" data-testid="windows-starting-note">{{ note }}</p>
    </div>
    <div v-else class="flex min-h-full items-center justify-center px-6 py-10">
      <section role="alert" class="w-full max-w-md" data-testid="windows-not-answering">
        <h1 class="text-2xl font-semibold text-slate-900">{{ t(update ? 'windowsSetup.updateFailed.title' : 'windowsSetup.notAnswering.title') }}</h1>
        <template v-if="update">
          <p class="mt-2 text-sm leading-6 text-slate-600" data-testid="windows-update-failed">{{ t('windowsSetup.updateFailed.body', { version: update.targetVersion, current: update.version }) }}</p>
          <p class="mt-2 break-words text-sm text-amber-800">{{ updateReason }}</p>
        </template>
        <div v-else-if="conflict" class="mt-2 break-words text-sm leading-6 text-slate-600" data-testid="windows-port-conflict">
          <p class="mb-3">{{ t('server.conflict.summary', { port: conflict.port }) }}</p>
          <PortConflictDetails :conflict="conflict" :button-label="t('windowsSetup.notAnswering.restart')" />
        </div>
        <p v-else class="mt-2 text-sm leading-6 text-slate-600">{{ t('windowsSetup.notAnswering.body') }}</p>
        <div v-if="showDetails" class="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3" data-testid="windows-details">
          <pre class="max-h-40 overflow-auto whitespace-pre-wrap font-mono text-xs leading-5 text-slate-700">{{ details }}</pre>
          <button type="button" class="mt-2 text-sm font-medium text-blue-700" @click="copy(details)">{{ t('windowsSetup.notAnswering.copyDetails') }}</button>
        </div>
        <div class="mt-7 flex flex-wrap items-center justify-between gap-3">
          <button type="button" class="text-sm font-medium text-slate-600 hover:text-slate-900" @click="showDetails = !showDetails">{{ t(showDetails ? 'windowsSetup.notAnswering.hideDetails' : 'windowsSetup.notAnswering.showDetails') }}</button>
          <button v-if="update" type="button" :class="primary" data-testid="windows-continue" @click="server.updateFailure = undefined">{{ t('windowsSetup.updateFailed.continue') }}</button>
          <button v-else type="button" :class="primary" :disabled="folders.changing" data-testid="windows-restart" @click="server.restartServer()">{{ t('windowsSetup.notAnswering.restart') }}</button>
        </div>
      </section>
    </div>
    <p v-if="copied" class="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white" role="status">{{ t('windowsSetup.copied') }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import PortConflictDetails from '~/components/common/PortConflictDetails.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useServerStore } from '~/stores/serverStore'
import { useWindowsSetupStore } from '~/stores/windowsSetupStore'
import { useWindowsSharedFoldersStore } from '~/stores/windowsSharedFoldersStore'
import { ServerStatus } from '~/types/serverStatus'
import WindowsFirstStartView from './WindowsFirstStartView.vue'

const primary = 'rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500'
const server = useServerStore()
const setup = useWindowsSetupStore()
const folders = useWindowsSharedFoldersStore()
const router = useRouter()
const { t } = useLocalization()
const showDetails = ref(false)
const copied = ref(false)
const update = computed(() => server.updateFailure)
const failed = computed(() => !!update.value || server.status === ServerStatus.ERROR)
const conflict = computed(() => server.diagnostic?.kind === 'port-conflict' ? server.diagnostic : null)
const first = computed(() => {
  const state = setup.state
  if (!state || state.step === 'ready' || server.status === ServerStatus.UPDATING || update.value) return false
  return !!state.drives.length || !!state.failure && state.failure.code !== 'START_FAILED'
})
const visible = computed(() => server.status !== ServerStatus.SHUTTING_DOWN && (server.status !== ServerStatus.RUNNING || !!update.value))
const updateReason = computed(() => update.value?.code === 'NEEDS_NEW_IMAGE'
  ? t('windowsSetup.updateFailed.linuxTooOld')
  : update.value?.message)
const details = computed(() => updateReason.value || server.errorMessage || server.healthCheckStatus)
const line = computed(() => server.status === ServerStatus.UPDATING
  ? t('windowsSetup.updating', { version: server.targetVersion ?? '' })
  : t(server.status === ServerStatus.RESTARTING
    ? setup.wslRestarting ? 'windowsSetup.restartingWsl' : 'windowsSetup.restarting'
    : 'windowsSetup.starting'))
/** Says that a wait can be long: a WSL restart from its start, any other start once it is reported slow. */
const note = computed(() => {
  if (server.status !== ServerStatus.STARTING && server.status !== ServerStatus.RESTARTING) return ''
  if (server.status === ServerStatus.RESTARTING && setup.wslRestarting) return t('windowsSetup.restartingWslNote')
  return server.statusMessage ? t('windowsSetup.takingLonger') : ''
})

let timer: ReturnType<typeof setTimeout>
async function copy(text: string) {
  await navigator.clipboard.writeText(text)
  copied.value = true
  clearTimeout(timer)
  timer = setTimeout(() => { copied.value = false }, 1800)
}

onMounted(() => setup.connect())
onBeforeUnmount(() => { setup.disconnect(); clearTimeout(timer) })
let opened = false
watch(() => [server.status, setup.fresh, update.value], () => {
  if (server.status !== ServerStatus.RUNNING || update.value) return
  void folders.load()
  if (!setup.fresh || opened) return
  opened = true
  void router.replace('/settings?section=extensions&extension=computer-engine')
}, { immediate: true })
</script>

<style scoped>
.ws-indeterminate { animation: ws-slide 1.4s ease-in-out infinite; }
@keyframes ws-slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(300%); } }
@media (prefers-reduced-motion: reduce) { .ws-indeterminate { animation: none; width: 100%; opacity: 0.35; } }
</style>
