import { useApplicationEntry } from '~/composables/useApplicationEntry'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationStore } from '~/stores/applicationStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { readApplicationLaunchReadiness } from '~/utils/application/applicationLaunchReadiness'
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime'

export function useApplicationOpening() {
  const { enterApplication } = useApplicationEntry()
  const { t } = useLocalization()
  const openSettings = (id: string) => navigateTo('/applications/' + encodeURIComponent(id))

  const openApplication = async (id: string) => {
    // The phone's route middleware and host perform the check there.
    if (isMobileRemoteAccessRuntime()) return openSettings(id)
    const running = useRunningApplicationsStore()
    if (running.isRunning(id)) return enterApplication(id)
    const node = useWindowNodeContextStore()
    const binding = node.bindingRevision
    let ready = false
    try {
      ready = (await readApplicationLaunchReadiness({
        applicationId: id,
        appName: useApplicationStore().getCatalogEntryById(id)?.name ?? '',
        restBaseUrl: node.getBoundEndpoints().rest.replace(/\/+$/, ''),
        t,
      })).isLaunchReady
    } catch { /* The settings page shows the reason for the failed read. */ }
    if (binding === node.bindingRevision) return ready ? enterApplication(id) : openSettings(id)
  }
  return { openApplication, openSettings }
}
