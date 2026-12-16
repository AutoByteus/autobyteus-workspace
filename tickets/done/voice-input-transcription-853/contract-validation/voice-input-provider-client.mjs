// Prototype of Voice Input 2.0.0's provider client (data contract C-1 provider, C-3 client side, C-4 mapping).
// Throwaway validation code for autobyteus-853, not the implementation. Node 22, no dependencies.
import { lookup } from 'node:dns/promises'
import net from 'node:net'

/**
 * C-4: the error a Voice Input `transcribe` throws. AutoByteus answers every thrown error with ACTION_FAILED and its
 * message (extension-manager.ts:218-223, F-5), so only the message reaches the clients. `cause` stays inside Voice
 * Input: an unreachable provider or a refused key also turns its status Not ready.
 */
export class TranscriptionError extends Error {
  constructor (cause, message) { super(message); this.cause = cause }
}

// ------------------------------------------------------------------------------------------------- C-1: url rule

const PRIVATE_V4 = [['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16]]
const v4ToInt = (ip) => ip.split('.').reduce((n, part) => (n << 8) + Number(part), 0) >>> 0
const inRange = (ip, [base, bits]) => bits === 0 || (v4ToInt(ip) >>> (32 - bits)) === (v4ToInt(base) >>> (32 - bits))
export const isPrivateAddress = (ip) => net.isIPv4(ip) ? PRIVATE_V4.some((range) => inRange(ip, range)) : ip === '::1' || /^f[cd]/i.test(ip)

/** REQ-011: `http` only to this computer or a private network (LAN, Tailscale); anything else needs `https`. */
export const checkEndpointUrl = async (url) => {
  let parsed
  try { parsed = new URL(url) } catch { return { ok: false, message: 'This is not a web address.' } }
  if (parsed.protocol === 'https:') return { ok: true }
  if (parsed.protocol !== 'http:') return { ok: false, message: 'The address must start with http:// or https://.' }
  const host = parsed.hostname.replace(/^\[|\]$/g, '')
  const addresses = net.isIP(host) ? [host] : (await lookup(host, { all: true }).catch(() => [])).map((a) => a.address)
  if (!addresses.length) return { ok: false, message: `${host} cannot be found.` }
  return addresses.every(isPrivateAddress)
    ? { ok: true }
    : { ok: false, message: 'Use https:// for an address outside this computer and your private network.' }
}

// ------------------------------------------------------------------------------------------------- C-3: the WAV sent

/** Mono PCM16 WAV at any rate → 16 kHz mono PCM16 WAV (REQ-006: 10 minutes ≈ 19.2 MB). Averages each output sample's span. */
export const toSixteenKilohertz = (wav) => {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength)
  let offset = 12; let rate = 0; let channels = 0; let bits = 0; let data = null
  while (offset + 8 <= view.byteLength) {
    const id = String.fromCharCode(...wav.subarray(offset, offset + 4)); const size = view.getUint32(offset + 4, true)
    if (id === 'fmt ') { channels = view.getUint16(offset + 10, true); rate = view.getUint32(offset + 12, true); bits = view.getUint16(offset + 22, true) }
    if (id === 'data') data = wav.subarray(offset + 8, offset + 8 + size)
    offset += 8 + size + (size % 2)
  }
  if (channels !== 1 || bits !== 16 || !data) throw new Error('Not a mono PCM16 WAV.')
  const input = new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength))
  const outputLength = rate === 16000 ? input.length : Math.floor(input.length * 16000 / rate)
  const output = rate === 16000 ? input : new Int16Array(outputLength)
  if (rate !== 16000) {
    const step = rate / 16000
    for (let i = 0; i < outputLength; i++) {
      const from = Math.floor(i * step); const to = Math.min(input.length, Math.max(from + 1, Math.floor((i + 1) * step)))
      let sum = 0; for (let j = from; j < to; j++) sum += input[j]
      output[i] = Math.round(sum / (to - from))
    }
  }
  const header = Buffer.alloc(44)
  header.write('RIFF', 0); header.writeUInt32LE(36 + output.byteLength, 4); header.write('WAVE', 8); header.write('fmt ', 12)
  header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22); header.writeUInt32LE(16000, 24)
  header.writeUInt32LE(32000, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34); header.write('data', 36)
  header.writeUInt32LE(output.byteLength, 40)
  return Buffer.concat([header, Buffer.from(output.buffer, output.byteOffset, output.byteLength)])
}

// ------------------------------------------------------------------------------------------------- C-3: the calls

/** C-3: the largest recording Voice Input sends, the same limit the standard API services use. */
export const MAX_RECORDING_BYTES = 25 * 1024 * 1024

const authHeaders = (provider) => provider.apiKey ? { authorization: `Bearer ${provider.apiKey}` } : {}
const hostOf = (url) => new URL(url).host

/** C-3 readiness check, bounded at 3 s (QR-003): {ready, message}. */
export const checkReadiness = async (provider, timeoutMs = 3000) => {
  try {
    const response = await fetch(`${provider.url}/v1/models`, { headers: authHeaders(provider), signal: AbortSignal.timeout(timeoutMs) })
    if (response.status === 200 || response.status === 404) return { ready: true, message: `Recordings go to ${hostOf(provider.url)}.` }
    if (response.status === 401 || response.status === 403) return { ready: false, message: 'The transcription provider refused the key.' }
    return { ready: false, message: `The transcription provider answered HTTP ${response.status}.` }
  } catch {
    return { ready: false, message: `The transcription provider at ${hostOf(provider.url)} cannot be reached.` }
  }
}

/** C-3 request and C-4 mapping: one recording → the 848 result, or a TranscriptionError naming its cause. */
export const transcribe = async (provider, wav, language, timeoutMs = 600_000) => {
  // Finding F-2: a server that refuses an oversized upload before reading it closes the connection, and the client
  // then sees a dropped connection instead of the 413. So Voice Input checks the contract's 25 MB limit itself.
  const sixteenKilohertz = toSixteenKilohertz(wav)
  if (sixteenKilohertz.byteLength > MAX_RECORDING_BYTES) throw new TranscriptionError('too-large', 'The recording is too long for the transcription provider.')
  const form = new FormData()
  form.append('file', new Blob([sixteenKilohertz], { type: 'audio/wav' }), 'recording.wav')
  if (provider.model) form.append('model', provider.model)
  if (language === 'en' || language === 'zh') form.append('language', language)
  form.append('response_format', 'json')
  let response
  try {
    response = await fetch(`${provider.url}/v1/audio/transcriptions`, { method: 'POST', headers: authHeaders(provider), body: form, signal: AbortSignal.timeout(timeoutMs) })
  } catch {
    throw new TranscriptionError('unreachable', `The transcription provider at ${hostOf(provider.url)} cannot be reached.`)
  }
  const body = await response.json().catch(() => null)
  if (response.ok) {
    const text = typeof body?.text === 'string' ? body.text.trim() : ''
    return { text, noSpeech: text === '', detectedLanguage: typeof body?.language === 'string' ? body.language : null }
  }
  const said = body?.error?.message
  if (response.status === 401 || response.status === 403) throw new TranscriptionError('key-refused', 'The transcription provider refused the key.')
  if (response.status === 413) throw new TranscriptionError('too-large', 'The recording is too long for the transcription provider.')
  if (response.status === 429 || response.status === 503) throw new TranscriptionError('busy', 'The transcription provider is busy: try again.')
  throw new TranscriptionError('failed', said || `The transcription provider failed (HTTP ${response.status}).`)
}
