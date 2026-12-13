<template>
  <section class="mt-5 max-w-2xl rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700" data-testid="wsl-network-setup">
    <h3 class="font-semibold text-slate-900">{{ t('wslNetwork.unreachable') }}</h3>
    <ol class="mt-4 list-decimal space-y-5 pl-5 marker:font-semibold marker:text-slate-900">
      <li v-for="(step, index) in steps" :key="step.label" class="pl-1">
        <p>{{ t(step.label) }}</p>
        <div class="mt-2 flex items-start gap-3 rounded-lg bg-slate-50 p-3">
          <pre class="min-w-0 flex-1 whitespace-pre-wrap break-all font-mono text-xs leading-5 text-slate-800">{{ step.command }}</pre>
          <button type="button" class="rounded font-medium text-blue-700 hover:underline" :data-testid="'wsl-copy-' + index" @click="copy(index, step.command)">
            {{ t(copied === index ? 'windowsSetup.copied' : 'wslNetwork.copy') }}
          </button>
        </div>
        <p v-if="index === 0" class="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">{{ t('wslNetwork.warning') }}</p>
      </li>
      <li class="pl-1">
        <p v-if="saved" class="mb-2" role="status">{{ t(setup.wslRestarted ? 'wslNetwork.unsupported' : 'wslNetwork.saved') }}</p>
        <button type="button" class="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          data-testid="wsl-restart" :disabled="setup.wslRestarting || folders.changing || server.status === 'updating'" @click="confirm = true">
          {{ t('wslNetwork.restart') }}
        </button>
        <p v-if="setup.restartError" role="alert" class="mt-2 break-words text-red-700">{{ t('wslNetwork.failed', { detail: setup.restartError }) }}</p>
      </li>
    </ol>
    <ComputerConfirmDialog v-if="confirm" testid="wsl-restart" :title="t('wslNetwork.restart')" :text="t('wslNetwork.confirm')"
      :confirm="t('wslNetwork.restart')" @cancel="confirm = false" @confirm="restart" />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useServerStore } from '~/stores/serverStore'
import { useWindowsSetupStore } from '~/stores/windowsSetupStore'
import { useWindowsSharedFoldersStore } from '~/stores/windowsSharedFoldersStore'
import ComputerConfirmDialog from '~/components/settings/sharedFolders/ComputerConfirmDialog.vue'

const props = defineProps<{ port: number }>()
const emit = defineEmits<{ reload: [] }>()
const { t } = useLocalization()
const setup = useWindowsSetupStore()
const folders = useWindowsSharedFoldersStore()
const server = useServerStore()
const confirm = ref(false)
const saved = ref(false)
const copied = ref(-1)
const steps = computed(() => [
  { label: 'wslNetwork.edit', command: '[wsl2]\nnetworkingMode=mirrored' },
  { label: 'wslNetwork.firewall', command: "New-NetFirewallHyperVRule -Name AutoByteus -DisplayName AutoByteus -Direction Inbound -VMCreatorId '{40E0AC32-46A5-438A-A0B2-2B479E8F2E90}' -Protocol TCP -LocalPorts " + props.port },
])

async function readSetting() {
  const info = await window.electronAPI.getYourAutoByteusInfo()
  saved.value = info.wslNetworkingRequested === 'mirrored'
}
async function copy(index: number, text: string) {
  await navigator.clipboard.writeText(text)
  copied.value = index
}
async function restart() {
  confirm.value = false
  if (folders.changing || server.status === 'updating') return
  await setup.restartWsl()
  if (!setup.restartError) emit('reload')
}
onMounted(() => { void readSetting(); window.addEventListener('focus', readSetting) })
onBeforeUnmount(() => window.removeEventListener('focus', readSetting))
</script>
