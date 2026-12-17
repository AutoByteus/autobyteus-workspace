# Handoff: autobyteus-876, Architecture Design Complete

- **Package:** `android-dictation-no-speech-876`, SR-003.
- **Task:** autobyteus-876 (High), Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
  - The Task: "Android dictation repeatedly reports 'No speech detected' after recording spoken input".
  - Requested by `/project_task_manager`. The founder approved the investigation and the fix.
  - Constraints: no personal audio collection, no live system changes, and no release without approval. The screenshots are private.
- **Status:**
  - Requirements: Approved (SR-003), by the Solution Designer within the direction; the founder is informed.
  - Design: Ready.
- **Classification:** `task_size` Medium, `architectural_risk` High. Three repositories; it changes what "no speech" means on both backends and removes faster-whisper's VAD; there is a release chain. → `/architecture_reviewer`.
- **Workspace:**
  - Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876`.
  - Branch: `codex/android-dictation-no-speech-876`, based on `origin/personal` at ec69b5d018. Docs commit: `680fa32a01`.
  - Code in other repositories: R `autobyteus-voice-runtime` at `origin/release/0.4` (b017a890e5), and X `autobyteus-extensions` at `origin/main` (2fef20f). Both are read-only so far; implementation branches from them.

## Documents

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/`.

| File | What it holds |
| --- | --- |
| `requirements-doc.md` | UC-001 to UC-006, REQ-001 to REQ-006, AC-001 to AC-007, DEC-001 and DEC-002 |
| `investigation-notes.md` | The real route, the log correlation and the measurements |
| `design-spec.md` | The design |
| `solution-revision-record.md` | SR-001 to SR-003 |
| `follow-ups.md` | FU-001 and FU-002 |

## The cause

- **What fails.** Runtime 0.4.0 discards audio whose whole-clip RMS is below 120 before the model runs.
- **Why Android speech fails it.** Android's `VOICE_RECOGNITION` capture is calibrated low with gain control off (CDD §5.4.2), so normal speech with pauses falls under the line.
- **Evidence.** Measured with synthesized speech at CDD level (`gate.py`, `model.py`, `segments.py`, `short.py`, `sweep.py`). The founder's audio was not collected; his attempts correlate with 5 s requests answered `ok` in the Mac's metadata log.

## The design

- **A runtime patch release** (from `release/0.4`; its version is set at release):
  - One no-speech rule, in `Backend`: audio under 0.15 s → empty; otherwise, segments with `no_speech_prob` > 0.65 or `compression_ratio` > 2.4 are dropped.
  - The RMS gate, `pcm_rms`, `is_probable_no_speech`, faster-whisper's `vad_filter` and the `warm_up` keyword are removed.
  - Log outcomes become `transcribed`, `no-speech` and `models`.
  - Requirements files are unchanged.
- **A Voice Input release:** pins the new runtime through its `VERSION`.
- **Android:** `VoiceRecorder` reports a take of 1 s or more made only of exact zeros as `MICROPHONE_UNAVAILABLE`, and sends nothing.

## Please check especially

- Removing faster-whisper's VAD in favour of the shared rule. Its thresholds are verified on a Linux runner at validation; a failure returns a Design Impact.
- The 1 s bound on the Android silent take.
- The `spoken_text` join (`""`), which also changes faster-whisper's Chinese spacing.

## Open items

- DEC-001: a physical Android phone is a gap; the founder's own use after release closes it.
- DEC-002: the release needs the founder's approval at delivery.
- FU-001 and FU-002 are sent when the ticket leaves the team.

## Route

Architecture review per `get_handoff_rules`: `/architecture_reviewer`, sent 2026-12-17.

## Round 2: after ARCH-REV-001 (Fail), SR-004

- **AR-001, adopted as proposed.** Voice Input's `install` overlays the runtime at Update when `installation.json.runtimeVersion !== VERSION`, keeping `.venv` and `models/`. This is DS-005, with the Persisted Data decision written out, X tests, and a walk.
- **AR-002, fixed differently from the suggestion.** Android ends a silent take as `recordingEnded` with the existing reason `INTERRUPTED`; there is no `recordingFailed` after start, and no web source change.
  - The page already handles it with stop pending and at the limit (`shellVoiceCapture.ts:59-65`, `voiceInputStore.ts:205,271-275`). The walk is in the Design Walk.
  - A web `recordingFailed` change, or a new reason, would still hang the pages of older nodes, because their bridge drops unknown values (`shellBridge.ts:158-161`).
  - A web store test pins the path.
  - The visible text is now "Recording was interrupted, for example by a call. Nothing was sent." (REQ-003, SR-004, approved within the direction).
- **Residual risks:**
  - The Linux runner exists (R workflow `ubuntu-latest`, `workflow_dispatch`).
  - AC-001 now has two 45 s takes.
- **Proposed design cases:** listed at the end of `design-spec.md`. They wait for the founder's agreement to change the projects' DESIGN.md files.
- **Route:** back to `/architecture_reviewer`, 2026-12-17.

## Round 3: SR-008, after CRR-002 (Design Impact)

- **What failed:** the SR-003 rule (`no_speech_prob` ≤ 0.65) dropped unpadded short Chinese answers on both backends (API-03 and API-04, CRR-002 F-876-01 and F-876-02), and MLX looped on a long take with 30 s of quiet first.
- **What was measured** (`evidence/SR-008/README.md`; own environments; synthesized audio only):
  - no cut on the model's signals separates short answers from hallucinations;
  - Silero VAD v6 separates 86/86 speech clips from 0/19 noise clips;
  - the new chain is correct on every clip and long take on both backends.
