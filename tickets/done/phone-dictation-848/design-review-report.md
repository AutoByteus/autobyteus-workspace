# Design Review Report — autobyteus-848 (phone dictation)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/phone-dictation-848/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/phone-dictation-848/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/phone-dictation-848/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/phone-dictation-848/design-spec.md`
  - SR-003, commits `68e2c73fa0` and `51bad7fa2b`.
- Supplemental Task Artifacts Reviewed: `handoff.md` (unchanged).
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003.
- Architecture Review Revision Record: `tickets/in-progress/phone-dictation-848/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-006`
- Round 6 (narrow): SR-005, commit `6737da9748`, from implementation's IR-001 (`implementation-handoff.md:109-110`).
  - DI-001: Android's reply is posted on the UI thread.
  - DI-002: DEC-010, no separate Cancel button in the message box; UC-006, REQ-004 and AC-005 are narrowed.
  - Step 1's gate passed in implementation (`261f365aeb`).
- Earlier rounds:
- Current Review Round: 5, narrow. Commit `429029f090` fixes AR-008.
- Round 4 (ARCH-REV-004) was narrow too: SR-004, commit `dd98844cf9`: AR-007's fix, DEC-008 and DEC-009. Commit `5e722a3da9` fixes L-002 to L-005.
- Round 3 (ARCH-REV-003) was also a narrow amendment.
- Trigger: commit `1a583a0d99`, after the founder's question.
  - REQ-001 now says the phone's microphone is the desktop's own `VoiceInputButton`, in the same place left of Send, at least 44×44 CSS px on the phone.
  - The file mapping gains one row: "`VoiceInputButton.vue` (or the composer's phone styles)".
- Prior Review Round Reviewed: ARCH-REV-002 (Pass, 9.8). Round 1: ARCH-REV-001 (Fail, 8.9).
- Latest Authoritative Round: 3. Only the amendment was reviewed; everything else is carried from ARCH-REV-002.
- Amendment evidence:
  - `VoiceInputButton.vue:11,31`: an existing `large` size, `h-11 w-11` (44 px).
  - `AgentUserInputTextArea.vue:12,40,409`: the mic is at `right-14`, and the text's right padding is 56 px, which only clears Send.
  - `MessagePrimaryActionButton.vue:14,45`: Send is `p-2` plus a 20 px icon, which is 36 px.
  - `MobileRemoteAccessShell.vue:86-91`: the `/mobile` root sets `--composer-font-size`, and the shared composer reads it.
  - `ContextFilePathInputArea.vue:239`: a runtime check inside a shared composer component.
  - `remote_access.md:64-66`: the Mobile UX Contract says a shared change must be mobile opt-in or neutral for the desktop.
- Current-State Evidence Basis:
  - Branch `codex/phone-dictation-848` at `51bad7fa2b`, read-only. The base `fffc6a9fa7` is unchanged, so round 1's module graph is reused.
  - Rechecked this round:
    - `MainActivity.kt:151-154, 209-231, 420`
    - `AutoByteusWebView.kt:126-127`
    - `AutoByteusWebViewController.swift:15-47, 81-83`
    - `AppShellCoordinator.swift:224-249`
    - `MediaAudioSession.swift:8-51`
    - `NativeMediaPlayer.swift:34`
    - `pageResumeSignal.ts` (it has no imports, so it cannot close a cycle)

## Routing Classification Review

- Task size `Large`, architectural risk `High`. Independent review is required: `Yes`. No correction is needed.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. Unchanged from round 1. The revision changes no behavior; SR-003 is design-only.
- Every blocking finding of round 1 traced to an approved UC/REQ/AC: `Yes`.
- Use cases missing from the design: none.
- Statements about existing code: the new citations hold.
  - `MainActivity.kt:420` is `destroyWebHost`.
  - `:151-154` is `onRequestPermissionsResult`.
  - `onPageStarted` is wired in `AutoByteusWebView.kt:126`.
  - iOS `didStartProvisionalNavigation` is at `AutoByteusWebViewController.swift:81`.
  - `setRoot` replaces the shell at `AppShellCoordinator.swift:245-248`.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass (S-1 with `createCapture().start(events)`) | Confirmed | — |
