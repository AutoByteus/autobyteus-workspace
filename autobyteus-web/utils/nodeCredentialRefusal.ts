import { localizationRuntime } from '~/localization/runtime/localizationRuntime'

/**
 * autobyteus-661 CR-T6-004: the node no longer accepts this desktop's credential (revoked there, for example by another
 * desktop in Controlled by). A window that sees it only reports it (`nodeAccessStore.reportRefused`); the desktop's
 * main process checks it with its own request and forgets the credential, and the node then needs connecting. One rule
 * for HTTP (401 `NODE_CREDENTIAL_INVALID`) and for a WebSocket (4403 `NODE_CREDENTIAL_REVOKED`, 4401
 * `NODE_CREDENTIAL_INVALID`). The window never shows the raw refusal: it shows the approved Needs-connecting text.
 */
export const NODE_CREDENTIAL_INVALID = 'NODE_CREDENTIAL_INVALID'

/** An HTTP answer refusing the credential: 401 with the node's `NODE_CREDENTIAL_INVALID` body. */
export const isCredentialRefusal = (status: unknown, body: unknown): boolean =>
  status === 401 && (body as { code?: unknown } | null | undefined)?.code === NODE_CREDENTIAL_INVALID

/** An Apollo network error (`ServerError`: `statusCode`, parsed `result`) refusing the credential. */
export const isNetworkCredentialRefusal = (error: unknown): boolean => {
  const failure = error as { statusCode?: unknown; result?: unknown } | null | undefined
  return isCredentialRefusal(failure?.statusCode, failure?.result)
}

/** A WebSocket close refusing the credential. */
export const isCredentialRefusalClose = (close: Readonly<{ code: number; reason: string }>): boolean =>
  (close.code === 4403 && close.reason === 'NODE_CREDENTIAL_REVOKED') || (close.code === 4401 && close.reason === NODE_CREDENTIAL_INVALID)

/** The approved text a window shows instead of the raw refusal. */
export const needsConnectingText = (): string => localizationRuntime.translate('workspace.components.workspace.tools.NodeDesktopTile.needs_connecting')

/** The refusal with the approved text as its message; the status and the node's answer are kept. */
export const credentialRefusalError = (error: unknown): Error => {
  const failure = error as { statusCode?: unknown; result?: unknown } | null | undefined
  return Object.assign(new Error(needsConnectingText()), { name: 'NodeCredentialRefused', statusCode: failure?.statusCode, result: failure?.result })
}
