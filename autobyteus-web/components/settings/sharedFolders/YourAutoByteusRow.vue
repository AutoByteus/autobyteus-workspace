<template>
  <div class="flex flex-wrap items-center gap-3 px-4 py-3" data-testid="computer-own">
    <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700" aria-hidden="true">
      <Icon icon="heroicons:computer-desktop" class="h-5 w-5" />
    </span>
    <div class="min-w-0 flex-1 basis-32 sm:basis-44">
      <p class="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
        {{ t('computers.yourAutoByteus') }}
        <span class="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-800">{{ t('computers.ownLine') }}</span>
      </p>
      <p v-if="info" class="mt-1 text-xs tabular-nums text-slate-500">{{ t('computers.ownDetail', { version: info.version, gb: (info.diskBytes / 1e9).toFixed(1), drive: info.drive }) }}</p>
    </div>
    <div class="ml-auto flex items-center gap-2">
      <button type="button" class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50" @click="openScreen">{{ t('computers.open') }}</button>
      <RowMenu
        testid="computer-own" :label="t('computers.more', { name: t('computers.yourAutoByteus') })"
        :note="t('computers.ownMenuNote')" :footnote="t('computers.ownRemoveNote')"
        :items="[{ id: 'restart', label: t('computers.ownRestart'), run: () => { ask = true } }]"
      />
    </div>
    <ComputerConfirmDialog
      v-if="ask" testid="own-restart" :title="t('computers.ownRestartDialog.title')" :confirm="t('computers.ownRestart')"
      :text="t('computers.ownRestartDialog.body') + ' ' + t('computers.ownRestartDialog.time')" @cancel="ask = false" @confirm="restart"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import { useOpenNodeDesktop } from '~/composables/useOpenNodeDesktop'
import { useServerStore } from '~/stores/serverStore'
import { useWindowsSharedFoldersStore } from '~/stores/windowsSharedFoldersStore'
import type { WindowsNodeInfo } from '~/shared/windows'
import RowMenu from './RowMenu.vue'
import ComputerConfirmDialog from './ComputerConfirmDialog.vue'

const openScreen = useOpenNodeDesktop()
const { t } = useLocalization()
const server = useServerStore()
const folders = useWindowsSharedFoldersStore()
const info = ref<WindowsNodeInfo>()
const ask = ref(false)
onMounted(async () => { info.value = await window.electronAPI.getYourAutoByteusInfo() })
function restart() {
  ask.value = false
  if (!folders.changing) void server.restartServer()
}
</script>