| UC-002 | New | Pass | Pass | Pass | Confirmed | — |
| UC-003 | New | Pass | Pass | Pass (iOS recorder owned by `ShellBridgeHandler`; session by `MediaAudioSession`) | Confirmed | — |
| UC-004 | New | Pass | Pass | Pass (`subscribeRecheck`, `subscribePageResume` on the phone) | Confirmed | — |
| UC-005 | New | Pass | Pass | Pass (the permission prompt fires no end; Android coordinator, iOS recorder) | Confirmed | — |
| UC-006 | New | Pass | Pass | Pass (S-4: background, interruption, new document, host teardown, playback) | Confirmed | — |
| UC-007 | New | Pass | Pass | Pass | Confirmed | — |
| UC-008 | Passing through | Pass | Pass | Pass (`onLevel`, `diagnostics`, getters for the panel) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `handoff.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Design spec | — |
| Root cause explicit | Pass | Unchanged | — |
| Refactor decision explicit | Pass | The flow moves into the store, and web capture and the homes are split out | — |
| Supported by the design sections | Pass | "Web Interfaces And State Owners" | — |

## Data Contract Verdict

| Record / Message | Fields | Identities / lifecycle | Flows walked | Checked against deps | Layers follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| N-1 | Pass | Pass | Pass | Pass | Pass | Pass |
| N-2 | Pass | Pass | Pass | Pass (16 kHz is Step 1's gate) | Pass | Pass |
| B-1 | Pass | Pass | Pass | Pass | Pass (`recordingEnded` → `onEnded`; `recordingFinished{limitReached}` → `onSelfFinish`) | Pass |

## Persisted-Data Transition Verdict (When Applicable)

N/A. No stored data changes.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs owner | Naming | One owner per node | Off-spine | Secondary attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 dictate | Pass | Pass | Pass | Pass | Pass (the store drives start, finish and cancel; the capture drives `onSelfFinish` and `onEnded`) | Pass | N/A | Pass |
| S-2 availability | Pass | Pass | Pass | Pass | Pass (`subscribeRecheck` per home) | Pass | N/A | Pass |
| S-3 phone capture | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| S-4 app lifecycle end | Pass | Pass | Pass | Pass | Pass (Android `VoiceRecordingCoordinator`; iOS `ShellBridgeHandler`) | Pass | Pass (at S-3) | Pass |
| S-5 node transcription | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Public entry clear | Internals stay internal | Bypass controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `voiceInputStore` | Pass | Pass (web-capture internals leave for `webAudioCapture`, one per capture) | Pass (the settings panel depends only on the store) | Pass | The store reads `computerDictationHome`'s microphone state directly, not through `DictationHome`. That is sound: only the desktop settings panel uses it. |
| N-1/N-2 | Pass | Pass | Pass | Pass | — |
| B-1 | Pass | Pass | Pass | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked | Decision sound | New piece justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Phone foreground signal | Pass | Pass (`subscribePageResume`) | N/A | Pass | AR-004 resolved |
| iOS audio session | Pass | Pass (`MediaAudioSession` extended with `beginRecording()`) | N/A | Pass | AR-005 resolved |
| Android permission flow | Pass | Pass (follows the `QrScanCoordinator` shape) | Pass (`VoiceRecordingCoordinator`) | Pass | AR-006 resolved |
| Transcript target, draft merge, `authorizedFetch` | Pass | Pass | N/A | Pass | Unchanged |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Availability | node `isVoiceInputAvailable` | One owner | Pass | — |
| Which node dictates | the homes | One per runtime | Pass | — |
| Recording identity | `shellVoiceCapture` | One owner | Pass | — |
| 10-minute limit | the app recorders | One owner | Pass | — |
| Android permission | `VoiceRecordingCoordinator` (map, file map and lifetime section agree) | One owner | Pass | — |
| iOS permission | `ShellVoiceRecorder.start` | One owner | Pass | — |
| iOS audio session category | `MediaAudioSession` only; `ShellVoiceRecorder` is forbidden from setting it; the handler ends a recording before handing over `playMedia` | One writer, no overlap in time | Pass | Stated in the map and the lifetime section, not in the Overlap Check (L-005) |
| Messages per code or end | `voiceInputStore`; `buildMicrophoneAccessError` becomes a code mapping in `webAudioCapture` | One owner | Pass | — |
| `transcribe` via two routes | generic route, N-2 | Separate on purpose | Pass | — |

## Dependency Graph Verdict

Module graph: carried from ARCH-REV-001 (parser at `e57f3da624`; the base is unchanged).
- The pairs `voiceInputStore` ↔ `localVoiceInput` and `voiceInputStore` ↔ `voiceRecording` are both removed: both files go away, and `stores/voiceInput/* → voiceInputStore` is forbidden.
- `pageResumeSignal.ts` has no imports.

The planned graph is explicit: `Pass`, with L-003.
- The Dependency Rules section was not updated with the edges the revision adds elsewhere in the spec.
- The intended edges are unambiguous in "Web Interfaces And State Owners", S-2 and "The Apps' Recording Lifetime".

| Common Dependency Break | Adds/Extends | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle | No (two existing pairs removed) | Forbidden `stores/voiceInput/* → voiceInputStore` | The store owns the flow's state and reads its collaborators | Pass |
| Edge against a spine | No | Captures raise `onSelfFinish` and `onEnded` through `VoiceCaptureEvents`, which the store passes in at `start`; no import back | — | Pass |
| Shared → feature | No | `types/voiceInput.ts` → no store (`types → stores` forbidden) | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | The home is chosen once at store creation; `isMobileRemoteAccessRuntime` is read there only | — | Pass |
| Unused or missing edge | No missing edge in the design. The rules list lags (L-003) | — | — | Pass |

Import claims: `N/A`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `VoiceCapture` / `VoiceCaptureEvents` / `VoiceCaptureResult` | Pass | Pass | Pass (a fresh capture per dictation; the store's attempt generation) | Low | Pass |
| `DictationHome` | Pass | Pass | Pass | Low | Pass |
| `VoiceCaptureError` codes | Pass | Pass | N/A | Low | Pass |
| Android `ShellBridge.Actions` additions (`onStartRecording(id, reply)`, `onStopRecording(id, reply)`, `onCancelRecording(id)`) | Pass | Pass | Pass | Low | Pass |
| N-1, N-2, B-1 | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. The coordinator owns the permission, the instance and the ends; it is not a forwarder.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports spine owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Web `stores/voiceInput/` + store | Pass | Pass | Pass | Pass | — |
| Server | Pass | Pass | Pass | Pass | — |
| Android `voice/`, `web/`, `MainActivity` | Pass | Pass | Pass | Pass | MainActivity only forwards (about 15 lines) |
| iOS `Shell/`, `AutoByteusMobileCore/Media/` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| WAV layout per platform | Pass | Pass | Pass | Pass | — |
| Code → message mapping | Pass | Pass (store) | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One meaning | Redundant removed | Overlap controlled | Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `VoiceInputStoreState` | Pass | Pass (state-group table; `voiceInput` replaced by `available`) | Pass | N/A | Pass | — |
| `VoiceCaptureResult` | Pass | Pass (`diagnostics` web-only, `limitReached` phone-only, each with a reader) | Pass | Pass | Pass | — |

- Derived consumers: `Pass`. No code outside the store reads the extension item `voiceInput`; I grepped `autobyteus-web` and found none.
- One meaning per word: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches owner | Verdict | Notes |
| --- | --- | --- | --- | --- |
| `voiceInputStore.ts` (flow + home choice + getters, about 270 lines) | Pass | Pass | Pass | Under 500 |
| `webAudioCapture.ts`, homes, `shellVoiceCapture.ts` | Pass | Pass | Pass | — |
| `src/extensions/domain/voice-input-availability.ts` | Pass | Pass | Pass | L-001 resolved |
| `voice/VoiceRecordingCoordinator.kt`, `voice/VoiceRecorder.kt` | Pass | Pass | Pass | — |
| `MainActivity.kt` | Pass | Pass (forwarding only) | Pass | AR-006 resolved |
| `ShellBridgeHandler.swift`, `ShellVoiceRecorder.swift`, `MediaAudioSession.swift` | Pass | Pass | Pass | — |
| "Effective lines" note | — | — | — | L-004: still says `voiceRecording.ts` "splits into two files of about 150 each" |

## Subsystem / Folder / File Placement Verdict

All `Pass`.

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict |
| --- | --- | --- | --- | --- |
| `localVoiceInput.ts` | Pass | Pass | Pass | Pass |
| `voiceRecording.ts` | Pass | Pass (flow into the store, capture into `webAudioCapture.ts`) | Pass | Pass |
| Web availability rule, extension item state | Pass | Pass (N-1, `available`) | Pass | Pass |
| Desktop transcription via the generic route | Pass | Pass (N-2) | Pass | Pass |
| The "later stage" comment | Pass | N/A | Pass | Pass |

## Legacy / Backward-Compatibility Verdict

| Area | Retention | Clean cut | Verdict |
| --- | --- | --- | --- |
| Desktop to N-1/N-2 | No | Pass | Pass |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–5 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Verdict |
| --- | --- | --- | --- |
| B-1 exchange | Yes | Pass | Pass |
| Capture port | Yes | Pass (the TypeScript block) | Pass |

## Design Walk Verdict

`Pass`. My own walk with the code:

- **UC-001 to UC-003:**
  - The store creates the capture and starts it with its events.
  - A stop press runs `finish()`, then N-2 at `home.nodeBaseUrl()`, then `appendTranscript` if the target is still current.
- **DEC-007:** at the limit, `recordingFinished{limitReached}` reaches the store as `onSelfFinish`. The store transcribes as if stop had been pressed and shows the 10-minute message.
- **UC-005:**
  - Android: the permission dialog fires `onPause`, which ends nothing. The end is `onStop`, which the dialog does not reach. The result goes from `MainActivity:151` to the coordinator, then the start.
  - iOS: the alert fires `willResignActive`, which ends nothing. The end is `sceneDidEnterBackground`.
  - A denial produces `recordingFailed{PERMISSION_DENIED}`, then `VoiceCaptureError`, then the store's message.
- **UC-006:**
  - Conversation switch: the store cancels.
  - Background: `onStop` or `sceneDidEnterBackground` produces `recordingEnded{BACKGROUND}`, which reaches the store as `onEnded`.
  - Node switch:
    - Android `openPage` → `destroyWebHost()` (`:214`, `:420`) → the coordinator cancels with no reply.
    - iOS `openPage` → `setRoot` replaces the shell (`:245-248`) → the handler's `deinit` cancels.
  - New document: `onPageStarted` or `didStartProvisionalNavigation` cancels.
  - Late result: dropped by `isCurrent()`.
- **Playback during a recording:**
  - Android cancels as `INTERRUPTED`, then the player starts; `onStop` is a no-op afterwards.
  - iOS: the handler cancels, `MediaAudioSession.end()` restores the category, then the player's `begin()` runs.
- **UC-004:**
  - Phone: `subscribePageResume` triggers `canRecord()` and N-1.
  - Desktop: window focus triggers the check.
- **UC-007:** unchanged. **UC-008:** `onLevel` drives the meter, and `diagnostics` comes from `webAudioCapture`.

## Material Premise Validation (Only When Needed)

The round 1 premises are resolved by the design:
- **P-1:** the permission prompt versus the lifecycle end. Resolved by `onStop` and `sceneDidEnterBackground`.
- **P-2:** a node switch tears down the page host. Resolved by `destroyWebHost` and the handler's `deinit`.
- **P-3:** iOS playback during a recording. Resolved: one session writer, and recording ends before playback starts.

No new premise.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (ARCH-REV-006, narrow).
- **DI-001:** the rule holds. androidx.webkit's `JavaScriptReplyProxy.postMessage` is `@UiThread`. The coordinator builds the WAV, the base64 and the message off the main thread, then checks on the main thread that the recording is still current and its web host alive, then posts. One owner (the coordinator) holds the threads and the liveness check.
- **DI-002:** DEC-010 is a requirements narrowing within the direction, by the Solution Designer with the founder informed. The design follows it: the store's `cancel` drivers are a target no longer current, a source switch and a page unload. That matches the desktop's message box (`VoiceInputStatusRow.vue` is text and timer only).
- **One Low (L-006):** two older lines still mention a cancel press.
- Every other category is at 10.

Round 5's decision follows for the record.

`Pass` (ARCH-REV-005).
- AR-008 is resolved: `isVoiceButtonShownFor(targetKey)` is one store getter, moved from `VoiceInputButton.vue:39-42`. The button and the composer's padding both read it.
- The design records why it did not choose CSS `:has()`: lesson L10, a WebKit failure to re-evaluate after a stall. That reason holds.
- Every category is at 10.

Round 4's decision is kept below for the record.

`Fail` (ARCH-REV-004), narrow.
- AR-007 is resolved, and so are L-002 to L-005.
- AR-008 is new and Medium: the composer's new padding rule (DEC-009) depends on whether the microphone is visible, and that decision has one owner today, inside `VoiceInputButton`. The design does not say how the composer learns it.
- Everything else passes.

## Findings

Round 1's Medium findings AR-001 to AR-006 and L-001 are resolved; see the record's ARCH-REV-002 entry.

### AR-008 — The composer's padding needs the microphone's visibility, which the button decides alone (Resolved in ARCH-REV-005: the store getter `isVoiceButtonShownFor(targetKey)`, read by the button and the composer)

#### AR-008 (original text)

- Protects: DEC-009 and REQ-001 (the text never runs under either button); UC-001 to UC-003 and UC-008.
- Scope: Within Approved Scope. Changes approved behavior: No.
- **Problem:**
  - `AgentUserInputTextArea` now "derives the right padding of both the textarea and the mention mirror from the visible actions" (file map).
  - Whether the microphone is visible is decided inside `VoiceInputButton`: `isVisible = voiceInputStore.isAvailable || ownsOperation` (`VoiceInputButton.vue:39-42`). The button keeps showing while it owns an operation, even after availability goes.
  - The design does not say how the composer learns that fact.
  - The likely implementation copies the condition into the composer, so the rule gets two owners. If the copy ever drifts, the padding no longer matches the button. Each of the other four surfaces that use the button would need the copy too.
- **Required update:** name the one owner of the microphone's visibility and how the composer reads it. For example:
  - CSS only: the wrapper's padding keyed on the button's presence (`:has(...)`), so nothing in script knows it;
  - or one store getter or composable for "the microphone shows for this target", used by both the button and the composer.
- **Why proportionate:** one sentence. It keeps a single visibility rule and a padding that matches the button by construction.
- Recipient: Solution Designer.

### AR-007 — The phone's 44 px button size has no single owner (Resolved in ARCH-REV-004)

Resolved by SR-004:
- `MobileRemoteAccessShell.vue` sets `--composer-action-size: 44px`, and is the one owner of the size.
- `AgentUserInputTextArea` is the one owner of the action layout: it gives both buttons `var(--composer-action-size, 36px)` (the desktop keeps 36 px) and owns the padding of the textarea and the mirror (the mirror's padding prop is at `:12`).
- Neither button has a runtime check.

The original finding follows for the record.

#### AR-007 (original text)

- Protects: REQ-001 (the amended sentence), UC-001 to UC-003, UC-008 (the desktop is unchanged).
- Scope: Within Approved Scope. Changes approved behavior: No.
- **Problem:** the new file-map row gives the rule to "`VoiceInputButton.vue` (or the composer's phone styles)". The two choices build different code:
  1. A phone branch inside the shared button: a runtime check or a new size rule, next to the button's existing 44 px `large` size (`VoiceInputButton.vue:11,31`). That duplicates `large`, and it is one more runtime read beyond the design's "read once" rule (`design-spec.md:323`).
  2. The composer's phone styles. The precedent is the `/mobile` root's CSS variable that the shared composer reads (`MobileRemoteAccessShell.vue:86-91`; `AgentUserInputTextArea.vue:405-410`).
- **The layout depends on the same choice.**
  - The composer's text keeps 56 px of right padding (`AgentUserInputTextArea.vue:12,409`), which only clears Send.
  - A 44 px mic at `right-14` covers the end of each text line on a 360 px phone.
  - Whoever owns the size must also own that clearance, or the two are settled in separate files.
- **Required update:** name one owner and its file, and say what it does to the text's padding. For example: the `/mobile` root sets a composer variable for the action size, following the `--composer-font-size` precedent. `AgentUserInputTextArea` reads it for the mic's size (or passes the button's existing `large`) and for the text's right padding. The desktop default stays as it is, with no runtime check in `VoiceInputButton`.
- **Why proportionate:** one sentence in the file map. It keeps the shared button free of a phone branch, and it keeps the size and the clearance in one place, as the Mobile UX Contract asks (`remote_access.md:64`).
- Recipient: Solution Designer.

The other open findings are all Low: writing only, changing neither what is built nor how it behaves.

### L-002 — The Risks line still names the page → app direction (Low, Design Walk; recurring from round 1, partly fixed)

- The lifetime section now states the app → page path correctly: Android `replyProxy` off the main thread, iOS `callAsyncJavaScript(arguments:)`.
- Risks (`design-spec.md:388`) still says "Android's large-message path exists". Replace it with the lifetime section's statement.

### L-003 — The Dependency Rules lag the revision (Low, Dependency Graph)

`design-spec.md:312-327`:
- It still lists `ShellBridge → VoiceRecorder` (Android). The lifetime section (`:259`) has `ShellBridge → ShellBridge.Actions` and `MainActivity → VoiceRecordingCoordinator → VoiceRecorder`.
- It omits edges the revision adds:
  - `phoneDictationHome → services/liveStreamLifecycle/pageResumeSignal` (`:245`);
  - `voiceInputStore → utils/remoteAccess/mobileRuntime` (`:323`);
  - `AutoByteusWebViewController → ShellBridgeHandler` (the navigation end);
  - the iOS recording path → `MediaAudioSession`.
- Bring the list in line, since it is the graph a checker would enforce after implementation.

### L-004 — "Effective lines" describes the dropped split (Low, Owner-To-File Mapping)

- `design-spec.md:359` says `voiceRecording.ts` "splits into two files of about 150 each".
- The file map now puts the flow in the store (about 270 lines) and the capture in `webAudioCapture.ts`.

### L-005 — The Overlap Check and one map row were not updated (Low, Ownership Overlap And Reuse)

- The Ownership Overlap Check (`:297-310`) still ends "Pass 2: nothing new". It does not list:
  - the iOS audio session (one writer, `MediaAudioSession`);
  - the recording's ends (one owner per app);
  - the reused page-resume signal.
- The `computerDictationHome` map row (`:285`) holds only "microphone choice". The state-group table (`:230`) also gives it the devices, the permission state and the listener flags.
- The decisions themselves are made and consistent elsewhere.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | L-006 |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — (AR-004 resolved) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (AR-005, AR-008, L-005 resolved) |
| 6 | Dependency Graph | 10 | — (AR-002, L-003 resolved) |
| 7 | Interface Boundaries | 10 | — (AR-001 resolved) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — (AR-006, AR-007, L-001, L-004 resolved) |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (AR-003, L-002 resolved) |

- Overall: **9.95/10** (ARCH-REV-006). Category 1 is at 9.5 (L-006); every other category is at 10.

### L-006 — Two older lines still mention a cancel press (Low, Use Cases And Behavior Basis; ARCH-REV-006)

- `design-spec.md:88` (Use Cases And Production Paths, UC-006) reads "Stop, cancel, a target no longer current, or a page unload → `capture.cancel()`".
- `design-spec.md:405` (Design Walk) lists "UC-006: a cancel, …".
- Since DEC-010 there is no cancel press. Write the drivers as in `:218`.

## Classification

N/A (Pass).

## Recommended Recipient

Solution Designer.
- The package of ARCH-REV-002 is already with the Implementation Engineer.
- The amendment's size rule should wait for the corrected file-map row.
- Everything else can proceed.

## Residual Risks

- **The phone's Send:** settled by DEC-008, 44 px on the phone and unchanged on the desktop.
- **DEC-009** changes one thing on the desktop: the text no longer runs under the microphone. It is recorded as a decision, and the founder was informed.

- **The iOS node-switch end relies on the handler's `deinit`.** ARC makes that deterministic, but only while nothing holds the handler strongly. If the recorder's callbacks or the `AVAudioEngine` tap capture the handler strongly, the microphone stays open after the page is gone.
  - Implementation: capture the handler weakly in the recorder's callbacks.
  - Code review: check this.
  - An explicit stop from `AppShellCoordinator.openPage` before `setRoot` would remove the dependence on `deinit` entirely; this is a suggestion.
- **Android audio focus:** "focus loss → INTERRUPTED" assumes the coordinator requests audio focus while recording. Request it, or a call may not be reported.
- **Earlier suggestions:**
  - the extension-role mechanism versus naming the `voice-input` id on the server;
  - listing N-1 and N-2 explicitly in the gate rather than relying on its default.
- **Measurements:** Step 1's 16 kHz gate, and the 10-minute WAV over the bridge in Steps 3 and 4.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-006). Score 9.95/10. Category 1 is at 9.5 (L-006); every other category is at 10.
- Notes for implementation (ARCH-REV-006): on iOS, `callAsyncJavaScript` is also a main-thread `WKWebView` call. Apply the same check there before posting: the recording is current and the web view is alive. The page's recording `id` check already drops a stray result in a new document.
- Previous result: `Pass` (ARCH-REV-005)
- Material-Premise Gate: `Pass`
- Score: overall 10/10. No category is below 10.
- Notes for implementation:
  - The getter must answer `false` for a missing target. Today's button guards with `Boolean(props.target && …)`. Without that guard, a missing key would compare `undefined === undefined` when nothing is recording, and the button would show.
  - The earlier Residual Risks still apply: the iOS handler held weakly, and Android audio focus requested.
