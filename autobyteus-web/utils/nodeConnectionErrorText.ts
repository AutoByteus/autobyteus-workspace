import type { NodeProbeCause } from '~/utils/nodeIdentityProbe'
import type { NodeSettingsFailure } from '~/utils/nodeSettingsError'

type Translate = (key: string, params?: Record<string, string | number>) => string

export const NODES_PAGE_KEY = 'settings.components.settings.NodesPage.'
const k = (key: string): string => `${NODES_PAGE_KEY}${key}`

const hostName = (host: string): string => host.replace(/:\d+$/, '').replace(/^\[|\]$/g, '')
const hostOf = (address: string | undefined): string => {
  if (!address) return ''
  try { return new URL(address).host } catch { return address }
}

/**
 * The plain-words cause of a node that did not answer (one-nodes-tab REQ-707): "fetch failed" is never shown. A name
 * that cannot be found says from where when another node looked for it.
 */
export const causeText = (t: Translate, cause: NodeProbeCause | undefined, host: string, fromNode?: string, name = ''): string => {
  switch (cause) {
    // autobyteus-661 REQ-017: a peer on the private network, as the node classified it (possibly blocked is a guess).
    case 'possiblyBlocked': return t('nodes.privateNetwork.possiblyBlocked', { name })
    case 'offline': return t(k('cause.offline'), { name })
    // autobyteus-426 REQ-020: the node at the address refuses the name it was addressed by (its Host gate), as the node
    // or the desktop window read it (autobyteus-435 DEC-019).
    case 'host_refused': return t(k('cause.hostRefused'), { host: hostName(host) })
    case 'refused': return t(k('cause.refused'))
    case 'timeout': return t(k('cause.timeout'))
    case 'not_found': return fromNode ? t(k('cause.dnsFrom'), { host: hostName(host), node: fromNode }) : t(k('cause.dns'), { host: hostName(host) })
    case 'not_autobyteus': return t(k('cause.notAutobyteus'))
    case 'identity_pending': return t(k('cause.identityPending'))
    // autobyteus-437 M-8b: the node refuses this network (it is not this computer, its Tailscale or an allowed network).
    case 'network_refused': return t(k('cause.networkRefused'))
    // autobyteus-435 REQ-003: something answers but refuses this page, which cannot read why (a browser window).
    case 'window_refused': return t(k('cause.windowRefused'), { host: hostName(host) })
    default: return t(k('cause.unreachable'))
  }
}

/**
 * autobyteus-661 CR-T6-003: a refused connect (setup exchange) in plain words. The node's own refusal keeps its
 * message; a node that was not reached gets its cause (`causeText`), and an answer that was not the node's
 * (`HTTP_<status>`, no refusal of its own) reads as not AutoByteus. "fetch failed" or a status line is never shown.
 */
export const connectRefusalText = (t: Translate, refused: Readonly<{ code: string; message: string; reason?: NodeProbeCause }>, host: string): string => {
  if (refused.code === 'NODE_UNREACHABLE') return causeText(t, refused.reason ?? 'unreachable', host)
  if (refused.code === 'NODE_NETWORK_REFUSED') return causeText(t, 'network_refused', host)
  if (/^HTTP_\d+$/.test(refused.code)) return causeText(t, 'not_autobyteus', host)
  return refused.message
}

/** The Docker hint (design § Loopback Hint Surface): only for a node in a container whose first address was loopback. */
export interface NodeAddressHintModel {
  firstTried: string
  suggestion: string | null
}

export const addressHintOf = (failure: NodeSettingsFailure | undefined): NodeAddressHintModel | null => {
  if (!failure?.loopbackInContainer || !failure.address) return null
  let suggestion: string | null = null
  try {
    const url = new URL(failure.address)
    suggestion = `${url.protocol}//host.docker.internal:${url.port || (url.protocol === 'https:' ? '443' : '80')}`
  } catch { suggestion = null }
  return { firstTried: failure.address, suggestion }
}

/**
 * A refused change or a failed step, in words. `node` is the other node's name; `fromNode` names the node that looked
 * for an address, when it is not this window; `name` is the name a register or rename step wrote.
 */
export const failureText = (
  t: Translate, failure: NodeSettingsFailure, context: { node: string; fromNode?: string; name?: string },
): string => {
  const { node, fromNode } = context
  switch (failure.code) {
    case 'PEER_UNREACHABLE': return causeText(t, failure.reason, hostOf(failure.address), fromNode)
    case 'PEER_IDENTITY_MISMATCH': return t(k('address.different'))
    case 'PEER_NOT_AUTOBYTEUS': return t(k('cause.notAutobyteus'))
    case 'PEER_HOST_REFUSED': return t(k('cause.hostRefused'), { host: failure.host ?? hostName(hostOf(failure.address)) })
    case 'NODE_IDENTITY_NOT_MIGRATED': return t(k('cause.identityPending'))
    case 'PEER_IS_THIS_NODE': return t(k('cause.thisNode'))
    case 'PEER_NOT_REGISTERED': return t(k('line.notRegisteredThere'), { name: node })
    case 'PEER_NAME_INVALID': return t(k('rename.errorName'))
    case 'PEER_URL_INVALID': return t(k('add.errorAddress'))
    case 'PEER_NAME_TAKEN': return t(k('error.nameTaken'), { node, name: context.name ?? '' })
    default: return t(k('error.other'), { node, message: failure.message })
  }
}
