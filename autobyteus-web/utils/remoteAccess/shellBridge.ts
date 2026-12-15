/**
 * The phone app's shell bridge (`window.AutoByteusShell`): a web-message object the app gives only to the main frame of
 * the open origin (Android: androidx.webkit; iOS: a `WKScriptMessageHandler`, autobyteus-279, with the same contract).
 * The page tells the app it is ready or paired, asks it to show its node list or its scanner, turns the Computers view's
 * desktop full screen (landscape, hidden system bars) on or off, hands it a PDF or image to save to the phone's
 * Downloads (autobyteus-472), hands it a protected node video or audio file to play in its own player (autobyteus-574,
 * autobyteus-642), records with the phone's microphone for dictation (autobyteus-848 B-1), or (in the iOS demo) asks it
 * to leave the demo; the app's `hello` reply tells the page about this phone, the open node and what the app can do. Only `playMedia` carries the phone's credential, for that one playback (node
 * access model NA-8). In a
 * browser there is no bridge.
 */
export type ShellHello = {
  /** Saved nodes on this phone, for "N nodes on this phone". */
  nodeCount: number;
  /** The phone's model name, used as the paired device's name. */
  deviceName: string;
  /** The app's name for the open node, as its first page shows it; `''` when the app has none (autobyteus-433). */
  nodeName: string;
  /** What the app's own player plays (autobyteus-642 D-2); `null` for an app without one, which says nothing. */
  mediaPlayer: ShellMediaPlayer | null;
  /** The app records for dictation (autobyteus-848 B-1); false for an app that does not, such as the iOS demo. */
  recording: boolean;
};

/** A kind of media file the app's player plays: video (it may turn to landscape) or audio (portrait, with the title). */
export type ShellMediaKind = 'video' | 'audio';

/**
 * The lowercase file extensions the app's own player plays, per kind. The app writes them from its player's formats; the
 * page plays any other type itself.
 */
export type ShellMediaPlayer = Readonly<Record<ShellMediaKind, readonly string[]>>;

export type ShellBridge = {
  hello(): Promise<ShellHello | null>;
  /**
   * The node's page is mounted: the app shows the page (or closes its error overlay) only on this message, which
   * WebView's own error page cannot send (autobyteus-433 DS-006).
   */
  pageReady(): void;
  paired(nodeName: string): void;
  showNodeList(): void;
  startScan(): void;
  desktopFullScreen(on: boolean): void;
  /**
   * Saves a file's bytes to the phone's Downloads under `fileName` (autobyteus-472 DS-003): a PDF or an image only,
   * a plain name whose extension matches `mimeType`. The app shows the result ("Saved to Downloads: <name>" or
   * "Couldn't save the file."); there is no reply. An app older than this ignores the message.
   */
  saveFile(file: ShellSaveFile): void;
  /**
   * Plays a protected node video or audio file in the app's own player (autobyteus-574 D-2, D-5; autobyteus-642 D-2): the
   * app reads it by range with the credential only as `Authorization: Bearer` to this node's origin, and drops the
   * credential when the player closes. Only for a type `hello().mediaPlayer` lists for its kind; there is no reply.
   */
  playMedia(media: ShellPlayMedia): void;
  /**
   * Leave demo (autobyteus-279, UIS-004): the iOS app closes the demo and shows its first screen, forgetting everything
   * the demo held. Only the iOS demo sends it; the Android app has no demo.
   */
  leaveDemo(): void;
  /**
   * Dictation (autobyteus-848 B-1): the page names each recording with its own `id`, and the app answers with that `id`.
   * One recording at a time; a cancel, or the page unloading, discards it with no reply. The audio never leaves the
   * app's memory except as the one `recordingFinished` message.
   */
  startRecording(id: string): void;
  stopRecording(id: string): void;
  cancelRecording(id: string): void;
  /** Follows the app's recording messages; returns the unsubscribe. */
  onRecordingMessage(listener: (message: ShellRecordingMessage) => void): () => void;
};

/** Why the app could not start a recording: the OS refused the microphone, it is unavailable (or in a call), or busy. */
export type ShellRecordingFailure = 'PERMISSION_DENIED' | 'MICROPHONE_UNAVAILABLE' | 'BUSY';
/** Why the app ended a recording by itself, discarding it: the app left the foreground, or an audio interruption. */
export type ShellRecordingEnd = 'BACKGROUND' | 'INTERRUPTED';

/** The app's answers about one recording (B-1). `wavBase64` is mono PCM16 WAV; `limitReached` at the 10-minute limit. */
export type ShellRecordingMessage =
  | { type: 'recordingStarted'; id: string }
  | { type: 'recordingFailed'; id: string; code: ShellRecordingFailure }
  | { type: 'recordingFinished'; id: string; wavBase64: string; limitReached: boolean }
  | { type: 'recordingEnded'; id: string; reason: ShellRecordingEnd };

/** A file the page hands the app to save: its bytes as base64, never a URL or a credential. */
export type ShellSaveFile = { fileName: string; mimeType: string; base64: string };

/**
 * A media file the page hands the app to play: its kind (the player's screen), its absolute URL on this node, its file
 * name for the player's title, and the phone's credential for this playback. Never logged.
 */
export type ShellPlayMedia = { kind: ShellMediaKind; url: string; title: string; credential: string };

