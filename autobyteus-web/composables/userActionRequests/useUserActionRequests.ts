import { computed, onBeforeUnmount } from 'vue'
import { getUserActionRequestsFeed } from '~/services/userActionRequests/userActionRequestsFeed'
import { useUserActionRequestsStore } from '~/stores/userActionRequestsStore'

/**
 * A shell (the desktop layout, the phone) follows the node's open user action requests while it is mounted, so marks and
 * cards are current on every page of it (autobyteus-1016).
 */
export const useUserActionRequests = () => {
  const store = useUserActionRequestsStore()
  const release = getUserActionRequestsFeed().retain()
  onBeforeUnmount(release)
  return { anyOpen: computed(() => store.anyOpen) }
}
