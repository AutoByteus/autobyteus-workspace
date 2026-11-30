import { localizationRuntime } from '~/localization/runtime/localizationRuntime'

/**
 * autobyteus-661 CR-T6-004: the node no longer accepts this desktop's credential (revoked there, for example by another
 * desktop in Controlled by). A window that sees it only reports it (`nodeAccessStore.reportRefused`); the desktop's
 * main process checks it with its own request and forgets the credential, and the node then needs connecting. One rule
 * for HTTP (401 `NODE_CREDENTIAL_INVALID`) and for a WebSocket (4403 `NODE_CREDENTIAL_REVOKED`, 4401
 * `NODE_CREDENTIAL_INVALID`). The window never shows the raw refusal: it shows the approved Needs-connecting text.
 *
 * Once the credential is forgotten (or for a node never connected), the window's requests carry none and get 401
 * `NODE_CREDENTIAL_REQUIRED` (CR-T6-005): shown the same way, but never reported, since there is nothing to check.
 */
export const NODE_CREDENTIAL_INVALID = 'NODE_CREDENTIAL_INVALID'
export const NODE_CREDENTIAL_REQUIRED = 'NODE_CREDENTIAL_REQUIRED'

const codeOf = (body: unknown): unknown => (body as { code?: unknown } | null | undefined)?.code

/** An HTTP answer refusing the credential this desktop sent: 401 with the node's `NODE_CREDENTIAL_INVALID` body. */
export const isCredentialRefusal = (status: unknown, body: unknown): boolean =>
  status === 401 && codeOf(body) === NODE_CREDENTIAL_INVALID

/** An HTTP answer that means this desktop needs connecting to the node: 401 `NODE_CREDENTIAL_INVALID` or `…_REQUIRED`. */
export const isNeedsConnectingAnswer = (status: unknown, body: unknown): boolean =>
  status === 401 && (codeOf(body) === NODE_CREDENTIAL_INVALID || codeOf(body) === NODE_CREDENTIAL_REQUIRED)

const networkAnswer = (error: unknown) => error as { statusCode?: unknown; result?: unknown } | null | undefined

/** An Apollo network error (`ServerError`: `statusCode`, parsed `result`) refusing the credential this desktop sent. */
export const isNetworkCredentialRefusal = (error: unknown): boolean =>
  isCredentialRefusal(networkAnswer(error)?.statusCode, networkAnswer(error)?.result)

/** An Apollo network error that means this desktop needs connecting to the node (INVALID or REQUIRED). */
export const isNetworkNeedsConnecting = (error: unknown): boolean =>
  isNeedsConnectingAnswer(networkAnswer(error)?.statusCode, networkAnswer(error)?.result)

/** A WebSocket close refusing the credential this desktop sent (reported to the main process). */
export const isCredentialRefusalClose = (close: Readonly<{ code: number; reason: string }>): boolean =>
  (close.code === 4403 && close.reason === 'NODE_CREDENTIAL_REVOKED') || (close.code === 4401 && close.reason === NODE_CREDENTIAL_INVALID)

/** A WebSocket close that means this desktop needs connecting to the node (also 4401 `NODE_CREDENTIAL_REQUIRED`). */
export const isNeedsConnectingClose = (close: Readonly<{ code: number; reason: string }>): boolean =>
  isCredentialRefusalClose(close) || (close.code === 4401 && close.reason === NODE_CREDENTIAL_REQUIRED)

/** The approved text a window shows instead of the raw refusal. */
export const needsConnectingText = (): string => localizationRuntime.translate('workspace.components.workspace.tools.NodeDesktopTile.needs_connecting')

/** The refusal with the approved text as its message; the status and the node's answer are kept. */
export const credentialRefusalError = (error: unknown): Error => {
  const failure = error as { statusCode?: unknown; result?: unknown } | null | undefined
  return Object.assign(new Error(needsConnectingText()), { name: 'NodeCredentialRefused', statusCode: failure?.statusCode, result: failure?.result })
}
