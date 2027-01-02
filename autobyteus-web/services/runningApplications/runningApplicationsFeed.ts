import { watch } from 'vue'
import { NodeChangeFeed, type NodeChangeSocket } from '~/services/nodeChangeFeed/nodeChangeFeed'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import type { RunningApplicationsMessage } from '~/types/runningApplications'
import { getActiveRemoteAccessCredential } from '~/utils/remoteAccess/authorizedTransport'
import { buildAuthenticatedWebSocketUrl } from '~/utils/remoteAccess/websocketAuth'

const isStringList = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === 'string')

export const parseRunningApplicationsMessage = (raw: string): RunningApplicationsMessage | null => {
  try {
    const value = JSON.parse(raw) as {
      type?: unknown
      payload?: { applications?: unknown; stoppedApplicationIds?: unknown; nodeInstanceId?: unknown; installedApplicationsRevision?: unknown }
    }
    const payload = value?.payload
    if (value?.type !== 'RUNNING_APPLICATIONS' || !payload || !Array.isArray(payload.applications) || !isStringList(payload.stoppedApplicationIds)
      || typeof payload.installedApplicationsRevision !== 'number' || !Number.isSafeInteger(payload.installedApplicationsRevision)
      || typeof payload.nodeInstanceId !== 'string' || !payload.nodeInstanceId) {
      return null
    }
    const applications = payload.applications.filter((item): item is RunningApplicationsMessage['payload']['applications'][number] => (
      Boolean(item) && typeof item.applicationId === 'string' && ['STARTING', 'RUNNING', 'STOPPING'].includes(item.state)
      && typeof item.workingAgentCount === 'number' && typeof item.agentActivityRevision === 'number'
    ))
    return {
      type: 'RUNNING_APPLICATIONS',
      payload: { applications, stoppedApplicationIds: payload.stoppedApplicationIds, nodeInstanceId: payload.nodeInstanceId, installedApplicationsRevision: payload.installedApplicationsRevision },
    }
  } catch {
    return null
  }
}

/**
 * The window node's `/ws/applications/running` feed (autobyteus-732, DS-005). The node sends the whole list on connect
 * and on every change, so its first frame is the connection's opening frame. The desktop's application host retains it
 * while Applications are on; the phone's application host while Applications or an application is shown, or a page is
 * kept (autobyteus-781).
 */
export class RunningApplicationsFeed extends NodeChangeFeed<RunningApplicationsMessage> {
  constructor(options: Readonly<{
    endpoint(): string | null
    deliver(message: RunningApplicationsMessage): void
    createSocket?(url: string): NodeChangeSocket
    retryDelayMs?(attempt: number): number
  }>) {
    super({ ...options, label: 'Running applications', parse: parseRunningApplicationsMessage, isConnectedFrame: () => true })
  }
}

let feed: RunningApplicationsFeed | null = null
/** The process feed, delivering to the running applications store of the bound node. */
export const getRunningApplicationsFeed = (): RunningApplicationsFeed => {
  if (feed) return feed
  const node = useWindowNodeContextStore()
  const created = new RunningApplicationsFeed({
    endpoint: () => {
      try { return buildAuthenticatedWebSocketUrl(node.getBoundEndpoints().runningApplicationsWs, getActiveRemoteAccessCredential() ?? '') }
      catch { return null }
    },
    deliver: (message) => useRunningApplicationsStore().applyMessage(message),
  })
  watch(() => node.bindingRevision, () => {
    useRunningApplicationsStore().reset()
    created.rebind()
  })
  feed = created
  return created
}
export const resetRunningApplicationsFeedForTests = (): void => { feed = null }
