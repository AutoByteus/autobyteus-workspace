<template>
  <div class="mt-4 max-w-2xl rounded-lg border border-slate-200 bg-slate-50 px-4 py-4" data-testid="wsl-setup-card">
    <p class="flex items-start gap-2 text-sm font-semibold leading-6 text-slate-900">
      <Icon icon="heroicons:exclamation-triangle-20-solid" class="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-500" aria-hidden="true" />
      {{ t('windowsNetwork.title', { name: dockerName || t('computers.yourAutoByteus') }) }}
    </p>
    <p class="mt-0.5 pl-7 text-sm leading-6 text-slate-600">{{ dockerName ? t('windowsNetwork.leadDocker', { name: dockerName }) : t('windowsNetwork.lead') }}</p>

    <ol class="mt-4 space-y-4 pl-7">
      <li class="flex gap-3" data-testid="wsl-setup-step-1">
        <span class="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-slate-600 ring-1 ring-slate-300" aria-hidden="true">1</span>
        <div class="min-w-0 flex-1">
          <p class="text-sm leading-6 text-slate-800">{{ t('windowsNetwork.step1') }}</p>
          <div class="mt-1.5 flex items-start gap-2">
            <pre class="min-w-0 flex-1 overflow-x-auto rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs leading-5 text-slate-800" data-testid="wsl-setup-wslconfig">{{ WSLCONFIG_LINES }}</pre>
            <button type="button" :class="COPY_BUTTON" data-testid="wsl-setup-copy-wslconfig" @click="copy('wslconfig', WSLCONFIG_LINES)">
              <Icon :icon="copied === 'wslconfig' ? 'heroicons:check-20-solid' : 'heroicons:clipboard-document-20-solid'" class="h-4 w-4" aria-hidden="true" />
              {{ copied === 'wslconfig' ? t('windowsNetwork.copied') : t('windowsNetwork.copy') }}
            </button>
          </div>
          <p class="mt-1.5 text-xs leading-5 text-slate-500" data-testid="wsl-setup-warning">{{ t('windowsNetwork.step1Warning') }}</p>
        </div>
      </li>

      <li class="flex gap-3" data-testid="wsl-setup-step-2">
        <span class="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-slate-600 ring-1 ring-slate-300" aria-hidden="true">2</span>
        <div class="min-w-0 flex-1">
          <p class="text-sm leading-6 text-slate-800">{{ t('windowsNetwork.step2') }}</p>
          <div class="mt-1.5 flex items-start gap-2">
            <code class="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono [overflow-wrap:anywhere] text-xs leading-5 text-slate-800" data-testid="wsl-setup-firewall">{{ firewallCommand }}</code>
            <button type="button" :class="COPY_BUTTON" data-testid="wsl-setup-copy-firewall" @click="copy('firewall', firewallCommand)">
              <Icon :icon="copied === 'firewall' ? 'heroicons:check-20-solid' : 'heroicons:clipboard-document-20-solid'" class="h-4 w-4" aria-hidden="true" />
              {{ copied === 'firewall' ? t('windowsNetwork.copied') : t('windowsNetwork.copy') }}
            </button>
          </div>
        </div>
      </li>

      <li class="flex gap-3" data-testid="wsl-setup-step-3">
        <span class="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-slate-600 ring-1 ring-slate-300" aria-hidden="true">3</span>
        <div class="min-w-0 flex-1">
          <p v-if="stateLine" class="text-sm leading-6" :class="notTurnedOn ? 'font-medium text-amber-800' : 'text-slate-800'" role="status" data-testid="wsl-setup-state">{{ stateLine }}</p>
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60"
            :class="stateLine ? 'mt-2' : ''"
            :disabled="busy"
            data-testid="wsl-setup-restart"
            @click="asking = true"
          >
            <Icon icon="heroicons:arrow-path-20-solid" class="h-4 w-4" :class="restarting ? 'animate-spin motion-reduce:animate-none' : ''" aria-hidden="true" />
            {{ restarting ? t('windowsNetwork.restarting') : t('windowsNetwork.restart') }}
          </button>
          <p v-if="setup.restartError" role="alert" class="mt-2 break-words text-sm text-red-700">{{ t('wslNetwork.failed', { detail: setup.restartError }) }}</p>
        </div>
      </li>
    </ol>

    <ComputerConfirmDialog v-if="asking" testid="wsl-restart" :title="t('windowsNetwork.confirm.title')" :text="t('windowsNetwork.confirm.body')"
      :confirm="t('windowsNetwork.confirm.restart')" @cancel="asking = false" @confirm="restart" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useServerStore } from '~/stores/serverStore'
import { useWindowsSetupStore } from '~/stores/windowsSetupStore'
import { useWindowsSharedFoldersStore } from '~/stores/windowsSharedFoldersStore'
import ComputerConfirmDialog from '~/components/settings/sharedFolders/ComputerConfirmDialog.vue'

import { Icon } from '@iconify/vue'
import { wslFirewallCommand } from '~/utils/phoneAccess/wslFirewallCommand'
import type { WindowsNodeInfo } from '~/shared/windows'

const props = defineProps<{ port: number; dockerName?: string }>()
const emit = defineEmits<{ reload: [] }>()
const { t } = useLocalization()
const setup = useWindowsSetupStore()
const folders = useWindowsSharedFoldersStore()
const server = useServerStore()
const asking = ref(false)
const restarting = computed(() => setup.wslRestarting)
const busy = computed(() => restarting.value || folders.changing || server.status === 'updating' || server.status === 'restarting')
const info = ref<WindowsNodeInfo>()
const notTurnedOn = computed(() => info.value?.wslConfigNewerThanVm === false)
const stateLine = computed(() => info.value?.wslNetworkingRequested === 'mirrored'
  ? t(notTurnedOn.value ? 'windowsNetwork.notTurnedOn' : 'windowsNetwork.saved') : '')
const WSLCONFIG_LINES = '[wsl2]\nnetworkingMode=mirrored'
const firewallCommand = computed(() => wslFirewallCommand(props.port))
const COPY_BUTTON = 'inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
const copied = ref<string>()
let timer: ReturnType<typeof setTimeout>

async function readSetting() {
  try { info.value = await window.electronAPI.getYourAutoByteusInfo() }
  catch (error) {
    info.value = undefined
    console.warn('Cannot read WSL settings', error)
  }
}
async function copy(which: string, text: string) {
  await navigator.clipboard.writeText(text)
  copied.value = which
  clearTimeout(timer)
  timer = setTimeout(() => { copied.value = undefined }, 1800)
}
async function restart() {
  asking.value = false
  if (busy.value) return
  await setup.restartWsl()
  if (setup.restartError) return
  await readSetting()
  emit('reload')
}
onMounted(() => { void readSetting(); window.addEventListener('focus', readSetting) })
onBeforeUnmount(() => { clearTimeout(timer); window.removeEventListener('focus', readSetting) })
</script>
