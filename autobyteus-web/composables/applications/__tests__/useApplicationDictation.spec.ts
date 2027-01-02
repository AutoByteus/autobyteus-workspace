import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { effectScope, markRaw, ref, type EffectScope, type Ref } from 'vue'
import { flushPromises } from '@vue/test-utils'
import type { ApplicationVoiceInputUpdate } from '@autobyteus/application-sdk-contracts'

/**
 * autobyteus-39 (app chat voice): the host side of one page's dictation, on the real voice, host, running-applications
 * and link stores. Only the node's dictation routes, the microphone capture and the user-action check are doubles.
 */
const mocks = vi.hoisted(() => ({
  userActed: true,
  available: vi.fn(),
  transcribe: vi.fn(),
  toast: vi.fn(),
}))

vi.mock('~/utils/userActivation', () => ({ hasRecentUserAction: () => mocks.userActed }))
vi.mock('~/services/extensions/extensionActionClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/services/extensions/extensionActionClient')>()),
  readVoiceInputAvailable: (...args: unknown[]) => mocks.available(...args),
  transcribeWithVoiceInput: (...args: unknown[]) => mocks.transcribe(...args),
}))
vi.mock('~/composables/useToasts', () => ({ useToasts: () => ({ addToast: mocks.toast }) }))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ bindingRevision: 0, getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}))

import { useApplicationDictation, type ApplicationDictationPage } from '../useApplicationDictation'
import { useAppLayoutStore } from '~/stores/appLayoutStore'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useApplicationLinksStore } from '~/stores/applicationLinksStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useVoiceInputStore } from '~/stores/voiceInputStore'
import { VoiceCaptureError, type DictationHome } from '~/types/voiceInput'

const APP = 'bundle-app__pkg__lead-radar'

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const captures: { start: ReturnType<typeof vi.fn>; finish: ReturnType<typeof vi.fn>; cancel: ReturnType<typeof vi.fn> }[] = []
let captureStart: () => Promise<void>
const home: DictationHome = {
  nodeBaseUrl: () => 'http://127.0.0.1:43123',
  canRecord: async () => true,
  createCapture: () => {
    const capture = {
      start: vi.fn(() => captureStart()),
      finish: vi.fn(async () => ({ wav: new ArrayBuffer(4), diagnostics: null, limitReached: false })),
      cancel: vi.fn(async () => undefined),
    }
    captures.push(capture)
    return capture
  },
  subscribeRecheck: () => () => undefined,
}

const running = (state: 'RUNNING' | 'STOPPING' = 'RUNNING') => useRunningApplicationsStore().applyMessage({
  type: 'RUNNING_APPLICATIONS',
  payload: { applications: [{ applicationId: APP, state, workingAgentCount: 0, agentActivityRevision: 0 }], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId: 'node-1' },
})

let scope: EffectScope
let page: Ref<ApplicationDictationPage | null>
let posted: ApplicationVoiceInputUpdate[]
let handle: ReturnType<typeof useApplicationDictation>['handle']

const ended = (id: string) => posted.filter((update) => update.kind === 'ended' && update.dictationId === id)
const phases = (id: string) => posted.flatMap((update) => (update.kind === 'phase' && update.dictationId === id ? [update.phase] : []))
const statuses = () => posted.flatMap((update) => (update.kind === 'status' ? [`${update.available}/${update.busy}`] : []))

const startRecording = async (dictationId = 'd1') => {
  handle({ kind: 'start', dictationId })
  await flushPromises()
  expect(phases(dictationId)).toEqual(['starting', 'recording'])
}

