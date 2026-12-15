# Implementation Handoff — autobyteus-848 (phone dictation)

Status: **Implementation Ready (IR-004, DEC-012/013)** for independent Code Review. Large, High, unchanged. Native journey verification still required.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (Large/High). ARCH-REV-006 **Pass** (9.95/10); design revision `6737da9748`, L-006 wording `fd01d2fc58`.
- Requirements doc: `tickets/in-progress/phone-dictation-848/requirements-doc.md`
- Investigation notes: `tickets/in-progress/phone-dictation-848/investigation-notes.md`
- Solution revision record: `tickets/in-progress/phone-dictation-848/solution-revision-record.md` (SR-001 to SR-005)
- Design spec: `tickets/in-progress/phone-dictation-848/design-spec.md`
- Supplemental task artifacts: `tickets/in-progress/phone-dictation-848/handoff.md` (working rules)
- Design review report: `tickets/in-progress/phone-dictation-848/design-review-report.md`
- Architecture review revision record: `tickets/in-progress/phone-dictation-848/architecture-review-revision-record.md` (ARCH-REV-001 to ARCH-REV-006)
- CRR-001 (7fc4abf3ca) CR-848-01/02 resolved, CRR-002 Pass (acc2053574) for IR-003. The pass predates the new native delta.
- Current trigger: Solution Designer DEC-012 and DEC-013 (`a73a82bf09`, `d0e7d6b05f`, `02729746ee`, appended to SR-005), refining evidence and deciding CF-6 from code-review-report.md. API/E2E confirmed the Android condition in API-07-grpc.log. See FU-001/002 in follow-ups.md.

## Current Implementation Summary

Implementation after CRR-002, `implementation-revision-record.md` **IR-004**. SR-001..005, DEC-011..013; ARCH-REV-001..006; API-REV and DR IDs: N/A (evidence decision, no validation verdict). DI-001 and DI-002 closed by SR-005. Reviewed L-006 wording aligned by Solution Designer.

Source on `codex/phone-dictation-848`: server `261f365aeb`, web checkpoint `98662474cf`, native implementations, web changes, tests and remote-access documentation `ab5a2774f4`. Review fixes `e4c05cb9b7`: strict B-1 failure/end parsing and the shared voice button exactly as on desktop. Since CRR-002: native input ownership and loss handling `f8c43aa716`, iOS converter drain, exact-length assertion and remote-access documentation `5f48dfda01`. No web or server runtime changes in that delta. Compare with `fffc6a9fa7` (merge base of origin/personal). No base merge. No release.

## Routing Classification

**Confirmed: task_size Large, architectural_risk High** (design-spec.md, Task Size And Architectural Risk). Four subsystems, an authorization boundary, a web↔native recording contract and two native permission/audio lifetimes. Independent Code Review next, not direct validation. Lightweight direct-route review: N/A. No new design impact. Implementation checks below are not an acceptance decision.

## Reviewed Behavior Implementation Trace / Key Files

| UC / requirement | Production path and outcome | Evidence, limits |
| --- | --- | --- |
| UC-001/002/003 · REQ-001 | In `AgentUserInputTextArea.vue`, the shared voice button uses the composer's live draft target. The target's context and binding revision—not a freshly rendered Team wrapper—identify the destination. The phone shell sets 44 px; one computed padding feeds text and mention mirror. Stop or the native ten-minute limit goes through `voiceInputStore.finishDictation`, N-2, and the still-current target's append. No send action. | IMP-01, 06, 07, 09, 12–15; not yet a real native speech-to-draft journey. |
| UC-004 · REQ-002 | `22.voiceInputAvailability.client.ts`, voice surface mount and `subscribePageResume` refresh N-1; latest read wins. `phoneDictationHome` requires the paired transport's active authorization, a same-origin binding and a recording-capable hello. A browser, the iOS demo and an unpaired page cannot start. `isVoiceButtonShownFor` rejects missing keys; a running target retains its control. | IMP-02, 06, 09. Native resume still to exercise. |
| UC-005 · REQ-003 | Android `RECORD_AUDIO` and the coordinator's permission request; iOS usage description and `ShellVoiceRecorder` requesting permission. Both start only after grant, one active attempt, refusal mapped to phone Settings guidance. | IMP-06, 09; real permission UI outstanding. |
| UC-006 · REQ-004 | Target/source departure and pagehide invalidate the attempt. After Stop check both generation and target before upload and before insertion. No separate cancel press (DEC-010). Native page teardown/navigation invalidates the attempt; background, focus/interruption, loss of the active input (DEC-013) or playback discards and notifies a live page. No recording bytes in links, logs, storage or intents. | IMP-06 includes late starts, late replies, late transcription after departure, interruption, silence and wrong ID. Native lifecycle journeys outstanding. IMP-18 covers an Android read error; IMP-21 covers iOS route notifications and input-loss callback. |
| UC-007 · REQ-005 | Capture codes and N-2 failures are mapped in the store (en/zh-CN). Off/removed disables the button and refreshes N-1. No speech or failure does not alter the draft. | IMP-06, 09. Network and native cases still to run. |
| UC-004/007 · REQ-006 | `api/rest/extensions.ts`: GET /rest/voice-input returns just the availability bit; POST /rest/voice-input/transcribe calls the fixed Voice Input/transcribe action. The existing permission table admits owners and phones, not peers. General extension APIs stay owner-only. See node_access_model.md NA-7, NAS-79..82; modules/extensions.md and web docs/remote_access.md. | IMP-01..03. No phone extension administration. |
| UC-008 · REQ-007 | Desktop keeps its embedded node, microphone preference, settings Test, Web Audio/AudioWorklet, startup watchdog, meter, diagnostics and draft behavior. Same N-1/N-2 client; no fallback. | IMP-01/06. Updated fixtures for transport and state ownership, not the user outcome. Independent desktop probe remains. |

