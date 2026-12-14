import { useExtensionsStore } from '~/stores/extensionsStore'
import { useWindowsSetupStore } from '~/stores/windowsSetupStore'

/** The Extensions page has just opened and refreshed the catalog. Keep the card's normal failure and retry UI. */
export function useFirstStartEngineInstall() {
  const store = useExtensionsStore()
  const setup = useWindowsSetupStore()
  return async () => {
    if (!setup.takeFirstInstall()) return
    const item = store.itemOf('computer-engine')
    if (item?.state === 'notInstalled' && !item.notAvailableReason) await store.install(item.id)
  }
}
