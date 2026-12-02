import type { ApplicationHostTransport } from '@autobyteus/application-sdk-contracts'
import type { NodeEndpoints } from '~/types/node'
import { normalizeNodeBaseUrl } from '~/utils/nodeEndpoints'

const toWebsocketBase = (httpBaseUrl: string): string => {
  const normalized = (httpBaseUrl || '').trim().replace(/\/+$/, '')
  if (normalized.startsWith('https://')) {
    return `wss://${normalized.slice('https://'.length)}`
  }
  if (normalized.startsWith('http://')) {
    return `ws://${normalized.slice('http://'.length)}`
  }
  throw new Error(`Unsupported HTTP base URL '${httpBaseUrl}'.`)
}

/**
 * The bootstrap transport of an application page: every URL under its page path (`pagePath`, from the node's page
 * descriptor, REST/WebSocket-base-relative). The page's only node endpoints live there.
 */
export const buildApplicationHostTransport = (
  endpoints: NodeEndpoints,
  pagePath: string,
): ApplicationHostTransport => {
  const httpBaseUrl = normalizeNodeBaseUrl(endpoints.rest.replace(/\/+$/, ''))
  const websocketBaseUrl = toWebsocketBase(httpBaseUrl)
  return {
    backendBaseUrl: `${httpBaseUrl}/rest${pagePath}/backend`,
    backendNotificationsUrl: `${websocketBaseUrl}/ws${pagePath}/backend/notifications`,
    backendWebSocketBaseUrl: `${websocketBaseUrl}/ws${pagePath}/backend/routes`,
    agentCommunicationWebSocketBaseUrl: `${websocketBaseUrl}/ws${pagePath}/agent-communication`,
  }
}
