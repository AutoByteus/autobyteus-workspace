import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

/**
 * The voice store on the desktop (UC-008, autobyteus-848): the dictation flow with this computer's dictation home and
 * its real web capture (`webAudioCapture`), whose browser audio APIs are stubbed. The node's dictation routes (N-1,
 * N-2) are the client's doubles.
 */
const { availableMock, transcribeMock } = vi.hoisted(() => ({ availableMock: vi.fn(), transcribeMock: vi.fn() }))
const addToastMock = vi.fn()
const enumerateDevicesMock = vi.fn()
const getUserMediaMock = vi.fn()
const permissionsQueryMock = vi.fn()

vi.mock('~/stores/nodeStore', () => ({
  useNodeStore: () => ({ getEntryById: (id: string) => (id === 'embedded-local' ? { id, baseUrl: 'http://127.0.0.1:29695' } : null) }),
}))
vi.mock('~/services/extensions/extensionActionClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/services/extensions/extensionActionClient')>()),
  readVoiceInputAvailable: (...args: unknown[]) => availableMock(...args),
  transcribeWithVoiceInput: (...args: unknown[]) => transcribeMock(...args),
}))
vi.mock('~/composables/useToasts', () => ({ useToasts: () => ({ addToast: addToastMock }) }))

import { useVoiceInputStore } from '../../voiceInputStore'
import { VOICE_INPUT_MICROPHONE_STORAGE_KEY } from '../../voiceInput/computerDictationHome'
import { ExtensionActionError } from '~/services/extensions/extensionActionClient'

type Context = { contextId: string; requirement: string }
let active: Context
const createContext = (contextId: string, requirement = ''): Context => ({ contextId, requirement })
const sink = (context = active) => ({
  key: context.contextId,
  isCurrent: () => active === context,
  appendTranscript: (text: string) => { context.requirement = `${context.requirement} ${text}`.trim() },
})

const DIAGNOSTICS = { inputSampleRate: 48000, wavSampleRate: 48000, durationMs: 1500, rms: 0.031, peak: 0.42, sampleCount: 72000 }

/** Stubbed Web Audio: the worklet the capture makes, its frames, and its WAV on FLUSH (unless held). */
const audio = {
  close: vi.fn(), addModule: vi.fn(), resume: vi.fn(), state: 'running', holdFlush: false,
  worklet: null as null | { port: { onmessage: ((event: { data: unknown }) => void) | null; postMessage: (message: unknown) => void } },
  frames(level = 0.25) { audio.worklet!.port.onmessage!({ data: { type: 'capture-stats', level } }) },
  deliver() {
    audio.worklet!.port.onmessage?.({ data: { type: 'audio-ready', wavData: new Uint8Array([1, 2, 3]), diagnostics: DIAGNOSTICS } })
  },
}
const stubWebAudio = () => {
  vi.stubGlobal('AudioContext', class {
    state = audio.state
    audioWorklet = { addModule: audio.addModule }
    resume = audio.resume
    createMediaStreamSource() { return { connect: vi.fn() } }
    close = audio.close
  })
  vi.stubGlobal('AudioWorkletNode', class {
    constructor() { audio.worklet = this as never }
    port = {
      onmessage: null,
      postMessage: (message: { type?: string }) => { if (message?.type === 'FLUSH' && !audio.holdFlush) queueMicrotask(() => audio.deliver()) },
    }
    connect = vi.fn()
  })
}

/** A recording in progress for `request`, with frames arriving. */
const recording = async (store: ReturnType<typeof useVoiceInputStore>, request: Parameters<typeof store.startRecording>[0]) => {
  await store.startRecording(request)
  expect(store.isRecording).toBe(true)
  audio.frames()
}

