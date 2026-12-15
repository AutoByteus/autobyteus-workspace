# Design Spec — autobyteus-848 (phone dictation)

## Solution And Approval Basis

- Requirements: `requirements-doc.md` (SR-001), approved by the Solution Designer within the direction; the founder was informed. The direction does not ask for design approval, and no contract decision needs him (lesson L15).
- Evidence: `investigation-notes.md`.
- Authorities read:
  - `design-principles.md` (2026-12-15) and `design-examples.md`;
  - the project's `DESIGN.md`;
  - `TESTING.md`;
  - `autobyteus-server-ts/docs/design/node_access_model.md`, the canonical contract for phone permissions, which this change updates;
  - `autobyteus-server-ts/docs/modules/extensions.md`;
  - `autobyteus-web/docs/remote_access.md`.
- No conflict was found between these documents.

## Current-State Read

- **The web.** One composer serves the desktop and the phone, and its voice button shows only when `voiceInputStore.isAvailable` holds (`AgentUserInputTextArea.vue:40`, `voiceInputStore.ts:46-48`).
  - **The store** composes two plain modules:
    - `localVoiceInput.ts`: availability from the embedded node's extension list (owner-only GraphQL), the microphone choice, and `transcribe` to the embedded node's generic extension action;
    - `voiceRecording.ts`: web capture through `getUserMedia`, an `AudioContext`, a worklet and a watchdog, plus the dictation flow (states, target check, transcribe, result, toasts).
  - **The phone** skips availability (`localVoiceInput.ts`, `isMobileRemoteAccessRuntime() ? null`).
- **The node.** `/rest/extensions/*` and the `extensions` query are owner-only (`node-route-permissions.ts:91-92`, `api/graphql/types/extensions.ts:92`). A route's permission is decided by its registered pattern (`node-route-permissions.ts:16-23, 119-140`).
- **The shells.** They use plain `http` often (no secure context) and have no microphone permission. Both have an origin-scoped bridge with `hello` capabilities (`ShellBridge.kt`, `ShellBridgeHandler.swift`, `shellBridge.ts`).

## Intended Change

Dictation gets a small boundary of its own on the node:
- `GET /rest/voice-input`: is it available;
- `POST /rest/voice-input/transcribe`.

Both are open to owners and phones by the existing default, and every other extension route stays owner-only. The web's dictation uses a **dictation home**, chosen once by the runtime:
- on the desktop: the embedded node and the web's microphone capture, as today;
- on the phone: the node the app is connected to, and the app's native recorder through the shell bridge.

Each app records a mono PCM16 WAV in memory and hands it to the page, which sends it to its node. The composer, the target and the draft merge are reused unchanged.

## Change Scope (Mandatory)

- **Server:**
  - `api/rest/extensions.ts` (the two dictation routes, in the existing WAV scope);
  - the Voice Input availability rule (`extensions/` domain);
  - `docs/design/node_access_model.md` (NA-7 text, new NAS rows);
  - `docs/modules/extensions.md` (the Voice Input section);
  - tests.
- **Web:**
  - `stores/voiceInputStore.ts`;
  - `stores/voiceInput/` (split: dictation flow; `computerDictationHome.ts`; `phoneDictationHome.ts`; `webAudioCapture.ts`; `shellVoiceCapture.ts`);
  - `services/extensions/extensionActionClient.ts` (becomes the dictation client, see the file mapping);
  - `utils/remoteAccess/shellBridge.ts`;
  - `types/voiceInput.ts`;
  - localization (en, zh-CN);
  - specs;
  - `docs/remote_access.md`.
- **Android:**
  - `AndroidManifest.xml` (`RECORD_AUDIO`);
  - `web/ShellBridge.kt` and its message parser;
  - a new `voice/VoiceRecorder.kt`;
  - `MainActivity.kt` (the permission request and the lifecycle);
  - tests.
- **iOS:**
  - `Info.plist` (`NSMicrophoneUsageDescription`);
  - `Shell/ShellBridgeHandler.swift`;
  - a new `Shell/ShellVoiceRecorder.swift`;
  - the scene lifecycle hook;
  - tests.
