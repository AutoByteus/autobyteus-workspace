# Investigation Notes — autobyteus-848 (phone dictation)

## Investigation Meta

- Package: autobyteus-848 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`).
- Workspace: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-dictation-848`, branch `codex/phone-dictation-848`, base `origin/personal` `fffc6a9fa7` (2026-12-15).
- Finalization target: `personal`. No release.
- How established: **Read** (code at the base), **Seen** (the founder's screenshot, viewed only; kept private and not copied).
- Authorities read: `solution-designer` SKILL.md (updated 2026-12-15), `requirements-engineering.md`, `ticket-scope.md`, my lessons file.

## The request

- Task autobyteus-848, with the founder's words (2026-12-15): "it's not so convenient currently".
- **Seen in his Android screenshot:** a Team member's composer (solution_designer, "in software engineering…") shows Context Files and a Send button, and no microphone. The keyboard's own dictation key is not a substitute (the Task).

## Current behavior (Read)

### The web
- **One composer on desktop and phone.** The phone run screen renders `MobileRunTargetView`, then `AgentEventMonitor`, `AgentUserInputForm` and `AgentUserInputTextArea`, for agents and Team and Org members alike. The composer already includes the shared `VoiceInputButton` (`AgentUserInputTextArea.vue:40`).
- **When the button shows.** It shows only while `voiceInputStore.isAvailable`, meaning Voice Input is `installed`, `enabled` and `ready` (`voiceInputStore.ts:46-48`).
- **The phone never reads availability.** `refreshAvailability` sets nothing on the phone: `isMobileRemoteAccessRuntime() ? null : embedded…`, commented "voice on the phone is a later stage" (`stores/voiceInput/localVoiceInput.ts`). So the button never shows on the phone.
- **Transcription goes to the embedded node only.** `transcribe` posts the WAV to the embedded node: `callExtensionAction(embedded.baseUrl, 'voice-input', 'transcribe', { wav })`.
- **Recording is the web page's.** It uses `getUserMedia`, an `AudioContext` and an `AudioWorklet`, and the store encodes a WAV (`stores/voiceInput/voiceRecording.ts:127-142`).
- **The transcript's destination** (`composables/voiceInput/useComposerVoiceTarget.ts`):
  - a per-mounted-draft target whose `isCurrent()` is true only while the same composer context and the same node binding revision are shown;
  - `appendTranscript` merges the text into the existing draft (`mergeTranscriptWithDraft`) and sends nothing.

### The node
- **Voice Input** is offered only on the desktop's own node (`autobyteus-server-ts/docs/modules/extensions.md:241-249`). Its actions are `transcribe`, `getSettings` and `setLanguage`. An action answers `EXTENSION_NOT_INSTALLED`, `EXTENSION_OFF`, `EXTENSION_BUSY`, `RECORDING_TOO_LONG` or `ACTION_FAILED` (`extensionActionClient.ts`).
- **A phone cannot reach Voice Input at all today:**
  - `/rest/extensions/*` is an owner action (`node-route-permissions.ts:91-92`, NA-7);
  - the GraphQL `extensions` query calls `requireOwner` (`api/graphql/types/extensions.ts:92`).
- **A precedent for a narrow phone exception:** since autobyteus-781 a phone may start and configure an application, while stopping, reloading and link trust stay the owner's (NA-7 text).

### The phone shells
- **Plain `http` is common.** Phones reach the node over plain `http` on an allowed LAN, a Tailscale `100.x` address or a VPN. Only a Tailscale HTTPS name or a company address gives `https` (`autobyteus-web/docs/remote_access.md:78-121`).
- **On `http` the page is not a secure context** (`remote_access.md:51`), and a WebView then offers no `navigator.mediaDevices`. The shells allow cleartext on purpose: Android `cleartextTrafficPermitted="true"`; iOS `NSAllowsArbitraryLoadsInWebContent`.
- **No microphone today:**
  - Android declares no `RECORD_AUDIO` and has no WebView media permission handler;
  - iOS has no `NSMicrophoneUsageDescription` and no media-capture delegate (grep, none found).
- **Both shells have an origin-scoped bridge,** given only to the open node's origin and main frame:
  - Android `web/ShellBridge.kt` (`window.AutoByteusShell`, androidx web messages, large messages off the main thread);
  - iOS `Shell/ShellBridgeHandler.swift` (`WKScriptMessageHandler`, replies through `__autobyteusShellReceive`);
  - the web side, `utils/remoteAccess/shellBridge.ts`.
  - `hello` already answers with capabilities: the node count, the device name, the open node's name and the player's file types. `playMedia` is the precedent for one-off native work on the page's behalf (NA-8).

### Test environment (Read)
iOS simulators (iPhone 17 Pro and others) and Android emulator AVDs (`autobyteus277_api34`, `_api35`) exist on this Mac.

## Conclusions for the requirements

1. **Recording on the phone must be native, in the AutoByteus apps, through the shell bridge.** Web recording cannot work on the `http` connections phones commonly use. One mechanism on every connection way.
2. **The node needs a narrow phone permission:** read Voice Input's readiness, and call only `transcribe`. Installing, settings, language and the other extensions stay owner-only.
3. **The web's button, target and draft merge** can be reused; only availability, recording source and transcription destination change on the phone.

## Unknowns

- U-1: the WAV format, sample rate and length limit `transcribe` accepts, so the shells record to match it (design).
- U-2: how API/E2E gets known speech into an emulator or simulator microphone. DEC-006 decides the evidence before approval.
