# Solution Revision Record: autobyteus-876

## Revision Index

| Revision | Phase | Trigger | Prior status | Current status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline after the investigation | N/A | Approved | UC-001…006, REQ-001…006, AC-001…007, DEC-001, DEC-002 | Cause isolated; requirements approved within the direction |
| SR-002 | Requirements (evidence) | Threshold measurements (`short.py`, `sweep.py`) | Approved (SR-001) | Approved | REQ-001, AC-001, AC-002 | Promised range 60–70 dB SPL; short answers added; noise set widened |
| SR-003 | Mixed | The design; the founder's 13:18 screenshot (microphone unavailable while casting) | Approved (SR-002) | Approved; design Ready | REQ-003, AC-004, UC-003; DS-001…DS-004 | REQ-003 bounded to all-zero takes of 1 s or longer; design spec written; FU-001, FU-002 |
| SR-004 | Mixed | ARCH-REV-001 Fail (AR-001, AR-002) | Approved (SR-003); design Ready | Approved; design Ready | REQ-003, AC-001, AC-004, UC-001, UC-003; DS-003, DS-005 | Update refreshes the runtime; a silent take ends as `INTERRUPTED`; 45 s takes added |

## Revision Entries

### SR-001: "No speech detected" is the transcription server's level gate, plus silenced-microphone detection

- **Classification:** Initial Baseline.
- **Trigger:** Task autobyteus-876 (High), with the founder's comment of 2026-12-17.
- **Evidence:**
  - The real route is confirmed read-only: phone → `docker-8001` → Voice Input 2.0.1 Other server → this Mac's shared Built-in server.
  - The Mac's metadata log shows 5 s recordings answered `ok` at the time of the notices.
  - The runtime's whole-clip RMS < 120 gate judges CDD-level Android speech "silent" (Measured, `gate.py`).
  - The model transcribes that speech correctly when the gate lets it through (Measured, `model.py`).
  - Without a filter the model invents text on noise. Its `no_speech_prob`/`compression_ratio` separate speech from every noise tested, where a level threshold does not (Measured, `segments.py`).
- **Intended behavior changed:** Yes.
  - Normal Android speech is transcribed (REQ-001).
  - A silenced microphone is reported as unavailable (REQ-003).
  - The metadata log distinguishes outcomes (REQ-004).
- **Preserved:** the no-speech outcome for real silence (REQ-002), the 848/853 contracts, the texts and drafts (REQ-006).
- **Approval:** Solution Designer within the direction (the founder approved the investigation and the fix); the founder is informed in the conversation of 2026-12-17. Baseline: requirements-doc SR-001.
- **Design:** next. Release is DEC-002, Needs user at delivery.
- **Remaining gaps:**
  - physical Android coverage (DEC-001);
  - the faster-whisper (Linux) behavior, to verify in design.

### SR-002: measured thresholds, and the design

- **Classification:** Refinement (evidence) plus the design.
- **Evidence:** `short.py` and `sweep.py` (investigation-notes).
  - Speech at 60–70 dB SPL has `no_speech_prob` ≤ 0.54, and every noise has ≥ 0.77.
  - Whisper's "Thank you." hallucination is caught only by `no_speech_prob`.
  - At 55 dB, whisper-small garbled one Chinese phrase.
- **Requirements changed:**
  - REQ-001's promised range is now 60–70 dB SPL, and short answers are included.
  - AC-001 lists the short answers.
  - AC-002 lists the wider noise set.
  - The rejected scenario now says "under 60 dB".
- **Intended behavior changed:** No in substance. The range is a measured clarification within the direction. Approved by the Solution Designer within the direction; the founder is informed.
- **Design:** next. (Factual correction in SR-003: this line first said the design was written; it was written in SR-003.)
- **Founder's instruction (2026-12-17):** "regardless of the load". The Solution Designer's own measurements no longer wait for the load.

### SR-003: the design, and REQ-003 bounded

- **Classification:** Mixed: the design, plus a requirements clarification found in the design walk.
- **Trigger:**
  - The architecture design.
  - The founder's screenshot at 13:18 CET: on the Mac node, while the phone was casting its screen, the mic gave "The microphone is unavailable…".
- **Evidence:**
  - That message is raised on the phone before any audio is sent, when the audio mode, audio focus or `AudioRecord` refuses (investigation-notes). It is not the node or its provider.
  - The design walk found that an all-zero check on any take would also fire on a stop tapped before the first read, or on a working microphone's startup zeros.
- **Requirements changed:**
  - REQ-003 now applies to takes of 1 s or longer, made only of exact zeros (which is what Android delivers to a silenced capture). The `isClientSilenced` alternative is dropped as redundant.
  - UC-003 and AC-004 are updated to match.
