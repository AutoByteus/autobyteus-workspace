import type { VoiceCapture, VoiceCaptureEvents, VoiceCaptureResult } from '~/types/voiceInput';
import { VoiceCaptureError } from '~/types/voiceInput';
import type { ShellBridge, ShellRecordingMessage } from '~/utils/remoteAccess/shellBridge';

/** The app's WAV, as the bytes the node's dictation route takes. */
const decodeBase64 = (base64: string): ArrayBuffer => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes.buffer;
};

type Pending<T> = { resolve: (value: T) => void; reject: (error: VoiceCaptureError) => void };

const ENDED = () => new VoiceCaptureError('FAILED', 'The recording has ended.');

/**
 * One recording with the phone app's microphone, through the shell bridge (autobyteus-848 B-1). The page makes the
 * recording's `id`, and only messages with that `id` count. The app owns the permission, the audio, the 10-minute limit
 * and every end (the app leaving the foreground, an interruption); this capture maps them to the capture port.
 */
export const createShellVoiceCapture = (bridge: ShellBridge | null): VoiceCapture => {
  const id = `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  let unsubscribe: (() => void) | null = null;
  let events: VoiceCaptureEvents | null = null;
  let started: Pending<void> | null = null;
  let finished: Pending<VoiceCaptureResult> | null = null;
  let over = false;

  const stop = (): void => {
    over = true;
    unsubscribe?.();
    unsubscribe = null;
  };
  const resultOf = (message: Extract<ShellRecordingMessage, { type: 'recordingFinished' }>): VoiceCaptureResult => (
    { wav: decodeBase64(message.wavBase64), diagnostics: null, limitReached: message.limitReached }
  );

  const onMessage = (message: ShellRecordingMessage): void => {
    if (message.id !== id || over) return;
    switch (message.type) {
      case 'recordingStarted':
        started?.resolve();
        started = null;
        return;
      case 'recordingFailed':
        stop();
        started?.reject(new VoiceCaptureError(message.code));
        started = null;
        return;
      case 'recordingFinished': {
        stop();
        const result = resultOf(message);
        if (finished) finished.resolve(result);
        else events?.onSelfFinish(result);
        finished = null;
        return;
      }
      case 'recordingEnded':
        stop();
        started?.reject(ENDED());
        finished?.reject(ENDED());
        started = null;
        finished = null;
        events?.onEnded(message.reason);
    }
  };

  return {
    start(captureEvents: VoiceCaptureEvents): Promise<void> {
      if (!bridge) return Promise.reject(new VoiceCaptureError('MICROPHONE_UNAVAILABLE'));
      events = captureEvents;
      unsubscribe = bridge.onRecordingMessage(onMessage);
      return new Promise<void>((resolve, reject) => {
        started = { resolve, reject };
        bridge.startRecording(id);
      });
    },

    finish(): Promise<VoiceCaptureResult> {
      if (!bridge || over) return Promise.reject(ENDED());
      return new Promise<VoiceCaptureResult>((resolve, reject) => {
        finished = { resolve, reject };
        bridge.stopRecording(id);
      });
    },

    async cancel(): Promise<void> {
      if (over || !bridge) return;
      stop();
      bridge.cancelRecording(id);
      started?.reject(ENDED());
      finished?.reject(ENDED());
      started = null;
      finished = null;
    },
  };
};
