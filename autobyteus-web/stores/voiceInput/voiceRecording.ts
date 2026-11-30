import { useToasts } from '~/composables/useToasts';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';
import type { VoiceInputRecordingRequest, VoiceInputRecordingSource, VoiceInputCapturePayload, VoiceInputCaptureDiagnostics } from '~/types/voiceInput';
import {
  buildMicrophoneAccessError,
  disposeVoiceCaptureResources,
  ensureVoiceAudioContextRunning,
} from '~/utils/voiceInputCapture';
import type { useVoiceInputStore } from '~/stores/voiceInputStore';

/**
 * A dictation's recording, as the voice store composes it (autobyteus-654 C): the microphone capture, its audio worklet,
 * the watchdog for a capture that never starts, and the flush to a transcript. Plain functions on the one public store;
 * they call its other actions through it.
 */
type VoiceInputStore = ReturnType<typeof useVoiceInputStore>;

const CAPTURE_START_TIMEOUT_MS = 2500;

const t = (key: string, params?: Record<string, string | number>): string => localizationRuntime.translate(key, params);

export const clearCaptureWatchdog = (store: VoiceInputStore): void => {
  if (store.captureWatchdogTimer) {
    clearTimeout(store.captureWatchdogTimer);
    store.captureWatchdogTimer = null;
  }
};

export const armCaptureWatchdog = (store: VoiceInputStore, source: VoiceInputRecordingSource): void => {
  store.clearCaptureWatchdog();
  store.hasReceivedCaptureStats = false;

  store.captureWatchdogTimer = setTimeout(() => {
    void store.handleCaptureStartupTimeout(source);
  }, CAPTURE_START_TIMEOUT_MS);
};

export const handleCaptureStartupTimeout = async (store: VoiceInputStore, source: VoiceInputRecordingSource): Promise<void> => {
  store.captureWatchdogTimer = null;

  if (!store.isRecording || store.recordingSource !== source || store.hasReceivedCaptureStats) {
    return;
  }

  store.error = t('settings.voiceInput.store.noCaptureFrames');
  store.setLatestResult({
    source,
    outcome: 'error',
    transcript: '',
    detectedLanguage: null,
    error: store.error,
    diagnostics: null,
  });
  useToasts().addToast(store.error, 'error');
  await store.cleanup();
};

