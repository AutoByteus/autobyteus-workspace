import type {
  VoiceCapture,
  VoiceCaptureEvents,
  VoiceCaptureResult,
  VoiceInputCaptureDiagnostics,
  VoiceInputPermissionState,
} from '~/types/voiceInput';
import { VoiceCaptureError } from '~/types/voiceInput';

/** How long the capture waits for its first microphone frames before it ends itself (`STARTUP_TIMEOUT`). */
export const CAPTURE_START_TIMEOUT_MS = 2500;

/** What the capture reads of this computer's microphone choice and devices (the computer's dictation home owns them). */
export type ComputerMicrophone = {
  selectedDeviceId(): string | null;
  /** Reads the devices and the permission again. */
  refresh(): Promise<void>;
  permissionState(): VoiceInputPermissionState;
  deviceCount(): number;
  selectedUnavailable(): boolean;
  markPermissionDenied(): void;
};

type AudioReady = { wav: ArrayBuffer; diagnostics: VoiceInputCaptureDiagnostics };

const errorName = (error: unknown): string =>
  (typeof error === 'object' && error && 'name' in error ? String((error as { name?: unknown }).name) : '');

/** A browser's microphone error as a capture code; the store owns the words. */
const toCaptureError = (error: unknown, selectedDeviceId: string | null): VoiceCaptureError => {
  if (error instanceof VoiceCaptureError) return error;
  const name = errorName(error);
  if (name === 'NotAllowedError' || name === 'SecurityError') return new VoiceCaptureError('PERMISSION_DENIED');
  if (name === 'OverconstrainedError') return new VoiceCaptureError('SELECTED_MICROPHONE_UNAVAILABLE');
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return new VoiceCaptureError(selectedDeviceId ? 'SELECTED_MICROPHONE_UNAVAILABLE' : 'NO_INPUT_DEVICES');
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') return new VoiceCaptureError('MICROPHONE_UNAVAILABLE');
  return new VoiceCaptureError('FAILED', error instanceof Error ? error.message : null);
};

const readDiagnostics = (value: Partial<VoiceInputCaptureDiagnostics> | undefined): VoiceInputCaptureDiagnostics => ({
  inputSampleRate: value?.inputSampleRate ?? 0,
  wavSampleRate: value?.wavSampleRate ?? 0,
  durationMs: value?.durationMs ?? 0,
  rms: value?.rms ?? 0,
  peak: value?.peak ?? 0,
  sampleCount: value?.sampleCount ?? 0,
});

/**
 * This computer's microphone in the page (autobyteus-848, moved from `voiceRecording.ts`): `getUserMedia`, the recorder
 * worklet (`workers/voice-input-recorder.worklet.js`, mono PCM16 WAV at the context's rate), and the watchdog for a
 * capture that never receives frames. One instance per dictation; `cancel` at any point releases everything it holds.
 */
export const createWebAudioCapture = (microphone: ComputerMicrophone): VoiceCapture => {
  let cancelled = false;
  let stream: MediaStream | null = null;
  let audioContext: AudioContext | null = null;
  let worklet: AudioWorkletNode | null = null;
  let watchdog: ReturnType<typeof setTimeout> | null = null;
  let settleFlush: ((ready: AudioReady | null) => void) | null = null;

  const clearWatchdog = () => {
    if (watchdog) clearTimeout(watchdog);
    watchdog = null;
  };
  const release = async () => {
    clearWatchdog();
    const [heldStream, heldContext, heldWorklet] = [stream, audioContext, worklet];
    stream = null; audioContext = null; worklet = null;
    if (heldWorklet) heldWorklet.port.onmessage = null;
    for (const track of heldStream?.getTracks() ?? []) track.stop();
    if (heldContext) await heldContext.close();
  };
  /** After each wait during start: a cancel meanwhile releases what was acquired and ends the start quietly. */
  const stillWanted = async (): Promise<boolean> => {
    if (!cancelled) return true;
    await release();
    return false;
  };

  return {
    async start(events: VoiceCaptureEvents): Promise<void> {
      const selectedDeviceId = microphone.selectedDeviceId();
      try {
        await microphone.refresh();
        if (!await stillWanted()) return;
        if (microphone.permissionState() === 'denied') throw new VoiceCaptureError('PERMISSION_DENIED');
        if (microphone.selectedUnavailable()) throw new VoiceCaptureError('SELECTED_MICROPHONE_UNAVAILABLE');
        if (microphone.deviceCount() === 0 && microphone.permissionState() === 'granted') throw new VoiceCaptureError('NO_INPUT_DEVICES');

        const audio: MediaTrackConstraints = { channelCount: 1 };
        if (selectedDeviceId) audio.deviceId = { exact: selectedDeviceId };
        stream = await navigator.mediaDevices.getUserMedia({ audio });
        if (!await stillWanted()) return;
        await microphone.refresh();
        if (!await stillWanted()) return;

        audioContext = new AudioContext({ latencyHint: 'interactive' });
        if (String(audioContext.state || 'unknown') !== 'running' && typeof audioContext.resume === 'function') await audioContext.resume();
        const state = String(audioContext.state || 'unknown');
        if (state !== 'running') throw new VoiceCaptureError('FAILED', `The audio engine stayed in "${state}" state.`);
        if (!await stillWanted()) return;

        await audioContext.audioWorklet.addModule(new URL('@/workers/voice-input-recorder.worklet.js', import.meta.url));
        if (!await stillWanted()) return;

        const source = audioContext.createMediaStreamSource(stream);
        worklet = new AudioWorkletNode(audioContext, 'voice-input-recorder', { processorOptions: {} });
        let receivedFrames = false;
        worklet.port.onmessage = (event) => {
          if (event.data?.type === 'capture-stats') {
            receivedFrames = true;
            clearWatchdog();
            events.onLevel(typeof event.data.level === 'number' ? Math.max(0, Math.min(1, event.data.level)) : 0);
            return;
          }
          if (event.data?.type === 'audio-ready' && settleFlush) {
            settleFlush({ wav: event.data.wavData.buffer.slice(0), diagnostics: readDiagnostics(event.data.diagnostics) });
            settleFlush = null;
          }
        };
        source.connect(worklet);
        worklet.connect(audioContext.destination);
        if (!await stillWanted()) return;
        watchdog = setTimeout(() => {
          watchdog = null;
          if (receivedFrames || cancelled) return;
          cancelled = true;
          void release().then(() => events.onEnded('STARTUP_TIMEOUT'));
        }, CAPTURE_START_TIMEOUT_MS);
      } catch (error) {
        await release();
        const captureError = toCaptureError(error, selectedDeviceId);
        if (captureError.code === 'PERMISSION_DENIED') microphone.markPermissionDenied();
        throw captureError;
      }
    },

    async finish(): Promise<VoiceCaptureResult> {
      const port = worklet?.port;
      if (!port || cancelled) throw new VoiceCaptureError('FAILED', 'The recording has ended.');
      const ready = await new Promise<AudioReady | null>((resolve) => {
        settleFlush = resolve;
        port.postMessage({ type: 'FLUSH' });
      });
      await release();
      if (!ready) throw new VoiceCaptureError('FAILED', 'The recording has ended.');
      return { wav: ready.wav, diagnostics: ready.diagnostics, limitReached: false };
    },

    async cancel(): Promise<void> {
      cancelled = true;
      const settle = settleFlush;
      settleFlush = null;
      settle?.(null);
      await release();
    },
  };
};
