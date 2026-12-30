import { effectScope, watch } from 'vue'
import { NodeChangeFeed, type NodeChangeSocket } from '~/services/nodeChangeFeed/nodeChangeFeed'
import { useUserActionRequestsStore } from '~/stores/userActionRequestsStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import type { ListedUserActionRequest, UserActionRequestsMessage } from '~/types/userActionRequests'
import { getActiveRemoteAccessCredential } from '~/utils/remoteAccess/authorizedTransport'
import { buildAuthenticatedWebSocketUrl } from '~/utils/remoteAccess/websocketAuth'

const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0

const isRequest = (value: unknown): value is ListedUserActionRequest => {
  const request = value as Partial<ListedUserActionRequest> | null
  return !!request && isText(request.requestId) && isText(request.agentRunId)
    && Array.isArray(request.runIds) && request.runIds.every(isText) && request.runIds.includes(request.agentRunId)
}

export const parseUserActionRequestsMessage = (raw: string): UserActionRequestsMessage | null => {
  try {
    const value = JSON.parse(raw) as { type?: unknown; payload?: { requests?: unknown } }
    const requests = value?.payload?.requests
    if (value?.type !== 'USER_ACTION_REQUESTS' || !Array.isArray(requests)) return null
    return { type: 'USER_ACTION_REQUESTS', payload: { requests: requests.filter(isRequest) } }
  } catch {
    return null
  }
}

/**
 * The window node's `/ws/user-action-requests` feed (autobyteus-1016). The node sends the whole list on connect
 * and on every change, so its first frame is the connection's opening frame. The desktop layout and the phone shell
 * retain it.
 */
export class UserActionRequestsFeed extends NodeChangeFeed<UserActionRequestsMessage> {
  constructor(options: Readonly<{
    endpoint(): string | null
    deliver(message: UserActionRequestsMessage): void
    createSocket?(url: string): NodeChangeSocket
    retryDelayMs?(attempt: number): number
  }>) {
    super({ ...options, label: 'User action requests', parse: parseUserActionRequestsMessage, isConnectedFrame: () => true })
  }
}

let feed: UserActionRequestsFeed | null = null
/** The process feed, delivering to the open requests of the bound node. */
export const getUserActionRequestsFeed = (): UserActionRequestsFeed => {
  if (feed) return feed
  const node = useWindowNodeContextStore()
  const created = new UserActionRequestsFeed({
    endpoint: () => {
      try { return buildAuthenticatedWebSocketUrl(node.getBoundEndpoints().userActionRequestsWs, getActiveRemoteAccessCredential() ?? '') }
      catch { return null }
    },
    deliver: (message) => useUserActionRequestsStore().applyMessage(message),
  })
  // Of no component's scope: another node is followed however the shells come and go.
  effectScope(true).run(() => watch(() => node.bindingRevision, () => {
    useUserActionRequestsStore().reset()
    created.rebind()
  }))
  feed = created
  return created
}