export const startRecording = async (store: VoiceInputStore, request: VoiceInputRecordingRequest): Promise<void> => {
  if (store.isStarting || store.isRecording || store.isTranscribing) {
    return;
  }

  const source = request.source;
  const attemptGeneration = ++store.startupAttemptGeneration;
  store.isStarting = true;
  store.recordingSource = source;
  store.transcriptTarget = request.source === 'settings-test' ? null : request.target;
  if (store.transcriptTarget && !store.transcriptTarget.isCurrent()) { await store.cleanup(); return; }
  store.error = null;
  store.liveInputLevel = 0;
  store.hasReceivedCaptureStats = false;

  let pendingStream: MediaStream | null = null;
  let pendingAudioContext: AudioContext | null = null;
  let pendingAudioWorklet: AudioWorkletNode | null = null;
  const isCurrentAttempt = () => (
    store.startupAttemptGeneration === attemptGeneration
    && store.isStarting
    && store.recordingSource === source
    && (source === 'settings-test' || Boolean(store.transcriptTarget?.isCurrent()))
  );
  const disposePendingResources = async () => {
    const stream = pendingStream;
    const audioContext = pendingAudioContext;
    const audioWorklet = pendingAudioWorklet;
    pendingStream = null;
    pendingAudioContext = null;
    pendingAudioWorklet = null;
    await disposeVoiceCaptureResources(stream, audioContext, audioWorklet);
  };

  try {
    await store.initialize();
    if (!isCurrentAttempt()) return;

    if (!store.isAvailable) {
      store.error = t('settings.voiceInput.store.notEnabledYet');
      await store.cleanup();
      return;
    }

    const selectedDeviceId = store.selectedAudioInputDeviceId;

    await store.refreshAudioInputDevices();
    if (!isCurrentAttempt()) return;

    if (store.microphonePermissionState === 'denied') {
      throw new Error(t('settings.voiceInput.store.microphonePermissionDenied'));
    }

    if (store.selectedAudioInputUnavailable) {
      throw new Error(t('settings.voiceInput.store.selectedAudioSourceUnavailable'));
    }

    if (store.audioInputDevices.length === 0 && store.microphonePermissionState === 'granted') {
      throw new Error(t('settings.voiceInput.store.noAudioInputDevices'));
    }

    const audioConstraints: MediaTrackConstraints = {
      channelCount: 1,
    };

    if (selectedDeviceId) {
      audioConstraints.deviceId = { exact: selectedDeviceId };
    }

    pendingStream = await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints,
    });
    if (!isCurrentAttempt()) {
      await disposePendingResources();
      return;
    }

    await store.refreshAudioInputDevices();
    if (!isCurrentAttempt()) {
      await disposePendingResources();
      return;
    }

    pendingAudioContext = new AudioContext({ latencyHint: 'interactive' });
    await ensureVoiceAudioContextRunning(pendingAudioContext, t);
    if (!isCurrentAttempt()) {
      await disposePendingResources();
      return;
    }

    await pendingAudioContext.audioWorklet.addModule(new URL('@/workers/voice-input-recorder.worklet.js', import.meta.url));
    if (!isCurrentAttempt()) {
      await disposePendingResources();
      return;
    }

    const mediaSource = pendingAudioContext.createMediaStreamSource(pendingStream);
    pendingAudioWorklet = new AudioWorkletNode(pendingAudioContext, 'voice-input-recorder', {
      processorOptions: {},
    });

    pendingAudioWorklet.port.onmessage = (event) => {
      if (store.startupAttemptGeneration !== attemptGeneration) return;
      if (event.data?.type === 'capture-stats') {
        store.hasReceivedCaptureStats = true;
        store.clearCaptureWatchdog();
        store.liveInputLevel = typeof event.data.level === 'number'
          ? Math.max(0, Math.min(1, event.data.level))
          : 0;
        return;
      }

      if (event.data?.type === 'audio-ready' && store.flushPromiseResolve) {
        store.flushPromiseResolve({
          audioData: event.data.wavData.buffer.slice(0),
          diagnostics: {
            inputSampleRate: event.data.diagnostics?.inputSampleRate ?? 0,
            wavSampleRate: event.data.diagnostics?.wavSampleRate ?? 0,
            durationMs: event.data.diagnostics?.durationMs ?? 0,
            rms: event.data.diagnostics?.rms ?? 0,
            peak: event.data.diagnostics?.peak ?? 0,
            sampleCount: event.data.diagnostics?.sampleCount ?? 0,
          },
        });
        store.flushPromiseResolve = null;
      }
    };

    mediaSource.connect(pendingAudioWorklet);
    pendingAudioWorklet.connect(pendingAudioContext.destination);
    if (!isCurrentAttempt()) {
      await disposePendingResources();
      return;
    }

    store.stream = pendingStream;
    store.audioContext = pendingAudioContext;
    store.audioWorklet = pendingAudioWorklet;
    pendingStream = null;
    pendingAudioContext = null;
    pendingAudioWorklet = null;
    store.isStarting = false;
    store.isRecording = true;
    store.armCaptureWatchdog(source);
    store.setLatestResult({
      source,
      outcome: 'recording',
      transcript: '',
      detectedLanguage: null,
      error: null,
      diagnostics: null,
    });
  } catch (error) {
    await disposePendingResources();
    if (!isCurrentAttempt()) {
      return;
    }
    const selectedDeviceId = store.selectedAudioInputDeviceId;
    store.error = buildMicrophoneAccessError(error, selectedDeviceId, t);
    if (store.error.includes('permission is denied')) {
      store.microphonePermissionState = 'denied';
    }
    store.setLatestResult({
      source,
      outcome: 'error',
      transcript: '',
      detectedLanguage: null,
      error: store.error,
      diagnostics: null,
    });
    useToasts().addToast(store.error, 'error');
    await store.cleanup();
  } finally {
    // An ineligible destination during asynchronous startup owns no live capture.
    if (store.startupAttemptGeneration === attemptGeneration && store.isStarting) await store.cleanup();
  }
};

