# Code Review Report — autobyteus-848 (phone dictation)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (Approved, SR-001; DEC-001…DEC-010)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md) (SR-001…SR-005)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) (N-1, N-2, B-1, web interfaces, recording lifetimes, ownership map, overlap check, dependency rules, file mapping)
- Supplemental Task Artifacts Reviewed As Context: [handoff.md](handoff.md) (working rules); `evidence/IMP-01…IMP-12`
- Relevant Solution Revision IDs: SR-001…SR-005
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md) (ARCH-REV-006 Pass)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-001…ARCH-REV-006
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md) (IR-002)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3 (round 1: CRR-001, `Full Review`; round 2: CRR-002, `Targeted Delta Review`)
- Review Scope: `Full Re-Audit` (round 3) of the native recorders and their wiring; web and server carried, since the delta changes only `remote_access.md` there
- Review Scope Evidence (round >1): the fix `e4c05cb9b7` changes only the files of the two findings: `shellBridge.ts`, its spec, and `VoiceInputButton.vue` (identical to `98662474cf`). No data-flow spine, shared interface or other file changed
- Trigger: `/implementation_engineer`, Implementation Ready IR-002, Large / High
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 3
- Failure-origin fields: N/A

**Reviewed:** `fffc6a9fa7..ab5a2774f4` (source; handoff and evidence `7dc50668fc`). 63 files, +2,379/−1,365, of which 35 are source across the server, web, Android and iOS. The architecture reviewer's two uncommitted report edits and the generated SDK `dist/` folders are not part of the review.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Four subsystems, a phone permission boundary (NA-7), a new bridge contract, and native audio and permission lifetimes; the classification holds.

## Review Scope

- Changed implementation and behavior reviewed:
  - server N-1/N-2 and `isVoiceInputAvailable`;
  - the web dictation flow (`voiceInputStore`), both homes, both captures, the dictation client, the B-1 page bridge, the composer layout and voice button;
  - Android `VoiceRecordingCoordinator`, `VoiceRecorder`, `ShellBridge` and `MainActivity`;
  - iOS `ShellBridgeHandler`, `ShellVoiceRecorder`, `VoiceWav`, `MediaAudioSession` and the controllers;
  - docs (`node_access_model.md` NAS-79…82, `extensions.md`, `remote_access.md`);
  - tests.
