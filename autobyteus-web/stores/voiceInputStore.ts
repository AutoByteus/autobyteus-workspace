import { defineStore } from 'pinia';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import type { VoiceInputRecordingRequest, VoiceInputRecordingSource, VoiceInputPermissionState, VoiceInputStoreState, VoiceInputLatestResult } from '~/types/voiceInput';
import * as localVoiceInput from '~/stores/voiceInput/localVoiceInput';
import * as voiceRecording from '~/stores/voiceInput/voiceRecording';
import type { VoiceTranscription } from '~/stores/voiceInput/localVoiceInput';

export { VOICE_INPUT_MICROPHONE_STORAGE_KEY } from '~/stores/voiceInput/localVoiceInput';

const t = (key: string, params?: Record<string, string | number>): string => localizationRuntime.translate(key, params);

/**
 * @store voiceInput
 * @description The one voice store: this computer's Voice Input (availability, microphone, transcription,
 * `voiceInput/localVoiceInput.ts`) and a dictation's recording (capture, worklet, watchdog, `voiceInput/voiceRecording.ts`),
 * composed here as plain modules (autobyteus-654 C).
 */
export const useVoiceInputStore = defineStore('voiceInput', {
  state: (): VoiceInputStoreState => ({
    initialized: false,
    voiceInput: null,
    availabilityGeneration: 0,
    microphoneDeviceId: localVoiceInput.readMicrophoneChoice(),
    focusListenerRegistered: false,
    isStarting: false,
    isRecording: false,
    isTranscribing: false,
    recordingSource: null,
    liveInputLevel: 0,
    error: null,
    latestResult: null,
    audioContext: null,
    audioWorklet: null,
    stream: null,
    flushPromiseResolve: null,
    audioInputDevices: [],
    microphonePermissionState: 'unknown',
    mediaDeviceListenerRegistered: false,
    captureWatchdogTimer: null,
    hasReceivedCaptureStats: false,
    transcriptTarget: null,
    startupAttemptGeneration: 0,
  }),

  getters: {
    /** The microphone button shows only when this computer's Voice Input is installed, on and ready (REQ-006, REQ-008). */
    isAvailable(state): boolean {
      return state.voiceInput?.state === 'installed' && state.voiceInput.enabled === true && state.voiceInput.ready === true;
    },

    selectedAudioInputDeviceId(state): string | null {
      return state.microphoneDeviceId;
    },

    selectedAudioInputUnavailable(): boolean {
      return Boolean(
        this.selectedAudioInputDeviceId
        && this.audioInputDevices.length > 0
        && !this.audioInputDevices.some((device) => device.deviceId === this.selectedAudioInputDeviceId),
      );
    },

    selectedAudioInputLabel(): string {
      localizationRuntime.resolvedLocale.value;

      if (!this.selectedAudioInputDeviceId) {
        return t('extensions.voice.systemDefaultShort');
      }

      return this.audioInputDevices.find((device) => device.deviceId === this.selectedAudioInputDeviceId)?.label
        || t('settings.voiceInput.store.savedDeviceUnavailable');
    },
  },

  actions: {
    setLatestResult(payload: Omit<VoiceInputLatestResult, 'completedAt'>): void {
      this.latestResult = {
        ...payload,
        completedAt: new Date().toISOString(),
      };
    },

    clearLatestResult(): void {
      this.latestResult = null;
    },

    // This computer's Voice Input.
    initialize(): Promise<void> { return localVoiceInput.initializeLocalVoiceInput(this); },
    refreshAvailability(): Promise<void> { return localVoiceInput.refreshAvailability(this); },
    setMicrophone(deviceId: string | null): void { localVoiceInput.setMicrophone(this, deviceId); },
    transcribe(audioData: ArrayBuffer): Promise<VoiceTranscription> { return localVoiceInput.transcribe(this, audioData); },
    queryMicrophonePermission(): Promise<VoiceInputPermissionState> { return localVoiceInput.queryMicrophonePermission(); },
    registerMediaDeviceListener(): void { localVoiceInput.registerMediaDeviceListener(this); },
    refreshAudioInputDevices(): Promise<void> { return localVoiceInput.refreshAudioInputDevices(this); },

    // A dictation's recording.
    clearCaptureWatchdog(): void { voiceRecording.clearCaptureWatchdog(this); },
    armCaptureWatchdog(source: VoiceInputRecordingSource): void { voiceRecording.armCaptureWatchdog(this, source); },
    handleCaptureStartupTimeout(source: VoiceInputRecordingSource): Promise<void> {
      return voiceRecording.handleCaptureStartupTimeout(this, source);
    },
    startRecording(request: VoiceInputRecordingRequest): Promise<void> { return voiceRecording.startRecording(this, request); },
    stopRecording(): Promise<void> { return voiceRecording.stopRecording(this); },
    cleanup(): Promise<void> { return voiceRecording.cleanupRecording(this); },
    disposeCapture(): Promise<void> { return voiceRecording.disposeCapture(this); },

    async toggleRecording(request: VoiceInputRecordingRequest): Promise<void> {
      if (this.isStarting || this.isTranscribing) {
        return;
      }

      if (this.isRecording) {
        if (this.recordingSource !== request.source || (request.source !== 'settings-test' && request.target.key !== this.transcriptTarget?.key)) {
          return;
        }
        await this.stopRecording();
        return;
      }

      await this.startRecording(request);
    },

    async resetSettingsTestState(): Promise<void> {
      await this.cancelOperationForSource('settings-test');
      if (this.isTranscribing) {
        return;
      }
      this.error = null;
      if (this.latestResult?.source === 'settings-test') {
        this.clearLatestResult();
      }
      await this.refreshAudioInputDevices();
    },

    async cancelOperationForSource(source: VoiceInputRecordingSource): Promise<void> {
      if (
        this.recordingSource !== source
        || (!this.isStarting && !this.isRecording && !this.isTranscribing)
      ) {
        return;
      }
      await this.cleanup();
    },

    async cancelOperationForTarget(key: string): Promise<void> {
      if (this.transcriptTarget?.key === key) await this.cleanup();
    },
  },
});