Scope Guardrail: **Yes**. No phone settings, alternate node, speech model, background recording, new editor, or release.

## Important Assumptions / Known Risks

- B-1 is available only in the open origin's main frame. `shellVoiceCapture` accepts only parsed messages (unknown failure/end values are ignored, never rewritten), matches the page's unique ID, unsubscribes at termination and decodes the single result. `extensionActionClient` uses authorized transport without redirects. A missing credential is not an invitation to send unauthenticated audio.
- Android `MainActivity → VoiceRecordingCoordinator → VoiceRecorder`: worker holds the bounded PCM, releases AudioRecord and builds WAV, base64 and JSON off main. Main checks the current attempt and live page and uses the reply proxy captured at Start (no second retained proxy on Stop). Focus loss cancels. DI-001 honored.
- iOS `ShellBridgeHandler → ShellVoiceRecorder`: weak proxy and event captures; the main actor rechecks identity and the weak web view before posting via `callAsyncJavaScript(arguments:)`. AudioEngine tap converts to mono PCM16. Encoding is off main. `MediaAudioSession` sets/restores category for playback and recording. Native tests exercise maximum message size, not ten elapsed minutes of live audio. Long-lived host memory and device-specific interruption, route and permission behavior still matter.

### IR-004: native input boundary and loss

- DEC-012 keeps one capture flow per platform. The apps always construct the device input; neither a test switch nor a synthetic implementation is in the application. Synthetic audio exists only in test targets. Permission, session/focus, WAVE conversion and delivery are not switched. Dependency inversion is limited to the input that cannot safely be used here (design-spec.md, Input seam). Only synthetic input should be used for testing.
- iOS: `WebShellViewController` assembles an origin-bound `ShellBridgeHandler`, assigns the weak delegate and passes the handler to the existing WebView controller. The app supplies a factory over `ShellVoiceRecorder(input: DeviceMicrophoneInput())`; the demo has no factory. Only http(s) can offer recording. The input reads its format and opens a tap after the permission and session checks. The recorder observes `oldDeviceUnavailable` during active capture; the input observes its own engine's configuration changes and reports loss only when the engine is no longer running. Callbacks return to main, recheck active ownership and remove observers on stop. All loss uses the existing interrupted path; a new device or category notification alone does not interrupt.
- Android: SDK 36.4.9 emulator injection failed even during live AudioRecord (API/E2E reported EXC_BAD_ACCESS in audio_forwarder_enable). `MainActivity` passes the coordinator a factory for `VoiceRecorder(DeviceMicrophoneInput())`. The real worker consumes 20 ms mono PCM16 blocks and releases input in finally. Read errors after start yield INTERRUPTED without sending the partial take; failure to acquire the mic is still MICROPHONE_UNAVAILABLE. A concurrent cancel suppresses the reply.
- The first iOS input test exposed a short WAV at Stop. With 100 ms of 44.1 kHz input, AVAudioConverter returned 3,004 bytes including header instead of 3,244 before end of stream. After disconnecting the tap, the encoding worker drains remaining samples under the converter lock, still bounded by the ten-minute cap. Discard paths never encode a partial take. See IMP-21/22.
- No new bridge messages, persistence or UI state. The earlier conditional microphone glyph is not present (DEC-011). FU-002 leaves physical capture and physical route changes unproven.

## Task Design Health Assessment Implementation Check

Feature with narrow **Refactor Needed Now**, **Boundary Or Ownership Issue**, matched. The store owns the flow; the runtime-specific homes supply microphone/node and capture; availability moved to the node. DI-001/002 routed, then implemented after ARCH-REV-006. No store import by its voice modules. No bridge or Web Audio in the flow.

## Legacy / Compatibility Removal Check

No fallback or compatibility machinery. Removed `localVoiceInput.ts`, `voiceRecording.ts`, old capture error helper and store internals, test-only device selection alias and storage-key re-export. No new overlapping shapes: two homes and two captures at real boundaries. Shared design checks reapplied, no principle exceptions or other dead-code follow-ups found. CR-848-01 removes the old mappings and all coercion of failure/end values. The shared Stop ambiguity is FU-001 (DEC-011), outside this ticket.