- **Left alone:**
  - Voice Input's settings, Test and microphone choice on the desktop;
  - the generic extension action route (used by the settings panel's `getSettings` and `setLanguage`);
  - every other phone permission.
- **Project rule files** (`DESIGN.md`, `TESTING.md`, `RELEASE.md`, `AGENTS.md`): **not changed** (L7).
- **Follow-ups found during design:** none.

## Terminology

- **Voice Input:** the extension; this is the existing word.
- **Dictation:** using it from a message box.
- **Dictation home** (new, web-internal): the node a window dictates with, and how it records.
- The project glossary (`GLOSSARY.md`) gains "dictation home" only if a reviewer finds it user-facing. It is internal, so it is not added.

## Use Cases And Production Paths (Mandatory)

| UC | Production path (target) |
| --- | --- |
| UC-001, UC-002, UC-003 | Composer `VoiceInputButton` → `voiceInputStore.toggleRecording` → dictation flow → `phoneDictationHome.capture` (bridge) → the app records → WAV → flow → `POST /rest/voice-input/transcribe` on the connected node → the extension → the text → `target.appendTranscript` |
| UC-004 | `refreshAvailability` → the home: the phone needs the bridge's `hello.recording` → `GET /rest/voice-input` on the home node → `{ available }` → `isAvailable` |
| UC-005 | The app's permission request inside `startRecording` → `recordingFailed{PERMISSION_DENIED}` → the flow's message |
| UC-006 | A target no longer current, or a page unload → `capture.cancel()` (no cancel press, DEC-010); the app's lifecycle → `recordingEnded{BACKGROUND}`; a late result → dropped by `target.isCurrent()` |
| UC-007 | The route's codes and fetch failures → the flow's messages |
| UC-008 | The same flow, with `computerDictationHome` (web capture and the embedded node) on the new routes |

## Task Design Health Assessment (Mandatory)

- **Posture:** a feature, with a small refactor.
- **Root cause:** `Boundary Or Ownership Issue`. The store hard-wires "this computer" (the embedded node and web capture) into its modules, so the phone cannot reuse the flow. The availability rule sits in the web while the node owns the facts.
- **Refactor needed now:** yes, a narrow one:
  - split `voiceRecording.ts` into the dictation flow and web capture;
  - give the store a dictation home chosen once by the runtime;
  - move the availability rule to the node.

  Adding a phone path inside today's modules would mean branching on the runtime inside the flow, which is two roles in one owner (Principle 8).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

**N-1. `GET /rest/voice-input`.** Owner and phone. It answers `{ "available": boolean }`.
- `available` is true when this node's Voice Input is installed, on and ready.
- Writer: the node's extension manager state, through one rule (`isVoiceInputAvailable`).
- Reader: the web's dictation home (desktop and phone).
- A node without the extension answers `{ "available": false }`.

**N-2. `POST /rest/voice-input/transcribe`.** Owner and phone. Body: `audio/wav`, mono PCM16 at any rate, at most `EXTENSION_ACTION_BODY_LIMIT_BYTES`.
- Answers `{ output: { text, noSpeech, detectedLanguage } }`, or `{ code, message }` with:
  - `EXTENSION_NOT_INSTALLED`, `EXTENSION_OFF`, `EXTENSION_BUSY`, `RECORDING_TOO_LONG` or `ACTION_FAILED` (the generic action's codes, unchanged);
  - `NODE_ROUTE_NOT_PERMITTED` for a peer.
- Writer: Voice Input's `transcribe`. Reader: the dictation flow.
- Neither the audio nor the text is logged.

**B-1. The shell bridge**, an addition: the page and the AutoByteus app on the open node's origin, main frame only, as today.
- **`hello` reply:** gains `recording: true` when the app can record. Reader: `phoneDictationHome`.
- **Page → app:**
  - `{type:'startRecording', id}`, where `id` is a page-made identity of this recording;
  - `{type:'stopRecording', id}`;
  - `{type:'cancelRecording', id}`.
- **App → page,** each carrying the `id`:
  - `{type:'recordingStarted', id}`;
  - `{type:'recordingFailed', id, code}`, where `code` is `PERMISSION_DENIED` (the OS refused, now or earlier), `MICROPHONE_UNAVAILABLE` (no input, or in use by a call) or `BUSY` (another recording is on);
  - `{type:'recordingFinished', id, wavBase64, limitReached}`, the answer to `stopRecording`, or sent by the app when it reaches its limit;
  - `{type:'recordingEnded', id, reason}`, where `reason` is `BACKGROUND` (the app left the foreground) or `INTERRUPTED` (an OS audio interruption, such as a call). The audio is discarded.
- **Rules:**
  - one recording at a time;
  - `cancelRecording` or an unload discards the audio, with no reply needed;
  - the WAV exists only in the app's memory until it is sent once;
  - nothing is written to the phone's storage, logs or intents.
- **Limit** (DEC-005, refined as DEC-007 below): the app stops at **10 minutes** (`limitReached: true`), which keeps the bridge message under about 26 MB at 16 kHz.
- **Format:** mono PCM 16-bit little-endian WAV (RIFF, format 1), 16 kHz, the same layout as the desktop's worklet (`voice-input-recorder.worklet.js:17-29`). The rate is the app's choice; the node accepts any rate (desktop microphones vary).

### Data Contract Validation

| Use case | Walk | Result |
| --- | --- | --- |
| UC-004 phone, ready | `hello.recording` true → `GET /rest/voice-input` with the phone credential (OWNER_AND_PHONE by the default, not under `/rest/extensions`) → `{available:true}` → button | each field has a reader |
| UC-004 phone, not ready / plain browser | `{available:false}` or no bridge → no button | DEC-003 |
| UC-001–003 | start → `recordingStarted` → stop → `recordingFinished{wavBase64}` → `transcribe` (same origin, bearer by `authorizedFetch`) → `{text}` → append | example below |
| UC-005 | start → `recordingFailed{PERMISSION_DENIED}` | message, no audio |
| UC-006 | switch conversation: the flow sees `!target.isCurrent()` → `cancelRecording`; app background → `recordingEnded{BACKGROUND}`; node switch → the page unloads (a new WebView entry) → the app discards | nothing sent |
| UC-007 | `EXTENSION_OFF` → message + availability refresh (button gone); unreachable → `NODE_UNREACHABLE`; `noSpeech` → message | draft unchanged |
| UC-008 | desktop: `computerDictationHome` on N-1/N-2 at the embedded node | same outcome |
| Refusal | a peer on N-1/N-2 → 403; a phone on `/rest/extensions/voice-input/actions/setLanguage` → 403 (unchanged) | AC-007 |

Example (UC-002):
```
page → app: {"type":"startRecording","id":"d-7f3"}
app  → page: {"type":"recordingStarted","id":"d-7f3"}
page → app: {"type":"stopRecording","id":"d-7f3"}
app  → page: {"type":"recordingFinished","id":"d-7f3","wavBase64":"UklGR…","limitReached":false}
page → node: POST /rest/voice-input/transcribe (audio/wav, Bearer <phone credential>)
node → page: {"output":{"text":"please review section two","noSpeech":false,"detectedLanguage":"en"}}
```

**Field review (lesson L5):** every field has a reader:
- `available`: the homes;
- `text`, `noSpeech`, `detectedLanguage`: the flow and `latestResult`;
- `recording`: `phoneDictationHome`;
- `id`: `shellVoiceCapture`;
- `wavBase64`: the flow;
- `limitReached`: the flow's message;
- `code` and `reason`: the flow's messages.

A `durationMs` was dropped for having no reader.

**Checked by running or reading:**
- the route permission default (Read, `node-route-permissions.ts:139`);
- the WAV layout (Read);
- the body limit (Read).

**Not yet run:** the voice runtime with a 16 kHz WAV. It is Step 1's gate: one transcription of a `say`-made 16 kHz WAV on a test node with Voice Input installed. If it fails, the apps record at 48 kHz and the limit drops to about 3.5 minutes. The contract is unchanged; only the rate and the limit numbers.

## Persisted Data / State Transition Decision

`Not Affected`: no stored data. The desktop's microphone choice key is unchanged.

## Web Interfaces And State Owners (revised, ARCH-REV-001 AR-001 and AR-002)

The interfaces live in `types/voiceInput.ts`, which owns them; the homes and captures implement them.

```ts
type VoiceCaptureErrorCode =
  | 'PERMISSION_DENIED' | 'MICROPHONE_UNAVAILABLE' | 'BUSY'               // both captures
  | 'SELECTED_MICROPHONE_UNAVAILABLE' | 'NO_INPUT_DEVICES' | 'FAILED';    // web capture
class VoiceCaptureError extends Error { code: VoiceCaptureErrorCode }

type VoiceCaptureResult = {
  wav: ArrayBuffer;
  diagnostics: VoiceInputCaptureDiagnostics | null;  // web capture only; the settings Test shows it
  limitReached: boolean;                              // phone capture only (DEC-007)
};
type VoiceCaptureEnd = 'BACKGROUND' | 'INTERRUPTED' | 'STARTUP_TIMEOUT';  // the audio is discarded

interface VoiceCaptureEvents {
  onLevel(level: number): void;                          // web capture only (the settings panel's meter)
  onSelfFinish(result: VoiceCaptureResult): void;        // the capture finished itself: the phone's limit
  onEnded(reason: VoiceCaptureEnd): void;                // the capture ended itself without audio
}
interface VoiceCapture {
  start(events: VoiceCaptureEvents): Promise<void>;      // rejects with VoiceCaptureError
  finish(): Promise<VoiceCaptureResult>;                 // the owner pressed stop
  cancel(): Promise<void>;                               // discards; idempotent
}
interface DictationHome {
  nodeBaseUrl(): string | null;                          // the node dictation uses now
  canRecord(): Promise<boolean>;                         // phone: hello.recording; desktop: true
  createCapture(): VoiceCapture;                         // a fresh capture per dictation
  subscribeRecheck(listener: () => void): () => void;    // desktop: window focus; phone: subscribePageResume (AR-004)
}
```

**Who drives each end:**
- The **store** drives `start`, `finish` (a stop press) and `cancel` (a target no longer current, a source switch, or a page unload; there is no cancel press in the message box, DEC-010).
- The **capture** drives two ends of its own:
  - `onSelfFinish`: the phone's 10-minute limit. The store transcribes the result as if stop were pressed, then shows "Stopped at 10 minutes".
  - `onEnded`: the app went to the background, an interruption, or the web watchdog's startup timeout. The store ends the dictation with a message, and nothing is sent.
- **Messages have one owner, the store.** It maps error codes and end reasons to localized messages. Web capture no longer builds localized strings: `buildMicrophoneAccessError` becomes a code mapping inside `webAudioCapture`.

**State owners and direction.** The store reads its collaborators; no module imports the store. The forbidden edges are `stores/voiceInput/* → voiceInputStore` and `types → stores`.

| State group | Owner after | Leaves the store? |
| --- | --- | --- |
| dictation: `isStarting`, `isRecording`, `isTranscribing`, `recordingSource`, `transcriptTarget`, `startupAttemptGeneration`, `error`, `latestResult`, `liveInputLevel` (fed by `onLevel`), `available` | `voiceInputStore` (it is the dictation flow's owner) | no |
| web capture internals: `stream`, `audioContext`, `audioWorklet`, `flushPromiseResolve`, `captureWatchdogTimer`, `hasReceivedCaptureStats` | `webAudioCapture` (per capture instance) | yes |
| this computer's microphone: `microphoneDeviceId`, `audioInputDevices`, `microphonePermissionState`, `mediaDeviceListenerRegistered`, `focusListenerRegistered` | `computerDictationHome` (reactive state); the store exposes read-only getters plus `setMicrophone` for the settings panel, which keeps depending on the store only | yes, served by getters |
| `voiceInput` (the extension item) | removed; replaced by `available` from N-1 | removed |

The **dictation flow lives in `voiceInputStore.ts`** (about 120 lines today, plus about 150 for the flow), so there is no flow module and no store/module pair. `voiceDictation.ts` is not created.

## Data-Flow Spine Inventory

| ID | Use cases | Start → end | Governing owner |
| --- | --- | --- | --- |
| S-1 dictate | UC-001–003, 008 | button → text in the draft | `voiceInputStore` (the flow) |
| S-2 availability | UC-004 | input shown or app foreground → button state | `voiceInputStore` via the home |
| S-3 phone capture (secondary, at S-1 "capture") | UC-001–007 | `startRecording` → WAV | the app's `VoiceRecorder` (Android) / `ShellVoiceRecorder` (iOS) |
| S-4 app lifecycle end (event, at S-3) | UC-006 | the app reaches the background (Android `onStop`, iOS `sceneDidEnterBackground`), an audio interruption, a new document in the web host, the web host destroyed (node switch), or the player starting → the recorder cancels → `recordingEnded` (when the page still exists) → the store ends the dictation | Android `VoiceRecordingCoordinator`, iOS `ShellBridgeHandler` (below) |
| S-5 node transcription (at S-1 "transcribe") | UC-001–008 | N-2 → the extension's `transcribe` | `api/rest/extensions.ts` dictation routes |

**S-2 trigger (AR-004):** the home's `subscribeRecheck`. On the phone it is `services/liveStreamLifecycle/pageResumeSignal.ts` `subscribePageResume`, which the phone shell already uses. On the desktop it is the window `focus` listener, moved from `localVoiceInput.ts`. A voice surface mounting also rechecks.

**Primary S-1:** `VoiceInputButton → voiceInputStore.toggleRecording → home.createCapture().start(events) → (capture runs) → voiceInputStore.stopRecording → capture.finish() → dictation client transcribe(home.nodeBaseUrl()) → node N-2 → target.appendTranscript`

## The Apps' Recording Lifetime (revised, ARCH-REV-001 AR-003, AR-005, AR-006)

**Android:**
- **One owner: `voice/VoiceRecordingCoordinator.kt`** (new), created once by `MainActivity`, as `shell/QrScanCoordinator` is.
- **Its responsibilities:** the `RECORD_AUDIO` request (its own request code; `MainActivity.onRequestPermissionsResult` forwards the result, as it does for the QR scan, `MainActivity.kt:151-154`), the one `VoiceRecorder` at a time, and every end:
  - `MainActivity.onStop` (not `onPause`: the permission dialog fires `onPause`, so ending there would cancel UC-005's own start) → `cancel(BACKGROUND)`;
  - `destroyWebHost()` (`MainActivity.kt:420`, run on every node switch and page close) and the web host's `onPageStarted` (a new document) → `cancel()` with no reply, because the page is gone;
  - `AudioManager` focus loss → `cancel(INTERRUPTED)`;
  - an `AudioRecord` read error (the input went away) → `cancel(INTERRUPTED)` (DEC-013);
  - `playMedia` arriving while recording → `cancel(INTERRUPTED)` before the player starts.
- **How a request arrives:** `ShellBridge` passes the three B-1 requests through `ShellBridge.Actions` (`onStartRecording(id, reply)`, `onStopRecording(id, reply)`, `onCancelRecording(id)`), which `MainActivity` implements by calling the coordinator. `reply` posts to that page's `replyProxy`, and the coordinator drops it after a cancel.
- **Edges:** `MainActivity → VoiceRecordingCoordinator → VoiceRecorder`; `ShellBridge → ShellBridge.Actions` (its own interface, as today).

**iOS:**
- **One owner of the recorder: the page's `ShellBridgeHandler`.** There is one per `WebShellViewController`, and it owns one `ShellVoiceRecorder`.
- **Ends:**
  - the scene's `sceneDidEnterBackground` (not `sceneWillResignActive`, which the permission alert fires; it reaches the handler through the existing scene notification) → `cancel(BACKGROUND)`;
  - `AVAudioSession.interruptionNotification` → `cancel(INTERRUPTED)`;
  - an input loss → `cancel(INTERRUPTED)` (IR-004, DEC-013): an `AVAudioSession.routeChangeNotification` with reason `oldDeviceUnavailable` (the input in use went away), or an `AVAudioEngineConfigurationChange` that stopped the engine. Other route changes are only observed;
  - the web view's `didStartProvisionalNavigation` (a new document), and the handler's `deinit` when `AppShellCoordinator.openPage` (`:224`) replaces the shell on a node switch → `cancel()` with no reply;
  - `playMedia` arriving while recording → `cancel(INTERRUPTED)` before the player starts.
- **The permission:** `AVAudioApplication.requestRecordPermission`, inside `ShellVoiceRecorder.start`.
- **One writer of the audio session (AR-005): `MediaAudioSession`** (`AutoByteusMobileCore/Media/MediaAudioSession.swift`, which today sets `.playback` and restores the earlier category, `:19-51`). It gains `beginRecording()` (`.record`) and keeps a single "restore the earlier category" in `end()`.
  - `ShellVoiceRecorder` never calls `AVAudioSession.setCategory` itself.
  - Recording and playback never overlap: the handler ends a recording before it hands `playMedia` to the player.

**The large WAV, app → page (L-002):**
- Android (IR-001 DI-001): `JavaScriptReplyProxy` is `@UiThread` (androidx.webkit 1.12.1, `javap`). The WAV, its base64 and the message string are built off the main thread; the coordinator then checks, on the main thread, that the recording is still the current one of a live page (not cancelled, its web host not destroyed), and calls `replyProxy.postMessage` on the main thread.
- iOS passes it with `callAsyncJavaScript(arguments:)`, not by building a JavaScript source string.
- Steps 3 and 4 measure a 10-minute recording on the emulator and the simulator.

**The iOS demo:** its `hello` has no `recording`, so the demo never shows the button.

## Ownership Map

| Owner | Decides | Holds/writes | Creates | Starts | Publishes to | Used by | Does not own |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `voiceInputStore` (Now: composes the two modules, which call back into it; After: the dictation flow's owner, using the home chosen once) | which home (by runtime, once at creation); the start/finish/cancel sequence; dropping a result whose target is not current; the message per code or end | the dictation state group (above) | the recording attempt generation | — | the components; `target.appendTranscript`; toasts | all | capture internals, node addresses, microphone devices |
| `computerDictationHome` (After; from `localVoiceInput.ts`) | dictation node = embedded node; the desktop re-check on window focus | microphone choice (storage key), `audioInputDevices`, `microphonePermissionState`, the listener flags | — | the device-change and focus listeners | — | UC-008, the settings panel (through store getters) | capture mechanics |
| `phoneDictationHome` (new) | dictation node = the window's bound node; capability = `hello.recording` | — | — | — | — | UC-001–007 | recording (the app) |
| `webAudioCapture` (After; moved from `voiceRecording.ts`) | `getUserMedia`, worklet, watchdog | stream, context | — | watchdog timer | WAV | UC-008, settings Test | the flow |
| `shellVoiceCapture` (new) | maps B-1 to the capture port; recording identity `id` | current `id` | the recording `id` | — | bridge messages | phone | permission, audio (the app) |
| Android `VoiceRecordingCoordinator` (new) | the permission request; one recorder at a time; every end (above) | the current recording and its reply | — | — | B-1 replies through `reply` | S-3, S-4 | PCM capture |
| Android `VoiceRecorder`, iOS `ShellVoiceRecorder` (new) | PCM capture at 16 kHz, the WAV, the 10-minute limit (iOS: also the permission prompt) | the PCM buffer (memory) | — | the `AudioRecord` thread / `AVAudioEngine` | the result to their owner | S-3 | ends (their owner), the audio session category (iOS `MediaAudioSession`) |
| iOS `ShellBridgeHandler` (modified) | every end of its recorder (above); the order playback-after-recording | its `ShellVoiceRecorder` | — | — | B-1 replies | S-3, S-4 | the session category |
| iOS `MediaAudioSession` (modified) | the one category writer: playback or recording, and restore | the earlier category | — | — | — | S-3 | — |
| dictation routes (`api/rest/extensions.ts`) | N-1/N-2 shapes | — | — | — | responses | S-5 | permission (gate), transcription (extension) |
| `isVoiceInputAvailable` (extensions domain) | installed && on && ready | — | — | — | — | N-1 | — |
| `routeAccessFor` (unchanged code) | `/rest/voice-input*` falls into OWNER_AND_PHONE by default | — | — | — | — | N-1/N-2 | — |

## Ownership Overlap Check (Mandatory)

Pass 1:
- **"Is Voice Input available":** today the web derives it from the item (`voiceInputStore.ts:48`). After: one owner, `isVoiceInputAvailable` on the node. The web reads `available`, and the web getter's rule is removed.
- **"Which node dictates":** one owner per runtime, inside its home. The store's flow does not decide it.
- **Recording identity:** the page makes it (`shellVoiceCapture`), and the app echoes it. One owner.
- **The 10-minute limit:** the app only, with `limitReached` read by the flow (its message). One owner.
- **The phone's microphone permission:** the app only. The web never asks `navigator.permissions` on the phone (`webAudioCapture` is not used there).
- **The transcribe action reached by two routes** (the generic owner-only route and N-2): the extension owns the action, and each route only gates its caller kind. Separate on purpose:
  - the generic route stays for the settings panel's `getSettings` and `setLanguage` (`extensions.md:247`);
  - N-2 is the dictation boundary;
  - a requirement change to who may dictate touches N-2's gate only.

- **The audio session category (iOS):** one writer, `MediaAudioSession`. `ShellVoiceRecorder` never sets it, and a recording ends before playback starts.
- **A recording's ends:** one owner per app, Android `VoiceRecordingCoordinator` and iOS `ShellBridgeHandler`. The store only reacts to `onEnded` and `onSelfFinish`.
- **The phone's foreground re-check:** the existing `pageResumeSignal` owns "the page resumed", and the phone home subscribes to it. No new resume detector is made.

Pass 2 (after the revision): nothing new.

## Dependency Rules

- **Allowed:**
  - `voiceInputStore → computerDictationHome`, `→ phoneDictationHome`, `→ types/voiceInput`, `→ dictation client`;
  - `phoneDictationHome → shellVoiceCapture → utils/remoteAccess/shellBridge`, and `→ stores/windowNodeContextStore`;
  - `computerDictationHome → webAudioCapture`, `→ nodeStore`;
  - `dictation client → utils/remoteAccess/authorizedTransport`.
- **Forbidden:**
  - `stores/voiceInput/* → voiceInputStore` (it removes today's two store/module pairs, AR-002);
  - the store's flow → the bridge or `getUserMedia` (the captures own those);
  - `ShellVoiceRecorder → AVAudioSession.setCategory` (iOS; `MediaAudioSession` only).
- **The runtime choice:** `isMobileRemoteAccessRuntime` is read once, where the store chooses its home.
- **The type owner:** `types/voiceInput.ts` owns `VoiceCapture` and `DictationHome`; the homes implement them.
- **Server:** `api/rest/extensions.ts → extensions domain (isVoiceInputAvailable, callAction)`. No new edges.
- **Web (added by the revision):**
  - `phoneDictationHome → services/liveStreamLifecycle/pageResumeSignal`;
  - `voiceInputStore → utils/remoteAccess/mobileRuntime` (read once, for the home choice).
- **Android:** `ShellBridge → ShellBridge.Actions` (its own interface); `MainActivity → VoiceRecordingCoordinator → VoiceRecorder`. No `ShellBridge → VoiceRecorder` edge.
- **iOS:** `ShellBridgeHandler → ShellVoiceRecorder`; `ShellVoiceRecorder → MediaAudioSession` (`beginRecording`, `end`); the web view controller's navigation delegate → `ShellBridgeHandler` (the new-document end).
- **Input seam (DEC-012):** `VoiceAudioInput` has one implementation in the app and one in the test target. Principle 8's empty-indirection check (a) allows that: a test needs a fake because the real microphone cannot be used safely here. It is not a test-only branch (DESIGN.md rule 11): production code reads the parameter in every run.
- **Port check (Principle 8):** `VoiceCapture` has two implementations at a real I/O boundary (web audio, the native app), so it is not empty indirection. `DictationHome` combines a node and a capture per runtime for one consumer, the store; also not empty.

## Final File Responsibility Mapping

| File | Change | Owns |
| --- | --- | --- |
| `autobyteus-web/types/voiceInput.ts` | Modify | `VoiceCapture`, `DictationHome`, `VoiceCaptureError` codes |
| `autobyteus-web/stores/voiceInput/webAudioCapture.ts` | Add, from the capture half of `voiceRecording.ts` | web capture |
| `autobyteus-web/stores/voiceInput/voiceRecording.ts` | Remove | its capture half goes to `webAudioCapture.ts`, its flow half into `voiceInputStore.ts` |
| `autobyteus-web/stores/voiceInput/computerDictationHome.ts` | Add, from `localVoiceInput.ts` | the desktop home |
| `autobyteus-web/stores/voiceInput/localVoiceInput.ts` | Remove | replaced by `computerDictationHome.ts` |
| `autobyteus-web/stores/voiceInput/phoneDictationHome.ts` | Add | the phone home |
| `autobyteus-web/stores/voiceInput/shellVoiceCapture.ts` | Add | B-1 on the page |
| `autobyteus-web/stores/voiceInputStore.ts` | Modify | the dictation flow (from `voiceRecording.ts`), the home chosen once, `isAvailable` = `available`, read-only getters for the panel's microphone facts; about 270 effective lines |
| `autobyteus-web/services/extensions/extensionActionClient.ts` | Modify | gains `transcribeWithVoiceInput(base, wav)` on N-2 and `readVoiceInputAvailable(base)` on N-1, both through `authorizedFetch`; the generic action stays for the settings panel |
| `autobyteus-web/utils/remoteAccess/shellBridge.ts` | Modify | B-1 messages, `hello.recording` |
| `autobyteus-web/components/mobile/MobileRemoteAccessShell.vue` | Modify | the `/mobile` root sets `--composer-action-size: 44px`, beside `--composer-font-size` (ARCH-REV-003 AR-007, DEC-008). It is the one owner of the phone's composer action size |
| `autobyteus-web/components/agentInput/AgentUserInputTextArea.vue` | Modify | the one owner of the composer's action layout: it applies `var(--composer-action-size, 36px)` (the desktop default keeps today's sizes) to the voice button and Send, places the voice button one action plus a gap left of Send, and derives the right padding of both the textarea and the mention mirror from the visible actions (DEC-009). **Whether the microphone shows has one owner** (ARCH-REV-004 AR-008): the store getter `isVoiceButtonShownFor(targetKey)`, which is `isAvailable || transcriptTarget?.key === targetKey`, moved from `VoiceInputButton.vue:39-42`. Both `VoiceInputButton` (its `isVisible`) and the composer (its padding) read it; neither copies the condition. CSS `:has()` was not chosen: WebKit, the phone's engine, has failed to re-evaluate it after a rendering stall (lesson L10, autobyteus-735). No runtime check in `VoiceInputButton` or `MessagePrimaryActionButton`; they take their size from the composer's class |
| `autobyteus-web/localization/messages/{en,zh-CN}/settings.ts` | Modify | the phone messages (permission, interrupted, limit); every new key in both locales (L2) |
| `autobyteus-server-ts/src/api/rest/extensions.ts` | Modify | N-1, N-2 in the WAV scope |
| `autobyteus-server-ts/src/extensions/domain/voice-input-availability.ts` | Add | `isVoiceInputAvailable` (L-001: beside `extension-error.ts`) |
| `autobyteus-android/app/src/main/AndroidManifest.xml` | Modify | `RECORD_AUDIO` |
| `autobyteus-android/…/voice/VoiceRecorder.kt` | Add | `AudioRecord` 16 kHz mono PCM16, WAV, limit, end |
| `autobyteus-android/…/web/ShellBridge.kt`, its messages file | Modify | B-1 |
| `autobyteus-android/…/voice/VoiceRecordingCoordinator.kt` | Add | the permission, the recorder's lifetime, the ends |
| `autobyteus-android/…/MainActivity.kt` | Modify | creates the coordinator; forwards `onRequestPermissionsResult`, `onStop`, `destroyWebHost` and `onPageStarted`; implements the three `ShellBridge.Actions`. Adds about 15 lines to 359 |
| `autobyteus-ios/AutoByteusMobile/Info.plist` | Modify | `NSMicrophoneUsageDescription` |
| `autobyteus-ios/AutoByteusMobile/Shell/ShellVoiceRecorder.swift` | Add | `AVAudioEngine` and `AVAudioSession`, 16 kHz conversion, WAV, limit, interruption, background |
| `autobyteus-ios/AutoByteusMobile/Shell/ShellBridgeHandler.swift` | Modify | B-1; owns its `ShellVoiceRecorder` and its ends |
| `autobyteus-ios/AutoByteusMobile/Shell/ShellVoiceRecorder.swift` (seam, DEC-012) | Modify | takes its audio input as a constructor parameter, `VoiceAudioInput` (a protocol: start a tap delivering PCM buffers, stop). Production's implementation is `DeviceMicrophoneInput` (`AVAudioEngine.inputNode`), in the app. Hosted tests supply a synthetic input from the test target |
| `ShellBridgeHandler` construction (seam, DEC-012) | Modify | receives a recorder factory from its composition (`WebShellViewController`), which passes the device-microphone one. Hosted tests build the handler with a factory over the synthetic input, so the whole chain from the handler onward stays real |
| Android `VoiceRecorder` (seam, only if the emulator's `injectAudio` is unavailable) | Modify | the same: a `VoiceAudioInput` parameter whose production implementation is `AudioRecord`; the coordinator is built with a recorder factory |
| `autobyteus-ios/AutoByteusMobileCore/Media/MediaAudioSession.swift` | Modify | `beginRecording()`; the one category writer |
| `autobyteus-server-ts/docs/design/node_access_model.md` | Modify | NA-7 adds: dictation routes `/rest/voice-input*` for owners and phones. New NAS rows for: a phone reads availability; a phone transcribes; a phone on another extension action gets 403; a peer on dictation gets 403 |
| `autobyteus-server-ts/docs/modules/extensions.md`, `autobyteus-web/docs/remote_access.md` | Modify | dictation on the phone |

**Effective lines:**
- `voiceRecording.ts` (306 effective lines) goes: its flow half moves into `voiceInputStore.ts` (about 270 effective lines after), and its capture half becomes `webAudioCapture.ts` (about 150).
- The rest stay well under 500.
- The architecture tests that pin files by path (`autobyteus-server-ts/tests/architecture/`): none name these web files. The server's `api/rest/extensions.ts` keeps its path.

## Removal / Decommission Plan (Mandatory)

| Removed | Replaced by |
| --- | --- |
| `localVoiceInput.ts` | `computerDictationHome.ts` |
| `voiceRecording.ts` | the flow in `voiceInputStore.ts`, and `webAudioCapture.ts` |
| the web availability rule (`voiceInputStore.ts:48`) and the extension-list read for availability | N-1 |
| the desktop's transcription through the generic action route | N-2 |
| the comment "voice on the phone is a later stage" | — |

## Backward-Compatibility Rejection Log (Mandatory)

No old-path fallback: the desktop moves to N-1/N-2 as a clean cut (DESIGN.md rule 9: one release).

## Change / Refactor Sequence

1. **Server N-1/N-2, the Node Access Model rows, the server tests. Gate:** a test node with Voice Input installed transcribes a 16 kHz `say` WAV through N-2 with a phone credential.
2. **Web:** split the store, both homes, B-1 on the page. The desktop specs pass unchanged (UC-008).
3. **Android:** the recorder, the bridge, the permission, the lifecycle.
4. **iOS:** the same.
5. **Docs.**

## Risks

- **The voice runtime and 16 kHz:** Step 1's gate covers it.
- **A large WAV handed app → page:** the 10-minute cap bounds it to about 26 MB of base64. Android builds the message off the main thread and posts it with `replyProxy.postMessage` on the main thread (DI-001); iOS passes it with `callAsyncJavaScript(arguments:)`. Steps 3 and 4 measure a 10-minute recording.
- **The emulator or simulator microphone in tests:** DEC-006.

## Design Walk (Mandatory)

- **Every use case was walked** through S-1 to S-5 (the table above), including:
  - UC-005: a permission refusal;
  - UC-006: a conversation switch, a node switch, the app going to the background, an interruption, a late result (no cancel press, DEC-010);
  - UC-007: each code;
  - the rejected plain-browser case: no bridge, no button;
  - UC-008: the desktop.
- **Every dependency** is used by a spine step.
- **Every removed file** names its replacement.
- **Revision walk (ARCH-REV-001):**
  - UC-005 with the permission dialog: Android `onPause` and iOS `willResignActive` fire with no end, and `onStop` and `didEnterBackground` are not reached, so the start goes on.
  - A node switch while recording: Android `destroyWebHost` cancels; iOS `deinit` of the replaced handler cancels; no reply; the WAV is discarded.
  - The limit: `onSelfFinish`, then transcription, then the "10 minutes" message.
  - Playback during a recording: the recording is cancelled as INTERRUPTED, then the player starts.
  - The phone returning to the foreground: `subscribePageResume`, then N-1.
  - The settings Test: `onLevel` drives the meter, and `diagnostics` comes from web capture.
- **The walk changed** the first idea, a phone exception inside `/rest/extensions/:id/actions/:action`, into the dictation routes, because the gate judges route patterns.

## Task Size And Architectural Risk (Mandatory)

- `task_size`: **Large**: four subsystems (server, web, Android, iOS), two new native recorders, a store refactor.
- `architectural_risk`: **High**: a change to the phones' permissions (a security boundary), a new bridge contract, and native audio and permission behavior.
- Route: independent architecture review.