/** Everything of AutoByteus that can lie over the page, with how it closes again. */
const covers: [string, () => void, () => void][] = [
  ['the controls menu (on the phone also Configure)', () => useApplicationHostStore().setControlsMenuOpen(true), () => useApplicationHostStore().setControlsMenuOpen(false)],
  ['Agent activity', () => useApplicationHostStore().openSidePanel('activity'), () => useApplicationHostStore().closeSidePanel()],
  ['Configure', () => useApplicationHostStore().openSidePanel('configure'), () => useApplicationHostStore().closeSidePanel()],
  ['the Stop question', () => useApplicationHostStore().requestStop(APP), () => useApplicationHostStore().cancelStop()],
  ['the narrow window\'s navigation', () => useAppLayoutStore().openMobileMenu(), () => useAppLayoutStore().closeMobileMenu()],
  ['the link question', () => { useApplicationLinksStore().pending = { applicationId: APP, url: 'https://x.test/' } as never }, () => { useApplicationLinksStore().pending = null }],
]

beforeEach(async () => {
  setActivePinia(createPinia())
  captures.length = 0
  captureStart = async () => undefined
  posted = []
  mocks.userActed = true
  mocks.available.mockReset().mockResolvedValue(true)
  mocks.transcribe.mockReset().mockResolvedValue({ text: 'Find five more in Berlin', noSpeech: false, detectedLanguage: 'en' })
  mocks.toast.mockReset()
  const voice = useVoiceInputStore()
  voice.home = markRaw(home)
  voice.computer = null
  const host = useApplicationHostStore()
  host.setShownApplication(APP)
  host.attach(APP)
  running()
  scope?.stop()
  scope = effectScope()
  page = ref({ applicationId: APP, iframeLaunchId: host.launches[APP]!.iframeLaunchId! })
  handle = scope.run(() => useApplicationDictation({ page, post: (update) => posted.push(update) }))!.handle
  handle({ kind: 'watch' })
  await flushPromises()
})