type ShellMessageEvent = { data: unknown };
type ShellWebMessageObject = {
  postMessage(message: string): void;
  addEventListener(type: 'message', listener: (event: ShellMessageEvent) => void): void;
  removeEventListener(type: 'message', listener: (event: ShellMessageEvent) => void): void;
};

const HELLO_TIMEOUT_MS = 1500;

const readShellObject = (): ShellWebMessageObject | null => {
  if (typeof window === 'undefined') return null;
  const candidate = (window as unknown as { AutoByteusShell?: Partial<ShellWebMessageObject> }).AutoByteusShell;
  return candidate && typeof candidate.postMessage === 'function' && typeof candidate.addEventListener === 'function'
    ? candidate as ShellWebMessageObject
    : null;
};

/** The extension lists of `hello.mediaPlayer`, each a list of strings; anything else means the app has no player. */
const parseMediaPlayer = (value: unknown): ShellMediaPlayer | null => {
  if (!value || typeof value !== 'object') return null;
  const { video, audio } = value as { video?: unknown; audio?: unknown };
  const isList = (list: unknown): list is string[] => Array.isArray(list) && list.every((item) => typeof item === 'string');
  return isList(video) && isList(audio) ? { video, audio } : null;
};

const parseHello = (data: unknown): ShellHello | null => {
  try {
    const message = JSON.parse(String(data)) as {
      type?: string; nodeCount?: unknown; deviceName?: unknown; nodeName?: unknown; mediaPlayer?: unknown; recording?: unknown;
    };
    if (message.type !== 'shell') return null;
    return {
      nodeCount: typeof message.nodeCount === 'number' ? message.nodeCount : 0,
      deviceName: typeof message.deviceName === 'string' ? message.deviceName : '',
      nodeName: typeof message.nodeName === 'string' ? message.nodeName : '',
      mediaPlayer: parseMediaPlayer(message.mediaPlayer),
      recording: message.recording === true,
    };
  } catch {
    return null;
  }
};

const RECORDING_FAILURES: readonly string[] = ['PERMISSION_DENIED', 'MICROPHONE_UNAVAILABLE', 'BUSY'];
const RECORDING_ENDS: readonly string[] = ['BACKGROUND', 'INTERRUPTED'];

/** One of the app's recording messages, or `null` for any other message (a `hello`, or a malformed one). */
const parseRecordingMessage = (data: unknown): ShellRecordingMessage | null => {
  const text = String(data);
  if (!text.includes('"recording')) return null;
  try {
    const message = JSON.parse(text) as Record<string, unknown>;
    const id = message.id;
    if (typeof id !== 'string') return null;
    switch (message.type) {
      case 'recordingStarted':
        return { type: 'recordingStarted', id };
      case 'recordingFailed':
        return RECORDING_FAILURES.includes(String(message.code))
          ? { type: 'recordingFailed', id, code: message.code as ShellRecordingFailure }
          : { type: 'recordingFailed', id, code: 'MICROPHONE_UNAVAILABLE' };
      case 'recordingFinished':
        return typeof message.wavBase64 === 'string'
          ? { type: 'recordingFinished', id, wavBase64: message.wavBase64, limitReached: message.limitReached === true }
          : null;
      case 'recordingEnded':
        return { type: 'recordingEnded', id, reason: RECORDING_ENDS.includes(String(message.reason)) ? message.reason as ShellRecordingEnd : 'INTERRUPTED' };
      default:
        return null;
    }
  } catch {
    return null;
  }
};

/** The bridge when the page runs in the Android app; `null` in a browser. */
export const getShellBridge = (): ShellBridge | null => {
  const shell = readShellObject();
  if (!shell) return null;
  const post = (message: Record<string, unknown>): void => shell.postMessage(JSON.stringify(message));
  return {
    hello: () => new Promise((resolve) => {
      const onMessage = (event: ShellMessageEvent): void => {
        const hello = parseHello(event.data);
        if (!hello) return;
        clearTimeout(timer);
        shell.removeEventListener('message', onMessage);
        resolve(hello);
      };
      const timer = setTimeout(() => {
        shell.removeEventListener('message', onMessage);
        resolve(null);
      }, HELLO_TIMEOUT_MS);
      shell.addEventListener('message', onMessage);
      post({ type: 'hello' });
    }),
    pageReady: () => post({ type: 'pageReady' }),
    paired: (nodeName) => post({ type: 'paired', nodeName }),
    showNodeList: () => post({ type: 'showNodeList' }),
    startScan: () => post({ type: 'startScan' }),
    desktopFullScreen: (on) => post({ type: 'desktopFullScreen', on }),
    saveFile: ({ fileName, mimeType, base64 }) => post({ type: 'saveFile', fileName, mimeType, base64 }),
    playMedia: ({ kind, url, title, credential }) => post({ type: 'playMedia', kind, url, title, credential }),
    leaveDemo: () => post({ type: 'leaveDemo' }),
    startRecording: (id) => post({ type: 'startRecording', id }),
    stopRecording: (id) => post({ type: 'stopRecording', id }),
    cancelRecording: (id) => post({ type: 'cancelRecording', id }),
    onRecordingMessage: (listener) => {
      const onMessage = (event: ShellMessageEvent): void => {
        const message = parseRecordingMessage(event.data);
        if (message) listener(message);
      };
      shell.addEventListener('message', onMessage);
      return () => shell.removeEventListener('message', onMessage);
    },
  };
};
