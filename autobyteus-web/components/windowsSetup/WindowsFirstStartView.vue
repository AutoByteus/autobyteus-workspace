<template>
  <div class="px-6 py-10 sm:px-12" data-testid="windows-first-start">
    <div class="mx-auto max-w-lg">
      <h1 class="text-2xl font-semibold text-slate-900">{{ t('windowsFirstStart.title') }}</h1>
      <p class="mt-2 text-sm leading-6 text-slate-600">{{ resumed ? t('windowsFirstStart.welcomeBack') : t('windowsFirstStart.lead') }}</p>

      <div v-if="blocked" class="mt-8 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3" role="alert" data-testid="windows-blocked">
        <p class="text-sm font-medium text-amber-900">{{ t(`windowsSetup.${blocked}.title`) }}</p>
        <p class="mt-1 text-sm leading-6 text-amber-900">{{ t(`windowsSetup.${blocked}.body`) }}</p>
        <button v-if="blocked !== 'NOT_X64'" type="button" class="mt-3 rounded-md border border-amber-300 bg-white px-3.5 py-1.5 text-sm font-medium text-amber-900" @click="setup.act('checkAgain')">{{ t('windowsFirstStart.checkAgain') }}</button>
      </div>
      <ol v-else class="mt-7 space-y-5" data-testid="windows-first-start-steps">
        <li v-for="(step, index) in steps" :key="step.id" class="flex gap-3" :data-testid="`windows-step-${step.id}`">
          <span
            class="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold"
            :class="step.status === 'done' ? 'bg-green-600 text-white' : step.status === 'active' ? 'bg-blue-600 text-white' : step.status === 'problem' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-500'"
          >
            <svg v-if="step.status === 'done'" class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8" stroke-linecap="round" stroke-linejoin="round" /></svg>
            <template v-else>{{ index + 1 }}</template>
          </span>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-medium" :class="step.status === 'waiting' ? 'text-slate-500' : 'text-slate-900'">{{ step.label }}</p>
            <p v-if="step.line" class="mt-0.5 text-sm leading-6" :class="step.status === 'problem' ? 'text-amber-800' : 'text-slate-600'">{{ step.line }}</p>
            <div v-if="conflict && step.id === 'start' && step.status === 'problem'" class="mt-2 break-words text-sm leading-6 text-slate-600" data-testid="windows-port-conflict">
              <p class="mb-3">{{ t('server.conflict.summary', { port: conflict.port }) }}</p>
              <PortConflictDetails :conflict="conflict" :button-label="t('windowsFirstStart.tryAgain')" />
            </div>
            <div v-if="step.percent !== null" class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" :aria-label="step.label" :aria-valuenow="step.percent" aria-valuemin="0" aria-valuemax="100">
              <div class="h-full rounded-full bg-blue-600 transition-[width] duration-500" :style="{ width: `${step.percent}%` }" />
            </div>
            <p v-if="step.status === 'problem' && failure?.code === 'RESTART_PENDING' && failure.detail" class="mt-2 text-sm font-medium leading-6 text-amber-800" role="alert" data-testid="windows-restart-failed">{{ t('windowsFirstStart.restartFailed') }}</p>
            <div v-if="step.status === 'problem'" class="mt-3 flex flex-wrap items-center gap-4">
              <template v-if="failure?.code === 'RESTART_PENDING'">
                <button type="button" :class="primary" data-testid="windows-restart-now" @click="setup.act('restartNow')">{{ t('windowsFirstStart.restartNow') }}</button>
                <button v-if="!later" type="button" class="text-sm font-medium text-slate-600" @click="later = true; setup.act('later')">{{ t('windowsFirstStart.later') }}</button>
                <button v-if="failure.detail" type="button" class="text-sm font-medium text-blue-700" @click="emit('copy', failure.detail)">{{ t('windowsSetup.notAnswering.copyDetails') }}</button>
              </template>
              <template v-else>
                <button type="button" :class="primary" data-testid="windows-try-again" @click="setup.act('tryAgain')">{{ t('windowsFirstStart.tryAgain') }}</button>
                <button v-if="failure?.detail && failure.code !== 'WSL_PROMPT_REFUSED'" type="button" class="text-sm font-medium text-blue-700" @click="emit('copy', failure.detail)">{{ t('windowsSetup.notAnswering.copyDetails') }}</button>
              </template>
            </div>
          </div>
        </li>
      </ol>

      <p v-if="ready" class="mt-8 flex items-center gap-2 text-sm font-medium text-green-700" role="status" data-testid="windows-ready">
        <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-green-200 border-t-green-600 motion-reduce:animate-none" aria-hidden="true" />
        {{ t('windowsFirstStart.ready') }}
      </p>

      <!-- No drive can take it: setup waits before step 2 -->
      <div v-else-if="failure?.code === 'NO_DRIVE_FITS'" class="mt-8 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3" role="alert" data-testid="windows-no-space">
        <p class="text-sm font-medium text-amber-900">{{ t('windowsFirstStart.noSpace.title') }}</p>
        <p class="mt-1 text-sm leading-6 text-amber-900">{{ t('windowsFirstStart.noSpace.line', { gb: 10, reserve: 10 }) }}</p>
        <ul class="mt-1 text-sm text-amber-900">
          <li v-for="d in drives" :key="d.letter">{{ d.letter }}: {{ t('windowsFirstStart.drive.free', { gb: Math.floor(d.freeBytes / 1e9) }) }}</li>
        </ul>
        <button type="button" class="mt-3 rounded-md border border-amber-300 bg-white px-3.5 py-1.5 text-sm font-medium text-amber-900 hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500" data-testid="windows-check-space" @click="setup.act('checkAgain')">{{ t('windowsFirstStart.checkAgain') }}</button>
      </div>

      <!-- The drive: changeable until step 2 starts -->
      <template v-else-if="drive && !blocked">
        <p v-if="!choosing" class="mt-8 flex flex-wrap items-baseline gap-x-2 text-xs text-slate-500" data-testid="windows-drive-line">
          <span class="min-w-0 break-words">{{ driveLocked ? t('windowsFirstStart.sizeLocked', { gb: 10, folder }) : t('windowsFirstStart.size', { gb: 10, folder }) }}</span>
          <button
            v-if="!driveLocked && drives.length > 1"
            type="button"
            class="rounded font-medium text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            data-testid="windows-drive-change"
            @click="choosing = true"
          >{{ t('windowsFirstStart.changeDrive') }}</button>
        </p>
        <fieldset v-else class="mt-8 min-w-0" data-testid="windows-drive-choice">
          <legend class="text-xs font-medium text-slate-600">{{ t('windowsFirstStart.drive.legend', { gb: 10 }) }}</legend>
          <div class="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
            <label
              v-for="d in drives"
              :key="d.letter"
              class="flex items-center gap-3 px-3 py-2.5 text-sm"
              :class="d.fits ? 'cursor-pointer hover:bg-slate-50' : 'cursor-not-allowed'"
              :data-testid="`windows-drive-${d.letter}`"
            >
              <input
                type="radio"
                name="windows-drive"
                class="h-4 w-4 text-blue-600 focus:ring-blue-500 disabled:opacity-40"
                :value="d.letter"
                :checked="d.letter === drive"
                :disabled="!d.fits"
                @change="setup.choose(d.letter)"
              >
              <span class="min-w-0 flex-1" :class="d.fits ? 'text-slate-900' : 'text-slate-400'">
                {{ d.letter }}
                <span class="block break-words text-xs text-slate-500">{{ d.folder }}</span>
                <span v-if="!d.fits" class="block text-xs text-slate-500">{{ t(d.reason === 'NOT_ENOUGH_SPACE' ? 'windowsFirstStart.drive.small' : 'windowsFirstStart.drive.windows') }}</span>
              </span>
              <span class="flex-shrink-0 tabular-nums text-slate-500">{{ t('windowsFirstStart.drive.free', { gb: Math.floor(d.freeBytes / 1e9) }) }}</span>
            </label>
          </div>
          <button type="button" class="mt-3 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="windows-drive-done" @click="choosing = false">{{ t('windowsFirstStart.drive.done') }}</button>
        </fieldset>
      </template>
    </div>
  </div>