describe('useApplicationDictation (autobyteus-39 app chat voice)', () => {
  it('answers watch with whether this window can dictate, and follows changes', async () => {
    expect(statuses().at(-1)).toBe('true/false')
    mocks.available.mockResolvedValue(false)
    await useVoiceInputStore().refreshAvailability()
    await flushPromises()
    expect(statuses().at(-1)).toBe('false/false')
  })

  it('reads availability again on each watch', async () => {
    const reads = mocks.available.mock.calls.length
    handle({ kind: 'watch' })
    await flushPromises()
    expect(mocks.available.mock.calls.length).toBeGreaterThan(reads)
    expect(statuses().at(-1)).toBe('true/false')
  })

  it('records, transcribes and gives the page the words, ending the dictation once and before it says no longer busy', async () => {
    await startRecording()
    expect(useVoiceInputStore().recordingSource).toBe('application-chat')
    expect(useVoiceInputStore().transcriptTarget?.key).toBe(`application:${page.value!.iframeLaunchId}:d1`)
    expect(statuses().at(-1)).toBe('true/true')

    handle({ kind: 'stop', dictationId: 'd1' })
    await flushPromises()
    expect(phases('d1')).toEqual(['starting', 'recording', 'transcribing'])
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: 'Find five more in Berlin' }])
    expect(statuses().at(-1)).toBe('true/false')
    const endedAt = posted.indexOf(ended('d1')[0]!)
    const freeAt = posted.findIndex((update, index) => index > 1 && update.kind === 'status' && !update.busy)
    expect(endedAt).toBeLessThan(freeAt)
  })

  const refused: [string, () => void | Promise<void>][] = [
    ['without a recent click or key press', () => { mocks.userActed = false }],
    ['while the page is not bootstrapped or not the wanted launch', () => { page.value = null }],
    ['while another application is shown', () => { useApplicationHostStore().setShownApplication('bundle-app__pkg__notes') }],
    ['while the application is stopping', () => { running('STOPPING') }],
    ...covers.map(([name, open]): [string, () => void] => [`while ${name} is open over the page`, open]),
    ['while another dictation runs in the window', async () => {
      await useVoiceInputStore().startRecording({ source: 'composer', target: { key: 'composer', isCurrent: () => true, appendTranscript: () => undefined } })
    }],
  ]
  it.each(refused)('refuses to start %s: one ended without words, nothing recorded', async (_name, arrange) => {
    await arrange()
    await flushPromises()
    const before = captures.length
    handle({ kind: 'start', dictationId: 'd1' })
    await flushPromises()
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: null }])
    expect(phases('d1')).toEqual([])
    expect(captures.length).toBe(before)
  })

  it.each(covers)('turns the microphone off when %s opens while recording', async (_name, open) => {
    await startRecording()
    open()
    await flushPromises()
    expect(captures[0]!.cancel).toHaveBeenCalled()
    expect(useVoiceInputStore().isRecording).toBe(false)
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: null }])
    expect(mocks.transcribe).not.toHaveBeenCalled()
  })

  it.each(covers)('keeps a running transcription when %s opens: the words still arrive', async (_name, open) => {
    const transcription = deferred<{ text: string; noSpeech: boolean; detectedLanguage: null }>()
    mocks.transcribe.mockReturnValue(transcription.promise)
    await startRecording()
    handle({ kind: 'stop', dictationId: 'd1' })
    await flushPromises()
    open()
    await flushPromises()
    expect(ended('d1')).toEqual([])
    transcription.resolve({ text: 'still here', noSpeech: false, detectedLanguage: null })
    await flushPromises()
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: 'still here' }])
  })

  const leaves: [string, () => void][] = [
    ['leaves the application', () => useApplicationHostStore().setShownApplication(null)],
    ['reloads the page', () => { page.value = null }],
    ['gets the next page', () => { page.value = { applicationId: APP, iframeLaunchId: 'next-launch' } }],
    ['stops the application', () => running('STOPPING')],
    ['changes node', () => useApplicationHostStore().resetLaunches()],
  ]
  it.each(leaves)('discards a recording when the user %s', async (_name, leave) => {
    await startRecording()
    leave()
    await flushPromises()
    expect(captures[0]!.cancel).toHaveBeenCalled()
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: null }])
    expect(mocks.transcribe).not.toHaveBeenCalled()
  })

  it.each(leaves)('drops the words of a running transcription when the user %s', async (_name, leave) => {
    const transcription = deferred<{ text: string; noSpeech: boolean; detectedLanguage: null }>()
    mocks.transcribe.mockReturnValue(transcription.promise)
    await startRecording()
    handle({ kind: 'stop', dictationId: 'd1' })
    await flushPromises()
    leave()
    await flushPromises()
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: null }])
    transcription.resolve({ text: 'too late', noSpeech: false, detectedLanguage: null })
    await flushPromises()
    expect(ended('d1')).toHaveLength(1)
  })

  it('drops words the store has appended when the user leaves while it is still releasing the microphone', async () => {
    const released = deferred<undefined>()
    await startRecording()
    captures[0]!.cancel.mockReturnValue(released.promise)
    handle({ kind: 'stop', dictationId: 'd1' })
    await flushPromises()
    expect(mocks.transcribe).toHaveBeenCalled()
    expect(ended('d1')).toEqual([])
    useApplicationHostStore().setShownApplication(null)
    await flushPromises()
    released.resolve(undefined)
    await flushPromises()
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: null }])
  })

  it('discards at the page\'s cancel, refuses a new start while the old transcription still runs, and says when it is free', async () => {
    const transcription = deferred<{ text: string; noSpeech: boolean; detectedLanguage: null }>()
    mocks.transcribe.mockReturnValue(transcription.promise)
    await startRecording()
    handle({ kind: 'stop', dictationId: 'd1' })
    await flushPromises()
    handle({ kind: 'cancel', dictationId: 'd1' })
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: null }])

    handle({ kind: 'start', dictationId: 'd2' })
    await flushPromises()
    expect(ended('d2')).toEqual([{ kind: 'ended', dictationId: 'd2', text: null }])
    expect(statuses().at(-1)).toBe('true/true')

    transcription.resolve({ text: 'too late', noSpeech: false, detectedLanguage: null })
    await flushPromises()
    expect(statuses().at(-1)).toBe('true/false')
    expect(ended('d1')).toHaveLength(1)
  })

  it('ends once without words when the microphone is refused, and AutoByteus shows its own message', async () => {
    captureStart = async () => { throw new VoiceCaptureError('PERMISSION_DENIED') }
    handle({ kind: 'start', dictationId: 'd1' })
    await flushPromises()
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: null }])
    expect(mocks.toast).toHaveBeenCalledWith(expect.any(String), 'error')
  })

  it.each([
    ['there was no speech', () => mocks.transcribe.mockResolvedValue({ text: '', noSpeech: true, detectedLanguage: null })],
    ['the transcription fails', () => mocks.transcribe.mockRejectedValue(new Error('engine crashed'))],
  ])('ends without words when %s', async (_name, arrange) => {
    arrange()
    await startRecording()
    handle({ kind: 'stop', dictationId: 'd1' })
    await flushPromises()
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: null }])
    expect(mocks.toast).toHaveBeenCalled()
  })

  it('still ends the dictation once when the store refuses it silently, without ever taking its target', async () => {
    const start = vi.spyOn(useVoiceInputStore(), 'startRecording').mockResolvedValue(undefined)
    handle({ kind: 'start', dictationId: 'd1' })
    await flushPromises()
    expect(start).toHaveBeenCalledTimes(1)
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: null }])
    expect(phases('d1')).toEqual([])
  })

  it('ends once without words when Voice Input turns out to be unavailable', async () => {
    mocks.available.mockResolvedValue(false)
    await useVoiceInputStore().refreshAvailability()
    handle({ kind: 'start', dictationId: 'd1' })
    await flushPromises()
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: null }])
    expect(captures[0]?.start).not.toHaveBeenCalled()
  })

  it('ends without words when the notice\'s Cancel discards the recording', async () => {
    await startRecording()
    await useVoiceInputStore().cancelOperationForSource('application-chat')
    await flushPromises()
    expect(ended('d1')).toEqual([{ kind: 'ended', dictationId: 'd1', text: null }])
  })

  it('ignores stop and cancel for another dictation, and a second start with the same ID', async () => {
    await startRecording()
    handle({ kind: 'stop', dictationId: 'other' })
    handle({ kind: 'cancel', dictationId: 'other' })
    handle({ kind: 'start', dictationId: 'd1' })
    await flushPromises()
    expect(useVoiceInputStore().isRecording).toBe(true)
    expect(ended('d1')).toEqual([])
    expect(ended('other')).toEqual([])
    expect(captures).toHaveLength(1)
  })

  it('stops telling a page that is gone; the next page asks again', async () => {
    page.value = null
    await flushPromises()
    const before = posted.length
    mocks.available.mockResolvedValue(false)
    await useVoiceInputStore().refreshAvailability()
    await flushPromises()
    expect(posted.length).toBe(before)
    page.value = { applicationId: APP, iframeLaunchId: 'next-launch' }
    handle({ kind: 'watch' })
    await flushPromises()
    expect(statuses().at(-1)).toBe('false/false')
  })

  it('turns the microphone off when its page goes away', async () => {
    await startRecording()
    scope.stop()
    await flushPromises()
    expect(captures[0]!.cancel).toHaveBeenCalled()
    expect(useVoiceInputStore().isRecording).toBe(false)
  })

  it('leaves another owner\'s recording alone when this page is covered or goes away', async () => {
    await useVoiceInputStore().startRecording({ source: 'composer', target: { key: 'composer', isCurrent: () => true, appendTranscript: () => undefined } })
    handle({ kind: 'cancel', dictationId: 'd1' })
    useApplicationHostStore().setControlsMenuOpen(true)
    await flushPromises()
    scope.stop()
    await flushPromises()
    expect(useVoiceInputStore().isRecording).toBe(true)
  })
})
