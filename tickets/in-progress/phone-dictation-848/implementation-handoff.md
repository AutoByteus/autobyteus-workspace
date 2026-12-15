# Implementation Handoff — autobyteus-848 (phone dictation)

Status: **Design Impact (IR-001).** Return to Solution Designer. Not ready for source review or validation. Large, High, unchanged.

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

| Check | Commit / reach | Result and evidence (under evidence/) |
| --- | --- | --- |
| IMP-01 signed catalog, real runtime, test gate and Fastify injection | 261f365aeb, N-1/N-2 | Pass: 16 kHz phone clip (85084 bytes), recognized English; desktop English, Chinese, silence. IMP-01-step1-gate-16khz-phone.log and -full.log. Synthesized input and test credential; not a native device test. |
| IMP-02 server route, extension and permissions units | 261f365aeb | 8 files, 93 passed, IMP-02-server-unit-step1.log |
| IMP-03 server typecheck | 261f365aeb | PASS, production 0, tests at baseline 848, IMP-03-server-types.log |
| IMP-04 web typecheck | production changes in 98662474cf before test migration | FAIL: production 0; tests 127 vs 85. IMP-04-web-types-interim.log. Four affected test/fixture files subsequently edited, not rechecked. |
| IMP-05 Android AAR inspection and composer path trace | 98662474cf | Design Impact: class-level androidx.annotation.UiThread; no Cancel on this path. IMP-05-design-recovery.log |

## Design Impact — recovery needed before continuing

- **DI-001 (B-1; UC-001/002/006):** design-spec.md:274 and Risks prescribe posting the large reply from a background thread. The actual dependency (app/build.gradle.kts:93, androidx.webkit 1.12.1) marks JavaScriptReplyProxy itself @UiThread. Today's worker handles incoming file data, not replies. Do not call postMessage from a worker. Recommend encoding the WAV and forming the message off main, then validating the live recording and page on main before the single UI-thread proxy call. Retain the 10-minute bridge measurement. No request to change B-1 or the duration.
- **DI-002 (UC-006, REQ-004, AC-005):** design-spec.md:218 says a cancel press drives capture.cancel, but the reviewed map never supplies the control. MobileRunTargetView → AgentEventMonitor → AgentUserInputForm → AgentUserInputTextArea mounts VoiceInputButton (Stop transcribes) and VoiceInputStatusRow (text and timer only). VoiceTargetStatus has Cancel only on unrelated surfaces. Losing the target already cancels but does not implement a separate press while staying in the conversation. Please specify phone-only Cancel placement, visibility phases and owner; suggest a 44 px action in the recording status row scoped to the current target, using voiceInput.status.cancel and cancelOperationForTarget. Clarify what cancellation means once Stop has already sent audio. Preserve UC-008.

## Implementation and remaining work

- **UC-001–003:** server ready. 98662474cf checkpoints the web flow, runtime homes, captures, B-1 page contract, localization, shared visibility and action layout. Neither app implemented. No frontend validation claim.
- **UC-004/007:** N-1/N-2 implemented with fixed action/id and existing permission gate; generic extension routes stay owner-only. NA-7 and NAS-79..82 documented. Web availability and transcription wiring not yet validated. Finish localized per-cause messages (especially unreachable) and check same-origin/no redirects.
- **UC-005/006:** web capture port, recording IDs, stale target and cleanup flow in checkpoint. Resolve DI-001/002 before finishing. Native permission, audio sessions, interruptions, lifecycle, demo exclusion and large bridge checks outstanding.
- **UC-008:** removed localVoiceInput and voiceRecording; desktop now uses computerDictationHome, webAudioCapture and the same N-1/N-2. Storage key unchanged. Restore localized suspended-engine wording, verify microphone Test and guard missing target even when available.
- **Next round:** finish web test migration including store mocks, background-agent-renderer-contention fixture/probe (streaming group: its GetExtensions stub is affected), phone bridge/store/transport tests, desktop regression, both native steps, remote_access.md. No web spec result (last attempted invocation was rejected), no render/interaction, emulator/simulator, catalog, guards or cycle sign-off. Run pending checks per plan after recovery; API/E2E owns full journeys. No persistence change. Review files modified independently and generated SDK dist directories were excluded from implementation commits.
- **Classification/routing:** Large/High remains appropriate: credentialed routes, bridge contract and two native recording lifetimes. No waiver. Return to Solution Designer on Design Impact, not a pass. No merge or release.
