import { defineStore } from 'pinia';
import { markRaw } from 'vue';
import { useToasts } from '~/composables/useToasts';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import { ExtensionActionError, readVoiceInputAvailable, transcribeWithVoiceInput } from '~/services/extensions/extensionActionClient';
import { createComputerDictationHome, type ComputerDictationHome } from '~/stores/voiceInput/computerDictationHome';
import { createPhoneDictationHome } from '~/stores/voiceInput/phoneDictationHome';
import {
  VoiceCaptureError,
  type DictationHome,
  type VoiceCapture,
  type VoiceCaptureEnd,
  type VoiceCaptureErrorCode,
  type VoiceCaptureResult,
  type VoiceInputAudioInputDevice,
  type VoiceInputLatestResult,
  type VoiceInputPermissionState,
  type VoiceInputRecordingRequest,
  type VoiceInputRecordingSource,
  type VoiceTranscriptTarget,
} from '~/types/voiceInput';
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime';

const t = (key: string, params?: Record<string, string | number>): string => localizationRuntime.translate(key, params);
const message = (key: string): string => t(`settings.voiceInput.store.${key}`);

/** The words for each capture code, per runtime: this computer's microphone, or the phone app's. */
const COMPUTER_CODE_MESSAGES: Record<VoiceCaptureErrorCode, string> = {
  PERMISSION_DENIED: 'microphonePermissionDenied',
  MICROPHONE_UNAVAILABLE: 'audioSourceCouldNotBeOpened',
  BUSY: 'failedToAccessMicrophone',
  SELECTED_MICROPHONE_UNAVAILABLE: 'selectedAudioSourceUnavailable',
  NO_INPUT_DEVICES: 'noAudioInputDevices',
  FAILED: 'failedToAccessMicrophone',
  ENGINE_NOT_RUNNING: 'audioEngineStayedState',
};
const PHONE_CODE_MESSAGES: Record<VoiceCaptureErrorCode, string> = {
  ...COMPUTER_CODE_MESSAGES,
  PERMISSION_DENIED: 'phoneMicrophonePermissionDenied',
  MICROPHONE_UNAVAILABLE: 'phoneMicrophoneUnavailable',
  BUSY: 'phoneRecordingBusy',
};
const END_MESSAGES: Record<VoiceCaptureEnd, string> = {
  STARTUP_TIMEOUT: 'noCaptureFrames',
  BACKGROUND: 'recordingEndedInBackground',
  INTERRUPTED: 'recordingInterrupted',
};

const captureErrorMessage = (error: unknown, onPhone: boolean): string => {
  if (!(error instanceof VoiceCaptureError)) return error instanceof Error ? error.message : message('failedToAccessMicrophone');
  if (error.code === 'ENGINE_NOT_RUNNING') return t('settings.voiceInput.store.audioEngineStayedState', { state: error.detail ?? 'unknown' });
  if (error.code === 'FAILED' && error.detail) return error.detail;
  return message((onPhone ? PHONE_CODE_MESSAGES : COMPUTER_CODE_MESSAGES)[error.code]);
};

const phoneTranscriptionMessage = (error: unknown): string => {
  const keys: Record<string, string> = {
    EXTENSION_OFF: 'off', EXTENSION_NOT_INSTALLED: 'notInstalled', EXTENSION_BUSY: 'busy',
    RECORDING_TOO_LONG: 'tooLong', NODE_UNREACHABLE: 'unreachable',
  };
  return message((error instanceof ExtensionActionError && keys[error.code]) || 'voiceTranscriptionFailed');
};

/** The home is chosen once, by runtime: the phone app's microphone on the open node, or this computer's on the embedded node. */
const chooseHomes = (): { home: DictationHome; computer: ComputerDictationHome | null } => {
  const computer = isMobileRemoteAccessRuntime() ? null : markRaw(createComputerDictationHome());
  return { home: computer ?? markRaw(createPhoneDictationHome()), computer };
};

type VoiceInputStoreState = {
  initialized: boolean;
  /** The dictation node's answer to N-1 (Voice Input installed, on and ready), when the home can record. */
  available: boolean;
  availabilityGeneration: number;
  isStarting: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  recordingSource: VoiceInputRecordingSource | null;
  liveInputLevel: number;
  error: string | null;
  latestResult: VoiceInputLatestResult | null;
  transcriptTarget: VoiceTranscriptTarget | null;
  startupAttemptGeneration: number;
  home: DictationHome;
  /** This computer's home on the desktop (its microphone facts); null on the phone. */
  computer: ComputerDictationHome | null;
  capture: VoiceCapture | null;
};

/**
 * @store voiceInput
 * @description The one voice store and the dictation flow (autobyteus-848): start, stop, cancel, the transcription on
 * the dictation node (N-2), the text into its target, and the message for each failure. Where a window dictates is its
 * home, chosen once: `computerDictationHome` (this computer's microphone, the embedded node) or `phoneDictationHome`
 * (the phone app's microphone, the open node). The settings panel reads this computer's microphone facts through getters.
 */
