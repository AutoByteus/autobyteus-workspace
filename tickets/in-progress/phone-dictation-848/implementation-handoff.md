# Implementation Handoff — autobyteus-848 (phone dictation)

Status: **in progress.** The Test Impact Plan is written before any code change. The other sections are filled as the steps land.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (Large/High). ARCH-REV-005 **Pass** (10/10) at `429029f090`.
- Requirements doc: `tickets/in-progress/phone-dictation-848/requirements-doc.md`
- Investigation notes: `tickets/in-progress/phone-dictation-848/investigation-notes.md`
- Solution revision record: `tickets/in-progress/phone-dictation-848/solution-revision-record.md` (SR-001 to SR-004)
- Design spec: `tickets/in-progress/phone-dictation-848/design-spec.md`
- Supplemental task artifacts: `tickets/in-progress/phone-dictation-848/handoff.md` (working rules)
- Design review report: `tickets/in-progress/phone-dictation-848/design-review-report.md`
- Architecture review revision record: `tickets/in-progress/phone-dictation-848/architecture-review-revision-record.md` (ARCH-REV-001 to ARCH-REV-005)
- Triggering rework report: N/A (initial)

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
| `others` | always run | — |

Unaffected areas:

- No runtime, run, stream, tool, memory-store, persistence or startup change (Persisted data: Not Affected; no server owner's input changes): every `*-runtime`, `runtime-management`, `runtime-switch`, `agent-runs`, `streaming`, `conversation-view`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `agent-tools`, `mcp-and-tool-lists`, `skills`, `memory-sync`, `work-journal`, `agent-definitions`, `agent-packages`, `collaboration`, `run-history`, `restart-resume`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `terminal`, `migrations`, `server-lifecycle`.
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

- Selected to run: filled in Checks Run as each step lands.

## Checks Run

(Filled as the steps land.)
