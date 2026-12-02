import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { NodeAccessActionResult, NodeAccessState, NodeAccessStates } from '~/shared/nodeAccessTypes'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

/** A window reports a refused credential for an entry at most this often; the main process checks it each time. */
export const REFUSAL_REPORT_INTERVAL_MS = 10_000

/**
 * The window's view of this desktop's node credentials (autobyteus-437 DS-003; node access model NA-5, NA-8): each
 * node entry's state, and Connect (with a setup code) and Disconnect. The desktop's main process holds the
 * credentials; a window never sees one. Desktop only: a browser window has no desktop shell.
 */
export const useNodeAccessStore = defineStore('nodeAccess', () => {
  const states = ref<NodeAccessStates>({})
  let listening = false

  const supported = (): boolean => typeof window !== 'undefined' && Boolean(window.electronAPI?.getNodeAccessStates)

  async function initialize(): Promise<void> {
    if (listening || !supported()) return
    listening = true
    window.electronAPI.onNodeAccessChanged((next) => { states.value = next })
    try {
      states.value = await window.electronAPI.getNodeAccessStates()
    } catch (cause) {
      console.warn('Failed to read the node connection states:', cause)
    }
  }

  const stateOf = (entryId: string): NodeAccessState | null => states.value[entryId] ?? null

  const apply = (result: NodeAccessActionResult): NodeAccessActionResult => {
    if (result.ok) states.value = result.states
    return result
  }

  async function connect(entryId: string, setupCode: string): Promise<NodeAccessActionResult> {
    return apply(await window.electronAPI.connectNode(entryId, setupCode))
  }

  async function disconnect(entryId: string): Promise<NodeAccessActionResult> {
    return apply(await window.electronAPI.disconnectNode(entryId))
  }

  const reportedAt = new Map<string, number>()
  /**
   * autobyteus-661 CR-T6-004: a request with this desktop's credential for the entry was refused (401
   * `NODE_CREDENTIAL_INVALID`, 4403 `NODE_CREDENTIAL_REVOKED`). The window only reports it: the main process checks
   * with its own request and forgets the credential when the node no longer accepts it; the state follows.
   */
  async function reportRefused(entryId: string | null | undefined): Promise<void> {
    if (!entryId || !supported() || typeof window.electronAPI.checkNodeAccess !== 'function') return
    if (stateOf(entryId) === 'needs_connecting') return
    const now = Date.now()
    if (now - (reportedAt.get(entryId) ?? -Infinity) < REFUSAL_REPORT_INTERVAL_MS) return
    reportedAt.set(entryId, now)
    try {
      apply(await window.electronAPI.checkNodeAccess(entryId))
    } catch (cause) {
      console.warn('Failed to check the node connection:', cause)
    }
  }

  /**
   * The window's own requests carry this desktop's owner credential for a remote node: a desktop window bound to a
   * remote entry. Not the embedded node's window (its launch credential), not a browser or a phone (their own rules).
   */
  const windowUsesOwnerCredential = (): boolean => supported() && !useWindowNodeContextStore().isEmbeddedWindow

  /** `reportRefused` for the node this window is bound to (its own requests). */
  function reportWindowNodeRefused(): Promise<void> {
    return windowUsesOwnerCredential() ? reportRefused(useWindowNodeContextStore().entryId) : Promise.resolve()
  }

  return { states, supported, initialize, stateOf, connect, disconnect, reportRefused, windowUsesOwnerCredential, reportWindowNodeRefused }
})