export const useVoiceInputStore = defineStore('voiceInput', {
  state: (): VoiceInputStoreState => ({
    initialized: false,
    available: false,
    availabilityGeneration: 0,
    isStarting: false,
    isRecording: false,
    isTranscribing: false,
    recordingSource: null,
    liveInputLevel: 0,
    error: null,
    latestResult: null,
    transcriptTarget: null,
    startupAttemptGeneration: 0,
    ...chooseHomes(),
    capture: null,
  }),

  getters: {
    isDictating: (state): boolean => state.isStarting || state.isRecording || state.isTranscribing,
    dictatesOn: (state) => (entryId: string): boolean => state.computer?.entryId === entryId,

    /** The microphone button shows only when the dictation node answers available (REQ-002; desktop REQ-006, REQ-008). */
    isAvailable: (state): boolean => state.available,

    /** Whether a target's microphone shows: dictation is available, or this target's dictation is still running (ARCH-REV-004 AR-008). */
    isVoiceButtonShownFor(): (targetKey: string | null | undefined) => boolean {
      return (targetKey) => Boolean(targetKey) && (this.isAvailable || this.transcriptTarget?.key === targetKey);
    },

    microphoneDeviceId: (state): string | null => state.computer?.microphone.deviceId ?? null,
    audioInputDevices: (state): VoiceInputAudioInputDevice[] => state.computer?.microphone.devices ?? [],
    microphonePermissionState: (state): VoiceInputPermissionState => state.computer?.microphone.permissionState ?? 'unsupported',

    selectedAudioInputUnavailable(): boolean {
      return this.computer?.selectedUnavailable() ?? false;
    },

    selectedAudioInputLabel(): string {
      localizationRuntime.resolvedLocale.value;
      if (!this.microphoneDeviceId) return t('extensions.voice.systemDefaultShort');
      return this.audioInputDevices.find((device) => device.deviceId === this.microphoneDeviceId)?.label || message('savedDeviceUnavailable');
    },
  },

  actions: {
    setLatestResult(payload: Omit<VoiceInputLatestResult, 'completedAt'>): void {
      this.latestResult = { ...payload, completedAt: new Date().toISOString() };
    },

    clearLatestResult(): void {
      this.latestResult = null;
    },

    async initialize(): Promise<void> {
      if (this.initialized) return;
      this.initialized = true;
      this.home.subscribeRecheck(() => { void this.refreshAvailability(); });
      await Promise.all([this.refreshAvailability(), this.computer?.refreshAudioInputDevices()]);
    },

    /**
     * Reads availability from the dictation node (N-1): at window start, when a voice surface mounts, on the home's
     * recheck, after this window changes Voice Input, and when a dictation finds it off or gone. The latest answer wins.
     */
    async refreshAvailability(): Promise<void> {
      const generation = ++this.availabilityGeneration;
      const nodeBaseUrl = this.home.nodeBaseUrl();
      const available = nodeBaseUrl !== null && await this.home.canRecord() && await readVoiceInputAvailable(nodeBaseUrl);
      if (generation === this.availabilityGeneration) this.available = available;
    },

    setMicrophone(deviceId: string | null): void { this.computer?.setMicrophone(deviceId); },
    refreshAudioInputDevices(): Promise<void> { return this.computer?.refreshAudioInputDevices() ?? Promise.resolve(); },

    /** Records a failure as the latest result and, unless quiet, as a toast. */
    fail(source: VoiceInputRecordingSource, text: string, toast: boolean, diagnostics: VoiceInputLatestResult['diagnostics'] = null): void {
      this.error = text;
      this.setLatestResult({ source, outcome: 'error', transcript: '', detectedLanguage: null, error: text, diagnostics });
      if (toast) useToasts().addToast(text, 'error');
    },

    async startRecording(request: VoiceInputRecordingRequest): Promise<void> {
      if (this.isDictating) return;
      const source = request.source;
      const generation = ++this.startupAttemptGeneration;
      this.isStarting = true;
      this.recordingSource = source;
      this.transcriptTarget = request.source === 'settings-test' ? null : request.target;
      if (this.transcriptTarget && !this.transcriptTarget.isCurrent()) { await this.cleanup(); return; }
      this.error = null;
      this.liveInputLevel = 0;
      const isCurrent = () => this.startupAttemptGeneration === generation
        && (source === 'settings-test' || Boolean(this.transcriptTarget?.isCurrent()));
      const capture = markRaw(this.home.createCapture());
      this.capture = capture;
      const owns = () => this.capture === capture;

      try {
        await this.initialize();
        if (!isCurrent()) return;
        if (!this.isAvailable) {
          this.error = message('notEnabledYet');
          await this.cleanup();
          return;
        }
        await capture.start({
          onLevel: (level) => { if (owns()) this.liveInputLevel = level; },
          onSelfFinish: (result) => { if (owns() && this.isRecording) void this.finishDictation(Promise.resolve(result)); },
          onEnded: (reason) => { if (owns()) void this.endDictation(source, reason); },
        });
        if (!isCurrent()) return;
        this.isStarting = false;
        this.isRecording = true;
        this.setLatestResult({ source, outcome: 'recording', transcript: '', detectedLanguage: null, error: null, diagnostics: null });
      } catch (error) {
        if (!isCurrent()) return;
        this.fail(source, captureErrorMessage(error, this.computer === null), true);
        await this.cleanup();
      } finally {
        // An ineligible destination during asynchronous startup owns no live capture.
        if (this.startupAttemptGeneration === generation && this.isStarting) await this.cleanup();
      }
    },

    async stopRecording(): Promise<void> {
      if (!this.capture || !this.isRecording) return;
      await this.finishDictation(this.capture.finish());
    },

    /** The capture's audio (stop pressed, or the phone's limit) → the dictation node (N-2) → the target's draft. */
    async finishDictation(recording: Promise<VoiceCaptureResult>): Promise<void> {
      const source = this.recordingSource || 'composer';
      const generation = this.startupAttemptGeneration;
      const target = this.transcriptTarget;
      const isCurrent = () => this.startupAttemptGeneration === generation && (source === 'settings-test' || Boolean(target?.isCurrent()));
      const inform = (key: string) => { if (source !== 'settings-test') useToasts().addToast(message(key), 'info'); };
      this.isRecording = false;
      this.isTranscribing = true;
      this.liveInputLevel = 0;
      this.setLatestResult({ source, outcome: 'transcribing', transcript: '', detectedLanguage: null, error: null, diagnostics: this.latestResult?.diagnostics ?? null });

      let diagnostics: VoiceInputLatestResult['diagnostics'] = null;
      try {
        const audio = await recording;
        if (!isCurrent()) return;
        diagnostics = audio.diagnostics;
        if (audio.limitReached) inform('recordingLimitReached');
        const nodeBaseUrl = this.home.nodeBaseUrl();
        if (!nodeBaseUrl) throw new Error(message('notEnabledYet'));
        const result = await transcribeWithVoiceInput(nodeBaseUrl, audio.wav);
        if (!isCurrent()) return;
        const outcome = result.noSpeech ? 'no-speech' : !result.text.trim() ? 'empty-transcript' : 'transcript-ready';
        this.setLatestResult({
          source, outcome, transcript: outcome === 'transcript-ready' ? result.text : '', detectedLanguage: result.detectedLanguage, error: null, diagnostics,
        });
        if (outcome === 'no-speech') inform('noSpeechDetected');
        else if (outcome === 'empty-transcript') inform('noTranscriptReturned');
        else if (target && isCurrent()) target.appendTranscript(result.text);
      } catch (error) {
        if (error instanceof ExtensionActionError && (error.code === 'EXTENSION_OFF' || error.code === 'EXTENSION_NOT_INSTALLED')) {
          this.available = false;
          void this.refreshAvailability();
        }
        if (!isCurrent()) return;
        const text = this.computer === null ? phoneTranscriptionMessage(error)
          : error instanceof Error ? error.message : message('voiceTranscriptionFailed');
        this.fail(source, text, source !== 'settings-test', diagnostics);
      } finally {
        await this.releaseCapture();
        this.isTranscribing = false;
        this.recordingSource = null;
        this.transcriptTarget = null;
      }
    },

    /** The capture ended by itself, without audio: say why; nothing is sent. */
    async endDictation(source: VoiceInputRecordingSource, reason: VoiceCaptureEnd): Promise<void> {
      this.fail(source, message(END_MESSAGES[reason]), true);
      await this.cleanup();
    },

    async releaseCapture(): Promise<void> {
      const capture = this.capture;
      this.capture = null;
      this.isStarting = false;
      this.isRecording = false;
      this.liveInputLevel = 0;
      await capture?.cancel();
    },

    /** Cancels the dictation in progress: its capture is discarded, and a transcription still running is ignored. */
    async cleanup(): Promise<void> {
      this.startupAttemptGeneration += 1;
      this.transcriptTarget = null;
      if (!this.isTranscribing) this.recordingSource = null;
      await this.releaseCapture();
    },

    async toggleRecording(request: VoiceInputRecordingRequest): Promise<void> {
      if (this.isStarting || this.isTranscribing) return;
      if (this.isRecording) {
        if (this.recordingSource !== request.source || (request.source !== 'settings-test' && request.target.key !== this.transcriptTarget?.key)) return;
        await this.stopRecording();
        return;
      }
      await this.startRecording(request);
    },

    async resetSettingsTestState(): Promise<void> {
      await this.cancelOperationForSource('settings-test');
      if (this.isTranscribing) return;
      this.error = null;
      if (this.latestResult?.source === 'settings-test') this.clearLatestResult();
      await this.refreshAudioInputDevices();
    },

    async cancelOperationForSource(source: VoiceInputRecordingSource): Promise<void> {
      if (this.recordingSource !== source || !this.isDictating) return;
      await this.cleanup();
    },

    async cancelOperationForTarget(key: string): Promise<void> {
      if (this.transcriptTarget?.key === key) await this.cleanup();
    },
  },
});
