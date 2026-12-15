import { deriveNodeEndpoints } from '~/utils/nodeEndpoints'
import { authorizedFetch } from '~/utils/remoteAccess/authorizedTransport'
import type { VoiceTranscription } from '~/types/voiceInput'

/**
 * Calls one action of a node's extension (extension-contract.md §6): `POST <node>/rest/extensions/:id/actions/:action`
 * with a JSON body or a WAV recording. The desktop attaches the node's owner credential by the request's origin. The
 * node answers `{ output }`, or `{ code, message }` with `EXTENSION_NOT_INSTALLED`, `EXTENSION_OFF`, `EXTENSION_BUSY`,
 * `UNKNOWN_ACTION`, `RECORDING_TOO_LONG` or `ACTION_FAILED`. Also the node's dictation routes (autobyteus-848 N-1/N-2),
 * which a phone reaches too, with its credential.
 */
export class ExtensionActionError extends Error {
  constructor(readonly code: string, message: string) {
    super(message)
  }
}

export type ExtensionActionInput = { json: unknown } | { wav: ArrayBuffer | Blob }

/** One request to a node: its `output`, or an `ExtensionActionError` with the node's code (`NODE_UNREACHABLE` without an answer). */
const requestOutput = async (send: () => Promise<Response>): Promise<unknown> => {
  let response: Response
  try {
    response = await send()
  } catch (cause) {
    throw new ExtensionActionError('NODE_UNREACHABLE', cause instanceof Error ? cause.message : String(cause))
  }
  const body = await response.json().catch(() => null) as { output?: unknown; code?: string; message?: string } | null
  if (!response.ok) {
    throw new ExtensionActionError(body?.code ?? `HTTP_${response.status}`, body?.message ?? `The node answered HTTP ${response.status}.`)
  }
  return body?.output ?? null
}

export const callExtensionAction = async (
  nodeBaseUrl: string,
  extensionId: string,
  action: string,
  input: ExtensionActionInput,
): Promise<unknown> => {
  const url = `${deriveNodeEndpoints(nodeBaseUrl).rest}/extensions/${encodeURIComponent(extensionId)}/actions/${encodeURIComponent(action)}`
  const wav = 'wav' in input
  return requestOutput(() => fetch(url, {
    method: 'POST',
    headers: { 'content-type': wav ? 'audio/wav' : 'application/json' },
    body: wav ? input.wav : JSON.stringify(input.json ?? null),
  }))
}

/** N-1: whether this node can dictate (Voice Input installed, on and ready); false when the node cannot be read. */
export const readVoiceInputAvailable = async (nodeBaseUrl: string): Promise<boolean> => {
  try {
    const response = await authorizedFetch(`${deriveNodeEndpoints(nodeBaseUrl).rest}/voice-input`, { redirect: 'error', cache: 'no-store' })
    if (!response.ok) return false
    return ((await response.json()) as { available?: unknown }).available === true
  } catch {
    return false
  }
}

/** N-2: one WAV recording through the node's Voice Input. */
export const transcribeWithVoiceInput = async (nodeBaseUrl: string, wav: ArrayBuffer): Promise<VoiceTranscription> =>
  await requestOutput(() => authorizedFetch(`${deriveNodeEndpoints(nodeBaseUrl).rest}/voice-input/transcribe`, {
    method: 'POST',
    headers: { 'content-type': 'audio/wav' },
    redirect: 'error',
    body: wav,
  })) as VoiceTranscription