- Files / areas reviewed: every changed source file listed under Source File Size And Structure Audit, plus the call paths into them (`node-route-permissions.ts`, `api/rest/index.ts`, the composer target and `VoiceTargetStatus`, `OpenPageState.kt`, `WeakScriptMessageHandler`).
- Explicit exclusions: none.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. REQ-001…REQ-007, AC-001…AC-008, DEC-001…DEC-010.
- Design spec's use cases and production paths verified against the implementation: yes, for each UC (below).
- Design review report and round confirmed: ARCH-REV-006 Pass.
- Behavior-basis status: `Confirmed` for UC-001…UC-008, with one unapproved visible behavior (CR-848-02).
- Changed or newly discovered behavior: the phone-only microphone glyph beside the recording Stop (CR-848-02).
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001, UC-002, UC-003 | Confirmed | `VoiceInputButton.handleVoiceAction` → `voiceInputStore.toggleRecording` → `startRecording`: `home.createCapture().start` (`voiceInputStore.ts:176-217`) → `shellVoiceCapture` B-1 `startRecording(id)` → the app records (Android `VoiceRecordingCoordinator.start/begin`, iOS `ShellBridgeHandler.startRecording` → `ShellVoiceRecorder`) → stop → `finishDictation`: `capture.finish()` → `transcribeWithVoiceInput(home.nodeBaseUrl())` (N-2) → `target.appendTranscript` only while `isCurrent()` (`:225-268`); no send | — |
| UC-004 | Confirmed | `refreshAvailability`: `home.nodeBaseUrl()` (the phone needs the paired credential and a same-origin binding, `phoneDictationHome.ts:16-21`) and `canRecord()` (`hello.recording`) → `readVoiceInputAvailable` (false on any failure, `extensionActionClient.ts:52-61`) → `available`; latest answer wins (`:159-164`). Rechecked at window start (plugin), when a voice surface mounts (`VoiceInputButton.vue:81-85`; the component mounts even while its root `v-if` hides the button), and on page resume (`subscribePageResume`) | — |
| UC-005 | Confirmed | Android: `checkSelfPermission` → `requestPermissions`; `permissionResult` → `recordingFailed{PERMISSION_DENIED}` (`VoiceRecordingCoordinator.kt:25-46`). iOS: `AVAudioApplication.requestRecordPermission` → `.failed("PERMISSION_DENIED")`. The store's phone message (`PHONE_CODE_MESSAGES`) | — |
| UC-006 | Confirmed | Conversation or member switch: `VoiceInputButton` watch/unmount → `cancelOperationForTarget` → `cleanup` → `capture.cancel()` → B-1 `cancelRecording` (`VoiceInputButton.vue:87-93`, `voiceInputStore.ts:285-291`). `pagehide` → `cleanup` (plugin). Android: `onStop`, `showScreen` (any other screen or the overlay) → `cancel(BACKGROUND)`; `destroyWebHost`, `onPageStarted` → `cancel()` with no reply; focus loss and `playMedia` → `INTERRUPTED`. iOS: `didEnterBackground` → BACKGROUND; interruption and `playMedia` → INTERRUPTED; `didStartProvisionalNavigation` → cancel; a replaced page frees its handler (`WeakScriptMessageHandler`), whose recorder's `deinit` cancels. A late transcript is dropped by `isCurrent()` before upload and before insertion | — |
| UC-007 | Confirmed | N-2 codes and `NODE_UNREACHABLE` (`requestOutput`) → `phoneTranscriptionMessage`; `EXTENSION_OFF`/`NOT_INSTALLED` set `available = false` and refresh; `noSpeech` and empty results inform without changing the draft | — |
| UC-008 | Confirmed | `computerDictationHome` (the embedded node, this computer's microphone) with `webAudioCapture` (`getUserMedia`, worklet, watchdog, `ENGINE_NOT_RUNNING` keeping the earlier `audioEngineStayedState` message); the desktop's transcription failure still shows the node's own message, as before (`voiceRecording.ts:315` at the base) | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-001…003, REQ-001 | User | The owner on his phone | Dictate a message | The composer's microphone in the app | Normal | UC table above | Words in the draft, unsent | The Task, the founder's screenshot (requirements) | Supported Normal Scenario | Use |
| SC-2 | UC-001…003, REQ-001 | User | The owner, while the agent is generating | Dictate the next message while the agent works | The composer, which shows the generation Stop as its primary action | Normal | The voice button records beside the primary action's Stop | Two Stop actions side by side | The composer's primary action (`MessagePrimaryActionButton`) and the voice button share the box (REQ-001) | Supported Normal Scenario | Use (CR-848-02) |
| SC-3 | B-1, DESIGN.md rule 9 | Contract | The phone app | Answer a recording | The bridge | Normal | Android and iOS send only `PERMISSION_DENIED`, `MICROPHONE_UNAVAILABLE`, `BUSY`; `BACKGROUND`, `INTERRUPTED` | The page's message per code | `VoiceRecordingCoordinator.kt`, `ShellBridgeHandler.swift` | Supported Normal Scenario | Use (CR-848-01) |
| SC-4 | B-1 | Contract | An app of another version sending a code this page does not know | — | — | — | — | — | DESIGN.md rule 9: running versions are expected to match; no fallback for a client that does not know a field | Technically Possible but Unsupported/Contrived | Reject as a premise for machinery (CR-848-01) |
| SC-5 | UC-006 | System | The OS | An audio route change (headphones unplugged) during an iOS recording | AVAudioEngine configuration change | Explicit Edge | The engine stops delivering buffers; stop transcribes what was recorded | — | Device behavior; the handoff names it for device checks | Unclear | Investigate (API/E2E, native) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CF-1 | The page's B-1 parser maps an unknown `recordingFailed.code` to `MICROPHONE_UNAVAILABLE` and an unknown `recordingEnded.reason` to `INTERRUPTED` | SC-3, SC-4, DESIGN.md rule 9 | none from the current apps | Only an app of another version or a producer bug reaches it; it then shows a wrong cause | `shellBridge.ts` `parseRecordingMessage` | Promote | This ticket | A fallback for a field another version might send is what rule 9 forbids. Treat an unknown value as a malformed message (`null`), as an unknown `type` already is |
| CF-2 | On the phone, the recording voice button shows a microphone beside the Stop square (`[.mobile-remote-access-shell_&]:block`) | SC-2, REQ-001 ("the desktop's own voice button") | Recording while the agent generates | The phone's button differs from the desktop's while recording | `VoiceInputButton.vue:13-19`; handoff "Corrected" | Promote | Requirement Gap | A visible behavior the requirements do not approve. The reason is real (two identical red squares, no hover title on a phone), so the decision is the Solution Designer's: approve it (a DEC, and whether the desktop gets it too), or remove it |
| CF-3 | `phoneDictationHome → utils/remoteAccess/authorizedTransport` is not in the design's planned graph | Principle 11; REQ-004 | Unpair, or a page before pairing | Without a credential the home names no node, so no audio leaves without the page's own credential | `phoneDictationHome.ts:4,17`; handoff UC-004 row and "A missing credential is not an invitation to send unauthenticated audio" | Reject as a finding | — | Deviation recorded, reason holds: REQ-004 requires the page's own credential, and the transport is already the voice area's allowed credential owner (`dictation client → authorizedTransport`). No cycle (`authorizedTransport` imports only `axios` and `mobileNodeSessionStore`) |
| CF-4 | The flow chooses message words by runtime through `this.computer === null` (capture codes; the phone's per-code transcription messages vs the desktop's node message) | Principle 8, 10; REQ-005, REQ-007 | — | Desktop and phone show different words for the same N-2 code | `voiceInputStore.ts:49-62, 211, 259` | Reject | — | The difference has a requirement reason: REQ-005 asks for per-cause messages on the phone, REQ-007 keeps the desktop unchanged, and the phone's permission advice differs from a computer's. One owner (the store) holds both maps |
| CF-5 | Android allocates the full 10-minute buffer (19.2 MB) at every start | DEC-007 | Every recording | Memory per attempt, released after | `VoiceRecorder.kt:12` | Reject | — | Bounded and released; measured at the maximum (IMP-07). No supported scenario fails |
| CF-6 | iOS: an audio route change stops `AVAudioEngine` without an event | SC-5 | Headphones unplugged | The recording stalls until stop | — | Hold for Evidence | — | The native device checks named in the handoff |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness: each confirmed use case's changed path produces the approved outcome, its errors and refusals included | 1 | Pass | The UC table. In particular, every end of an app recording reaches the store once. In `shellVoiceCapture`, `onEnded` runs synchronously before the rejected `start`/`finish` promise settles, and `endDictation` → `cleanup` bumps the generation, so the late rejection is ignored (`voiceInputStore.ts:194, 210, 239, 258`). Android never drops a reply the page waits for: every state in which `pageVisible()` is false is entered through a `cancel` that replies or a page teardown (`MainActivity.kt:153, 244, 439, 445`) | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Fail | REQ-001 "the desktop's own voice button": the phone-only glyph while recording | CR-848-02 |
| Data contract followed (N-1, N-2, B-1) | 2 | Pass | N-1 `{available}`; N-2 the fixed `voice-input`/`transcribe` with the generic action's codes; B-1 types and the id pattern `[a-zA-Z0-9_-]{1,128}` on both apps; `hello.recording` (Android always; iOS for http/https origins); the 10-minute limit with `limitReached` on both | — |
| Approved persisted-data transition decision followed | 2 | Pass | `Not Affected`; the desktop microphone key is unchanged; no audio or transcript is stored | — |
| Reusable owned structures check | 2 | Pass | `VoiceWav` once per platform (Kotlin, Swift core); the WAV layout matches the desktop worklet's | — |
| Shared-structure/data-model tightness check | 2 | Pass | `VoiceCaptureResult` carries `diagnostics` (web) and `limitReached` (phone), both read (design field review). `ENGINE_NOT_RUNNING` keeps an earlier desktop message | — |
| Data-flow spine preserved (S-1…S-5) | 3 | Pass | S-1 as the design's primary chain; S-3/S-4 attached at the apps' owners (Android coordinator, iOS handler); S-5 the dictation routes | — |
| Off-spine concern clarity | 3 | Pass | The availability plugin (window start, `pagehide`) and the page-resume subscription are off the main line | — |
| Task design health assessment present and preserved | 4 | Pass | The split happened: no store/module pair, the flow in the store, runtime-specific homes and captures, the availability rule on the node | — |
| Ownership boundary preservation (Principle 10) | 4 | Pass | One owner each for availability (`isVoiceInputAvailable`), recording identity (`shellVoiceCapture`), the limit (the apps), the phone permission (the apps), the audio session category (`MediaAudioSession`), a recording's ends (Android coordinator, iOS handler), and messages (the store) | — |
| Existing capability/subsystem reuse | 4 | Pass | `pageResumeSignal`, `authorizedFetch`, the existing bridge and `MediaAudioSession` are reused | — |
| Repeated coordination ownership | 4 | Pass | — | — |
| No unjustified duplication | 4 | Pass | The generic action and N-2 share `answerAction` on the server | — |
| Empty indirection check | 4 | Pass | `VoiceCapture` (two implementations at an I/O boundary) and `DictationHome` (combines node, capability, capture and recheck per runtime) are not empty | — |
| Authoritative Boundary Rule | 4 | Pass | Callers reach the store only; the settings panel uses store getters, not `computerDictationHome` | — |
| Dependency graph check (Principle 11) | 5 | Pass — deviation recorded, reason holds | `pnpm check:module-cycles --ticket` (IMP-10): no new reciprocal folder pair; three new edges inside the existing 95-member web group, all planned (`extensionActionClient → types`, `→ authorizedTransport`; `phoneDictationHome → pageResumeSignal`). Import parse of the changed voice files: no `stores/voiceInput/* → voiceInputStore`, `types/voiceInput.ts` imports nothing, `pageResumeSignal` imports nothing. One unplanned edge, `phoneDictationHome → authorizedTransport`: CF-3 | — |
| Visible dependencies check (Principle 13) | 5 | Pass | The homes are created once in the store's state; the Android coordinator is created by `MainActivity`; the iOS recorder by its handler; `getShellBridge()` is the existing module lookup, answering `null` (no bridge, no recording, which is the approved outcome, not a silent fallback) | — |
| Interface/API/query/command clarity | 6 | Pass | N-1 and N-2 are one subject each; B-1 messages carry the recording identity | — |
| Separation of concerns and file responsibility | 7 | Pass | One owner per file (table below) | — |
| File placement | 7 | Pass | `stores/voiceInput/`, `voice/`, `Shell/`, `Media/` per the design's mapping; `VoiceWav.swift` in the core module so it is unit-testable | — |
| Flat-vs-over-split layout | 7 | Pass | — | — |
| Naming quality (Principle 9) | 8 | Pass | "dictation", "dictation home", "Voice Input" used as the design's terminology | — |
| Patch-on-patch complexity control | 9 | Pass | — | — |
| Relevant test scenarios and assertions requirement-aligned | 11 | Pass | `phoneDictation.spec.ts` (21: late starts and replies, late transcription after departure, interruption, silence, wrong id); `voice-input-routes.test.ts` (owner, phone, peer, codes); `node-route-permissions` rows; native WAV and message tests | — |
| Test fixtures/helpers reusable, structure coherent | 11 | Pass | — | — |
| No stale, duplicated, or compatibility-only tests | 11 | Pass | Stale voice store doubles updated; the removed modules have no tests left | — |
| Test Plan And Placement: tests changed outside the picked groups | 11 | Pass | None. Every changed test is in a picked group (extensions, node-access, composer, remote-access, phone, android-app, ios-app, projects, memory, orgs, streaming) | — |
| Test Plan And Placement: added tests in their group's folder with a telling name | 11 | Pass | `stores/__tests__/extensions/phoneDictation.spec.ts`, `tests/unit/api/rest/extensions/voice-input-routes.test.ts`, `tests/unit/extensions/voice-input-availability.test.ts`, `voice/VoiceWavTest.kt`, `Media/VoiceWavTests.swift`, `VoiceReplySizeTest(s)` | — |
| Test Plan And Placement: catalog entries and check result | 11 | Pass | `check:test-catalog` passed (IMP-11: 3,630 files, 65 groups) | — |
| API/E2E readiness for the next workflow stage | 11 | Pass, with required evidence before the next stage (below) | The web typecheck predates the final web delta; the corrected iOS hosted size test has not run on its simulator | Run both in the fix round |

## Source File Size And Structure Audit (If Applicable)

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `web/localization/messages/{en,zh-CN}/settings.ts` | 439 | 450 | Pass | Pass | locale | Pass | — | — |
| `android/MainActivity.kt` | 395 | 418 | Pass | Pass | wiring of the coordinator only | Pass | — | — |
| `web/components/agentInput/AgentUserInputTextArea.vue` | 393 | 413 | Pass | Pass | the composer's action layout (DEC-008, DEC-009) | Pass | — | — |
| `web/stores/voiceInputStore.ts` | 130 | 290 | Pass | Pass (+160; the flow from the removed `voiceRecording.ts`, planned at about 270) | the flow's one owner | Pass | — | — |
| `ios/Shell/ShellBridgeHandler.swift` | 141 | 219 | Pass | Pass | B-1 and its recorder's ends | Pass | — | — |
| `android/web/ShellBridge.kt` | 188 | 211 | Pass | Pass | B-1 parsing | Pass | — | — |
| `web/utils/remoteAccess/shellBridge.ts` | 132 | 196 | Pass | Pass | B-1 on the page | Pass | — | — |
| `web/stores/voiceInput/webAudioCapture.ts` | — | 146 | Pass | Pass | web capture | Pass | — | — |
| `ios/Shell/ShellVoiceRecorder.swift` | — | 110 | Pass | Pass | iOS capture | Pass | — | — |
| `android/voice/VoiceRecordingCoordinator.kt`, `VoiceRecorder.kt` | — | 106, 94 (lines) | Pass | Pass | lifetime; capture | Pass | — | — |
| `web/stores/voiceInput/{computer,phone}DictationHome.ts`, `shellVoiceCapture.ts` | — | 99, 33, 98 (lines) | Pass | Pass | homes; B-1 capture | Pass | — | — |
| `server/src/api/rest/extensions.ts`, `extensions/domain/voice-input-availability.ts` | — | small | Pass | Pass | routes; rule | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Fail | CR-848-01: the page maps unknown bridge values to known ones |
| No legacy old-behavior retention in changed scope | Pass | The desktop moved to N-1/N-2 as a clean cut |
| Dead code removed in the touched files and modules (Principle 17) | Pass | `localVoiceInput.ts`, `voiceRecording.ts`, the old capture error helper, store internals and aliases removed; `git grep` finds no remaining reference |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done. `node_access_model.md` (NA-7 text, NAS-79…82), `extensions.md` (Voice Input), `remote_access.md` (dictation on the phone).
- Why: a phone permission boundary and the dictation contract.
- Files or areas likely affected: covered. CR-848-02's decision may add a sentence to `remote_access.md`.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| ARCH-REV-006 premises | Confirmed | — |

None new beyond the candidate gate above.

## Review Scorecard (Mandatory)

- Overall: 9.5 / 10 (the average; not the decision rule).

| # | Category | From | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | UC basis, scenario gate | 7 | CR-848-02 (High: an open Requirement Gap) |
| 2 | `Data Contract And Data-Model Tightness` | 3, 4, 14 | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 5, 7 | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 6–8, 10 | 10 | — |
| 5 | `Dependency Graph And Direction` | 11, 13 (IMP-10 output; import parse) | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 12 | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 15 | 10 | — |
| 8 | `Naming Quality And Local Readability` | 9 | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 16 | 8 | CR-848-01 (Medium) |
| 10 | `Cleanup Completeness` | 17 | 10 | — |
| 11 | `Tests And API/E2E Readiness` | checks marked 11 | 10 | — |

- Pass bar: `9.2` in every category. Categories 1 and 9 are below it.

## Findings

### CR-848-01 — The page maps unknown bridge values to known ones (Medium, category 9)

- **Protects:** B-1 (design), DESIGN.md rule 9; candidate CF-1.
- **Problem:** `parseRecordingMessage` (`autobyteus-web/utils/remoteAccess/shellBridge.ts`) turns a `recordingFailed.code` it does not know into `MICROPHONE_UNAVAILABLE`, and a `recordingEnded.reason` it does not know into `INTERRUPTED`.
  - Both apps send only the five known values (`VoiceRecordingCoordinator.kt`, `ShellBridgeHandler.swift`), so the branches serve only an app of another version, or a producer bug.
  - Rule 9: "no fallback for a client or server that does not know a new route or field". Behavior is decided by a value counting as another (Principle 8), and a producer bug would show the owner a wrong cause.
- **Required action:** treat an unknown code or reason as a malformed message (`null`), as the parser already does for an unknown `type`. Update the `shellBridge` spec.
- **Classification and owner:** `Local Fix`, implementation.

### CR-848-02 — A phone-only microphone glyph on the recording button is not approved (High, category 1: an open Requirement Gap)

- **Protects:** REQ-001 ("The button is the desktop's own voice button, in the same place"); candidates CF-2 and SC-2.
- **Problem:** while recording on the phone, the voice button shows a microphone beside its Stop square, through an ancestor-class variant (`[.mobile-remote-access-shell_&]:block`, `autobyteus-web/components/voiceInput/VoiceInputButton.vue:13-19`).
  - The implementation added it from its rendered check: with the agent generating, the recording Stop and the generation Stop are two identical red squares, and a phone has no hover title.
  - The reason is real, but the phone's button now differs from the desktop's, which REQ-001 and DEC-010's reasoning ("the founder asked for the same button as on the desktop") fix. The desktop keeps the two identical squares.
- **Required action (Solution Designer):** decide:
  - approve it as a DEC, deciding whether the desktop gets it too (REQ-007 keeps the desktop unchanged now); or
  - have it removed.
  Implementation then applies the decision.
- **Classification and owner:** `Requirement Gap`, Solution Designer.

## Follow-ups

- Follow-ups this review added: None.

## Classification

- `Local Fix` (CR-848-01), implementation.
- `Requirement Gap` (CR-848-02), Solution Designer.

## Recommended Recipient

- `/solution_designer` for CR-848-02 (Requirement Gap).
- `/implementation_engineer` for CR-848-01 (Local Fix), together with the required evidence below and the Solution Designer's decision on CR-848-02.

**Required evidence in the fix round (not findings; checks nobody has run on the final code):**
- the web typecheck on the final web source (IMP-06's typecheck predates the final changes: unused getters and exports removed, the unpaired and `pagehide` guards, cancellation order, the icon);
- `VoiceReplySizeTests/testTenMinutesReachThePageIntact` on a fresh isolated iOS simulator. The corrected test has not run on its target; the macOS WKWebView check is not the simulator. This is design Step 4's measurement.

Run both when the load allows (TESTING.md: the load was 38-43 throughout this review, so I did not start them).

## Residual Risks

- Native device behavior is for API/E2E (DEC-006): permission prompts and their dismissal, background, interruption, route changes (CF-6), media playback, node switch, and a real 10-minute recording's memory on a device.
- The iOS demo and a plain browser must stay without the button (API/E2E).

## Round 2 — Recheck of CRR-001 (IR-003, `e4c05cb9b7`)

- Trigger: `/implementation_engineer`, IR-003 Local Fix (fix `e4c05cb9b7`; handoff and evidence `b498e92093`). The Solution Designer decided CR-848-02 as DEC-011 (`49677d2906`): no phone-only glyph, and the two-Stop ambiguity is FU-001, for desktop and phone together.

| Finding | Status | Verification |
| --- | --- | --- |
| CR-848-01 | Resolved | `parseRecordingMessage` returns `null` for a `recordingFailed.code` other than `PERMISSION_DENIED`, `MICROPHONE_UNAVAILABLE` or `BUSY`, and for a `recordingEnded.reason` other than `BACKGROUND` or `INTERRUPTED`. Missing and non-string values are included, with no coercion or cast. The spec checks the five valid values and the rejected ones |
| CR-848-02 | Resolved | `VoiceInputButton.vue` is identical to `98662474cf` (`git diff --quiet`): no phone-only glyph, the desktop's own button (DEC-011) |

**Required evidence from round 1, now present:**
- **IMP-13:** `VoiceReplySizeTests/testTenMinutesReachThePageIntact` passed on a fresh isolated iPhone 17 / iOS 26.1 simulator (1.289 s, a 19,200,044-byte WKWebView receipt). The simulator was deleted afterwards. The iOS sources are unchanged since `ab5a2774f4`.
- **IMP-17:** `pnpm -C autobyteus-web typecheck` on the final `e4c05cb9b7`: production 0, tests 85 in 35 files at the baseline, PASS.

**Reviewer's run** (load 16-18, `--maxWorkers=2`, `env -i`): `shellBridge.spec.ts` and `phoneDictation.spec.ts`, 33 tests pass.

**Scorecard after round 2:**
- Category 1: 7 → 10 (CR-848-02 resolved).
- Category 9: 8 → 10 (CR-848-01 resolved).
- The other categories are carried from CRR-001 at 10. Overall 10.

## Round 3 — The audio-input seam and input loss (IR-004, `e4c05cb9b7..5f48dfda01`)

- Trigger: `/implementation_engineer`, IR-004 (handoff and evidence `94c8b5a6b5`).
- Design delta: DEC-012 (the evidence decision: a synthetic PCM source at the recorder's input seam; Android's seam only if emulator injection fails, which IMP-18 records), DEC-013 (input loss ends a recording as INTERRUPTED), and the design spec's seam rows. ARCH-REV-006 stands.
- Scope: `Full Re-Audit` of the native side, because the delta reaches files beyond CRR-001's findings. That is 14 files: Android `VoiceAudioInput.kt` (new), `VoiceRecorder.kt`, `VoiceRecordingCoordinator.kt`, `MainActivity.kt`; iOS `VoiceAudioInput.swift` (new), `ShellVoiceRecorder.swift`, `ShellBridgeHandler.swift`, the three view controllers; plus tests and `remote_access.md`. The web and server source is unchanged since CRR-002 (`git diff --stat`: `remote_access.md` only), so their checks carry.

| Area | Check | Result |
| --- | --- | --- |
| DEC-012 seam, rule 11 | Production passes the device microphone in every run | Pass. Android: `MainActivity` builds `VoiceRecordingCoordinator(makeRecorder = { VoiceRecorder(DeviceMicrophoneInput()) })`. iOS: `WebShellViewController` builds `ShellBridgeHandler(origin, makeRecorder: { ShellVoiceRecorder(input: DeviceMicrophoneInput()) })`; the demo passes `nil`, so it has no recording. No launch argument or test-only branch; the synthetic inputs live only in the test targets |
| Principle 8 (empty indirection) | `VoiceAudioInput` | Pass, deviation recorded (design spec, the seam row): one app implementation, plus a test fake the real microphone cannot replace safely here (DEC-012) |
| Principle 13 | Collaborators passed in by the composition | Pass: the recorder factory comes from each app's composition root (`MainActivity`, `WebShellViewController`); `AutoByteusWebViewController` now receives its bridge instead of making it |
| DEC-013 Android | A read error after start ends as INTERRUPTED, no partial WAV | Pass. `VoiceRecorder`: `failure = INTERRUPTED` once started; `check(count > 0)` throws; `onFinished` is not reached; the coordinator replies `recordingEnded{INTERRUPTED}` (the same as before the seam) |
| DEC-013 iOS | `oldDeviceUnavailable`, or a configuration change that stopped the engine → INTERRUPTED; other route changes observed only | Pass. The recorder's own route observer and `DeviceMicrophoneInput`'s configuration observer (main thread, `!engine.isRunning`) call `interrupted`, which releases the input and notifies, guarded by `samples != nil`, so a late notice cannot end a new take. The observers are removed in `releaseInput` |
| iOS Stop tail (`5f48dfda01`) | The converter is drained to end of stream before the WAV is built | Pass. `VoiceSamples.recording()` feeds `.endOfStream` under the same lock as `consume`, so a tap buffer still in flight after `input.stop()` cannot interleave; a later `consume` fails into `interrupted`, which `samples == nil` ignores. A conversion failure at Stop reports INTERRUPTED and never delivers a partial take. IMP-22: before the fix, 2,960 of 3,200 bytes per block reached the WAV; after it, the exact count (`44 + 3,200·n`) |
| Runtime correctness of the other ends | Background, interruption, playback, navigation, page teardown | Unchanged from CRR-001; the handler still owns them |
| Dependency graph (Principle 11) | New edges | Pass: `MainActivity → voice/VoiceRecorder, voice/VoiceAudioInput` and `WebShellViewController → Shell/VoiceAudioInput` are the composition root's construction (Principle 13). IMP-20: no new reciprocal folder pair |
| Size | Changed native files | Pass: `MainActivity.kt` 420, `ShellBridgeHandler.swift` 220, `ShellVoiceRecorder.swift` 145, `VoiceRecorder.kt` 73 (non-empty lines) |
| Tests and placement | New tests in their groups | Pass: `voice/VoiceRecorderTest.kt` (android-app); `AutoByteusMobileAppHostedTests/VoiceAudioInputTests.swift` (ios-app). These are synthetic inputs through the real recorder |

**Note (not a finding):** `ShellBridgeHandler.init` still sets `makeRecorder` to `nil` for a non-http(s) origin, beside the demo's explicit `nil`. Both say "no recording" for the demo. The scheme rule is the earlier `supportsRecording`, kept, so this is no new owner.

**Results reused:**
- IMP-18: Android, 24 tests (VoiceRecorderTest 3, VoiceWavTest 2, ShellBridgeMessagesTest 19), the debug and instrumentation builds.
- IMP-19 and IMP-21: iOS typechecks, the final build, and 5/5 hosted tests on an isolated iOS 26.1 simulator, including `oldDeviceUnavailable` and a stopped engine interrupting without partial audio, a new device not interrupting, and the maximum WKWebView receipt.
- IMP-22: the converter before and after the fix.
- IMP-20: the gates and cycles.

**Untested and accepted (DEC-012):** a physical microphone and physical route changes (FU-002). The route change I held in CF-6 is now decided by DEC-013 and proven through synthetic notifications (IMP-21).

**Scorecard after round 3:** every category at 10 (the native re-audit found nothing; the others carried from CRR-002). Overall 10.

## Latest Authoritative Result

- Review Decision: `Pass` (round 3)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass` (CF-6 is decided by DEC-013)
- Score: overall 10 / 10. No category below 10, and no `Low` finding is passed with.
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`, then the informational notice to `/implementation_engineer`
- Notes:
  - API/E2E validates `5f48dfda01` (with its iOS converter tail fix), not the preliminary `f8c43aa716` interface shared for test preparation.
  - DEC-012's evidence plan applies: synthetic PCM at the seam on iOS, and the Android seam in instrumented tests.
  - Run for real: the button's presence (AC-003), a permission denial (AC-004), real transcription (IMP-01), and the largest WAV through the web view (IMP-13).
  - FU-001 and FU-002 are outside the ticket.