- **Intended behavior changed:** a bound within the direction. The Solution Designer approved it within the direction; the founder is informed.
- **Design:** `design-spec.md` (Ready).
  - Runtime 0.4.1: one no-speech rule in `Backend`, the too-short check plus the model's segment signals (`no_speech_prob` > 0.65 or `compression_ratio` > 2.4 dropped). The RMS gate, its dead code and faster-whisper's VAD are removed. The server's log outcomes become `transcribed`, `no-speech` and `models`.
  - Voice Input 2.0.2 pins 0.4.1.
  - Android: `VoiceRecorder` reports a silent take of 1 s or more as `MICROPHONE_UNAVAILABLE`.
- **Classification:** Medium / High. It goes to architecture review under the handoff rules.
- **Follow-ups:** FU-001 (iOS silenced capture) and FU-002 (the runtime's stdin `serve` mode has no consumer).
- **Remaining gaps:**
  - faster-whisper thresholds, to be verified on a runner;
  - physical Android coverage (DEC-001);
  - the release (DEC-002, the founder).

### SR-004: architecture review ARCH-REV-001 (Fail)

- **Classification:** Design Impact, plus a requirements text change within the direction.
- **Trigger:** `design-review-report.md` (ARCH-REV-001; SR-003; commit 4988ad581d).
  - AR-001: the runtime pin does not reach nodes already prepared on 0.4.0.
  - AR-002: `recordingFailed` after start hangs the page.
- **Evidence:** both were re-checked in the code (investigation-notes, the ARCH-REV-001 rows).
- **AR-001, design:** Voice Input's `install` refreshes the runtime at Update when `installation.json.runtimeVersion !== VERSION` (new DS-005). The persisted-data decision is now written out. X tests are added.
- **AR-002, design:** the reviewer's suggested fix (handle `recordingFailed` after start in the web) was not taken. Instead, Android ends a silent take as `recordingEnded INTERRUPTED`, which the page already handles, both with stop pending and at the limit. An older node's bridge drops any unknown message or reason (`shellBridge.ts:158-161`), so a new message would hang older nodes. A web store test pins the existing path.
- **Requirements changed:**
  - REQ-003, UC-003 and AC-004: the silent take shows "Recording was interrupted, for example by a call. Nothing was sent." instead of the microphone-unavailable text. Errors are still told apart from silence, and it works on every node version. Approved by the Solution Designer within the direction; the founder is informed.
  - AC-001 adds two 45 s takes (the reviewer's residual risk on 30 s windows).
- **The reviewer's other residual risk:** the Linux runner exists (R workflow `ubuntu-latest`, `workflow_dispatch`).
- **Classification:** Medium / High, unchanged. It goes back to architecture review.
- **Review result:** ARCH-REV-002 Pass (10/10) on SR-004 (`design-review-report.md`). The reviewer sent the package to `/implementation_engineer`. Recorded only; no handoff from the Solution Designer.
- **Test placement (2026-12-17, implementation engineer's question):** the AC-004 web test goes in `phoneDictation.spec.ts`, not `voiceInputStore.spec.ts`. Evidence only; no behavior change.
- **Real-package probes (2026-12-17, implementation engineer's finding):** two gated W probes pin runtime `0.4.0`. They are added to the file mapping, to be updated by API/E2E with AC-007. No ticket-owned MLX model exists; implementation needs none, and the real-model runs belong to API/E2E. Evidence only.

### SR-005: no hard-coded future versions

- **Trigger:** the founder, 2026-12-17: "Never hard code the version in your requirement, they should be updated".
- **Change:** design-spec names no future version; numbers are set at release from each RELEASE.md. Voice Input's `VERSION` is exported and is the one source; X tests and the two W real-package probes read it instead of literals.
- **Requirements:** none named a version; unchanged. **Design impact:** tests only; the reviewed structure is unchanged. The implementation engineer is told.

### SR-006: evidence decision DEC-003

- **Trigger:** API/E2E asked, on 2026-12-17, where AC-001 and AC-002 run for faster-whisper on Linux.
- **Decision:** DEC-003 (a): a throwaway `e2e/876-sweep` branch on R with a push-only, read-only workflow on `ubuntu-latest`, using synthesized fixtures only. The run and the branch are deleted and both deletions verified, with redacted output kept. Decided by the Solution Designer, on the 853 precedent (DEC-013). No requirement or design change.

### SR-007: the release is required

- **Trigger:** the founder, 2026-12-17: "For this ticket we need to do release thanks write in the requirement".
- **Requirements:** REQ-007 and AC-008 are added, and DEC-002 is Decided. The release is beta (as for 853): the runtime patch, Voice Input with the catalog, and the AutoByteus beta for the Android change. Versions are set at release. Approved by the founder.
- **Design:** Change Sequence step 5 already covers the release; no design change.

### SR-008: the speech detector replaces the `no_speech_prob` rule (CRR-002, Design Impact)

- **Trigger:** CRR-002 (code reviewer's failure-origin review of API-REV-001), W `87e4eee5bf`. F-876-01 and F-876-02: AC-001 failed on MLX (37/44) and Linux faster-whisper (38/44). Unpadded short Chinese answers were dropped by the 0.65 cut; the model missed some unpadded clips raw; MLX looped on 30 s of quiet before speech.
- **Investigation:** a new measured sweep on the Solution Designer's own MLX and faster-whisper environments (`evidence/SR-008/`). This is the second calibration of the same rule, so the rule was re-examined rather than retuned:
  - no cut on the model's signals separates short answers from hallucinations;
  - Silero VAD separates every clip;
  - the full chain is correct on both backends.
- **Requirements:** intended behavior is unchanged. AC-001 adds two long takes, and ASM-001 is updated. Approved by the Solution Designer within the direction; the founder is informed.
- **Design changes:**
  - `SpeechActivity` (Silero VAD v6 via `onnxruntime`, adapted from faster-whisper 1.2.1, MIT) decides speech presence for both backends.
  - The model hears the speech span with 1 s margins, with `condition_on_previous_text=False`.
  - Only the repetition check (`compression_ratio` > 2.4) remains on the model's output.
  - `Backend.warm_up()` loads the model directly.
  - `onnxruntime` is added to both requirements files. The venv stamp now holds the requirements hash; `prepare_guard.bootstrap` refreshes on a mismatch under a lock, and the launchers delegate to it.
  - X `install` calls `prepare` (not `overlay` + `publish`) on a version mismatch, so the Update refreshes the venv.
- **Classification:** Medium / High. It goes back to architecture review.
- **Remaining gaps:** Linux confirmation on the runner (DEC-003); real-world noise beyond the synthetic set (a non-goal).

### SR-009: the license notice ships in the archive; three clarifications (ARCH-REV-003)

- **Trigger:** ARCH-REV-003, Fail (Design Impact) on SR-008 at ef8f42fbf5. AR-005 (Medium): the runtime archive would ship the adapted faster-whisper/Silero code and the Silero model without their MIT notice. Lows L-001 (`install` had no signal), L-002 (worker warm-up and load point unclear) and L-003 (the server's import rule contradicted the composition root).
- **Investigation:**
  - The archive is only the staging folder (R `build-runtime.sh:46-71`), and release/0.4 has no notice file.
  - faster-whisper 1.2.1's LICENSE reads "Copyright (c) 2023 SYSTRAN"; snakers4/silero-vad's LICENSE reads "Copyright (c) 2020-present Silero Team".
  - X `index.mjs` `install` has no signal; `stop` → `clearWork()` aborts the module's `work`; the node calls `stop` on an installing part (server `extension-manager.ts:58,291-302`).
  - The worker's warm-up uses `write_warm_up_clip` and a temporary folder (R `voice_input_worker.py:7,13-29`).
- **Requirements:** unchanged (baseline SR-008).
- **Design changes:**
  - Add `runtime/THIRD_PARTY_NOTICES.md` with the full MIT text and both copyright lines. The build copies it into the archive, and the build test asserts the module, the model and the notice are all in the archive. The module header points to the notice.
  - `install` takes the module's work slot, so `stop` aborts its `prepare`.
  - The worker calls `load()` then `warm_up()`; `write_warm_up_clip` and the worker's `tempfile` use are removed; `load()` is the one load point for the model and the ONNX session.
  - The server's import rule is restated: it composes with `build_backend` and transcribes only through the service.
  - A third design case (R) is added to "Design Cases To Record".
- **Classification:** Medium / High. It goes back to architecture review.
- **ARCH-REV-004 (2026-12-17): Pass** on SR-009, 10/10, with no findings; the reviewer routed it to `/implementation_engineer`. On the reviewer's unscored note, `write_warm_up_clip` was added to the Removal table, to match the file mapping it already followed (editorial; no design change).

### SR-010: chunked decoding for long takes (CRR-004, Design Impact)

- **Trigger:** CRR-004 (code reviewer's failure-origin review of API-REV-002), W `543e4ca5c2`, F-876-03. On the packaged 0.4.1 server, the 50.8 s varied take returned 565 normalized characters for 544 expected on MLX and Linux faster-whisper. The decoder repeats text at the 30 s window seam. Everything else passed.
- **Origin of the miss:** my SR-008 `long.py` counted sentence occurrences, so added text passed. The design's "long takes all correct" row rested on it. This is corrected in the design's evidence rows and the SR-008 README.
- **Investigation:** `evidence/SR-010`, comparing the full text in order:
  - the seam fault reproduces on both backends and in runtime 0.4.0 on MLX;
  - `word_timestamps` trades it for a hallucination;
  - chunks of at most 26 s are exact everywhere on both backends, and limits of 15–28 s give the same results;
  - identical back-to-back repeats collapse with every decode (a model limit, recorded as a risk).
- **Requirements (SR-010 baseline):**
  - AC-001's long takes compare the full text in order and add a varied take with 0.3 s pauses;
  - DEC-001: the founder attached his phone and offered it, so AC-003 also runs on it, with rules that protect his installed app and his audio;
  - approved by the Solution Designer within the direction, and the founder is informed.
- **Design:**
  - `SpeechActivity.chunks(audio)` replaces `span`. Silero segments use `max_speech_duration_s` = 26 and are grouped in order while each chunk stays ≤ 26 s.
  - `Backend` decodes each chunk alone with 1 s margins, then runs `spoken_text` over all chunks' segments; the language is the requested one or the first chunk with text's.
  - Affected sections: Intended Change, Terminology, UC-001/002, DS-001, Backend and SpeechActivity blocks, Interfaces, file rows (`speech_backends`, `speech_activity`, tests, R DESIGN.md), example, tradeoffs, risks and walk.
  - Takes of up to 26 s behave exactly as in SR-008.
- **Classification:** Medium / High. It goes back to architecture review.
- **Remaining gaps:** Linux on the runner (DEC-003) and the physical phone run (DEC-001) belong to API/E2E.
- **ARCH-REV-005 (2026-12-17): Pass** on SR-010, 9.9, with Lows L-004 to L-006 for implementation; routed to `/implementation_engineer` by the reviewer. Residual risk: spacing at chunk joins was not measured.

### SR-011: trim a restarted window's repeated words (own measurement of the ARCH-REV-005 residual risk)

- **Trigger:** measuring ARCH-REV-005's residual risk. The spacing is correct, but faster-whisper repeated a chunk's last words when it restarted a window at a drifted timestamp (`evidence/SR-011`). This is a Design Impact found by the Solution Designer.
- **Investigation** (`evidence/SR-011`):
  - decoding without timestamps fixes restarts but costs Chinese punctuation and script, so it is rejected;
  - cutting at 0.5 s pauses changes nothing, so SR-010's cut is kept;
  - trimming a new window's opening words that repeat the chunk's text (≥ 6 letters or digits) fixes the repeat and never fired on correct text: MLX 56/56, faster-whisper 55/56, the miss being one misheard word;
  - mixed-language takes lose English on every decode, 0.4.0 included (FU-003).
- **Requirements (SR-011 baseline):** AC-001's long-take check measures the pipeline. It checks that nothing is repeated, added or lost, against the model's own reading of each sentence, and lists single misread words as model accuracy. Approved by the Solution Designer within the direction; the founder is informed.
- **Design:**
  - Segments carry their decoding window (`seek`).
  - `spoken_text` works per chunk and applies `repeated_head` (`MIN_REPEATED_CHARS` 6) to a segment that opens a new window; the chunks are joined in order.
  - Affected sections: Intended Change, DS-001, the Backend block, Interfaces, the `speech_backends` and test file rows, the example, risks and evidence rows.
- **Classification:** Medium / High. It goes back to architecture review.
- **Evidence decision (same day):** API/E2E's request for API-08 (physical AC-003) is decided as "arrange a safe environment" under DEC-001. The founder has been asked for a playback window.
- **ARCH-REV-006 (2026-12-17): Pass** on SR-011, 9.9, with L-007 (no partial-trim test) and L-008 (mapping examples had two-field tuples) for implementation, routed to `/implementation_engineer` by the reviewer.
- **SR-011 amendment (same day):**
  - The design takes up the reviewer's suggestion: for text with spaces, a repeated run must start at a word start in `before`, so a word the speaker said is never cut in half.
  - The spec fixes L-007 and L-008 and aligns with the round-5 fixes already in R `d58bb5e` (L-004 language wording; L-005 split tests on score sequences; R DESIGN.md `:60`, `:79`).
  - The implementation engineer is informed directly. This tightens the trim only (it can trim less, never more), and the measured takes are unaffected: the only trim that fired began at a word start.

- **DEC-001 playback window (2026-12-17):** the founder confirmed: "Let me just plug in my phone again ... you can whatever testing can be done. Yeah no worries. Can do all kinds of testing." The phone is reconnected. API/E2E may unmute the Mac for playback and restore it afterwards (it was output 0, muted). Sent to API/E2E.
- **DEC-001 fallback (2026-12-17, 19:28 CET):** the Solution Designer decided option b for API-08. Xiaomi requires the owner to grant RECORD_AUDIO to the test app; the founder was asked twice, and the grant was still pending when the round ended. The physical microphone path is deferred to the founder's use after release. The test apps were uninstalled, the beta was untouched and the Mac's sound was left muted (`evidence/API-08.log`, API-REV-003, CRR-007). It is an accepted risk: low, because the fix acts on the server and on all-zero takes, both proven off-device.