export const stopRecording = async (store: VoiceInputStore): Promise<void> => {
  if (!store.audioWorklet) {
    return;
  }

  const source = store.recordingSource || 'composer';
  const generation = store.startupAttemptGeneration;
  const target = store.transcriptTarget;
  const isCurrent = () => store.startupAttemptGeneration === generation && (source === 'settings-test' || Boolean(target?.isCurrent()));
  store.isRecording = false;
  store.isTranscribing = true;
  store.liveInputLevel = 0;
  store.setLatestResult({
    source,
    outcome: 'transcribing',
    transcript: '',
    detectedLanguage: null,
    error: null,
    diagnostics: store.latestResult?.diagnostics ?? null,
  });

  let captureDiagnostics: VoiceInputCaptureDiagnostics | null = null;

  try {
    const capture = await new Promise<VoiceInputCapturePayload | null>((resolve) => {
      store.flushPromiseResolve = resolve;
      store.audioWorklet!.port.postMessage({ type: 'FLUSH' });
    });
    if (!capture || !isCurrent()) return;
    captureDiagnostics = capture.diagnostics;

    await store.disposeCapture();
    if (!isCurrent()) return;

    const result = await store.transcribe(capture.audioData);
    if (!isCurrent()) return;

    if (result.noSpeech) {
      store.setLatestResult({
        source,
        outcome: 'no-speech',
        transcript: '',
        detectedLanguage: result.detectedLanguage,
        error: null,
        diagnostics: capture.diagnostics,
      });
      if (source !== 'settings-test') {
        useToasts().addToast(t('settings.voiceInput.store.noSpeechDetected'), 'info');
      }
      return;
    }

    if (!result.text.trim()) {
      store.setLatestResult({
        source,
        outcome: 'empty-transcript',
        transcript: '',
        detectedLanguage: result.detectedLanguage,
        error: null,
        diagnostics: capture.diagnostics,
      });
      if (source !== 'settings-test') {
        useToasts().addToast(t('settings.voiceInput.store.noTranscriptReturned'), 'info');
      }
      return;
    }

    store.setLatestResult({
      source,
      outcome: 'transcript-ready',
      transcript: result.text,
      detectedLanguage: result.detectedLanguage,
      error: null,
      diagnostics: capture.diagnostics,
    });

    if (target && isCurrent()) target.appendTranscript(result.text);
  } catch (error) {
    if (!isCurrent()) return;
    store.error = error instanceof Error ? error.message : t('settings.voiceInput.store.voiceTranscriptionFailed');
    store.setLatestResult({
      source,
      outcome: 'error',
      transcript: '',
      detectedLanguage: null,
      error: store.error,
      diagnostics: captureDiagnostics,
    });
    if (source !== 'settings-test') {
      useToasts().addToast(store.error, 'error');
    }
  } finally {
    store.flushPromiseResolve = null;
    await store.disposeCapture();
    store.isTranscribing = false;
    store.recordingSource = null;
    store.transcriptTarget = null;
    store.liveInputLevel = 0;
  }
};

export const cleanupRecording = async (store: VoiceInputStore): Promise<void> => {
  store.startupAttemptGeneration += 1;
  store.transcriptTarget = null;
  if (!store.isTranscribing) store.recordingSource = null;
  const settle = store.flushPromiseResolve;
  store.flushPromiseResolve = null;
  settle?.(null);
  await store.disposeCapture();
};

export const disposeCapture = async (store: VoiceInputStore): Promise<void> => {
  store.clearCaptureWatchdog();
  const stream = store.stream, audioContext = store.audioContext, audioWorklet = store.audioWorklet;
  store.audioContext = null; store.audioWorklet = null; store.stream = null;
  store.isStarting = false; store.isRecording = false;
  store.liveInputLevel = 0; store.hasReceivedCaptureStats = false;
  await disposeVoiceCaptureResources(stream, audioContext, audioWorklet);
};