Size checked vs `fffc6a9fa7` (nonblank, comments included). No production source >500 or oversized growth. Largest 450 (locale). `voiceInputStore.ts` +250/−79 → 290 nonblank is the >220 signal: the reviewed split removes the old 354-line recording module, keeping the sequencing and message owner together and four separate capture/home files rather than reintroducing a pair. Android activity 420, agent input 413; IR-004 iOS handler 220 and recorder 145, Android coordinator 101 and recorder 73. Device input ownership stays separate.

## Persisted Data Transition Check

**Not Affected** per design. No persisted model or migration, the existing desktop preference key is unchanged, and no new persistent clip or transcript store. Direct-use/rebuild and migration checks N/A.

## Environment Or Dependency Notes

macOS arm64, Node 22/pnpm, test-only data and allowlisted child environments; no live provider keys or founder screenshot/devices/nodes. Test-only Android 15 AVD and iOS 26.1 simulator. No build input, new cross-workspace package import, contract package, generated GraphQL or linked schema change requiring a fresh-start build. Generated SDK dist output and the reviewer's own two report edits are not staged with implementation.

## Test Impact Plan

Written from `TEST-CATALOG.md` at `429029f090`, before any code change. `pnpm -s test-catalog:files composer extensions node-access remote-access phone android-app ios-app others` lists 403 lines.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `extensions` | N-1/N-2 live in `api/rest/extensions.ts`; `isVoiceInputAvailable` in the extensions domain; the web action client gains the dictation calls; the voice store's specs sit here (`stores/__tests__/extensions/`); the real-release Voice Input test carries Step 1's gate | — |
| `node-access` | two new routes, `/rest/voice-input*`, classified OWNER_AND_PHONE by the default; the Node Access Model gains NAS rows | rule 3 (a route added; refusals asserted) |
| `composer` | the voice button, the composer's action layout (DEC-008, DEC-009), `isVoiceButtonShownFor`, the voice store's flow | — |
| `remote-access` | `shellBridge.ts` gains B-1 and `hello.recording` (`utils/remoteAccess/__tests__/remote-access/shellBridge.spec.ts`) | — |
| `phone` | the phone's dictation home, the `/mobile` root's `--composer-action-size`, the phone composer | — |
| `android-app` | `RECORD_AUDIO`, the recorder and its coordinator, `ShellBridge` actions (`ShellBridgeMessagesTest`) | — |
| `ios-app` | `Info.plist`, `ShellVoiceRecorder`, `ShellBridgeHandler`, `MediaAudioSession.beginRecording` (`MediaAudioSessionTests`) | — |
| `web-shell` | localization keys in en and zh-CN; `plugins/22.voiceInputAvailability.client.ts`; `layouts/__tests__/default.spec.ts` mounts the mobile shell | — |
| `projects` | `ProjectEditor`, `TaskDescriptionComposer`, `ProjectTaskDraftEditor`, `useProjectTaskDraft` and `projects-voice-cases.mjs` read the voice store or the old transcribe path | rule 3 (the desktop transcribe route replaced) |
| `memory` | `MemorySearchPanel.spec.ts` mounts the voice button | rule 3 |
| `orgs`, `teams` | `agentOrgComposerSubmission.spec`, `agentOrgContextFiles.spec`, `TeamFocusSendWorkflow.spec` mount `AgentUserInputTextArea` (its layout changes) | rule 3 |
| `build-release` | `localizationLiteralAudit.spec.ts` names the voice store | — |
| `streaming` | background-agent-renderer-contention fixture/probe stubs old GetExtensions and store state; update the stub only, no stream change | rule 3 |
| `others` | always run | — |

Unaffected areas:

