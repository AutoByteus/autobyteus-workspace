/**
 * The access code (autobyteus-661 pairing-contract §6, REQ-021): `abps_` + base64url of the JSON
 * `{nodeId, address, otherAddresses?, setupCode, expiresAt}`, printed by `autobyteus-docker access-code`, the node's CLI
 * `access-code`, or a node's Create access code. The setup code inside is the node's one-time setup code (NA-5: 30
 * minutes, one use). `address` is the default one; `otherAddresses` (autobyteus-944) are the node's local-network ones.
 *
 * The app reads it strictly and checks it before it connects: a malformed code, an expired one, or one for another
 * node is refused here; a used one is refused by the node at the exchange (`NODE_SETUP_CODE_INVALID`).
 */
export const ACCESS_CODE_PREFIX = 'abps_'

export interface AccessCodeFields {
  nodeId: string
  /** `host:port`, no scheme: the default address. */
  address: string
  /** At most 8 more `host:port` the node is reached at; `[]` when the code names none. */
  otherAddresses: string[]
  setupCode: string
  expiresAt: string
}

export type AccessCodeRefusal = 'malformed' | 'expired' | 'anotherNode'

export type AccessCodeReading =
  | { ok: true; fields: AccessCodeFields }
  | { ok: false; reason: AccessCodeRefusal }

const NODE_ID = /^srv_[A-Za-z0-9_-]{8,}$/
const ADDRESS = /^([A-Za-z0-9.-]+|\[[0-9A-Fa-f:]+\]):\d{1,5}$/
const OTHER_ADDRESSES_MAX = 8
const isAddress = (value: unknown): value is string => typeof value === 'string' && ADDRESS.test(value)

/** The addresses an access code names, the default one first: the only ones its setup code is sent to when a node is added. */
export const accessCodeAddresses = (fields: AccessCodeFields): string[] => [fields.address, ...fields.otherAddresses]

/**
 * The address a code is used at (autobyteus-944): its default one when none is asked for, else the one of its addresses
 * equal to the asked one (scheme, trailing slash and letter case aside); `null` when the code does not name that one.
 */
export const accessCodeAddressFor = (fields: AccessCodeFields, asked: string | null | undefined): string | null => {
  const wanted = String(asked ?? '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '').toLowerCase()
  return wanted ? accessCodeAddresses(fields).find((named) => named.toLowerCase() === wanted) ?? null : fields.address
}

/** Whether pasted text is meant as an access code (else it is a bare setup code, as an older node prints). */
export const looksLikeAccessCode = (text: string): boolean => text.trim().startsWith(ACCESS_CODE_PREFIX)

const decodeBase64Url = (body: string): string => {
  const base64 = body.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)))
}

/** The fields of an access code, read strictly: every field present and well formed (`otherAddresses` may be left out). */
export const readAccessCode = (text: string): AccessCodeReading => {
  const trimmed = text.trim()
  if (!trimmed.startsWith(ACCESS_CODE_PREFIX)) return { ok: false, reason: 'malformed' }
  const body = trimmed.slice(ACCESS_CODE_PREFIX.length)
  if (!body || !/^[A-Za-z0-9_-]+$/.test(body)) return { ok: false, reason: 'malformed' }
  try {
    const parsed = JSON.parse(decodeBase64Url(body)) as Record<string, unknown>
    const { nodeId, address, otherAddresses = [], setupCode, expiresAt } = parsed ?? {}
    if (typeof nodeId !== 'string' || !NODE_ID.test(nodeId)) return { ok: false, reason: 'malformed' }
    if (!isAddress(address)) return { ok: false, reason: 'malformed' }
    if (!Array.isArray(otherAddresses) || otherAddresses.length > OTHER_ADDRESSES_MAX || !otherAddresses.every(isAddress)) return { ok: false, reason: 'malformed' }
    if (typeof setupCode !== 'string' || !setupCode) return { ok: false, reason: 'malformed' }
    if (typeof expiresAt !== 'string' || Number.isNaN(Date.parse(expiresAt))) return { ok: false, reason: 'malformed' }
    return { ok: true, fields: { nodeId, address, otherAddresses, setupCode, expiresAt } }
  } catch {
    return { ok: false, reason: 'malformed' }
  }
}

/**
 * Reads an access code and checks it before connecting:
 * - `expired`: its time has passed (the node would refuse it anyway; say so before trying);
 * - `anotherNode`: it is for another node than `forNodeId` (the node being connected, when known).
 */
export const checkAccessCode = (
  text: string,
  options: { now?: Date; forNodeId?: string | null } = {},
): AccessCodeReading => {
  const reading = readAccessCode(text)
  if (!reading.ok) return reading
  const { fields } = reading
  if (Date.parse(fields.expiresAt) <= (options.now ?? new Date()).getTime()) return { ok: false, reason: 'expired' }
  if (options.forNodeId && options.forNodeId !== fields.nodeId) return { ok: false, reason: 'anotherNode' }
  return reading
}