describe('voiceInputStore (desktop)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    active = createContext('ctx-1', 'hello')
    window.localStorage.clear()
    for (const mock of [availableMock, transcribeMock, addToastMock, enumerateDevicesMock, getUserMediaMock, permissionsQueryMock]) mock.mockReset()
    availableMock.mockResolvedValue(true)
    transcribeMock.mockResolvedValue({ text: 'world', detectedLanguage: 'en', noSpeech: false })
    Object.assign(audio, { state: 'running', holdFlush: false, worklet: null })
    audio.close.mockReset().mockResolvedValue(undefined)
    audio.addModule.mockReset().mockResolvedValue(undefined)
    audio.resume.mockReset().mockResolvedValue(undefined)
    stubWebAudio()
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: {
      enumerateDevices: enumerateDevicesMock.mockResolvedValue([{ kind: 'audioinput', deviceId: 'mic-1', label: 'USB Microphone' }]),
      getUserMedia: getUserMediaMock.mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }),
      addEventListener: vi.fn(),
    } })
    Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: permissionsQueryMock.mockResolvedValue({ state: 'granted' }) } })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('commits starting synchronously, guards duplicate starts, and cancels without a late commit', async () => {
    let answer!: (available: boolean) => void
    availableMock.mockImplementationOnce(() => new Promise((resolve) => { answer = resolve }))
    const store = useVoiceInputStore()

    const startup = store.startRecording({ source: 'composer', target: sink() })
    expect([store.isStarting, store.isRecording, store.recordingSource]).toEqual([true, false, 'composer'])
    await store.startRecording({ source: 'composer', target: sink() })
    expect(availableMock).toHaveBeenCalledOnce()

    await store.cancelOperationForSource('settings-test')
    expect(store.isStarting).toBe(true)
    await store.cancelOperationForSource('composer')
    expect([store.isStarting, store.recordingSource]).toEqual([false, null])

    answer(true)
    await startup
    expect(store.isRecording).toBe(false)
    expect(getUserMediaMock).not.toHaveBeenCalled()
    expect(addToastMock).not.toHaveBeenCalled()
  })

  it('disposes resources acquired by a startup invalidated before commit', async () => {
    let resolveMedia!: (stream: MediaStream) => void
    const stop = vi.fn()
    getUserMediaMock.mockImplementationOnce(() => new Promise<MediaStream>((resolve) => { resolveMedia = resolve }))
    const store = useVoiceInputStore()
    const startup = store.startRecording({ source: 'settings-test' })
    await vi.waitFor(() => expect(getUserMediaMock).toHaveBeenCalledOnce())

    await store.cancelOperationForSource('settings-test')
    resolveMedia({ getTracks: () => [{ stop }] } as unknown as MediaStream)
    await startup

    expect(stop).toHaveBeenCalledOnce()
    expect([store.isStarting, store.isRecording]).toEqual([false, false])
    expect(addToastMock).not.toHaveBeenCalled()
  })

  it('clears starting state and preserves the permission-denied error path', async () => {
    permissionsQueryMock.mockResolvedValue({ state: 'denied' })
    const store = useVoiceInputStore()

    await store.startRecording({ source: 'composer', target: sink() })

    expect(getUserMediaMock).not.toHaveBeenCalled()
    expect([store.isStarting, store.isRecording, store.recordingSource]).toEqual([false, false, null])
    expect(store.microphonePermissionState).toBe('denied')
    expect(store.latestResult).toMatchObject({ outcome: 'error', error: expect.stringContaining('permission is denied') })
    expect(addToastMock).toHaveBeenCalledWith(expect.stringContaining('permission is denied'), 'error')
  })

  it('marks the permission denied when the browser refuses the microphone', async () => {
    getUserMediaMock.mockRejectedValueOnce(Object.assign(new Error('denied'), { name: 'NotAllowedError' }))
    const store = useVoiceInputStore()
    await store.startRecording({ source: 'composer', target: sink() })
    expect(store.microphonePermissionState).toBe('denied')
    expect(store.latestResult?.error).toContain('permission is denied')
  })

  it('disposes acquired resources and clears starting when AudioWorklet setup fails', async () => {
    const stop = vi.fn()
    getUserMediaMock.mockResolvedValue({ getTracks: () => [{ stop }] })
    audio.addModule.mockRejectedValue(new Error('worklet setup failed'))
    const store = useVoiceInputStore()

    await store.startRecording({ source: 'settings-test' })

    expect(audio.addModule).toHaveBeenCalledOnce()
    expect(stop).toHaveBeenCalledOnce()
    expect(audio.close).toHaveBeenCalledOnce()
    expect([store.isStarting, store.isRecording, store.recordingSource]).toEqual([false, false, null])
    expect(store.latestResult).toMatchObject({ outcome: 'error', error: expect.stringContaining('worklet setup failed') })
  })

  it('cancels only the matching recording source and preserves transcription', async () => {
    const stop = vi.fn()
    getUserMediaMock.mockResolvedValue({ getTracks: () => [{ stop }] })
    const store = useVoiceInputStore()
    await recording(store, { source: 'composer', target: sink() })

    await store.cancelOperationForSource('settings-test')
    expect(store.isRecording).toBe(true)
    expect(stop).not.toHaveBeenCalled()

    await store.cancelOperationForSource('composer')
    expect(store.isRecording).toBe(false)
    expect(stop).toHaveBeenCalledOnce()
    expect(audio.close).toHaveBeenCalledOnce()

    store.isTranscribing = true
    store.recordingSource = 'settings-test'
    await store.cancelOperationForSource('settings-test')
    expect([store.isTranscribing, store.recordingSource]).toEqual([true, 'settings-test'])
  })

  it('appends transcript text into the current draft without sending, through the embedded node\'s dictation route', async () => {
    const store = useVoiceInputStore()
    await recording(store, { source: 'composer', target: sink() })
    await store.stopRecording()

    expect(transcribeMock).toHaveBeenCalledExactlyOnceWith('http://127.0.0.1:29695', expect.any(ArrayBuffer))
    expect(active.requirement).toBe('hello world')
    expect(store.latestResult).toMatchObject({ outcome: 'transcript-ready', diagnostics: { wavSampleRate: 48000 } })
    expect(audio.close).toHaveBeenCalledOnce()
  })

  it('surfaces transcription failure without mutating the draft', async () => {
    transcribeMock.mockRejectedValue(new ExtensionActionError('ACTION_FAILED', 'runtime failed'))
    const store = useVoiceInputStore()
    await recording(store, { source: 'composer', target: sink() })
    await store.stopRecording()
    expect(active.requirement).toBe('hello')
    expect(addToastMock).toHaveBeenCalledWith('runtime failed', 'error')
    expect(store.latestResult?.outcome).toBe('error')
  })

  it('does not mutate the draft when no speech is detected', async () => {
    transcribeMock.mockResolvedValue({ text: '', detectedLanguage: null, noSpeech: true })
    const store = useVoiceInputStore()
    await recording(store, { source: 'composer', target: sink() })
    await store.stopRecording()
    expect(active.requirement).toBe('hello')
    expect(addToastMock).toHaveBeenCalledWith('No speech detected.', 'info')
    expect(store.latestResult?.outcome).toBe('no-speech')
  })

  it('distinguishes empty transcript from true no-speech', async () => {
    transcribeMock.mockResolvedValue({ text: '', detectedLanguage: 'en', noSpeech: false })
    const store = useVoiceInputStore()
    await recording(store, { source: 'composer', target: sink() })
    await store.stopRecording()
    expect(store.latestResult?.outcome).toBe('empty-transcript')
    expect(addToastMock).toHaveBeenCalledWith('No transcript returned. Try speaking closer to the microphone.', 'info')
  })

  it('discards a transcript when its composer destination is no longer current', async () => {
    const architecture = active = createContext('ctx-architecture', 'please review')
    const store = useVoiceInputStore()
    await recording(store, { source: 'composer', target: sink() })
    expect(store.transcriptTarget?.key).toBe('ctx-architecture')
    const apiE2e = active = createContext('ctx-api-e2e', '')
    await store.stopRecording()
    expect(architecture.requirement).toBe('please review')
    expect(apiE2e.requirement).toBe('')
    expect(transcribeMock).not.toHaveBeenCalled()
  })

  it('uses the selected audio input device when starting recording', async () => {
    window.localStorage.setItem(VOICE_INPUT_MICROPHONE_STORAGE_KEY, 'virtual-source')
    enumerateDevicesMock.mockResolvedValue([
      { kind: 'audioinput', deviceId: 'virtual-source', label: 'Virtual Source' },
      { kind: 'audioinput', deviceId: 'usb-mic', label: 'USB Microphone' },
    ])
    const store = useVoiceInputStore()
    await store.startRecording({ source: 'settings-test' })
    expect(getUserMediaMock).toHaveBeenCalledWith({ audio: { channelCount: 1, deviceId: { exact: 'virtual-source' } } })
    expect(store.isRecording).toBe(true)
    expect(store.selectedAudioInputLabel).toBe('Virtual Source')
  })

  it('resumes a suspended audio context before marking recording active', async () => {
    audio.state = 'suspended'
    audio.resume.mockImplementation(function (this: { state: string }) { this.state = 'running'; return Promise.resolve() })
    const store = useVoiceInputStore()
    await store.startRecording({ source: 'settings-test' })
    expect(audio.resume).toHaveBeenCalledOnce()
    expect(store.isRecording).toBe(true)
    expect(store.latestResult?.outcome).toBe('recording')
  })

  it('fails with the engine state when the audio context never reaches running', async () => {
    audio.state = 'suspended'
    const store = useVoiceInputStore()
    await store.startRecording({ source: 'settings-test' })
    expect(audio.resume).toHaveBeenCalledOnce()
    expect(store.isRecording).toBe(false)
    expect(store.latestResult).toMatchObject({ outcome: 'error', error: 'Voice Input recorder could not start because the audio engine stayed in "suspended" state.' })
    expect(addToastMock).toHaveBeenCalledWith('Voice Input recorder could not start because the audio engine stayed in "suspended" state.', 'error')
    expect(audio.close).toHaveBeenCalledOnce()
    expect(audio.addModule).not.toHaveBeenCalled()
  })

  it('fails fast when recording starts but no capture frames ever arrive', async () => {
    vi.useFakeTimers()
    const store = useVoiceInputStore()
    await store.startRecording({ source: 'settings-test' })
    expect(store.isRecording).toBe(true)

    await vi.advanceTimersByTimeAsync(2500)

    expect(store.isRecording).toBe(false)
    expect(store.latestResult).toMatchObject({ outcome: 'error', error: expect.stringContaining('did not receive any microphone frames') })
    expect(addToastMock).toHaveBeenCalledWith(
      'Voice Input did not receive any microphone frames. Reset the test and try again, or switch back to System default.', 'error',
    )
    expect(audio.close).toHaveBeenCalledOnce()
  })

  it('feeds the live input level from the capture\'s frames', async () => {
    const store = useVoiceInputStore()
    await store.startRecording({ source: 'settings-test' })
    audio.frames(0.6)
    expect(store.liveInputLevel).toBe(0.6)
    audio.frames(3)
    expect(store.liveInputLevel).toBe(1)
  })

  it('resets the settings-level test state without requiring app restart', async () => {
    const stop = vi.fn()
    getUserMediaMock.mockResolvedValue({ getTracks: () => [{ stop }] })
    const store = useVoiceInputStore()
    await recording(store, { source: 'settings-test' })
    store.error = 'stuck'

    await store.resetSettingsTestState()

    expect([store.isRecording, store.isTranscribing, store.error, store.latestResult]).toEqual([false, false, null, null])
    expect(stop).toHaveBeenCalledOnce()
    expect(audio.close).toHaveBeenCalledOnce()
  })

  it('fails early when no audio input devices are available', async () => {
    enumerateDevicesMock.mockResolvedValue([])
    const store = useVoiceInputStore()
    await store.startRecording({ source: 'settings-test' })
    expect(store.latestResult).toMatchObject({ outcome: 'error', error: expect.stringContaining('No audio input devices found') })
    expect(addToastMock).toHaveBeenCalledWith('No audio input devices found. Connect a microphone or enable a virtual audio source.', 'error')
  })

  it.each(['project-task', 'project-description'] as const)('delivers %s only to its live target', async (source) => {
    const store = useVoiceInputStore(), append = vi.fn()
    transcribeMock.mockResolvedValue({ text: 'dictated description', noSpeech: false, detectedLanguage: 'en' })
    await recording(store, { source, target: { key: 'owned-description', isCurrent: () => true, appendTranscript: append } })
    await store.cancelOperationForTarget('unrelated-target')
    expect(store.isRecording).toBe(true)
    await store.stopRecording()
    expect(append).toHaveBeenCalledExactlyOnceWith('dictated description')
    expect(store.latestResult).toMatchObject({ source, outcome: 'transcript-ready' })
    expect(store.transcriptTarget).toBeNull()
  })

  it('settles a cancelled pending FLUSH, stops media and releases global busy without a transcription', async () => {
    const stop = vi.fn(), append = vi.fn()
    getUserMediaMock.mockResolvedValue({ getTracks: () => [{ stop }] })
    audio.holdFlush = true
    const store = useVoiceInputStore()
    await recording(store, { source: 'project-task', target: { key: 'task-local', isCurrent: () => true, appendTranscript: append } })
    const pending = store.stopRecording()
    await store.cancelOperationForTarget('task-local')
    await pending
    expect(stop).toHaveBeenCalledOnce()
    expect(store.isTranscribing).toBe(false)
    expect(transcribeMock).not.toHaveBeenCalled()
    expect(append).not.toHaveBeenCalled()
  })

  it('ignores uncancellable late text after Cancel while keeping global busy until settlement', async () => {
    const append = vi.fn()
    let resolve!: (value: unknown) => void
    transcribeMock.mockImplementation(() => new Promise((r) => { resolve = r }))
    const store = useVoiceInputStore()
    await recording(store, { source: 'project-task', target: { key: 'task-local', isCurrent: () => true, appendTranscript: append } })
    getUserMediaMock.mockClear()
    const pending = store.stopRecording()
    await vi.waitFor(() => expect(transcribeMock).toHaveBeenCalledOnce())
    await store.cancelOperationForTarget('task-local')
    expect(store.isTranscribing).toBe(true)
    await store.startRecording({ source: 'settings-test' })
    expect(getUserMediaMock).not.toHaveBeenCalled()
    resolve({ text: 'must not append', noSpeech: false, detectedLanguage: 'en' })
    await pending
    expect(append).not.toHaveBeenCalled()
    expect([store.isTranscribing, store.recordingSource]).toEqual([false, null])
    expect(addToastMock).not.toHaveBeenCalled()
  })

  it('disposes capture when its sink becomes ineligible before flush completion (guard contract, not node journey)', async () => {
    const stop = vi.fn(), append = vi.fn()
    let eligible = true
    getUserMediaMock.mockResolvedValue({ getTracks: () => [{ stop }] })
    const store = useVoiceInputStore()
    await recording(store, { source: 'project-task', target: { key: 'task-local', isCurrent: () => eligible, appendTranscript: append } })
    const pending = store.stopRecording()
    eligible = false
    await pending
    expect(stop).toHaveBeenCalledOnce()
    expect(store.isTranscribing).toBe(false)
    expect(transcribeMock).not.toHaveBeenCalled()
    expect(append).not.toHaveBeenCalled()
  })

  describe('availability from the embedded node (design AR-001; autobyteus-848 N-1)', () => {
    it('shows the microphone only when the embedded node answers available', async () => {
      const store = useVoiceInputStore()
      await store.initialize()
      expect(store.isAvailable).toBe(true)
      expect(store.isVoiceButtonShownFor(null)).toBe(false)
      expect(availableMock).toHaveBeenLastCalledWith('http://127.0.0.1:29695')
      availableMock.mockResolvedValueOnce(false)
      await store.refreshAvailability()
      expect(store.isAvailable).toBe(false)
    })

    it('reads again when the window regains focus, and keeps only the latest answer', async () => {
      const store = useVoiceInputStore()
      await store.initialize()
      expect(store.isAvailable).toBe(true)
      availableMock.mockResolvedValue(false)
      window.dispatchEvent(new Event('focus'))
      await vi.waitFor(() => expect(store.isAvailable).toBe(false))

      let answerFirst!: (value: boolean) => void
      availableMock.mockImplementationOnce(() => new Promise((resolve) => { answerFirst = resolve }))
      const first = store.refreshAvailability()
      availableMock.mockResolvedValueOnce(true)
      await store.refreshAvailability()
      answerFirst(false)
      await first
      expect(store.isAvailable).toBe(true)
    })

    it('hides the microphone at once when a dictation finds Voice Input off, and reads again', async () => {
      transcribeMock.mockRejectedValueOnce(new ExtensionActionError('EXTENSION_OFF', 'voice-input is turned off on this node.'))
      const store = useVoiceInputStore()
      await recording(store, { source: 'composer', target: sink() })
      availableMock.mockReset()
      let answer!: (value: boolean) => void
      availableMock.mockImplementationOnce(() => new Promise((resolve) => { answer = resolve }))
      await store.stopRecording()
      expect(store.latestResult).toMatchObject({ outcome: 'error', error: 'voice-input is turned off on this node.' })
      expect(store.isAvailable).toBe(false)
      expect(availableMock).toHaveBeenCalledOnce()
      answer(false)
    })

    it('shows a target\'s microphone while available, or while that target\'s own dictation runs; never for a missing target', async () => {
      const store = useVoiceInputStore()
      expect(store.isVoiceButtonShownFor(undefined)).toBe(false)
      expect(store.isVoiceButtonShownFor(null)).toBe(false)
      await recording(store, { source: 'composer', target: sink() })
      availableMock.mockResolvedValueOnce(false)
      await store.refreshAvailability()
      expect(store.isVoiceButtonShownFor('ctx-1')).toBe(true)
      expect(store.isVoiceButtonShownFor('ctx-2')).toBe(false)
      expect(store.isVoiceButtonShownFor(undefined)).toBe(false)
      await store.cleanup()
      expect(store.isVoiceButtonShownFor('ctx-1')).toBe(false)
    })

    it('keeps this computer\'s microphone choice in the renderer\'s storage, shared by every window', () => {
      const store = useVoiceInputStore()
      store.setMicrophone('usb-mic')
      expect(window.localStorage.getItem(VOICE_INPUT_MICROPHONE_STORAGE_KEY)).toBe('usb-mic')
      setActivePinia(createPinia())
      expect(useVoiceInputStore().microphoneDeviceId).toBe('usb-mic')
      useVoiceInputStore().setMicrophone(null)
      expect(window.localStorage.getItem(VOICE_INPUT_MICROPHONE_STORAGE_KEY)).toBeNull()
    })
  })
})
