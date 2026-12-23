export interface VoiceTranscriptTarget { key: string; isCurrent: () => boolean; appendTranscript: (text: string) => void }
export type VoiceInputRecordingRequest = { source: 'composer' | 'project-task' | 'project-description' | 'memory-search' | 'application-chat'; target: VoiceTranscriptTarget } | {source: 'settings-test'};
export type VoiceInputRecordingSource = VoiceInputRecordingRequest['source'];
export type VoiceInputResultOutcome = 'idle' | 'recording' | 'transcribing' | 'transcript-ready' | 'no-speech' | 'empty-transcript' | 'error';
export type VoiceInputPermissionState = 'unknown' | 'prompt' | 'granted' | 'denied' | 'unsupported';
export interface VoiceInputAudioInputDevice {
  deviceId: string;
  label: string;
}

export interface VoiceInputCaptureDiagnostics {
  inputSampleRate: number;
  wavSampleRate: number;
  durationMs: number;
  rms: number;
  peak: number;
  sampleCount: number;
}

export interface VoiceInputLatestResult {
  source: VoiceInputRecordingSource;
  outcome: VoiceInputResultOutcome;
  transcript: string;
  detectedLanguage: string | null;
  error: string | null;
  diagnostics: VoiceInputCaptureDiagnostics | null;
  completedAt: string;
}

/** What the node's dictation route answers for one recording (autobyteus-848 N-2). */
export type VoiceTranscription = { text: string; noSpeech: boolean; detectedLanguage: string | null };

/**
 * Why a capture could not start (autobyteus-848). Both captures: the permission is refused, the microphone is
 * unavailable (no input, or in use), or another recording is on. The web capture also: the chosen microphone is gone, no
 * input device at all, or another failure (`detail` carries its own text).
 */
export type VoiceCaptureErrorCode =
  | 'PERMISSION_DENIED' | 'MICROPHONE_UNAVAILABLE' | 'BUSY'
  | 'SELECTED_MICROPHONE_UNAVAILABLE' | 'NO_INPUT_DEVICES' | 'ENGINE_NOT_RUNNING' | 'FAILED';

export class VoiceCaptureError extends Error {
  constructor(readonly code: VoiceCaptureErrorCode, readonly detail: string | null = null) {
    super(detail ?? code);
    this.name = 'VoiceCaptureError';
  }
}

export type VoiceCaptureResult = {
  wav: ArrayBuffer;
  /** The web capture only; the settings Test shows it. */
  diagnostics: VoiceInputCaptureDiagnostics | null;
  /** The phone capture only: the app stopped at its 10-minute limit (DEC-007). */
  limitReached: boolean;
};

/** A capture that ended by itself, without audio: the app left the foreground, an interruption, or no frames at start. */
export type VoiceCaptureEnd = 'BACKGROUND' | 'INTERRUPTED' | 'STARTUP_TIMEOUT';

export interface VoiceCaptureEvents {
  /** The web capture only: the input level, 0 to 1 (the settings panel's meter). */
  onLevel(level: number): void;
  /** The capture finished by itself (the phone's limit): transcribe it as if stop were pressed. */
  onSelfFinish(result: VoiceCaptureResult): void;
  /** The capture ended by itself; its audio is discarded. */
  onEnded(reason: VoiceCaptureEnd): void;
}

/** One recording: this computer's microphone in the page, or the phone app's (autobyteus-848, two implementations). */
export interface VoiceCapture {
  /** Rejects with `VoiceCaptureError`. */
  start(events: VoiceCaptureEvents): Promise<void>;
  /** The owner pressed stop. */
  finish(): Promise<VoiceCaptureResult>;
  /** Discards the recording; idempotent. */
  cancel(): Promise<void>;
}

/** Where a window dictates: the node it transcribes on, whether it can record, and its capture (one per runtime). */
export interface DictationHome {
  /** The node dictation uses now; `null` when there is none. */
  nodeBaseUrl(): string | null;
  /** The phone: the app says it can record; the desktop: always. */
  canRecord(): Promise<boolean>;
  /** A fresh capture per dictation. */
  createCapture(): VoiceCapture;
  /** When to read availability again: the desktop on window focus, the phone when the page resumes. */
  subscribeRecheck(listener: () => void): () => void;
}
