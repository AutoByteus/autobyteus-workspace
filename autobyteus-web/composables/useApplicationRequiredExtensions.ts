import { reactive, ref, watch, type Ref } from 'vue'
import type { ApplicationRequiredExtension } from '@autobyteus/application-sdk-contracts'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { fetchApplicationJson } from '~/utils/application/applicationRestClient'

/**
 * The application's required extensions as the node has them (autobyteus-72): read when the screen appears and when its
 * application changes, and again on "Check again". The screen never waits for it, and a failed first read leaves the
 * list empty: the page works as without it (REQ-006).
 */
export function useApplicationRequiredExtensions(applicationId: Readonly<Ref<string>>) {
  const windowNode = useWindowNodeContextStore()
  const extensions = ref<ApplicationRequiredExtension[]>([])
  const checking = ref(false)
  const checkFailed = ref(false)
  /** Counts the applications shown, so that a late answer for an earlier one is dropped. */
  let shown = 0

  const read = async (): Promise<ApplicationRequiredExtension[]> =>
    (await fetchApplicationJson<{ requiredExtensions: ApplicationRequiredExtension[] }>(
      windowNode.getBoundEndpoints().rest,
      `/applications/${encodeURIComponent(applicationId.value)}/required-extensions`,
    )).requiredExtensions

  watch(applicationId, async () => {
    const mine = ++shown
    extensions.value = []
    checking.value = false
    checkFailed.value = false
    try {
      const list = await read()
      if (mine === shown) extensions.value = list
    } catch {
      // Additional information only: nothing is shown without it.
    }
  }, { immediate: true })

  const checkAgain = async (): Promise<void> => {
    if (checking.value) return
    const mine = shown
    checking.value = true
    checkFailed.value = false
    try {
      const list = await read()
      if (mine === shown) extensions.value = list
    } catch {
      if (mine === shown) checkFailed.value = true
    } finally {
      if (mine === shown) checking.value = false
    }
  }

  return reactive({ extensions, checking, checkFailed, checkAgain })
}
