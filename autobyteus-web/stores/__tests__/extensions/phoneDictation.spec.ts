import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useVoiceInputStore } from '~/stores/voiceInputStore'

const { toast, node, resume } = vi.hoisted(() => ({
  toast: vi.fn(), node: { nodeBaseUrl: '', activeCredential: '' }, resume: { callback: () => {} },
}))
vi.mock('~/utils/remoteAccess/mobileRuntime', () => ({ isMobileRemoteAccessRuntime: () => true }))
vi.mock('~/composables/useToasts', () => ({ useToasts: () => ({ addToast: toast }) }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => node }))
vi.mock('~/stores/mobileNodeSessionStore', () => ({ useMobileNodeSessionStore: () => node }))
vi.mock('~/services/liveStreamLifecycle/pageResumeSignal', () => ({
  subscribePageResume: (callback: () => void) => { resume.callback = callback; return () => {} },
}))

// Real home, capture, bridge, transport and store. Double only the native endpoint, node, lifecycle signal and target.
describe('phone dictation', () => {
  const target = { key: 'member', isCurrent: vi.fn(), appendTranscript: vi.fn() }
  const listeners = new Set<(event: { data: string }) => void>()
  const posted: { type: string, id: string }[] = []
  const reply = (type: string, fields: object = {}) => {
    const data = JSON.stringify({ type, id: posted.at(-1)?.id, ...fields })
    for (const listener of listeners) listener({ data })
  }
  const http = vi.fn()
  let voice: ReturnType<typeof useVoiceInputStore>
  let capability: boolean
  beforeEach(() => {
    setActivePinia(createPinia())
    node.nodeBaseUrl = location.origin
    node.activeCredential = 'test-phone'
    posted.length = 0
    capability = true
    vi.stubGlobal('AutoByteusShell', {
      addEventListener: (_: string, cb: (e: { data: string }) => void) => listeners.add(cb),
      removeEventListener: (_: string, cb: (e: { data: string }) => void) => listeners.delete(cb),
      postMessage: (data: string) => {
        const message = JSON.parse(data)
        posted.push(message)
        if (message.type === 'hello') reply('shell', { recording: capability })
      },
    })
    http.mockReset().mockImplementation(async () => Response.json({ available: true }))
    vi.stubGlobal('fetch', http)
    target.isCurrent.mockReturnValue(true)
    voice = useVoiceInputStore()
  })
  it('does not offer this computer’s microphone panel on the phone', () => {
    expect(voice.dictatesOn('embedded-local')).toBe(false)
  })
  afterEach(async () => {
    await voice.cleanup()
    expect(listeners.size).toBe(0)
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })
  const start = async (type = 'recordingStarted', fields = {}) => {
    const from = posted.length // After an automatic end the last post may still be the previous start.
    const pending = voice.startRecording({ source: 'composer', target })
    await vi.waitFor(() => expect(posted.slice(from).at(-1)?.type).toBe('startRecording'))
    reply(type, fields)
    await pending
  }
  const finish = async () => {
    const stopping = voice.stopRecording()
    expect(posted.at(-1)?.type).toBe('stopRecording')
    reply('recordingFinished', { wavBase64: 'AQID', limitReached: false })
    await stopping
  }
  it.each(['browser', 'demo', 'unpaired', 'another origin'])('hides the button without polling: %s', async mode => {
    if (mode === 'browser') vi.stubGlobal('AutoByteusShell', undefined)
    if (mode === 'demo') capability = false
    if (mode === 'unpaired') node.activeCredential = ''
    if (mode === 'another origin') node.nodeBaseUrl = 'https://other.invalid'
    await voice.initialize()
    expect(voice.isAvailable).toBe(false)
    expect(http).not.toHaveBeenCalled()
  })
  it('rechecks when resumed after a failed availability read', async () => {
    http.mockRejectedValueOnce(new TypeError())
    await voice.initialize()
    expect(voice.isAvailable).toBe(false)
    resume.callback()
    await vi.waitFor(() => expect(voice.isAvailable).toBe(true))
  })
  it('sends the one stopped WAV only to the bound node with the phone credential and appends once', async () => {
    await start()
    const id = posted.at(-1)!.id
    reply('recordingFinished', { id: 'old', wavBase64: 'AAAA', limitReached: true })
    expect(http).toHaveBeenCalledTimes(1)
    http.mockResolvedValueOnce(Response.json({ output: { text: 'notes', noSpeech: false, detectedLanguage: 'en' } }))
    await finish()
    expect(posted.at(-1)).toEqual({ type: 'stopRecording', id })
    expect(http.mock.calls.map(([url]) => url)).toEqual([location.origin + '/rest/voice-input', location.origin + '/rest/voice-input/transcribe'])
    for (const [, init] of http.mock.calls) {
      expect(init.headers.get('authorization')).toBe('Bearer test-phone')
      expect(init.redirect).toBe('error')
    }
    const init = http.mock.calls[1]![1]
    expect(init.headers.get('content-type')).toBe('audio/wav')
    expect(new Uint8Array(init.body)).toEqual(new Uint8Array([1, 2, 3]))
    expect(target.appendTranscript).toHaveBeenCalledExactlyOnceWith('notes')
  })
  it.each(['PERMISSION_DENIED', 'MICROPHONE_UNAVAILABLE', 'BUSY'])('fails to start: %s', async code => {
    await start('recordingFailed', { code })
    expect(voice.error).toMatch(code === 'PERMISSION_DENIED' ? /Settings/ : /unavailable|already/)
    expect(voice.isStarting || voice.isRecording).toBe(false)
    expect(http).toHaveBeenCalledOnce()
  })
  it.each(['BACKGROUND', 'INTERRUPTED'])('discards audio on %s', async reason => {
    await start()
    reply('recordingEnded', { reason })
    expect(voice.error).toContain('Nothing was sent')
    expect(http).toHaveBeenCalledOnce()
    expect(voice.isRecording).toBe(false)
  })
  it.each(['stop pending', '10-minute limit'])('ends an interrupted take once and allows a retry: %s', async mode => {
    await start()
    const first = posted.at(-1)!.id
    const stopping = mode === 'stop pending' ? voice.stopRecording() : undefined
    if (stopping) {
      expect(posted.at(-1)).toEqual({ type: 'stopRecording', id: first })
      expect(voice.isTranscribing).toBe(true)
    } else {
      expect(voice.isRecording).toBe(true)
    }
    reply('recordingEnded', { reason: 'INTERRUPTED' })
    await stopping
    expect(toast).toHaveBeenCalledExactlyOnceWith('Recording was interrupted, for example by a call. Nothing was sent.', 'error')
    expect(voice.isRecording).toBe(false)
    expect(voice.isTranscribing).toBe(false)
    expect(target.appendTranscript).not.toHaveBeenCalled()
    expect(http).toHaveBeenCalledOnce() // availability only
    await start()
    expect(voice.isRecording).toBe(true)
    expect(posted.at(-1)!.id).not.toBe(first)
    expect(voice.error).toBeNull()
  })
  it('drops the previous member’s recording and late reply', async () => {
    await start()
    const id = posted.at(-1)!.id
    await voice.cancelOperationForTarget(target.key)
    expect(posted.at(-1)).toEqual({ type: 'cancelRecording', id })
    reply('recordingFinished', { wavBase64: 'AAAA', limitReached: true })
    expect(http).toHaveBeenCalledOnce()
  })
  it('ignores a transcript arriving after leaving the draft, even if the same member is reopened', async () => {
    await start()
    let respond!: (value: Response) => void
    http.mockReturnValueOnce(new Promise<Response>(resolve => { respond = resolve }))
    const stopping = finish()
    await vi.waitFor(() => expect(http).toHaveBeenCalledTimes(2))
    await voice.cancelOperationForTarget(target.key)
    respond(Response.json({ output: { text: 'late', noSpeech: false, detectedLanguage: 'en' } }))
    await stopping
    expect(target.appendTranscript).not.toHaveBeenCalled()
    expect(voice.isTranscribing).toBe(false)
    expect(voice.latestResult?.transcript).toBe('')
  })
  it('drops a pending permission request on leaving and rejects a late start', async () => {
    const starting = voice.startRecording({ source: 'composer', target })
    await vi.waitFor(() => expect(posted.at(-1)?.type).toBe('startRecording'))
    const id = posted.at(-1)!.id
    await voice.cancelOperationForTarget(target.key)
    reply('recordingStarted', { id })
    await starting
    expect(posted.at(-1)).toEqual({ type: 'cancelRecording', id })
    expect(voice.isRecording || voice.isStarting).toBe(false)
    expect(toast).not.toHaveBeenCalled()
  })
  it('transcribes at the limit and reports silence', async () => {
    await start()
    http.mockResolvedValueOnce(Response.json({ output: { text: '', noSpeech: true, detectedLanguage: null } }))
    reply('recordingFinished', { wavBase64: 'AAAA', limitReached: true })
    await vi.waitFor(() => expect(voice.latestResult?.outcome).toBe('no-speech'))
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('10 minutes'), 'info')
    expect(target.appendTranscript).not.toHaveBeenCalled()
  })
  it.each([
    ['EXTENSION_OFF', /off/], ['EXTENSION_NOT_INSTALLED', /not installed/], ['EXTENSION_BUSY', /busy/],
    ['RECORDING_TOO_LONG', /too long/], ['NODE_UNREACHABLE', /connection/], ['ACTION_FAILED', /failed/],
  ] as const)('leaves the draft alone and explains %s', async (code, expected) => {
    await start()
    if (code === 'NODE_UNREACHABLE') http.mockRejectedValueOnce(new TypeError())
    else http.mockResolvedValueOnce(Response.json({ code }, { status: 409 }))
    http.mockResolvedValueOnce(Response.json({ available: false }))
    await finish()
    expect(voice.error).toMatch(expected)
    expect(voice.isTranscribing).toBe(false)
    expect(target.appendTranscript).not.toHaveBeenCalled()
    if (code === 'EXTENSION_OFF' || code === 'EXTENSION_NOT_INSTALLED') expect(voice.isAvailable).toBe(false)
  })
})
