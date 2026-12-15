# Architecture Review Revision Record — autobyteus-848

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, Architecture Design Complete | SR-001, SR-002 | N/A | Fail | 8.9; 8 (categories 3, 5, 6, 7, 9, 11) | AR-001 to AR-006, L-001, L-002 |
| ARCH-REV-002 | Round 2, revision for ARCH-REV-001 | SR-003 | Fail | Pass | 9.8; 9.5 (categories 5, 6, 9, 11) | AR-001 to AR-006, L-001 resolved; L-002 open; L-003 to L-005 new |
| ARCH-REV-003 | Round 3, amendment `1a583a0d99` (the phone's 44 px button) | SR-003 (amendment) | Pass | Fail | 9.7; 8 (category 9) | AR-007 new; L-002 to L-005 carried |
| ARCH-REV-004 | Round 4, SR-004 (`dd98844cf9`) and the Lows fix (`5e722a3da9`) | SR-004 | Fail | Fail | 9.8; 8 (category 5) | AR-007, L-002 to L-005 resolved; AR-008 new |
| ARCH-REV-005 | Round 5, the AR-008 fix (`429029f090`) | SR-004 | Fail | Pass | 10; 10 | AR-008 resolved |
| ARCH-REV-006 | Round 6, IR-001 revision (`6737da9748`) | SR-005 | Pass | Pass | 9.95; 9.5 (category 1) | L-006 new |

## Revision Entries

### ARCH-REV-001 — Baseline: the contract holds, the web seam and the apps' recording lifetime are not designed

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-dictation-848/tickets/in-progress/phone-dictation-848/design-review-report.md`
- Review round and trigger: round 1; the Solution Designer's handoff (Large, High).
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; N/A.
- Relevant solution revision IDs: SR-001, SR-002.
- Prior authoritative decision: N/A.
- Current authoritative decision: Fail (Design Impact).
- What changed in the review result or what baseline was established:
  - **Holds:** N-1, N-2, B-1, the removal plan, the change sequence and the behavior basis.
  - **Module graph:** built once at `e57f3da624` with an import parser. The pairs `voiceInputStore` ↔ `localVoiceInput` and `voiceInputStore` ↔ `voiceRecording` are both type-only back-edges. No planned edge closes a new cycle.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001, the capture port and the home are undefined (Interfaces);
  - AR-002, store state and the store ↔ module direction (Dependency Graph);
  - AR-003, the apps' lifecycle signal and the end on node switch or new document (Design Walk; P-1, P-2);
  - AR-004, the phone's foreground re-check, reusing `pageResumeSignal` (Spines);
  - AR-005, the iOS audio session has two owners (Ownership; P-3);
  - AR-006, the Android permission owner and its file (Owner-To-File);
  - L-001, the "…" server path;
  - L-002, the large-message risk direction.
- Material classification changes: N/A.
- Score change: baseline 8.9.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty:
  - the extension role versus the id (a suggestion);
  - the gate default versus explicit listing (a suggestion);
  - the size of an iOS `evaluateJavaScript` reply at 10 minutes;
  - the iOS demo's `hello`.

### ARCH-REV-002 — All six Medium findings resolved; Pass with four writing Lows

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-dictation-848/tickets/in-progress/phone-dictation-848/design-review-report.md`
- Review round and trigger: round 2, the Solution Designer's revision (SR-003, commits `68e2c73fa0` and `51bad7fa2b`).
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md`. Covers AR-001 to AR-006, L-001 and L-002.
- Relevant solution revision IDs: SR-003.
- Prior authoritative decision: Fail (ARCH-REV-001, 8.9).
- Current authoritative decision: Pass (9.8).
- What changed:
  - The spec gains "Web Interfaces And State Owners" and "The Apps' Recording Lifetime".
  - The flow module is dropped; the store owns the flow.
  - Android gains `VoiceRecordingCoordinator`.
  - iOS: `MediaAudioSession` becomes the one session writer.
  - Every citation was rechecked against the code.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium) | Resolved | SR-003 | `design-spec.md:182-222`. `VoiceCapture`, `VoiceCaptureEvents` (`onLevel`, `onSelfFinish`, `onEnded`), `VoiceCaptureResult`, the error codes and `DictationHome` are defined, and who drives each end is stated. |
| AR-002 | Open (Medium) | Resolved | SR-003 | `:224-233`. A state-group table; `stores/voiceInput/* → voiceInputStore` is forbidden, which removes both parser-found pairs. |
| AR-003 | Open (Medium) | Resolved | SR-003 | `:242`, `:249-271`. `onStop` and `sceneDidEnterBackground` (not `onPause` or `willResignActive`). `destroyWebHost` (`MainActivity.kt:420`), `onPageStarted` (`AutoByteusWebView.kt:126`), `didStartProvisionalNavigation` (`AutoByteusWebViewController.swift:81`), and the handler's `deinit` on `setRoot`. |
| AR-004 | Open (Medium) | Resolved | SR-003 | `:245`. `subscribeRecheck` is `subscribePageResume` on the phone (`pageResumeSignal.ts:58`, no imports). |
| AR-005 | Open (Medium) | Resolved | SR-003 | `:269-271`, `:292`. `MediaAudioSession.beginRecording()` is the one writer; recording ends before playback. |
| AR-006 | Open (Medium) | Resolved | SR-003 | `:252-259`, `:349-350`. `VoiceRecordingCoordinator` owns the permission, the recorder and the ends; `MainActivity` forwards. |
| L-001 | Open (Low) | Resolved | SR-003 | `:345`, `src/extensions/domain/voice-input-availability.ts`. |
| L-002 | Open (Low) | Still open (partly fixed) | SR-003 | Fixed at `:273-276`; the Risks line `:388` is unchanged. |

- New or remaining finding IDs (all Low, writing):
  - L-002, the Risks line;
  - L-003, the Dependency Rules lag the revision;
  - L-004, the "Effective lines" note;
  - L-005, the Overlap Check and the `computerDictationHome` map row.
- Material classification changes: Design Impact → none (Pass).
- Score change: 8.9 → 9.8. Categories 3 and 7 go to 10. Categories 5, 6, 9 and 11 go to 9.5, each with one Low.
- Recommended recipient: Implementation Engineer. The Solution Designer gets an informational note.
- Remaining risks or uncertainty:
  - the iOS `deinit`-based end (capture the handler weakly; an explicit stop is suggested);
  - Android audio focus must be requested for focus loss to report;
  - Step 1's 16 kHz gate, and the measurement of a 10-minute recording.

### ARCH-REV-003 — The amendment: the phone's button size has no single owner

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-dictation-848/tickets/in-progress/phone-dictation-848/design-review-report.md`
- Review round and trigger: round 3, narrow. Commit `1a583a0d99`, after the founder's question.
  - REQ-001: the phone's mic is the desktop's own `VoiceInputButton`, left of Send, at least 44×44 CSS px.
  - The file-map row reads "`VoiceInputButton.vue` (or the composer's phone styles)".
- Triggering role, report path, and finding IDs: Solution Designer, `requirements-doc.md`, `design-spec.md`.
- Relevant solution revision IDs: SR-003 (amendment entry).
- Prior authoritative decision: Pass (ARCH-REV-002, 9.8).
- Current authoritative decision: Fail (Design Impact), on the amendment only.
- What changed: only the amendment was reviewed; the rest is carried from ARCH-REV-002. Evidence:
  - `VoiceInputButton.vue:11,31` (`large` is 44 px);
  - `AgentUserInputTextArea.vue:12,40,405-410` (56 px right padding, the mic at `right-14`);
  - `MobileRemoteAccessShell.vue:86-91` (the CSS-variable precedent);
  - `MessagePrimaryActionButton.vue:14,45` (Send is 36 px);
  - `remote_access.md:64-66`.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| L-002 | Open (Low) | Open (carried) | — | Unchanged |
| L-003 | Open (Low) | Open (carried) | — | Unchanged |
| L-004 | Open (Low) | Open (carried) | — | Unchanged |
| L-005 | Open (Low) | Open (carried) | — | Unchanged |

- New or remaining finding IDs:
  - AR-007 (Medium, Owner-To-File): the phone size rule is mapped to two alternative files. The text's right padding (56 px) is left without an owner, and the existing `large` size is not reused.
  - L-002 to L-005 are carried.
- Material classification changes: Pass → Fail (Design Impact).
- Score change: 9.8 → 9.7. Category 9 goes from 9.5 to 8 (AR-007).
- Recommended recipient: Solution Designer. The ARCH-REV-002 package is already with implementation; only the size rule waits.
- Remaining risks or uncertainty: the phone's Send is 36 px, below the 44 px rule. Whether it follows is a scope question for the Solution Designer.

### ARCH-REV-004 — AR-007 resolved; the microphone's visibility needs one owner for the new padding rule

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-dictation-848/tickets/in-progress/phone-dictation-848/design-review-report.md`
- Review round and trigger: round 4, narrow.
  - SR-004 (`dd98844cf9`): AR-007's fix, DEC-008 (Send is 44 px on the phone) and DEC-009 (the text clears the visible actions).
  - `5e722a3da9`: the fixes for L-002 to L-005.
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md`, `requirements-doc.md`. Covers AR-007 and L-002 to L-005.
- Relevant solution revision IDs: SR-004.
- Prior authoritative decision: Fail (ARCH-REV-003).
- Current authoritative decision: Fail (Design Impact), narrow.
- What changed: the file map now has one size owner (the `/mobile` root's `--composer-action-size`) and one layout owner (`AgentUserInputTextArea`, for both buttons, the textarea and the mirror's padding, `:12`).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-007 | Open (Medium) | Resolved | SR-004 | The file-map rows for `MobileRemoteAccessShell.vue` and `AgentUserInputTextArea.vue`; no runtime check in either button |
| L-002 | Open (Low) | Resolved | `5e722a3da9` | The Risks line now states app → page for both platforms |
| L-003 | Open (Low) | Resolved | `5e722a3da9` | The Dependency Rules list the Android, iOS and web edges; no `ShellBridge → VoiceRecorder` |
| L-004 | Open (Low) | Resolved | `5e722a3da9` | "Effective lines" matches the file map |
| L-005 | Open (Low) | Resolved | `5e722a3da9` | The Overlap Check lists the session, the ends and the resume signal; the `computerDictationHome` row is updated |

- New or remaining finding IDs: AR-008 (Medium, Ownership).
  - DEC-009's padding needs the microphone's visibility.
  - That visibility is decided only inside `VoiceInputButton` (`:39-42`, `isAvailable || ownsOperation`).
  - The design does not say how the composer reads it, which invites a copied rule.
- Material classification changes: none (Design Impact).
- Score change: 9.7 → 9.8.
  - Categories 6, 9 and 11 go to 10.
  - Category 5 goes from 9.5 to 8 (AR-008; L-005 is resolved).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: none new. DEC-009's single visible desktop change is recorded.

### ARCH-REV-005 — AR-008 resolved; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-dictation-848/tickets/in-progress/phone-dictation-848/design-review-report.md`
- Review round and trigger: round 5, narrow. Commit `429029f090`.
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md` (the `AgentUserInputTextArea` file-map row). Covers AR-008.
- Relevant solution revision IDs: SR-004.
- Prior authoritative decision: Fail (ARCH-REV-004).
- Current authoritative decision: Pass.
- What changed: "the microphone shows for this target" has one owner, the store getter `isVoiceButtonShownFor(targetKey)`, moved from `VoiceInputButton.vue:39-42`. The button and the composer's padding both read it. CSS `:has()` was not chosen, and the recorded reason holds (L10, autobyteus-735).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-008 | Open (Medium) | Resolved | `429029f090` | The file-map row names the getter, its condition and both readers; neither reader copies the condition |

- New or remaining finding IDs: none.
- Material classification changes: Design Impact → none (Pass).
- Score change: 9.8 → 10. Category 5 goes from 8 to 10.
- Recommended recipient: Implementation Engineer. The Solution Designer gets an informational note.
- Remaining risks or uncertainty:
  - the getter answers `false` for a missing target key (today's `Boolean(props.target && …)` guard);
  - the iOS handler is held weakly;
  - Android requests audio focus;
  - Step 1's 16 kHz gate;
  - the measurement of a 10-minute WAV.

### ARCH-REV-006 — IR-001 revision (DI-001, DI-002): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-dictation-848/tickets/in-progress/phone-dictation-848/design-review-report.md`
- Review round and trigger: round 6, narrow. SR-005, commit `6737da9748`, from implementation's IR-001 (`implementation-handoff.md:109-110`).
- Triggering role, report path, and finding IDs: Implementation Engineer through the Solution Designer. Covers DI-001 and DI-002.
- Relevant solution revision IDs: SR-005.
- Prior authoritative decision: Pass (ARCH-REV-005).
- Current authoritative decision: Pass.
- What changed:
  - DI-001: Android builds the reply off the main thread and posts it on the main thread, after a liveness check by the coordinator.
  - DI-002: DEC-010 (no cancel press), with UC-006, REQ-004 and AC-005 narrowed; the store's `cancel` drivers are updated (`design-spec.md:218`).
  - Step 1's gate passed (`261f365aeb`).

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: L-006 (Low, category 1). The stale cancel-press mentions at `design-spec.md:88` and `:405`.
- Material classification changes: none.
- Score change: 10 → 9.95. Category 1 goes from 10 to 9.5 (L-006).
- Recommended recipient: Implementation Engineer (the Solution Designer asked for this). The Solution Designer gets an informational note.
- Remaining risks or uncertainty: on iOS, `callAsyncJavaScript` is a main-thread call and needs the same current-recording check. A 26 MB post on the main thread is measured in Steps 3 and 4.
