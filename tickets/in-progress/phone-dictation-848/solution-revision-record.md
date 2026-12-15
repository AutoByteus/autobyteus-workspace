# Solution Revision Record — autobyteus-848

## Revision Index

| SR | Date | Kind | Summary |
| --- | --- | --- | --- |
| SR-001 | 2026-12-15 | Requirements | Baseline: UC-001 to UC-008; native recording in the apps (DEC-001); a narrow phone permission for Voice Input (DEC-002). Approved within the direction. |

## Revision Entries

### SR-001 — Requirements baseline

- Trigger: Task autobyteus-848, with the founder's words and Android screenshot (2026-12-15).
- Prior status: N/A. Current status: Approved (Solution Designer, within the direction; the founder informed).
- Affected: UC-001 to UC-008, REQ-001 to REQ-007, AC-001 to AC-008, DEC-001 to DEC-006.
- Evidence: investigation-notes.md.
  - The phone skips availability.
  - `/rest/extensions/*` and the `extensions` query are owner-only.
  - Phones commonly use `http` (no secure context).
  - The shells have no microphone permission but do have an origin-scoped bridge.
- Next: architecture design.

### SR-002 — Design complete

- Changes: design-spec.md written.
  - Dictation routes `GET /rest/voice-input` and `POST /rest/voice-input/transcribe`: open to owners and phones by the gate's default, while every other extension route stays owner-only. Chosen because the gate judges route patterns, not raw paths.
  - A dictation home per runtime.
  - Native recorders behind bridge contract B-1.
  - DEC-007: a 10-minute phone limit.
- Classification: Large, High; to architecture review.
- Open gate: the voice runtime with a 16 kHz WAV (Step 1).

### SR-003 — Design revision for ARCH-REV-001 (Fail, Design Impact; requirements unchanged)

- AR-001: the members of `VoiceCapture` and `DictationHome`, with who drives each end (`onSelfFinish` for the limit, `onEnded`); error codes, with localized messages owned by the store.
- AR-002: the store is the dictation flow's owner; no module imports it (`voiceDictation.ts` dropped). Web capture internals move to `webAudioCapture`, and the computer's microphone facts to `computerDictationHome`, served by getters.
- AR-003: the ends are Android `onStop`, `destroyWebHost`, `onPageStarted` and focus loss, and iOS `sceneDidEnterBackground`, interruption, a new navigation and `deinit`. One owner per app.
- AR-004: `subscribeRecheck`, which is `subscribePageResume` on the phone.
- AR-005: `MediaAudioSession` is the one category writer; a recording ends before playback.
- AR-006: Android `voice/VoiceRecordingCoordinator.kt` owns the permission.
- L-001: the server file path. L-002: the WAV goes app → page (`replyProxy`, `callAsyncJavaScript`).
- The iOS demo has no `recording`.
- Route: back to architecture review.
- 2026-12-15, within SR-003: REQ-001 states the button is the desktop's own, in the same place left of Send, and at least 44×44 CSS px on the phone (the phone's touch-target rule). The file mapping gains the button's phone size. Asked about by the founder ("the same UI button like on desktop").
- 2026-12-15, ARCH-REV-002: **Pass** (9.8). The SD fixed the four Lows in its own design spec: L-002 (the Risks line), L-003 (the Dependency Rules), L-004 (the effective lines note) and L-005 (the overlap check and the computer-home row). No design decision changed.
- 2026-12-15, SR-004 (ARCH-REV-003 AR-007, Design Impact on the amendment): one owner of the phone's composer action size (the `/mobile` root variable `--composer-action-size`), applied by `AgentUserInputTextArea` to both buttons and to its padding. DEC-008: the phone's Send is 44 px too. DEC-009: the text clears the visible buttons (it also removes the desktop's existing overlap). Route: narrow re-review.
- 2026-12-15, ARCH-REV-004 AR-008: "the microphone shows for this target" gets one owner, the store getter `isVoiceButtonShownFor(targetKey)`, read by both the button and the composer's padding.
- 2026-12-15, ARCH-REV-005: **Pass**, 10/10 in every category. The package (SR-004) is with the implementation engineer.

### SR-005 — Revision for IR-001 (implementation's Design Impacts)

- DI-001: Android's reply proxy is `@UiThread`. The message is built off the main thread, then the coordinator checks the recording is still current and posts on the main thread.
- DI-002: DEC-010, no separate Cancel button, as on the desktop's message box. UC-006, REQ-004 and AC-005 now name the cancellations that need no press. A requirements narrowing within the direction (the founder: "the same UI button like on desktop"); the founder informed.
- Step 1's gate passed (implementation, `261f365aeb`): a 16 kHz phone WAV through N-2.
- Route: narrow architecture re-review.
- 2026-12-15, ARCH-REV-006: **Pass** (9.95). The SD fixed L-006 (two lines still naming a cancel press) in its own spec.
- 2026-12-15, CR-848-02 (Requirement Gap, code review CRR-001): DEC-011, the glyph is removed and the phone keeps the desktop's button exactly. The shared two-squares ambiguity is recorded as a follow-up.
- 2026-12-15, DEC-012 (evidence decision for AC-001, AC-002 and AC-005): synthetic PCM at the recorder's input seam on iOS, and Android emulator injection first. Untested: a physical microphone (FU-002).
- 2026-12-15, DEC-012 seam (asked by API/E2E): the iOS recorder takes a `VoiceAudioInput` parameter and `ShellBridgeHandler` a recorder factory, with the device microphone in production. Android gets the same seam only if emulator injection is unavailable. Added to implementation's current fix round.
- 2026-12-15, DEC-013 (IR-004): the input in use going away ends the recording as INTERRUPTED (iOS `oldDeviceUnavailable` or an engine configuration change; Android an `AudioRecord` read error); other route changes are observed only.
- 2026-12-15, DEC-014 (evidence decision, API-REV-001 Blocked at 71.4%): Android is proven for real. iOS's remaining journey runs on this Mac when TESTING.md allows; it is not accepted untested, with no pause and no other host.
- 2026-12-15, DEC-014: the founder chose the slot ("Just run no worries") for the two retained single-case runs, one at a time, despite the load.
