import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

/** One entry of "Controlled by": an owner credential of this node (NA-11), `current` when this AutoByteus holds it. */
export interface NodeController {
  credentialId: string
  desktopName: string
  createdAt: string
  lastSeenAt: string | null
  current: boolean
}

/** An access code this node made (pairing-contract §6): it works once, until `expiresAt`. */
export interface CreatedAccessCode {
  accessCode: string
  expiresAt: string
  address: string
}

export type ThisNodeAccessFailure = { ok: false; code: string; message: string }

const REQUEST_TIMEOUT_MS = 15_000

/**
 * This node's owner actions in Manage Nodes (autobyteus-661 T-6; extensions-ui-516 UIS-004, REQ-021, REQ-022), against
 * the window's own node:
 * - where an access code would point (`GET /rest/node-access/access-codes/address`): `null` hides Create access code;
 * - Create access code (`POST /rest/node-access/access-codes`);
 * - Controlled by (`GET /rest/node-access/owner-credentials`) and Revoke (`DELETE …/:credentialId`).
 * The desktop attaches this window's credential to its node's requests; a window without owner access is refused there.
 */
export const useThisNodeAccessStore = defineStore('thisNodeAccess', () => {
  const codeAddress = ref<string | null>(null)
  const controllers = ref<NodeController[]>([])
  const controllersLoaded = ref(false)

  const base = (): string => useWindowNodeContextStore().getBoundEndpoints().rest.replace(/\/+$/, '')

  const request = async (path: string, init: RequestInit = {}): Promise<Response> =>
    fetch(`${base()}${path}`, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })

  const failureOf = async (response: Response): Promise<ThisNodeAccessFailure> => {
    const body = await response.json().catch(() => ({})) as { code?: string; message?: string }
    return { ok: false, code: body.code ?? `HTTP_${response.status}`, message: body.message ?? response.statusText }
  }

  /** Reads where an access code of this node would point; `null` when no other computer could reach it, or on failure. */
  async function refreshCodeAddress(): Promise<void> {
    try {
      const response = await request('/node-access/access-codes/address')
      const body = response.ok ? await response.json() as { address?: unknown } : null
      codeAddress.value = typeof body?.address === 'string' && body.address ? body.address : null
    } catch {
      codeAddress.value = null
    }
  }

  async function createAccessCode(): Promise<{ ok: true; code: CreatedAccessCode } | ThisNodeAccessFailure> {
    try {
      const response = await request('/node-access/access-codes', { method: 'POST' })
      if (!response.ok) {
        const failure = await failureOf(response)
        if (failure.code === 'NODE_NO_REACHABLE_ADDRESS') codeAddress.value = null
        return failure
      }
      return { ok: true, code: await response.json() as CreatedAccessCode }
    } catch (error) {
      return { ok: false, code: 'NETWORK', message: error instanceof Error ? error.message : String(error) }
    }
  }

  async function refreshControllers(): Promise<void> {
    try {
      const response = await request('/node-access/owner-credentials')
      if (!response.ok) return
      const body = await response.json() as { credentials?: NodeController[] }
      controllers.value = Array.isArray(body.credentials) ? body.credentials : []
      controllersLoaded.value = true
    } catch {
      // Kept as last read; the section shows what it knows.
    }
  }

  async function revoke(credentialId: string): Promise<{ ok: true } | ThisNodeAccessFailure> {
    try {
      const response = await request(`/node-access/owner-credentials/${encodeURIComponent(credentialId)}`, { method: 'DELETE' })
      if (!response.ok && response.status !== 404) return failureOf(response)
      controllers.value = controllers.value.filter((entry) => entry.credentialId !== credentialId)
      return { ok: true }
    } catch (error) {
      return { ok: false, code: 'NETWORK', message: error instanceof Error ? error.message : String(error) }
    }
  }

  return { codeAddress, controllers, controllersLoaded, refreshCodeAddress, createAccessCode, refreshControllers, revoke }
})
