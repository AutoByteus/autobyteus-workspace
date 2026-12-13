import { windowsOperation } from '~/utils/windowsOperation'
import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import type { WindowsSetupAction, WindowsSetupState } from '~/shared/windows'

/** One subscription for the lifetime of the embedded window. The desktop owns every transition. */
export const useWindowsSetupStore = defineStore('windowsSetup', () => {
  const state = shallowRef<WindowsSetupState | null>(null)
  const fresh = computed(() => state.value?.freshlySetUp && state.value.step === 'ready')
  const wslRestarting = shallowRef(false)
  const restartError = shallowRef('')
  let installed = false
  let unsubscribe: (() => void) | undefined
  async function connect() {
    if (unsubscribe) return
    const api = window.electronAPI
    unsubscribe = api.onWindowsSetupState(value => { state.value = value })
    const initial = await api.getWindowsSetupState()
    state.value ??= initial
  }
  function disconnect() { unsubscribe?.(); unsubscribe = undefined; state.value = null }
  function takeFirstInstall() {
    if (!fresh.value || installed) return false
    installed = true
    return true
  }
  const act = (action: WindowsSetupAction) => window.electronAPI.actWindowsSetup(action)
  const choose = (drive: string) => window.electronAPI.chooseWindowsDrive(drive)
  async function restartWsl() {
    if (wslRestarting.value) return
    wslRestarting.value = true
    restartError.value = ''
    try {
      const result = await windowsOperation(() => window.electronAPI.restartWsl(),
        () => ({ ok: false as const, code: 'STOP_FAILED' as const, detail: 'AutoByteus is busy.' }))
      if (!result.ok) restartError.value = result.detail
    } catch (error) { restartError.value = String(error) }
    finally { wslRestarting.value = false }
  }
  return { wslRestarting, restartError, restartWsl, state, fresh, connect, disconnect, act, choose, takeFirstInstall }
})
