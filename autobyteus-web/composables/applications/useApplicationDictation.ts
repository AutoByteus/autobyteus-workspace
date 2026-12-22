import { onScopeDispose, shallowRef, watch, type Ref } from 'vue'
import type {
  ApplicationVoiceInputPhase,
  ApplicationVoiceInputRequest,
  ApplicationVoiceInputUpdate,
} from '@autobyteus/application-sdk-contracts'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useApplicationLinksStore } from '~/stores/applicationLinksStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useVoiceInputStore } from '~/stores/voiceInputStore'
import { hasRecentUserAction } from '~/utils/userActivation'

/** The page in the frame while it is bootstrapped and still the launch the window wants for its application. */
export type ApplicationDictationPage = Readonly<{ applicationId: string; iframeLaunchId: string }>

/** This page's one dictation: its voice-store target, the words it has received and the last phase the page was told. */
type PageDictation = {
  readonly id: string
  readonly key: string
  readonly launch: string
  words: string | null
  reportedPhase: ApplicationVoiceInputPhase | null
}

/**
 * The host side of one application page's dictation (autobyteus-39, app chat voice). The page asks; AutoByteus records
 * and transcribes with its voice store and tells the page only availability, the state of its own dictation and the
 * words. This decides whether the page may dictate now, and discards its dictation when it no longer may:
 * - to start: the page is current and uncovered, the user has just acted, and no dictation runs in the window;
 * - while the microphone is on: the page stays current and uncovered;
 * - while transcribing, and to deliver the words: the page stays current.
 */
export function useApplicationDictation(options: {
  page: Readonly<Ref<ApplicationDictationPage | null>>
  post: (update: ApplicationVoiceInputUpdate) => void
}): { handle: (request: ApplicationVoiceInputRequest) => void } {
  const voice = useVoiceInputStore()
  const host = useApplicationHostStore()
  const running = useRunningApplicationsStore()
  const links = useApplicationLinksStore()

  const dictation = shallowRef<PageDictation | null>(null)
  /** The page asked to be told about availability; `told` is what it last heard. */
  let watching = false
  let told: { available: boolean; busy: boolean } | null = null

  const isBusy = (): boolean => voice.isStarting || voice.isRecording || voice.isTranscribing
  /** The launch `launch` is the bootstrapped, wanted page of an application that is shown and running. */
  const isCurrent = (launch: string): boolean => {
    const page = options.page.value
    return page !== null && page.iframeLaunchId === launch && running.isShownAndRunning(page.applicationId)
  }
  /** Nothing of AutoByteus lies over the page: no menu, panel, Stop question or link question. */
  const isUncovered = (): boolean => !host.isPageCovered && links.pending === null
  const isOwn = (active: PageDictation): boolean => voice.transcriptTarget?.key === active.key

  /** Tells the page what changed: its dictation first, then availability (`ended` comes before "no longer busy"). */
  const report = (): void => {
    const active = dictation.value
    if (active && isOwn(active)) {
      const phase = voice.isTranscribing ? 'transcribing' : voice.isRecording ? 'recording' : voice.isStarting ? 'starting' : null
      if (phase && phase !== active.reportedPhase) {
        active.reportedPhase = phase
        options.post({ kind: 'phase', dictationId: active.id, phase })
      }
    } else if (active) {
      // The store has let go of the target: finished, failed, refused or cancelled.
      dictation.value = null
      options.post({ kind: 'ended', dictationId: active.id, text: isCurrent(active.launch) ? active.words : null })
    }
    if (!watching) return
    const status = { available: voice.available, busy: isBusy() }
    if (told && told.available === status.available && told.busy === status.busy) return
    told = status
    options.post({ kind: 'status', ...status })
  }

  const discard = (active: PageDictation): void => {
    active.words = null
    // The store lets go of the target at once, so the report below ends the dictation in the same tick.
    void voice.cancelOperationForTarget(active.key)
    report()
  }

  const start = (dictationId: string): void => {
    if (dictation.value?.id === dictationId) return
    const page = options.page.value
    if (!page || !isCurrent(page.iframeLaunchId) || !isUncovered() || !hasRecentUserAction() || isBusy()) {
      options.post({ kind: 'ended', dictationId, text: null })
      return
    }
    const launch = page.iframeLaunchId
    const next: PageDictation = {
      id: dictationId,
      key: `application:${launch}:${dictationId}`,
      launch,
      words: null,
      reportedPhase: null,
    }
    dictation.value = next
    // The store can refuse in the same tick, before a watcher runs, so report again when the start settles.
    void voice.startRecording({
      source: 'application-chat',
      target: { key: next.key, isCurrent: () => isCurrent(launch), appendTranscript: (text) => { next.words = text } },
    }).finally(report)
    report()
  }

  const handle = (request: ApplicationVoiceInputRequest): void => {
    switch (request.kind) {
      case 'watch':
        watching = true
        told = null
        if (voice.initialized) void voice.refreshAvailability()
        else void voice.initialize()
        report()
        return
      case 'start':
        start(request.dictationId)
        return
      case 'stop':
        if (dictation.value?.id === request.dictationId && isOwn(dictation.value)) void voice.stopRecording()
        return
      case 'cancel':
        if (dictation.value?.id === request.dictationId) discard(dictation.value)
    }
  }

  // The next page sends its own `watch`.
  watch(() => options.page.value?.iframeLaunchId ?? null, () => {
    watching = false
    told = null
  })

  // The page may no longer have this dictation: turn the microphone off at once.
  watch(
    () => {
      const active = dictation.value
      return active !== null && isOwn(active) && (!isCurrent(active.launch) || (!voice.isTranscribing && !isUncovered()))
    },
    (mustDiscard) => { if (mustDiscard && dictation.value) discard(dictation.value) },
  )

  watch(
    [() => voice.transcriptTarget?.key, () => voice.isStarting, () => voice.isRecording, () => voice.isTranscribing, () => voice.available],
    report,
  )

  onScopeDispose(() => {
    const active = dictation.value
    dictation.value = null
    if (active) void voice.cancelOperationForTarget(active.key)
  })

  return { handle }
}