</template>


<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PortConflictDetails from '~/components/common/PortConflictDetails.vue'
import { useLocalization } from '~/composables/useLocalization'
import type { WindowsSetupState, WindowsSetupStep } from '~/shared/windows'
import { useWindowsSetupStore } from '~/stores/windowsSetupStore'
import type { PortConflictDiagnostic } from '~/types/serverStatus'

const props = defineProps<{ state: WindowsSetupState; conflict?: PortConflictDiagnostic | null }>()
const emit = defineEmits<{ copy: [text: string] }>()
const setup = useWindowsSetupStore()
const { t } = useLocalization()
const choosing = ref(false)
const later = ref(false)
const primary = 'rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500'
const failure = computed(() => props.state.failure)
const resumed = computed(() => props.state.resumed)
const ready = computed(() => props.state.step === 'ready')
const drives = computed(() => props.state.drives)
const drive = computed(() => props.state.drive)
const folder = computed(() => drives.value.find(d => d.letter === drive.value)?.folder ?? '')
const driveLocked = computed(() => props.state.step !== 'wsl' || props.state.status !== 'needsUser')
const blocked = computed(() => props.state.step === 'check' && failure.value?.code !== 'NO_DRIVE_FITS' ? failure.value?.code : null)
const labels = { wsl: 'linux', download: 'download', setUp: 'setup', start: 'start' }
const steps = computed(() => (Object.keys(labels) as WindowsSetupStep[]).map(id => {
  const { step, progress, steps } = props.state
  const labelKey = id === 'setUp' && !drive.value ? 'setupNoDrive' : labels[id]
  const label = t('windowsFirstStart.step.' + labelKey, { drive: drive.value ?? '' })
  const error = id === step ? failure.value : null
  let status: string = steps[id]
  let line = ''
  let percent: number | null = null
  if (error && error.code !== 'NO_DRIVE_FITS') {
    status = 'problem'
    if (error.code === 'RESTART_PENDING') {
      line = t(later.value ? 'windowsFirstStart.linux.restartLater' : 'windowsFirstStart.linux.restart')
    } else {
      if (error.code === 'WSL_PROMPT_REFUSED') line = t('windowsFirstStart.linux.refused') + ' '
      line += t('windowsSetup.' + error.code, { drive: drive.value ?? '' })
      if (/HCS_E_HYPERV_NOT_INSTALLED|0x80370102/i.test(error.detail)) line += ' ' + t('windowsSetup.bios')
    }
  } else if (status === 'done') {
    line = t(id === 'wsl' ? 'windowsFirstStart.linux.alreadyOn' : 'windowsFirstStart.done')
  } else if (status === 'running') {
    status = 'active'
    if (id === 'download') {
      percent = Math.floor(progress.doneBytes * 100 / Math.max(progress.totalBytes, 1))
      line = t('windowsFirstStart.download.progress', {
        done: (progress.doneBytes / 1e9).toFixed(2), total: (progress.totalBytes / 1e9).toFixed(2),
      })
    } else line = t(id === 'wsl' ? 'windowsFirstStart.linux.permission'
      : id === 'setUp' ? 'windowsFirstStart.setup.progress' : 'windowsFirstStart.start.progress')
  }
  return { id, label, status, line, percent }
}))

watch([() => props.state, choosing], ([state, selecting], _old, clear) => {
  if (selecting || state.failure || state.step !== 'wsl' || state.status !== 'needsUser') return
  const timer = setTimeout(() => { void setup.act('turnOnWsl') }, 1500)
  clear(() => clearTimeout(timer))
}, { immediate: true })
</script>