- No runtime, run, stream, tool, memory-store, persistence or startup change (Persisted data: Not Affected; no server owner's input changes): every `*-runtime`, `runtime-management`, `runtime-switch`, `agent-runs`, `conversation-view`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `agent-tools`, `mcp-and-tool-lists`, `skills`, `memory-sync`, `work-journal`, `agent-definitions`, `agent-packages`, `collaboration`, `run-history`, `restart-resume`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `terminal`, `migrations`, `server-lifecycle`.
- No application, computer, provider, gateway, update or desktop-shell code: `app-catalog`, `app-runtime`, `app-config`, `app-pages`, `app-sdks`, `computers`, `remote-collaboration`, `llm-providers`, `settings` (the microphone panel reads the same getters; its tests are in `extensions`), `updates`, `desktop-shell`, `message-gateway`, `stream-contracts`, every `ts-*`.

Search (`git grep -l <name> -- ':!tickets'`, at `429029f090`):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `localVoiceInput`, `voiceRecording` (removed modules) | `git grep -l localVoiceInput`, `git grep -l voiceRecording` | none (only `voiceInputStore.ts`) |
| `VOICE_INPUT_MICROPHONE_STORAGE_KEY` (moves to `computerDictationHome`) | `git grep -l VOICE_INPUT_MICROPHONE_STORAGE_KEY` | `stores/__tests__/extensions/voiceInputStore.spec.ts` |
| `buildMicrophoneAccessError` (becomes a code mapping) | `git grep -l buildMicrophoneAccessError` | none (`utils/voiceInputCapture.ts`, `voiceRecording.ts`) |
| `disposeCapture`, `queryMicrophonePermission`, `registerMediaDeviceListener`, `armCaptureWatchdog`, `handleCaptureStartupTimeout` (store actions removed) | `git grep -l <name>` | none outside the store and its modules |
| `refreshAvailability` (kept; now N-1) | `git grep -l refreshAvailability` | `extensionsStore.spec.ts`, `voiceInputStore.spec.ts`, `voice-input-extension.integration.test.ts`, `composer-voice-lifetime.page.vue`, `background-agent-renderer-contention.page.vue`, `projects-voice-cases.mjs` |
| the desktop transcribe path `actions/transcribe` (replaced by N-2) | `git grep -l actions/transcribe` | `extensionActionClient.spec.ts`, `composer-voice-lifetime.page.vue`, `projects-voice-cases.mjs`, `voice-input-extension.real-release.test.ts` |
| the store state `voiceInput` and the availability rule (replaced by `available`) | `git grep -l useVoiceInputStore` and `voiceInputStore` | the store readers listed under coverage |
| `VoiceInputButton` visibility (moves to `isVoiceButtonShownFor`) | `git grep -l VoiceInputButton` | `AgentUserInputForm.skillTagging.spec`, `ChatComposer.spec`, `ProjectEditor.spec`, `ProjectTaskDraftEditor.spec`, `TaskDescriptionComposer.spec`, `composer-voice-lifetime.integration.test.ts` |
| `AgentUserInputTextArea` (layout owner) | `git grep -l AgentUserInputTextArea` | the four `AgentUserInputTextArea.*` specs, `composerFontSize.spec`, `TeamFocusSendWorkflow.spec`, `agentOrgComposerSubmission.spec`, `agentOrgContextFiles.spec`, fixtures `background-agent-renderer-contention`, `composer-mention-discoverability`, `composer-voice-lifetime`, `interrupt-result-presentation`; `app-font-size-fixed-px-audit.integration.test.ts` |
| `MessagePrimaryActionButton` (size from the composer) | `git grep -l MessagePrimaryActionButton` | `MessagePrimaryActionButton.spec`, `AgentUserInputForm.skillTagging.spec` |
| `MobileRemoteAccessShell` (sets `--composer-action-size`) | `git grep -l MobileRemoteAccessShell` | `MobileRemoteAccessShell.spec`, `composerFontSize.spec`, `layouts/__tests__/default.spec`, `pages/__tests__/phone/mobile-root.spec`, `workspace-responsive-probe.mjs` |
| `ShellHello`, `getShellBridge` | `git grep -l ShellHello`, `git grep -l getShellBridge` | `shellBridge.spec.ts`, `MediaViewers.native.spec.ts`, `useNativeMediaPlayback.spec.ts` |
| `subscribePageResume` (new reader) | `git grep -l subscribePageResume` | `liveStreamReconnectScheduler.spec.ts` (unchanged owner) |
| Android `ShellBridge`, `MainActivity`; iOS `ShellBridgeHandler`, `MediaAudioSession` | file listing of `app/src/test/` and `AutoByteusMobileCoreTests/` | `ShellBridgeMessagesTest.kt`, `MediaAudioSessionTests.swift` |
| `/rest/extensions*` owner-only classification | `git grep -l "rest/extensions" -- '*test*'` | `extensions-routes.test.ts`, `node-route-permissions.test.ts` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/api/rest/extensions/extensions-routes.test.ts` | extensions | Still Valid | AC-007 | the generic action stays owner only; a phone still gets 403 there |
| `autobyteus-server-ts/tests/unit/api/rest/extensions/voice-input-routes.test.ts` | extensions | Add | REQ-002, REQ-003, AC-002, AC-007 | N-1/N-2 for owner and phone; peer 403; a node without Voice Input answers false; off/not installed/busy/too long/failed codes; a phone on another extension action, the list and `setLanguage` still 403 |
| `autobyteus-server-ts/tests/unit/extensions/voice-input-availability.test.ts` | extensions | Add | REQ-002 | installed && on && ready, each false case |
| `autobyteus-server-ts/tests/unit/node-access/node-route-permissions.test.ts` | node-access | Needs Update | AC-007 | adds `/rest/voice-input` and `/rest/voice-input/transcribe` as OWNER_AND_PHONE |
| `autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts` | extensions | Needs Update | Step 1 gate, UC-001 | a 16 kHz `say` WAV through N-2 with a phone credential, plus N-1 true; the desktop clips move to N-2 with the owner credential |
| `autobyteus-web/services/extensions/__tests__/extensionActionClient.spec.ts` | extensions | Needs Update | UC-008, UC-007 | `transcribeWithVoiceInput` and `readVoiceInputAvailable` through `authorizedFetch`; the generic action unchanged |
| `autobyteus-web/stores/__tests__/extensions/voiceInputStore.spec.ts` | extensions | Replace | UC-001..UC-008 | the flow now drives a `VoiceCapture` from a `DictationHome`; desktop outcomes kept, phone home added |
| `autobyteus-web/stores/__tests__/extensions/extensionsStore.spec.ts` | extensions | Still Valid (rerun) | UC-008 | it calls `refreshAvailability`, kept |
| `autobyteus-web/stores/__tests__/extensions/` new specs for `webAudioCapture`, `computerDictationHome`, `phoneDictationHome`, `shellVoiceCapture` | extensions | Add | UC-001..UC-007, B-1 | each new module's contract |
| `autobyteus-web/tests/integration/extensions/voice-input-extension.integration.test.ts`, `composer-voice-lifetime.integration.test.ts` | extensions | Needs Update (if they read the item or the old route) | UC-008 | desktop behavior must hold unchanged |
| `autobyteus-web/tests/e2e/fixtures/composer-voice-lifetime.page.vue`, `background-agent-renderer-contention.page.vue`, `tests/e2e/projects/projects-voice-cases.mjs` | extensions, projects | Needs Update | UC-008 | they stub the old availability read and transcribe path |
| `autobyteus-web/utils/remoteAccess/__tests__/remote-access/shellBridge.spec.ts` | remote-access | Needs Update | B-1 | `hello.recording`, the recording messages |
| `autobyteus-web/components/voiceInput/__tests__/VoiceTargetStatus.spec.ts`, `composables/voiceInput/__tests__/useComposerVoiceTarget.spec.ts` | composer | Still Valid (rerun) | UC-008 | read the store's target |
| `autobyteus-web/components/agentInput/__tests__/AgentUserInputTextArea.spec.ts` (+ `runMentions`, `focusedInterrupt.e2e`, `stopping.e2e`, `AgentUserInputForm.skillTagging`) | composer | Needs Update / Still Valid | REQ-001, DEC-008, DEC-009 | layout and padding from the visible actions; mic visibility via `isVoiceButtonShownFor` |
| `autobyteus-web/components/agentInput/__tests__/MessagePrimaryActionButton.spec.ts`, `composerFontSize.spec.ts` | composer | Needs Update | DEC-008 | Send's size from the composer's variable |
| `autobyteus-web/components/chat/__tests__/composer/ChatComposer.spec.ts` | composer | Still Valid (rerun) | UC-008 | mounts the voice button |
| `autobyteus-web/components/mobile/__tests__/MobileRemoteAccessShell.spec.ts`, `pages/__tests__/phone/mobile-root.spec.ts` | phone | Needs Update | DEC-008 | the root sets `--composer-action-size: 44px` |
| phone composer 44 px case (`MSP-848-1`) | phone | Add | REQ-001, DEC-008, DEC-009 | rendered sizes and padding on the phone bundle |
| `autobyteus-web/components/projects/__tests__/{ProjectEditor,ProjectTaskDraftEditor,TaskDescriptionComposer}.spec.ts`, `composables/projects/__tests__/useProjectTaskDraft.spec.ts` | projects | Still Valid (rerun) | UC-008 | they read the store's target and visibility |
| `autobyteus-web/components/memory/__tests__/MemorySearchPanel.spec.ts` | memory | Still Valid (rerun) | UC-008 | mounts the voice button |
| `agentOrgComposerSubmission.spec`, `agentOrgContextFiles.spec`, `TeamFocusSendWorkflow.spec` | orgs, teams | Still Valid (rerun) | UC-008 | mount the composer |
| `layouts/__tests__/default.spec.ts`, `scripts/__tests__/build-release/localizationLiteralAudit.spec.ts`, `tests/integration/others/app-font-size-fixed-px-audit.integration.test.ts` | web-shell, build-release, others | Still Valid (rerun) | — | name the shell, the store or the composer |
| `autobyteus-android/app/src/test/java/org/autobyteus/mobile/web/ShellBridgeMessagesTest.kt` | android-app | Needs Update | B-1 | the recording messages and `hello.recording` |
| `autobyteus-android/app/src/test/java/org/autobyteus/mobile/voice/` (WAV writer, recording session rules) | android-app | Add | B-1, DEC-007, UC-005, UC-006 | WAV layout, one recording at a time, limit, ends |
| `autobyteus-ios/AutoByteusMobileCoreTests/Media/MediaAudioSessionTests.swift` | ios-app | Needs Update | UC-006 | `beginRecording` sets `.record`; one restore in `end()` |
| iOS recorder WAV/limit tests (`AutoByteusMobileCoreTests/`) | ios-app | Add | B-1, DEC-007 | WAV layout and limit, from pure helpers |

IR-002 reconciled decisions (the table above retains the original pick):

- Add `phoneDictation.spec.ts` (21 cases) and use the desktop store and integration suites for both homes and captures through their real caller. This exercises the real dictation client and B-1. The existing generic action client test remains valid for the separate owner-only contract. `git grep selectedAudioInputDeviceId` found only the store test; it now reads `microphoneDeviceId`. Only the home and its test need the storage key.
- Update stale voice store doubles in the agent, org, project and memory tests, the N-1/N-2 route fixtures in extension and project probes, and the availability stub in the streaming renderer-contention probe. Preserve lifetime and no-send assertions. Existing primary action, mobile root, layouts, shared media, app font, reconnect and responsive tests remain valid; no change to the player greeting fields, resume signal implementation or interrupt action. Use rendered checks for sizes rather than hardcoding shell internals into unit tests.
- Add native WAV unit tests and isolated maximum-size bridge tests (`VoiceReplySizeTest.kt`, `VoiceReplySizeTests.swift`), update message and audio-session tests. App lifecycle, genuine concurrent/permission behavior and elapsed-time mic checks need native executable coverage rather than duplicate state-machine implementations in pure tests. MSP-848-1 is a downstream case suggestion; implementation preview below is not that API/E2E check.
- Selected and run: IMP-01..12 for IR-001/002. Additional evidence and limitations below.

IR-003 targeted rerun plan (before edits): CRR-001 CR-848-01, CR-848-02 and DEC-011, no merge. `rg "onRecordingMessage|recordingEnded|recordingFailed|microphone-solid|mobile-remote-access-shell_&"` over web test files finds the phone store tests for known replies, no glyph-specific assertion. Remote-access: **Needs Update** shellBridge.spec.ts (ignore unknown, missing and wrong-shape failure/end while still forwarding all five B-1 values). Extensions: **Still Valid** phoneDictation.spec.ts and composer-voice-lifetime integration. Composer/phone: **Still Valid** AgentUserInputTextArea.spec.ts and recording-state preview against DEC-011. iOS: **Still Valid** corrected hosted size test, rerun on a new simulator. Web typecheck against final source, guards/catalog and ticket cycle check. Other IMP checks unchanged.

IR-004 targeted plan (before edits; Solution Designer DEC-012/013 after CRR-002, no merge):

- `ios-app`: `git grep` for `ShellBridgeHandler(`, `AutoByteusWebViewController(`, `ShellVoiceRecorder(`, `AVAudioSession.routeChange` and `VoiceAudioInput` identified node and demo construction and the hosted size test. **Needs Update** hosted `VoiceReplySizeTests` (new factory parameter; same maximum-payload assertion). **Add** hosted input tests for old-device loss vs new-device presence, stopped engine input callback and the conversion path, using only synthetic buffers and preauthorized isolated simulator. **Still Valid** existing media session and WAV tests. No new launch flags, build configuration or app test branch.
- `android-app`: `git grep` for `VoiceRecorder(` and `VoiceRecordingCoordinator` identified the single app construction path. **Add** read error test through recorder's read disposition, preserving device input unless API/E2E confirms injector unavailable. **Still Valid** WAV, bridge messages, size receipt. No new B-1 codes: `extensions` phoneDictation.spec.ts and `remote-access` shellBridge.spec.ts interruption handling stand from IMP-14. `others`: catalog, hygiene/licensing and ticket module checks. No change to desktop, web, node or persisted data.

Android condition confirmed before Android edits by API/E2E (API-07-grpc.log, emulator 36.4.9 / API 35: `audio_forwarder_enable` crash and stream reset even with recording=3). DEC-012 Android branch now applies. Add real worker tests with a synthetic PCM input in the test source set for stop, input loss and cancellation; recompile MainActivity, coordinator, device input and instrumentation.

## Checks Run

| Check | Commit / reach | Result and evidence (under evidence/) |
| --- | --- | --- |
| IMP-01 signed catalog, real runtime, test gate and Fastify injection | 261f365aeb, N-1/N-2 | Pass: 16 kHz phone clip (85084 bytes), recognized English; desktop English, Chinese, silence. IMP-01-step1-gate-16khz-phone.log and -full.log. Synthesized input and test credential; not a native device test. |
| IMP-02 server route, extension and permissions units | 261f365aeb | 8 files, 93 passed, IMP-02-server-unit-step1.log |
| IMP-03 server typecheck | 261f365aeb | PASS, production 0, tests at baseline 848, IMP-03-server-types.log |
| IMP-04 web typecheck | production changes in 98662474cf before test migration | FAIL: production 0; tests 127 vs 85. IMP-04-web-types-interim.log. Resolved by IMP-06. |
| IMP-05 Android AAR inspection and composer path trace | 98662474cf | Design Impact: class-level androidx.annotation.UiThread; no Cancel on this path. IMP-05-design-recovery.log |
| IMP-06 pnpm web typecheck and selected test:nuxt (commands in log) | ab5a2774f4 working versions; see breakdown | IMP-06-web.log: IMP-04 recovered, production 0 and 85 tests at baseline, 31 files / 294 passed before the last cleanup. 48 in two stores after alias removal and late replies. Final 5 files / 84 passed (including 21 phone, 28 desktop, mounted composer and both integrations); overlapping selections, not additive. Final changes after full typecheck: removing unused getters/exports and their test reads, unpaired and pagehide guards, cancellation ordering, icon and extra phone tests. |
| IMP-07 Gradle build, tests and isolated instrumentation | ab5a2774f4 Android code | IMP-07-android.log: both debug APKs, 19 message tests + 2 WAV tests. API 35 emulator-5794: OK (1 test), WebView received 19,200,044 bytes on the real reply proxy for 600 seconds of synthetic silence. One renderer termination log after test completion/teardown; this did not measure reuse. |
| IMP-08 server build, iOS demo and XcodeGen | 261f365aeb server; ab5a2774f4 web before final touch-ups | IMP-08-builds.log: sanitized bootstrap smoke passed, demo coverage 277 compiled operations, project generated. |
| IMP-09 isolated browser preview and final component check | ab5a2774f4 (stages below) | IMP-09-render.log and IMP-09-*.png. Single headless Chromium page, 390×844 and 320×680; IR-002 glyph fixture 2× scale. 44×44, gap 12, right padding 120/64, draft retained, see below. |
| IMP-10 pnpm check:module-cycles --ticket | fffc6a9fa7 → ab5a2774f4 | IMP-10-cycles.log: no new reciprocal folder pair (exit 0). Ticket evidence only, not the strict integration check. Both dispositions below (reconfirmed in IMP-16). |
| IMP-11 repository and web gates | ab5a2774f4 | IMP-11-gates.log: licensing and artifact hygiene, test catalog (3630 files / 65 groups), web and localization boundaries, zero unresolved literals, 14 iOS icon slots. Seven exit 0. |
| IMP-12 simulator, targeted Swift and WebKit checks | ab5a2774f4 iOS (first run before test correction and input guard) | IMP-12-ios.log: four core tests and command parsing passed. Initial hosted receipt assertion **failed**: Swift chose the void overload and the test tried to cast () to String. Corrected the test to use the result callback. Both changed files then passed targeted iOS simulator Swift typechecks. The same script, send function, HTML, payload and receiver returned d-test:true:RIFF:19200044 in a nonpersistent macOS WKWebView. This was not a simulator pass; see IMP-13 for the corrected target run. |
| IMP-13 corrected iOS hosted ten-minute receipt | 49677d2906; same iOS code as e4c05cb9b7 | **Pass**, IMP-13-ios-receipt.log. Fresh iPhone 17 / iOS 26.1 simulator, one build job, one test. `testTenMinutesReachThePageIntact` passed (1.289 s), 1 test / 0 failures. The WKWebView listener parsed and decoded the synthetic maximum-length message; its returned ID, flag, RIFF prefix and size matched. The disposable device was deleted. Supersedes IMP-12's failed test; no live capture claim. |
| IMP-14 targeted Nuxt, one worker | e4c05cb9b7 | **Pass**, IMP-14-web-specs.log: 66 tests / 4 files. 12 shell bridge tests (including unknown, missing and array-wrapped values dropped and all five valid values preserved), 21 phone dictation, 20 agent composer, 13 composer lifetime. |
| IMP-15 DEC-011 rendered interaction | e4c05cb9b7 | **Pass**, IMP-15-control.log, IMP-15-recording.png and IMP-15-idle.png. Exactly one icon, same on both sizes; interacted with phone Stop and verified the idle control. |
| IMP-16 gates and cycles | fffc6a9fa7 → e4c05cb9b7 | **Pass**, IMP-16-gates.log: licensing, repository hygiene, catalog (3630 files, 65 groups), web and localization boundaries, zero unresolved literals and ticket module cycles. No new reciprocal folder pair; same two findings; dispositions below still apply. |
| IMP-17 final web typecheck | e4c05cb9b7 | **Pass**, IMP-17-types.log. Full pnpm web typecheck including shared-types preparation, Nuxt, Electron, build scripts and cross-package projects. 0 production errors; 85 test-file errors in 35 files, at the existing baseline. No baseline edit. Supersedes the interim IMP-04 failure and the earlier IMP-06 typecheck for the final delta. |
| IMP-18 Android voice input and read-loss tests + debug and instrumentation builds | f8c43aa716 | IMP-18-android-input.log: BUILD SUCCESSFUL, 3 recorder + 2 WAV + 19 bridge tests, 0 failures. Synthetic read error after one block reports INTERRUPTED with no audio. Includes Stop last-block and cancel/cleanup tests. |
| IMP-19 iOS project regeneration and focused Swift checks | f8c43aa716 | IMP-19-ios-types.log: XcodeGen, app typecheck, testable Swift module and both hosted test files typechecked for iOS Simulator. No input activation. |
| IMP-20 gates and ticket cycles | fffc6a9fa7 → 5f48dfda01 | IMP-20-gates.log: licensing and artifact hygiene, test catalog 3632 files / 65 groups, no new reciprocal pairs, same two web findings and dispositions. |
| IMP-21 iOS hosted input and maximum WebKit reply | 5f48dfda01 | IMP-21-ios-input.log: build and 5/5 passed on a new iPhone 17 / iOS 26.1 simulator with microphone permission pregranted. Posted oldDeviceUnavailable interrupts; posted newDeviceAvailable allows Stop with exactly 1,600 mono 16 kHz samples for 100 ms of 44.1 kHz input. Stopped-engine callback discards. Command and 19,200,044-byte WKWebView receipt pass. No physical device or engine failure simulated at OS level. |
| IMP-22 iOS converter tail diagnostic | f8c43aa716 → 5f48dfda01 | IMP-22-converter.log: reproduced the short WAV using the production VoiceSamples and VoiceWav on macOS with synthetic float mono. After end-of-stream drain, exact bytes for 0, 1, 8 and 40 × 100 ms at both 44.1 and 48 kHz. Simulator regression covered by IMP-21. |

Evidence under `evidence/`; commands, environments and raw locations in the files. No base merged. IMP-01 full log trailing blank line trimmed only. The web catalog selection covers affected features only. A preliminary deprioritized no-build typecheck was stopped before results when load permitted the official full package check; only the full run counts (IMP-17).

**Cycle dispositions:** keep both findings, at web depths 2 (95 existing members) and 3 (109 existing members). The same three new internal directions occur at both depths, no group membership change. Extension client → types is a type-only transcription shape; → remoteAccess reuses the authorized transport, not another credential writer. Voice home → liveStreamLifecycle subscribes to the existing page-resume signal, not another listener policy. No reverse reference to the voice store in a home, capture or type. Files within these pre-existing groups are not a reason to duplicate the transport or resume mechanism.

## Frontend Rendered-Result Check

REQ-001, UC-001..003, DEC-008..011. Reviewed the shared agent/Team composer, Send/interrupt action, voice status and mobile shell. Used the generated mobile demo bundle as a **local rendering fixture** with its sample content, not a new demo feature: first opened without a recording endpoint, then supplied a test bridge and synthetic N-1/N-2 on the fixture origin. No app data or real network. Opened, typed, pressed record and Stop, held then returned a response, edited the draft and triggered denial. IMP-09-no-mic/ready/recording/transcribing/edit/denied.png show that first pass. The 16 px text wraps clear of the 44 px controls, spacing tracks visibility, pending button is disabled, progress and recovery copy visible; “Draft” became “Draft Spoken words” without Send. At 320 px the context-files label wraps above the composer, without covering the text.

**IR-002 intermediate finding (superseded by DEC-011):** while generation was active the recording and generation stops both showed identical red squares (IMP-09-recording.png is **before** correction). IR-002 temporarily kept the mic beside the square on the phone only. Recompiled and interacted with that intermediate Vue button using real Heroicons and Tailwind in isolation; IMP-09-glyph.png shows phone above desktop, IMP-09-glyph-idle.png the focused result after Stop. Action labels remain distinct. The sample preview preceded the final authorization guard, pagehide and glyph revisions; it is not an integrated paired production build or native keyboard/permission proof.

**Current result (DEC-011, CR-848-02):** Removed the phone-only mic alongside Stop, including its extra CSS. The shared recording button matches the desktop again, with one square and no additional glyph. Re-rendered the final Vue component, clicked Stop and examined the focused idle state. IMP-15-recording.png and IMP-15-idle.png replace the **glyph** images in IMP-09 for current appearance. The phone control is 44×44 and desktop 36×36; the two adjacent squares in a generating conversation are intentional for this ticket. The cross-platform design question stays in FU-001. No other layout or interaction change.

## Review recovery and reuse

IR-003 addresses CRR-001. CR-848-01: known strings are narrowed directly, with no cast, coercion or fallback in `parseRecordingMessage`; malformed events never reach the consumer (IMP-14). CR-848-02: the approved solution is DEC-011, not the temporary glyph. `VoiceInputButton.vue` now matches the earlier shared implementation at `98662474cf` byte for byte (IMP-15). The two-square issue belongs to the existing shared design, recorded in FU-001, not a local UI exception. Only the button, bridge parser and bridge spec changed in production/test code since CRR-001. Reuse untouched server, Android, iOS core, unrelated desktop and layout results. No merge or release in IR-003.

## IR-004 Reuse and remaining risks

Re-review `e4c05cb9b7..5f48dfda01` against DEC-012/013. Retain the IR-003 review history; there was no base merge. Keep server, web (including the interruption/no-send tests and final typecheck), app message parsers, unchanged core audio-session/WAV results and maximum Android WebView delivery. The iOS handler constructor changed; IMP-21 reran the hosted size test and built the final iOS source after IMP-19. No rendered frontend change: IR-004 reuses IMP-09/15. Simulator permission was pregranted, not a prompt test. Synthetic input tests do not establish physical capture or actual headset removal (FU-002).

## Downstream Coverage Hints / Executable Coverage Still Required

- API/E2E independently select and run AC-001..008 per DEC-006 as refined by DEC-012, using isolated emulators, simulator and synthesized speech through the input parameters, not real user microphones/data. Verify tap → permission → app capture → node transcription → editable unsent draft, including Android standalone and Team, iOS Team, and shared Org input. Verify the app's own demo and browser remain without this capability. Check native prompt dismissal, denial, interruption, background, media playback, page reload, switch node/member, late Stop, off/not ready/removed, no speech and unreachable. Keep owner-only refusals. Check input loss vs other route notifications (DEC-013) and check for disclosure in logs. No native speech journey, packaging, release or delivery claim here.
- Use the rebuilt production /mobile bundle for the permanent rendered case (suggested MSP-848-1), including active generation, long text and the two Stop actions with distinct accessible names but the same square icon (DEC-011). Run the existing desktop composer lifetime probe, projects and affected renderer-contention cases. Broader probes and native system journeys remain with API/E2E. No temporary probe registration is committed.