- **New design:**
  - a speech detector (`SpeechActivity`) for both backends, the model on the speech span with 1 s margins, and only the repetition check on the model's output;
  - `onnxruntime` is added, and the venv stamp becomes a requirements hash, so installed venvs are refreshed;
  - X `install` calls `prepare` at Update.
- **Please check especially:**
  - DS-006 (the bootstrap lock and the hash);
  - the warm-up bypass;
  - the adapted third-party code and model with their notice;
  - the Update path through `prepare`.
- **Route:** back to `/architecture_reviewer`, 2026-12-17.

- **Sent:** 2026-12-17 to `/architecture_reviewer` (run architecture_reviewer_1ac68040fe614b05b08ff5c51a313119), at 2a3f850b40.

## Round 4: SR-009, after ARCH-REV-003 (Fail)

- **AR-005, fixed:**
  - `runtime/THIRD_PARTY_NOTICES.md` holds the full MIT text with "Copyright (c) 2023 SYSTRAN" (faster-whisper `vad.py`) and "Copyright (c) 2020-present Silero Team" (Silero VAD code and model).
  - `build-runtime.sh` copies it into the staging folder beside the model, and `tests/build-runtime.test.mjs` asserts it is in the archive.
  - The `speech_activity.py` header points to it, and the "or" alternative is gone.
- **L-001:** `install` takes the module's work slot (`clearWork()`, a new `AbortController`), so `stop`, which the node calls on an installing part, aborts its `prepare`. The slot is cleared at the end when it still holds its own controller. The lifeline stays the backstop.
- **L-002:** the worker calls `backend.load()` then `backend.warm_up()`. `write_warm_up_clip` and the worker's `tempfile` use are removed. `load()` is the one load point for the model and the ONNX session.
- **L-003:** the server is the composition root and may import `build_backend` only to compose. It transcribes, loads and unloads only through `TranscriptionService`.
- **Sent:** 2026-12-17 to `/architecture_reviewer` (run architecture_reviewer_1ac68040fe614b05b08ff5c51a313119), at 2d3105cd96.

## Round 5: SR-010, after CRR-004 (Design Impact)

- **What failed:** on the 50.8 s varied take, one decode over the whole speech span repeated 21 characters at whisper's 30 s window seam, on both backends (API-03/04). My SR-008 check counted sentences and could not see it.
- **What was measured** (`evidence/SR-010/README.md`; full ordered text):
  - the seam fault also adds or loses words elsewhere, and runtime 0.4.0 has it on MLX;
  - word timestamps fix it but hallucinate;
  - chunks of at most 26 s, each decoded alone, are exact on every varied take on both backends, with limits of 15–28 s alike.
- **Design delta:**
  - `SpeechActivity.chunks(audio)` replaces `span(audio)`: Silero with `max_speech_duration_s` = 26, consecutive segments grouped while the chunk is ≤ 26 s.
  - `Backend.transcribe_pcm16` decodes each chunk with 1 s margins; `spoken_text` runs over all segments in order; the language is the requested one or the first chunk with text's.
  - Takes of up to 26 s behave exactly as in SR-008, so the short-answer and noise results stand.
- **Requirements (SR-010):** AC-001's long takes compare the full text in order, and AC-003 adds the founder's phone (DEC-001).
- **Please check especially:**
  - the chunk boundary rule (a forced cut inside speech with no 100 ms pause);
  - the language and join rule across chunks;
  - that the tests and R `DESIGN.md` rows say enough.
- **Sent:** 2026-12-17 to `/architecture_reviewer` (run architecture_reviewer_1ac68040fe614b05b08ff5c51a313119), at 1719fcea49.

## Round 6: SR-011, a restarted window inside a chunk (my measurement of ARCH-REV-005's residual risk)

- **Spacing at chunk joins** is measured and correct (`evidence/SR-011/join.txt`).
- **New fault:** inside a ≤ 26 s chunk, faster-whisper ended a window at a drifted timestamp and decoded the tail again, writing "yesterday's meeting." twice (`diag2.py`).
- **Choice:**
  - no-timestamp decoding is rejected, because it drops Chinese punctuation and sometimes writes traditional characters;
  - phrase-pause cuts change nothing;
  - adopted: `repeated_head`. A segment that opens a new decoding window (its `seek` differs from the previous segment's in the chunk) loses its longest opening run equal to the end of the chunk's text, when that run is ≥ 6 letters or digits.
  - Result: MLX 56/56, faster-whisper 55/56 (the miss is one misheard word); the trim never fired on correct text.
- **AC-001 long takes:** the check measures repeats, additions and losses against the model's own per-sentence reading; single misread words are listed as model accuracy.
- **FU-003:** mixed-language takes (pre-existing, also on 0.4.0).
- **Please check especially:**
  - that the window key (`seek`) is a library fact on both;
  - that the trim stays within a chunk;
  - the minimum of 6;
  - the test row.
- **Sent:** 2026-12-17 to `/architecture_reviewer` (run architecture_reviewer_1ac68040fe614b05b08ff5c51a313119), at b118bfb158; heads-up to `/implementation_engineer`.
