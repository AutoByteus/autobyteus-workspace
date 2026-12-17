# Design Spec: autobyteus-876

## Solution And Approval Basis

- **Current solution revision ID:** SR-011. Revised after ARCH-REV-001 (Fail: AR-001 and AR-002), after CRR-002 (Design Impact: the segment rule failed AC-001 on both backends; SR-008), after ARCH-REV-003 (Fail: AR-005, L-001 to L-003; SR-009), after CRR-004 (Design Impact: the 30 s window seam on long takes; SR-010), then after the Solution Designer's own measurement of ARCH-REV-005's residual risk (a second window inside a chunk; SR-011).
- **Approved requirements baseline:** `requirements-doc.md` SR-008. The Solution Designer approved it within the direction: the founder approved the investigation and the fix in Task autobyteus-876. The founder is informed.
- **Behavior-defining supplements:** none.
- **User approval of the design:** not required. The direction does not ask for it, and no contract decision needs the founder (no migration, no deletion).
- **Design status:** Ready.
- **Canonical investigation notes:** `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/investigation-notes.md`.
- **Authorities read** (design reading gate):
  - `references/design-principles.md` and `references/design-examples.md`, read 2026-12-17;
  - W `DESIGN.md` (this worktree), read 2026-12-17;
  - R `DESIGN.md` at `origin/release/0.4`, lines 45–75, read 2026-12-17. It says "The backends share one no-speech rule"; this design keeps that rule and moves it.
  - X `DESIGN.md` was read for 853 and is unchanged since `2fef20f`. The X change here is a version pin.
- **Project design-principle conflicts:** none. R's DESIGN.md asks for one shared no-speech rule, but the current code has two: the RMS gate (`silent()`) and faster-whisper's `vad_filter`. This design brings it back to one: a speech detector (Silero VAD) and a repetition check, shared by both backends through `Backend`.

## Current-State Read

Dictation from the Android app reaches the AutoByteus transcription server as a 16 kHz mono PCM16 WAV.
- **The gate.** Before the model runs, `TranscriptionService.transcribe` calls `silent()`, which answers empty text when the clip is shorter than 0.15 s or its whole-clip RMS is below 120 (R `transcription_service.py:53-55`, `speech_backends.py:43-51`).
- **What follows from empty text.** Voice Input maps any empty text to `noSpeech` (X `index.mjs:301`), and the page shows "No speech detected." (W `voiceInputStore.ts:248-252`).
- **Why Android speech fails it.** Android's `VOICE_RECOGNITION` capture is calibrated low and has gain control off (CDD §5.4.2). Normal speech at 60–65 dB SPL, with the usual pause before and after, falls under the gate. The model reads the same clips correctly (investigation-notes, `gate.py`, `model.py`).
- **No speech is decided in three places:**
  - the RMS gate in the service;
  - the same gate in the stdin worker (`voice_input_worker.py:105`);
  - faster-whisper's Silero VAD (`speech_backends.py:175`), on Linux and Windows only.
- **The log can't tell outcomes apart.** The server's metadata line logs `ok` for a transcript, for "no speech" and for a status check (`transcription_server.py:87,108`).
- **A silenced microphone looks like silence.** On the phone, a capture that gives only zeros is sent like any other take and comes back as "No speech detected."
- **After start, a take ends only by `recordingFinished` or `recordingEnded`.** `recordingFailed` is handled only before start (W `shellVoiceCapture.ts:46-50`). `recordingEnded` with `INTERRUPTED` already ends a take cleanly, with stop pressed or at the limit (`shellVoiceCapture.ts:59-65`, `voiceInputStore.ts:205,271-275`). The bridge accepts only `BACKGROUND` and `INTERRUPTED` (`shellBridge.ts:158-161`).
- **An Update keeps the installed runtime.** On a node already on Voice Input 2.0.x, `install(ctx)` returns early (X `index.mjs:484-486`), and `start` uses the installed runtime record without checking its version (`:409`). Only `overlay` installs a runtime version (`:123-135`), and it runs only from Prepare or the 1.0 carry-over. So a new runtime pin alone does not reach the founder's Mac.

## Task Size And Architectural Risk (Mandatory)

- **Task size:** Medium.
- **Size rationale:**
  - **Three repositories.** In R, four runtime files, one new module with its model file, the bootstrap guard, both launchers, both requirements files, the build script and their tests. In X, the version pin and the Update path in `install`, with tests. In W, one Android file, its tests, and one web store test.
  - **Two releases.** A runtime patch release and a Voice Input release; the Android change ships with the next AutoByteus release. Version numbers are decided at release (see Versions).
  - **One new owner** (`SpeechActivity`), adapted from an existing library; no new contract shape beyond the stamp's content.
- **Architectural risk:** High.
- **Risk rationale:**
  - It changes what "no speech" means on every node that uses the AutoByteus server, on both backends: MLX on macOS, and faster-whisper on Linux and Windows.
  - It replaces faster-whisper's built-in VAD with one Silero VAD for both backends. That adds `onnxruntime` to the MLX requirements, so installed environments must be refreshed at Update.
  - It adds a dependency and changes how every installed venv is refreshed.
  - The chain is measured on MLX and on faster-whisper on macOS CPU; Linux is confirmed in validation (DEC-003).
  - A wrong rule either invents words on noise or drops speech, for every user. SR-003's rule already failed once.
- **Escalation trigger:** any of these returns a Design Impact to the Solution Designer.
  - faster-whisper on a runner invents words for an AC-002 clip, or drops an AC-001 clip.
  - The MLX or faster-whisper run of AC-001 and AC-002 on the release build does not match `evidence/SR-008/pipe-*.tsv`.
  - An updated node fails to start because its venv was not refreshed.
  - The Android emulator shows a working microphone that delivers 1 s or more of exact zeros.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | R `speech_backends.py:33-71`, `transcription_service.py:53-55`, `voice_input_worker.py:105` | The RMS gate is applied in the service and in the stdin worker | Move the rule into `Backend` and remove the gate | — |
| Code | R `speech_backends.py:171-183` | faster-whisper is called with `vad_filter=not warm_up`; MLX has no VAD | One speech detector for both backends, owned by R (`speech_activity.py`); `vad_filter` removed | — |
| Probe (superseded in SR-008) | `segments.py`, `short.py`, `sweep.py` (investigation-notes) | Measured with 0.5 s and 2 s pauses only. Speech up to 0.54 and noise from 0.77 suggested a `no_speech_prob` cut at 0.65 | Rejected in SR-008: it failed unpadded short answers (CRR-002) | — |
| Probe, SR-008 | `evidence/SR-008/out-*.tsv` (`sweep2.py`, `analyze.py`) | Unpadded short Chinese answers reach `no_speech_prob` 0.856 (MLX) and 0.842 (faster-whisper), while the low-repetition hallucinations ("Thank you.", "you") sit at 0.81–0.87 with `avg_logprob` −0.87 to −0.98, as do real answers. No rule on the model's signals separates them with margin | The model's signals are not used to decide whether there was speech | — |
| Probe, SR-008 | `evidence/SR-008/out-vad.tsv` (`vad.py`) | Silero VAD v6 (faster-whisper 1.2.1's model and code, default options): speech in 86/86 speech clips, including every unpadded short answer at 60 dB; none in 0/19 noise clips | The speech detector decides whether there is speech | Real-world noise beyond the synthetic set |
| Probe, SR-008 | `evidence/SR-008/pipe-*.tsv`, `long-*.txt` (`pipeline.py`, `long.py`) | Short clips and noise: the chain is correct on both backends. The 1 s zero margin fixes MLX's unpadded "好" at 60 dB. VAD cost ≤ 45 ms per 10 s. Correction (CRR-004): `long.py` counted each sentence's occurrences, which passes when text is added, so its "all correct" for the long takes was not established | The chain and its constants for takes up to 26 s | faster-whisper on Linux: confirmed by API/E2E (DEC-003) |
| Probe, SR-010 | `evidence/SR-010/long2-*.tsv` (`long2.py`; full normalized text compared in order) | One decode over the whole span fails at whisper's 30 s window seam on both backends: the 50.8 s varied take gains 21 characters (MLX and faster-whisper, matching API-03/04), and on MLX a 44 s take with 0.3 s pauses loses "remember". Runtime 0.4.0 also fails on MLX (638/544 characters), so the seam fault predates this ticket. `word_timestamps=True` fixes the seam but adds "Thank you for watching" at 60 dB on faster-whisper. Chunks of at most 26 s, each decoded alone, are exact on every varied take on both backends: 50.8 s, 44 s with 0.3 s pauses, about 100 s of 24 sentences, 60 dB, a 12 s pause, 30 s of quiet first, a short sentence | Chunked decoding, `MAX_CHUNK_SECONDS` = 26 | — |
| Probe, SR-010 | `evidence/SR-010/long2-maxs.tsv` | Chunk limits of 15, 20 and 28 s give the same exact results on every varied take on both backends | 26 s is not a knife-edge value; it keeps 26 + 2 × 1 s under the 30 s window | — |
| Probe, SR-011 | `evidence/SR-011/chunk2-*.tsv` (`chunk2.py`; 7 noise seeds, 56 long takes per backend) | Inside a chunk of at most 26 s, faster-whisper sometimes ends a window at a drifted timestamp and decodes the tail again. It wrote "yesterday's meeting." twice (`diag2`), and once it misheard one word at such a restart. Removing a new window's opening words that repeat the chunk's text (≥ 6 letters or digits) fixes the repeat, and never fired on correct text. Cutting chunks at 0.5 s pauses instead of SR-010's rule changes nothing. With the trim: MLX 56/56 and faster-whisper 55/56 exact, the miss being one misheard word | `repeated_head` at window starts; SR-010's cut rule kept | — |
| Probe, SR-011 | `evidence/SR-011/chunknt-*.tsv`, `punct.txt`, `script.txt` | Decoding without timestamps (faster-whisper's batched default) also removes restarts, but on long Chinese takes with normal pauses it drops all punctuation (12 marks to 0 on both backends), and with short pauses it wrote 2 of 6 takes in traditional characters | Timestamps stay on | — |
| Probe, SR-011 | `script.txt` (mixed English/Chinese take) | A take that switches language between sentences loses the English on every decode, runtime 0.4.0 included | Out of scope: FU-003 | — |
| Probe, SR-010 | `long2-*.tsv` (one sentence repeated 10 times in 45 s; a Chinese sentence 7 times in 40 s) | Every decode loses most repeats, runtime 0.4.0 included: the model collapses identical audio repeated back to back, and repeated text compresses above 2.4 | A known model limit, not a regression; not dictation (see Risks) | — |
| Code | R `prepare_guard.py:60-67`, `voice-input-worker.sh:52-54`, `voice-input-worker.cmd:54-57`, `scripts/build-runtime.sh:49-53` | The venv is built once and marked by an empty stamp. The launchers skip bootstrap whenever the stamp exists, so a new requirement never reaches an existing venv. The build copies a fixed module list | The stamp records the requirements hash and bootstrap refreshes on a mismatch; the build adds the new module and asset | — |
| Code | X `index.mjs:156-177` (`prepare`) | `prepare` = overlay + the runtime's guarded `prepare` (bootstrap, model check) + publish | `install` at Update calls `prepare`, so the venv refresh happens during Update with progress | — |
| Probe | `model.py` | Zeros and σ 3 noise give empty text with the model alone | The too-short rule (< 0.15 s) stays only to avoid calling the model on nothing | — |
| Library | mlx-whisper 0.4.3 `transcribe()` returns `segments` dicts with `compression_ratio` and `text`; faster-whisper's `Segment` has the same fields. faster-whisper 1.2.1 requires `onnxruntime>=1.14,<2` and ships Silero VAD v6 (MIT) | Both backends expose the repetition signal; the VAD's dependency is already on the faster-whisper side | — | — |
| Code | R `transcription_server.py:76-124` | `outcome` is set by `send_json`/`fail`. `GET /v1/models` and POST 200 both say `ok` | New outcomes `transcribed`, `no-speech` and `models` | — |
| Code | X `index.mjs:199-202` | Voice Input passes request lines to `extension.log` unparsed; nothing reads `outcome` | The log values can change without an X code change | — |
| Code | X `index.mjs:13`; `tests/voice-input.test.mjs:46,284,312` | Voice Input pins runtime `0.4.0`, and its tests repeat the literal | Set the new version in `VERSION` only; tests read it | — |
| Code | W `VoiceRecorder.kt:7-40,52-78`; `VoiceRecordingCoordinator.kt:52-83` | `VoiceWav` buffers samples. `VoiceRecorder` reports `onFinished` or `onFailure`, and the coordinator maps `MICROPHONE_UNAVAILABLE` to `recordingFailed` (before start) and `INTERRUPTED` to `recordingEnded` (after start, `:77`) | Detect a silent take in `VoiceRecorder` and end it as `INTERRUPTED` | — |
| Screenshot, 13:18 | investigation-notes | On the Mac node, during screen casting, the phone already reports "microphone unavailable" when it cannot open the microphone | The same code and text fit a silenced capture | — |
| Code (AR-001) | X `index.mjs:409,482-491`; W `extension-manager.ts:467-482` | `install` keeps the old runtime on 2.0.x nodes. The server runs `install` from the staged package before the swap, and a throw keeps the old package | `install` overlays the runtime when the record's version differs | — |
| Code (AR-002) | W `shellVoiceCapture.ts:46-65`, `voiceInputStore.ts:204-205,227-275`, `shellBridge.ts:158-161` | `recordingFailed` after start hangs the store; `recordingEnded INTERRUPTED` ends cleanly in both cases; unknown reasons are dropped by older pages | Android reports a silent take as `recordingEnded INTERRUPTED`; no web or bridge change | — |
| Workflow | R `.github/workflows/release-voice-runtime.yml:27,64-80` | `ubuntu-latest` and `windows-latest` runners, `workflow_dispatch` | The faster-whisper check runs there | — |
| Grep | W, all of `autobyteus-*` except `tickets/` | No product starts the runtime's stdin `serve` mode; Voice Input 2 uses `serve-http` (X `index.mjs:182`) | Update the worker minimally; removing the mode is FU-002 | — |

## Intended Change

- **A speech detector decides "no speech".** Silero VAD finds where the speech is in the recording. With none, the answer is empty and the model is not called. Otherwise the speech is cut into chunks of at most 26 s at pauses the detector finds. The model hears each chunk alone, with 1 s of silence added each side, so no chunk crosses whisper's 30 s window. Segments that loop (`compression_ratio` > 2.4) are dropped. Inside a chunk, whisper sometimes starts a second decoding window at a drifted timestamp and writes the last words again; such a window's opening words are removed when they repeat the chunk's text so far (at least 6 letters or digits). The chunks' text is joined in order. (SR-011: `evidence/SR-011`.) (SR-010: one decode over the whole span repeated or lost words at the 30 s window seam on both backends; `evidence/SR-010`.) There is one rule in `Backend` and one detector, `SpeechActivity`, shared by MLX and faster-whisper. (SR-008: this replaces SR-003's rule on the model's `no_speech_prob`, which measurement showed cannot separate short answers from hallucinations.)
- **The log names each outcome.** The server's metadata line says `transcribed`, `no-speech` or `models`.
- **Android reports a silent capture as an interruption.** A take of 1 s or longer that is all exact zeros ends as `recordingEnded` with `INTERRUPTED`, and nothing is sent.
- **The Update brings the new runtime and its environment.** At Update, Voice Input's `install` runs `prepare` when the installed record's `runtimeVersion` differs from the pinned one. That overlays the runtime and refreshes the venv, because the runtime's bootstrap now notices changed requirements. The model is kept.

## Change Scope (Mandatory)

- **In scope:** UC-001, UC-003 and UC-005; UC-002 and UC-004 re-verified; UC-006 preserved. The areas changed:
  - R's no-speech rule with its new speech detector, service, server log outcomes and stdin worker; the runtime's bootstrap (requirements hash), launchers, requirements and build;
  - X's runtime pin and its Update path (`install`);
  - W's Android recorder, and one web store test for the existing end path.
- **Derived consumers:**
  - **`installation.json`'s `runtimeVersion`** is now read at Update by `install`. `start` and Prepare are unchanged.
  - **The venv's stamp** is read and written only by `prepare_guard.bootstrap`; the launchers stop reading it.
  - **The metadata line's `outcome`** is read only by people reading `extension.log`; Voice Input passes it through unparsed (X `index.mjs:202`). Decision: no consumer change.
  - **The stdin worker's `noSpeech`** has no product consumer (FU-002). Decision: it now means "empty text".
- **Deliberately left alone:**
  - The web store, the shell capture, the bridge and their texts. The existing `recordingEnded INTERRUPTED` path covers the silent take on every node version.
  - Voice Input's `send()`: `noSpeech: !text` stays right.
  - The C-3 HTTP answer.
  - iOS: FU-001.
  - The speech model and the libraries' own decoding defaults, apart from `condition_on_previous_text=False` on both backends.
  - Voice Input 1.0 and runtime 0.3.x.
  - The phone's microphone-open path (`DeviceMicrophoneInput`, audio focus): it already reports an unavailable microphone correctly, as the 13:18 screenshot shows.
- **Follow-ups:**
  - FU-001: check on a real iPhone whether a capture can be silenced without an interruption.
  - FU-002: the runtime's stdin `serve` mode has no consumer since Voice Input 2.0.

## Terminology

- **Speech chunk:** a range of the recording from the start of one speech segment that Silero VAD v6 finds to the end of a later one, at most 26 s (`MAX_CHUNK_SECONDS`). The options are faster-whisper 1.2.1's defaults (threshold 0.5, 2 s minimum silence, 400 ms padding), plus `max_speech_duration_s` = 26, so a longer stretch of speech is split at its last pause of at least 100 ms. Consecutive segments join one chunk while the chunk stays within 26 s; the pauses between them stay in the chunk. No chunks means no speech.
- **Model margin:** 1 s of zeros added before and after each chunk, before the model. 26 s + 2 × 1 s stays under whisper's 30 s window.
- **Repetition check:** a model segment is dropped when its `compression_ratio` is above 2.4 (whisper's own threshold for looping output).
- **Requirements stamp:** the venv's `.bootstrap-complete` file, now holding the sha256 of the requirements file it was built from.
- **Too short:** audio under 0.15 s. It is answered with empty text without calling the model.
- **Silent take (Android):** a take of at least 1 s (16,000 samples) in which every sample is exactly zero.
- **Runtime refresh at Update:** `install` runs `prepare` (overlay, guarded bootstrap and model check, publish) when the installed record's `runtimeVersion` is not `VERSION`.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path / Lifecycle (Evidence) | Target Production Path / Lifecycle | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Recorder → page → N-2 → Voice Input `send()` → server → service `silent()` → **empty** → "No speech detected" | The same up to the service → `Backend.transcribe_pcm16` → `SpeechActivity.chunks` finds speech → the model on each chunk plus margins → repetition check → the chunks' text in order → the draft. On a node updated from 2.0.x, the Update installs the new runtime and refreshes its venv first (DS-005) | DS-001, DS-005 |
| UC-002 | Passing through | As above; the gate answers empty | `SpeechActivity.chunks` finds no speech → empty without the model → "No speech detected" | DS-001 |
| UC-003 | Changed | An all-zero take is sent; the gate answers empty → "No speech detected" | `VoiceRecorder` sees a silent take → `onFailure(INTERRUPTED)` → `recordingEnded INTERRUPTED` → `shellVoiceCapture` rejects a pending finish and calls `onEnded` → `endDictation` → "Recording was interrupted, for example by a call. Nothing was sent."; nothing is sent | DS-003 |
| UC-004 | Passing through | Takes are independent: one `Attempt` and one `VoiceRecorder` per take (W `VoiceRecordingCoordinator.kt`); the service is FIFO | Unchanged | DS-001, DS-003 |
| UC-005 | Changed | `do_POST` `finally` → stderr line with `outcome: ok` → `extension.log` | The same line with `transcribed`, `no-speech` or `models` | DS-002 |
| UC-006 | Passing through | Desktop and iPhone use DS-001 from their own recorders; third-party providers do not reach R | Unchanged apart from the new rule | DS-001 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876-probe/` (not committed) | The measurement environments, models and synthesized clips | REQ-001, REQ-002; AC-001, AC-002 | The source of `evidence/SR-008/`. Their clip recipe (CDD-level scaling) is the recipe for AC-001 and AC-002 | Disposable; deleted at ticket end |
| `tickets/in-progress/android-dictation-no-speech-876/evidence/SR-008/` | The SR-008 scripts and their outputs (no audio) | REQ-001, REQ-002; AC-001, AC-002 | The evidence for the speech detector, the margin and the repetition check | Committed |

## Task Design Health Assessment (Mandatory)

- **Change posture:** Bug Fix.
- **Current design issue found:** Yes.
- **Structural triggers that fire:**
  - **One fact decided in several places.** "Is this no speech?" is decided by `silent()` in the service, `is_probable_no_speech` in the worker, and `vad_filter` in one backend (R `transcription_service.py:54`, `voice_input_worker.py:105`, `speech_backends.py:175`). Response: one owner, `Backend`, applying one rule for both backends and both entries.
  - **A policy based on the wrong signal.** Loudness is not a speech signal (`window.py`, `segments.py`), and SR-008 measured that the model's `no_speech_prob` is not one either for short answers (`evidence/SR-008`). Response: a trained speech detector (Silero VAD) decides speech presence; the model's repetition signal only removes looping output.
  - **A dependency that cannot reach installed environments.** The venv is built once and never refreshed (R `prepare_guard.py:60-67`, launchers). Response: the stamp records the requirements hash, bootstrap refreshes on a mismatch, and the Update runs `prepare`.
  - **Ruled out:**
    - persisted data: only the venv's stamp changes meaning (see Persisted Data);
    - API shape: C-3 and N-2 are unchanged;
    - file placement: every change sits in its existing owner.
- **Deliberate deviations from a principle:** none.
- **Root cause classification:** Duplicated Policy Or Coordination, with a wrong rule.
- **Refactor needed now:** Yes: the rule moves into `Backend` with a new owner for speech detection (`SpeechActivity`), the dead gate is removed, and the stamp check moves from both launchers into `prepare_guard.bootstrap`.
- **Evidence:** above.
- **Design response:** Ownership Map and Removal Plan.
- **Refactor rationale:** fixing the gate in place would leave three rules and a level threshold that no single value can make right.
- **Intentional deferrals:** FU-001 and FU-002, described in Change Scope.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- **Contract location:** this section. R's DESIGN.md describes the metadata line and is updated to match.
- **Shown to the user:** not needed. The only changed shape is a log line's value set; no stored data and no product message changes.

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Request metadata line | R stderr → X `extension.log` | `outcome` | Was `ok`, `refused-key`, `too-large`, `unsupported-audio`, `busy` or `failed`. Now `ok` is replaced: `transcribed` (POST 200, non-empty text), `no-speech` (POST 200, empty text), `models` (`GET /v1/models` 200) | R `transcription_server.py` `Handler` | People reading `extension.log` |
| C-3 answer | R → X over HTTP | `text`, `language` | Unchanged. Empty `text` means no speech. `language` is left out when no speech | R | X `send()` |
| N-2 `recordingEnded` | Android → page | `reason` | Unchanged set (`BACKGROUND`, `INTERRUPTED`). `INTERRUPTED` now also covers a silent take | W `VoiceRecordingCoordinator` | W `shellBridge`, `shellVoiceCapture`, `voiceInputStore` |
| `installation.json` | X data folder (persisted) | `runtimeVersion` | Unchanged shape. Now also read at Update to decide the runtime refresh | X `overlay` → `publish` | X `start`, now also `install` |
| Stdin worker reply | R stdout | `noSpeech` | Now `text == ""` (too short, no speech chunks, or every segment looped) | R `voice_input_worker.py` | No product consumer (FU-002) |
| Requirements stamp | R `<runtime>/.venv/.bootstrap-complete` (persisted) | content | Was empty (presence only). Now the sha256 of `requirements-<backend>.txt` the venv was built from | R `prepare_guard.bootstrap` | R `prepare_guard.bootstrap` only |

- **Identities and relationships:** none new.
- **Invariants:**
  - Every metadata line has exactly one outcome.
  - `no-speech` lines carry `seconds`. A 0-frame recording logs `seconds: 0, outcome: no-speech`, which is now distinct from a status check (`models`).
- **Examples:**
  - `{"type":"request","at":"2026-12-17T11:48:48+00:00","from":"10.0.100.162","seconds":5.3,"outcome":"no-speech"}`
  - `{"type":"request","at":"…","from":"10.0.100.162","seconds":5.3,"outcome":"transcribed"}`
  - `{"type":"request","at":"…","from":"10.0.100.162","seconds":0,"outcome":"models"}`

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-001 | POST with speech | WAV | `{text}`; line `transcribed` | Yes |
| UC-002 | POST with silence or noise | WAV | `{text:""}`; line `no-speech` | Yes |
| UC-005 | Status check | — | line `models` | Yes |
| UC-005 | Refusals: 401, 413, 400, 503, 500 | — | Unchanged outcomes | Yes |
| UC-003 | Silent take on the phone, stop pressed or at the limit | Samples | `recordingEnded INTERRUPTED`; nothing sent, so no line | Yes, including older node pages |
| UC-001 | Update from 2.0.x with an older runtime record | `installation.json`; the stamp | Runtime files; the venv refreshed (`onnxruntime` added on MLX); the stamp at the new hash; a record at `VERSION`; `models/` kept | Yes |
| UC-001 | Update when offline, or with no asset for `VERSION` | `installation.json` | Nothing; `install` throws and the old package stays | Yes |

- **Checks run:** nothing parses `outcome` (X `index.mjs:202`, grep). The stamp is read only by `prepare_guard.py` and the two launchers (grep of R), and the launchers stop reading it.
- **Contract changes the validation caused:** none.

## Persisted Data / State Transition Decision

- **Stored subject:** Voice Input's installed runtime: `runtime/` program files and `installation.json` `{runtimeVersion, backendKind, entrypoint, modelId}`, one per node; `runtime/.venv` with its stamp; and `models/`.
- **Change:** the program files change (installed 0.4.0 → the new `VERSION`). The record's shape is unchanged; its `runtimeVersion` value changes. The requirements change (`onnxruntime` added), so the venv must gain a package, and the stamp now holds a hash.
- **Normal reader and writer:** `start` reads the record (X `:409`); `overlay` and `publish` write both (X `:123-135`).
- **Required semantics:** a node runs the runtime its Voice Input pins.
- **Decision:** Directly Usable, no migration of data. The installed program and its venv are refreshed at Update by `install` calling `prepare` (overlay, guarded bootstrap, model check, publish). An old empty stamp never matches a hash, so the first bootstrap after the overlay installs the missing packages into the existing venv and writes the hash.
- **Rationale:**
  - The venv is refreshed in place (`pip install --requirement`), not rebuilt, and the model is not downloaded again; `prepare` only checks it.
  - Bootstrap takes an OS lock on `<runtime>/.venv.lock`, so the Update's bootstrap and a server start cannot install into the same venv at once.
  - The model is untouched.
  - A repeat is safe: `overlay` rewrites the same files, a matching stamp skips `pip`, and once the record says `VERSION` the next Update skips.
  - A failure throws (offline, a failed `pip`), the server keeps the old package (W `extension-manager.ts:467-482`), and the user can retry the Update. If the old package's server restarts with the new runtime files before the swap, its own start bootstraps under the same lock, so it never runs with missing packages.
- **Supports:** REQ-001 on already-prepared nodes; AC-003.
- Old `extension.log` lines keep `ok`; they are history, not read by code.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-002, UC-004, UC-006 | - | A take on the phone | Draft text, or "No speech detected." | Per node (below); the no-speech decision is `Backend` | The bug's path |
| DS-002 | Return-Event | UC-005 | DS-001 at `Handler.do_POST` | The request's end | A line in `extension.log` | `Handler` | Diagnosis |
| DS-003 | Bounded Local | UC-003, UC-004 | DS-001 at `VoiceRecorder` | `input.start()` | `onFinished` or `onFailure` | `VoiceRecorder` | Silent-take detection |
| DS-005 | Primary End-to-End | UC-001 (on prepared nodes) | - | Update to the new Voice Input release | `installation.json` at `VERSION` | X `install` | The fix reaches the founder's Mac |
| DS-004 | Primary End-to-End | — (runtime CLI `serve`; no product use case) | - | A stdin request | A stdout reply | `voice_input_worker.main` | It uses the removed gate, so it must move to the new rule |
| DS-006 | Bounded Local | UC-001 (on prepared nodes) | DS-005 at the runtime's `prepare`; DS-001 at server start (the launcher) | `prepare_guard.py bootstrap` | A venv whose stamp matches the requirements | `prepare_guard.bootstrap` | A new dependency reaches existing environments |

**Area:**
- W:
  - `VoiceAudioInput.kt`, `VoiceRecorder.kt` (`VoiceWav`, `VoiceRecorder`), `VoiceRecordingCoordinator.kt`;
  - `voiceInputStore.ts`.
- X:
  - `index.mjs` (`send`, `VERSION`, `ctx.log` pass-through);
  - `tests/voice-input.test.mjs`.
- R:
  - `transcription_server.py`, `transcription_service.py`, `speech_backends.py`, `voice_input_worker.py`;
  - new: `speech_activity.py` and `silero_vad_v6.onnx`;
  - `prepare_guard.py`, `voice-input-worker.sh`, `voice-input-worker.cmd`, `requirements-mlx.txt`, `requirements-faster-whisper.txt`, `scripts/build-runtime.sh`;
  - the test files;
  - `DESIGN.md`, and `runtime/THIRD_PARTY_NOTICES.md` for the Silero code and model, shipped in the archive.

## Primary Execution Spine(s)

- **DS-001:**
  1. `DeviceMicrophoneInput` → `VoiceRecorder` (DS-003) → `VoiceRecordingCoordinator` → page `voiceInputStore`.
  2. → N-2 → Voice Input `transcribe` → `send()` → HTTP.
  3. → `Handler.dispatch` → `TranscriptionService.transcribe` → `Backend.transcribe_pcm16`:
     - too short (< 0.15 s) → empty;
     - `SpeechActivity.chunks(audio)` → none → empty, without the model;
     - otherwise, for each chunk in order → the backend's `_transcribe_audio(margin + chunk + margin)` → segments; each chunk's segments → `spoken_text` (drops segments with `compression_ratio` > 2.4; trims a new window's repeated opening words); the chunks' texts joined in order.
  4. → `{text}` → `send()` `noSpeech: !text` → store → the draft, or the notice.
- **DS-005:** the server's Update → `install(ctx)` from the staged package. When there is no record → return. When it is a 1.0 carry-over or `record.runtimeVersion !== VERSION` → `prepare(ctx, signal)` (the signal from the module's work slot, which `stop` aborts): `overlay` → the runtime's guarded `prepare` (DS-006 bootstrap, then the model check) → `publish`; the carry-over then also writes its settings. → `swapIn` → `start` with the `VERSION` record.
- **DS-004:** `voice_input_worker.main` → `Backend.transcribe_file`, which reads the 16 kHz mono PCM16 WAV and calls `transcribe_pcm16` → reply `noSpeech: not text`.

## Return Or Event Spine(s)

- **DS-002, attached at `Handler.do_POST`:** `dispatch` sets `outcome` through `send_json`/`fail` → `finally` → a JSON line on stderr (non-loopback callers only) → Voice Input `ctx.log` → `extension.log`.

## Bounded Local / Internal Spines

- **DS-003, attached at `VoiceRecorder` (DS-001):** `input.start()` → `onStarted` → loop of `input.read` → `VoiceWav.append` (records whether any non-zero byte arrived) → stop or the limit → `input.stop()`. Then:
  - a silent take → `onFailure(Failure.INTERRUPTED)` → coordinator `ended(id, "INTERRUPTED")` (`:77`, unchanged) → bridge → `shellVoiceCapture` rejects a pending `finished` and calls `onEnded("INTERRUPTED")` → store `endDictation` shows the interrupted text, and its `cleanup` makes the pending `finishDictation` return silently;
  - otherwise → `onFinished(base64, full)`.
- **Why it matters:** it is the only place that sees the samples before they leave the phone.
- **DS-006, attached at DS-005 (the runtime's guarded `prepare`) and at DS-001's server start (the launcher):** `prepare_guard.py bootstrap --backend` → lock `<runtime>/.venv.lock` → create the venv when its python is missing → when the stamp's content is not the sha256 of `requirements-<backend>.txt`: `pip install --requirement` into the venv → write the hash to the stamp → unlock. The launchers always call it before starting the worker; a matching stamp returns at once.
- **Why it matters:** the only place that decides whether the venv matches the runtime's requirements.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The take travels unchanged to the server. The service only admits requests in order. The backend answers empty text for audio under 0.15 s, and for audio in which the speech detector finds no speech. Otherwise the model hears each speech chunk (at most 26 s) alone, with 1 s of silence each side, and the backend keeps the text of the segments that do not loop, joined as whisper joins them. Empty text becomes "No speech detected." on the page | take, WAV, segments, text | `Backend` for the no-speech decision | Admission (service); log (DS-002) |
| DS-002 | Each non-loopback request ends with one metadata line naming its outcome | metadata line | `Handler` | Privacy: no audio, no text |
| DS-003 | The recorder fills `VoiceWav`, which notes whether any sound arrived. At the end, a take of 1 s or more with no sound ends as interrupted, through the end path the page already handles; anything else is delivered as today | take | `VoiceRecorder` | — |
| DS-005 | At Update, Voice Input's `install` sees that the installed runtime is not the pinned one and runs `prepare`: overlay, venv refresh, model check, publish. The model is kept | runtime record | X `install` | Progress text |
| DS-006 | Bootstrap compares the venv's stamp with the requirements' hash and installs what is missing, under a lock | venv, stamp | `prepare_guard.bootstrap` | — |
| DS-004 | The worker asks the backend, then reports `noSpeech` from the empty text | reply | worker | — |

## Spine Actors / Main-Line Nodes

- W: `VoiceRecorder`, `VoiceWav`, `VoiceRecordingCoordinator`.
- X: `send()`.
- R: `Handler`, `TranscriptionService`, `Backend` (`MlxBackend`, `FasterWhisperBackend`), `SpeechActivity`; at start and Update, `prepare_guard.bootstrap`.

## Ownership Map

```text
Backend (R runtime/speech_backends.py; existing, modified)
- Decides: Now: nothing about silence for MLX. faster-whisper's VAD decides for Linux and Windows (:175).
  After: the one no-speech rule, for both backends and both entries: too short (< 0.15 s) → empty; no speech chunks
  (asks SpeechActivity) → empty, without the model; otherwise the model hears margin + chunk + margin for each chunk
  in order, and spoken_text keeps each chunk's segments with compression_ratio <= 2.4, joined as whisper writes
  them, removing a new decoding window's opening words that repeat the chunk's text so far (repeated_head). The language is the requested one, or the one detected for the first chunk with a segment kept by the repetition check. An empty result
  carries language None.
- Holds or writes: TOO_SHORT_SECONDS = 0.15, MODEL_MARGIN_SECONDS = 1.0, REPETITION_ABOVE = 2.4,
  MIN_REPEATED_CHARS = 6 (module constants).
- Loading: load() loads the model and SpeechActivity's ONNX session (the one place either is loaded); unload()
  releases both.
- Warm-up: warm_up() (after load()) runs the detector once and the model once on the generated clip directly (the clip
  is a tone, which the detector rightly calls no speech, so the warm-up does not go through the rule).
- Creates: TranscriptionResult.
- Starts: none.
- Publishes to: none.
- Used by: DS-001 step 3; DS-004.
- Does not own: admission and idle unload (TranscriptionService); HTTP and logs (Handler).

MlxBackend / FasterWhisperBackend (same file; existing, modified)
- Decides: only how to call their library and how to read its segments into (text, compression_ratio, window).
  After: no warm_up flag, no vad_filter, condition_on_previous_text=False on both (MLX's default was True).
- Does not own: the rule.

SpeechActivity (R runtime/speech_activity.py; planned)
- Decides: where speech is in a clip, cut for the model: chunks(audio) -> [(start, end)] samples in order, each at
  most MAX_CHUNK_SECONDS (26) long; [] for no speech.
- Holds: one onnxruntime session of silero_vad_v6.onnx (loaded by load(), released by unload()), and the options
  (faster-whisper 1.2.1's defaults: threshold 0.5, min silence 2000 ms, speech pad 400 ms; max_speech_duration_s 26).
- Creates: none. Starts: none. Publishes to: none.
- Used by: Backend (DS-001 step 3).
- Does not own: what empty means, the model (Backend).
- Its code is adapted from faster-whisper 1.2.1 vad.py (MIT; Silero VAD v6, MIT). The license notice ships in the
  runtime archive as THIRD_PARTY_NOTICES.md (see the file mapping).

prepare_guard.bootstrap (R runtime/prepare_guard.py; existing, modified)
- Decides: Now: build the venv once when the python or the stamp is missing.
  After: under <runtime>/.venv.lock, create the venv if missing and install the requirements whenever the stamp's
  content is not their sha256; then write the hash.
- Used by: DS-006, from the launchers (every start) and from the guarded prepare.

Launchers (R runtime/voice-input-worker.sh, .cmd; existing, modified)
- Now: check the stamp themselves (:52-54; :54-57). After: always call prepare_guard.py bootstrap, then exec the worker.

TranscriptionService (R runtime/transcription_service.py; existing, modified)
- Decides: Now: FIFO admission, idle unload, and the silent() gate (:54).
  After: admission and idle unload only; it loads through backend.load() + backend.warm_up().
- Used by: DS-001 step 3.

Handler (R runtime/transcription_server.py; existing, modified)
- Decides: the HTTP status and the outcome label. After: transcribed / no-speech / models instead of ok.
- Publishes to: stderr (DS-002).

voice_input_worker.main (R runtime/voice_input_worker.py; existing, modified)
- Decides: Now: noSpeech from is_probable_no_speech. After: noSpeech = not result.text.

VoiceWav (W VoiceRecorder.kt; existing, modified)
- Holds: the samples. After: also whether any non-zero byte was appended (`sounded`), and the sample count it already implies.
- Does not own: what a silent take means.

VoiceRecorder (W VoiceRecorder.kt; existing, modified)
- Decides: Now: finished vs failed (start failure, read error, cancel).
  After: also a silent take → Failure.INTERRUPTED (the input went away, as with a read error). The 1 s minimum is its constant.
- Used by: DS-003.
- Does not own: mapping failures to codes (VoiceRecordingCoordinator, unchanged).

Voice Input server (X voice-input/server/index.mjs; existing, modified)
- Holds: VERSION, the runtime pin, its one source. After: the new runtime release's version, set at release.
- install(ctx) decides: Now: run the 1.0 carry-over once (:482-491).
  After: also refresh the runtime when installation.json.runtimeVersion !== VERSION, through prepare (overlay,
  guarded bootstrap and model check, publish), as the Prepare button does.
- Does not own: how a runtime is installed (overlay); when the package is swapped (the server's extension manager).

shellVoiceCapture, voiceInputStore (W autobyteus-web; existing, unchanged)
- Decide: how a phone take ends on the page. recordingEnded already ends a take cleanly in both states (:59-65; :205,271-275).
```

## Thin Entry Facades / Public Wrappers

N/A. No facade is added or changed.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Metadata log | DS-002 | `Handler` | One line per request | Diagnosis (REQ-004) | — (unchanged placement) |
| Warm-up clip | DS-001 (load) | `TranscriptionService`, worker | Load the model and the detector before `ready` / `listening` | 853 / runtime 0.4 | Through the rule, the tone would skip the model and leave it unloaded; so `Backend.warm_up()` runs the model on it directly |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| No-speech rule | `silent`, `no_speech`, `vad`, `noSpeech`, `rms` | R, X, W (excluding tickets) | R `speech_backends.py:33-71,175`; `transcription_service.py:54`; `voice_input_worker.py:105`; X `index.mjs:301` (mapping only) | Extend `Backend`; remove the others | — |
| Take-ended outcome after start | `INTERRUPTED`, `recordingEnded`, `MICROPHONE_UNAVAILABLE` | W Android and web | `VoiceRecorder.Failure`, coordinator `:62,77-78`, `shellVoiceCapture.ts:46-65`, `shellBridge.ts:160`, `voiceInputStore.ts:44-47` | Reuse `INTERRUPTED` | — |
| Runtime refresh | `overlay`, `runtimeVersion`, `install`, `prepare` | X `index.mjs` | `overlay` `:123-135`, `prepare` `:156-177`, `install` `:482-491` | Extend `install` to call `prepare` | — |
| Speech detection | `vad`, `silero`, `speech_timestamps`, `onnx` | R, X, W; the pinned libraries | faster-whisper 1.2.1 `faster_whisper/vad.py` (its own `vad_filter`); nothing in mlx-whisper; nothing in R, X or W | Create New in R (`speech_activity.py`), adapted from faster-whisper's | faster-whisper's module exists only in the faster-whisper venv, and importing it from the MLX venv would install ctranslate2 and tokenizers; one owner in R serves both |
| Venv freshness | `stamp`, `bootstrap`, `requirements` | R launchers, `prepare_guard.py`; X | `prepare_guard.py:60-67`, `voice-input-worker.sh:52-54`, `.cmd:54-57` | Extend `prepare_guard.bootstrap`; the launchers delegate | — |
| Log outcome | `outcome` | R, X | `transcription_server.py:57-74` | Extend | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Segment filter | `spoken_text(chunks)`, `repeated_head` | Yes | Yes | Low | — |
| Speech detector | `SpeechActivity.chunks(audio)` | Yes | Yes | Low | — |
| Margin constant | `MODEL_MARGIN_SECONDS` | Yes | Yes | Low | — |
| Too-short constant | `TOO_SHORT_SECONDS` | Yes | Yes | Low | — |
| `VoiceWav` flag | `sounded` | Yes | Yes | Low | — |
| Outcome values | `transcribed`, `no-speech`, `models` | Yes | Yes: `no-speech` is also the web store's outcome name | Low | — |

## Ownership Overlap Check (Mandatory)

**Pass 1**

| Pass | Item | Owners | Verdict | Owner Chosen, Or Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "This audio has no speech" | R `transcription_service.py:54`, `voice_input_worker.py:105`, `speech_backends.py:175` | One owner | `Backend` decides; it asks `SpeechActivity` where speech is | Remove the gate from the service and the worker; remove `vad_filter` |
| 1 | Where speech is in a clip | faster-whisper's `vad_filter` (Linux/Windows only); new `SpeechActivity` | One owner | `SpeechActivity`, for both backends | `vad_filter` removed |
| 1 | Whether the venv matches the requirements | R `prepare_guard.py:61`, `voice-input-worker.sh:52`, `.cmd:54-55` | One owner | `prepare_guard.bootstrap` | The launchers stop checking the stamp |
| 1 | Too-short threshold | `speech_backends.py:48` (inside `silent`) | One owner | `Backend` | Moves into `transcribe_pcm16` and `transcribe_file` as one constant |
| 1 | "The microphone gave nothing" | W coordinator `:59-63` (mode/focus); `VoiceRecorder` (start failure, read error, new: silent take) | Separate owners | By lifecycle: the coordinator decides before the recorder starts; the recorder decides after, and ends the take as `INTERRUPTED`. A requirement change to either touches one place | Silent take added in `VoiceRecorder` |
| 1 | "Install runtime VERSION" | X `overlay` (`:123-135`) inside `prepare` (`:156-177`), called by Prepare and now by `install` | One owner | `prepare`; `install` only decides when | `install` calls `prepare` on a version mismatch |
| 1 | How a phone take ends after start | W coordinator `ended`/`failed`; `shellVoiceCapture` | One owner | The existing end path; the silent take reuses `INTERRUPTED` rather than adding a second path | None |
| 1 | Library-internal no-speech skipping (mlx-whisper and faster-whisper: `no_speech_threshold` 0.6 combined with `logprob_threshold` −1.0) | the libraries | Separate owners | It is the dependency's decoding, not our rule; it only runs on audio our detector already called speech. Defaults are left alone | None |

**Pass 2:** nothing new.

## Ownership Boundaries

- R's public boundary is `Backend.transcribe_pcm16` / `transcribe_file` (and `load`, `warm_up`, `unload`). The service and the worker call only these; they never look at segments, speech spans or levels.
- `SpeechActivity` is internal to `Backend`; `build_backend` creates it and passes it to the backend's constructor.
- `prepare_guard.bootstrap` is the only code that touches the venv's packages and stamp.
- The libraries are reached only inside the two backend classes.
- On the phone, `VoiceRecorder` is the boundary for audio. The coordinator receives only `onFinished` or `onFailure`.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers | Forbidden Bypass Shape | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `Backend.transcribe_pcm16` / `transcribe_file` | Too-short check, `SpeechActivity`, margin, model call, `spoken_text` | `TranscriptionService`, worker | A caller checking level, length, speech or segments itself | Extend `Backend` |
| `prepare_guard.py bootstrap` | Venv creation, `pip`, the stamp, the venv lock | Launchers, guarded `prepare` | A launcher reading or writing the stamp | Extend `bootstrap` |
| `VoiceRecorder` | `VoiceWav.sounded`, 1 s minimum | `VoiceRecordingCoordinator` | The coordinator inspecting samples | Extend `VoiceRecorder` |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `TranscriptionService` (R `transcription_service.py`) | `Backend` (R `speech_backends.py`) | DS-001 step 3 | Allowed (existing) |
| `voice_input_worker.py` | `Backend` | DS-004 | Allowed (existing) |
| `Backend` (R `speech_backends.py`) | `SpeechActivity` (R `speech_activity.py`) | DS-001 step 3 | Allowed (new) |
| `SpeechActivity` | `onnxruntime`, `numpy`, `silero_vad_v6.onnx` (beside the module) | DS-001 step 3 | Allowed (new) |
| `transcription_service.py`, `transcription_server.py`, `voice_input_worker.py` | `speech_activity.py` | — | Forbidden: through `Backend` only |
| Launchers | the stamp | — | Forbidden: through `prepare_guard.py bootstrap` only |
| X `install` | `overlay`, `publish` directly | — | Forbidden: through `prepare` (which bootstraps) |
| `transcription_service.py` / `voice_input_worker.py` | `silent`, `is_probable_no_speech`, `pcm_rms` | — | Forbidden: removed |
| `transcription_server.py` | `Backend.transcribe_*`, `load`, `warm_up`, `unload` | — | Forbidden: the server is the composition root and may import `build_backend` only to compose the service (`transcription_server.py:18,174`); it transcribes, loads and unloads only through `TranscriptionService` (existing) |
| W `VoiceRecordingCoordinator` | `VoiceWav` | — | Forbidden: through `VoiceRecorder` only (existing) |

- **Runtime contracts:** none new.
- **Collaborators:** passed by constructor, as today; `build_backend(kind, model_path)` is the composition root that creates `SpeechActivity` and gives it to the backend. No singleton is added.

## Interface Boundary Mapping

| Interface | Subject Owned | Responsibility | Accepted Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `Backend.transcribe_pcm16(pcm, language_mode)` | One PCM16 16 kHz clip | Text, or empty for no speech | bytes | The `warm_up` keyword is removed |
| `Backend.warm_up()` | The loaded model and detector | Runs the detector once and the model once on the generated clip, bypassing the rule | — | Replaces `transcribe_*(…, warm_up=True)` |
| `Backend.transcribe_file(audio_path, language_mode)` | One 16 kHz mono PCM16 WAV file | Reads it and calls `transcribe_pcm16`; another format raises | path | The `warm_up` keyword is removed |
| `spoken_text(chunks)` | The model's segments, per chunk in order | The text: per chunk, the segments with `compression_ratio` ≤ 2.4 joined as whisper writes them, where a segment that opens a new decoding window (its `window` differs from the previous segment's in the chunk) first loses `repeated_head`; the chunks joined in order, stripped once | iterable of chunks, each a list of (text, compression_ratio, window) | Module function, pure |
| `repeated_head(before, text)` | The chunk's text so far and a segment's text | `text` without its longest opening run that equals the end of `before`, compared on letters and digits only (NFKC, lower case), when that run is at least `MIN_REPEATED_CHARS` (6) and, for text with spaces, starts at a word start in `before` (so "…was outstanding" then " standing ovation" is kept whole); leading punctuation after the cut is dropped and whisper's leading space kept; otherwise `text` | str, str | Module function, pure |
| `SpeechActivity.chunks(audio)` | One float32 16 kHz clip | Speech chunks in order, as (start, end) samples, each at most 26 s; `[]` for no speech | numpy float32 array | `load()` / `unload()` own the ONNX session |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguity Risk | Action |
| --- | --- | --- | --- | --- |
| `transcribe_pcm16` / `transcribe_file` | Yes | Yes | Low | — |
| `spoken_text` | Yes | Yes | Low | — |
| `SpeechActivity.chunks` | Yes | Yes | Low | — |
| `prepare_guard.py bootstrap --backend` | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spine | Owner Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| R speech backends | The no-speech rule | DS-001, DS-004 | `Backend` | Extend | — |
| R speech detection | Where speech is | DS-001 | `Backend` | Create New (`speech_activity.py`) | Adapted from faster-whisper 1.2.1 (MIT) |
| R environment bootstrap | Venv matches the requirements | DS-006 | Launchers, guarded `prepare` | Extend | — |
| R HTTP server | Outcomes | DS-002 | `Handler` | Extend | — |
| W Android voice | Silent take | DS-003 | `VoiceRecorder` | Extend | — |
| X Voice Input | Runtime pin; refresh at Update | DS-005 | `install` | Extend | — |

## Draft File Responsibility Mapping

The same as the Final mapping. No extraction was needed.

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Segment → text (MLX joins with `result["text"]`; faster-whisper with `" ".join`) | `spoken_text` in `speech_backends.py` | R backends | Both backends must apply one repetition check and one joining. Whisper segment texts carry their own leading space, so the join is `"".join(...).strip()`. This also stops faster-whisper inserting spaces into Chinese | Yes | Yes | A place for library-specific calls |
| Silero VAD model loop and speech segments (faster-whisper `vad.py`) | `speech_activity.py` | R speech detection | Both backends need it, and only the faster-whisper venv has faster-whisper | Yes: only `get_speech_timestamps`, the ONNX model wrapper and the default options are kept | Yes | A second rule: it only finds speech; `Backend` decides |

## Shared Structure Tightness Check

| Shared Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| (text, compression_ratio, window) tuple | Yes | Yes | Low | — |

## Final File Responsibility Mapping

| File | Area | Owner | Concrete Concern | Why One File | Shared Structure? |
| --- | --- | --- | --- | --- | --- |
| R `runtime/speech_backends.py` | Backends | `Backend` | The rule, its constants, `spoken_text`, `warm_up`, and the two backends | Existing home of the backends and the shared rule | `spoken_text` |
| R `runtime/speech_activity.py` | Speech detection | `SpeechActivity` | Silero VAD v6 through ONNX: speech chunks for the model | One concern, used by both backends | — |
| R `runtime/prepare_guard.py` | Bootstrap | `bootstrap` | Venv, requirements hash, venv lock | Existing home of bootstrap | — |
| R `runtime/transcription_service.py` | Service | `TranscriptionService` | Admission only | — | — |
| R `runtime/transcription_server.py` | HTTP | `Handler` | Outcomes | — | — |
| R `runtime/voice_input_worker.py` | CLI | worker | `noSpeech` from text | — | — |
| W `autobyteus-android/.../voice/VoiceRecorder.kt` | Android voice | `VoiceWav`, `VoiceRecorder` | `sounded`; silent take | — | — |
| X `voice-input/server/index.mjs` | Voice Input | — | `VERSION` | — | — |

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Owner | Responsibility | Why Here | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R `runtime/speech_backends.py` | File | Modify | `Backend` | Add `TOO_SHORT_SECONDS` (0.15), `MODEL_MARGIN_SECONDS` (1.0), `REPETITION_ABOVE` (2.4) and `spoken_text`. `Backend.__init__` takes a `SpeechActivity`; `load`/`unload` also load and release it. `transcribe_pcm16`: too short → empty; float32; `chunks` empty → empty; otherwise, for each chunk in order, `_transcribe_audio(zeros(margin) + audio[start:end] + zeros(margin), language)`; `spoken_text` over the chunks' segments (whisper's own leading spaces join English chunks, and Chinese has none; a new window's repeated opening words are trimmed); the language is the requested one or the first chunk with text's; empty → language None. `transcribe_file`: read a 16 kHz mono PCM16 WAV with `wave` (else `ValueError`) → `transcribe_pcm16`. `load()` loads the model and the ONNX session (the one load point); `warm_up()`: `chunks` on `warm_up_pcm()`, then `_transcribe_audio` on it directly. Remove `write_warm_up_clip` (`:206-213`), which only the worker's warm-up used. Add `MIN_REPEATED_CHARS` (6) and `repeated_head`. `_transcribe_audio(audio, language)` returns segments as (text, compression_ratio, window) and the language, where window is the segment's decoding-window start (`segment["seek"]` in MLX, `Segment.seek` in faster-whisper): `MlxBackend` from `result["segments"]` with `condition_on_previous_text=False`; `FasterWhisperBackend` with `beam_size=1, condition_on_previous_text=False` and no `vad_filter`. `build_backend` creates the `SpeechActivity`. Remove `warm_up` from every signature; fix the `warm_up_pcm` docstring | The shared rule lives with the backends | Level checks; speech-detection code; the model's `no_speech_prob` as a rule | — |
| R `runtime/speech_activity.py` | File | Add | `SpeechActivity` | Adapted from faster-whisper 1.2.1 `vad.py` (MIT): the ONNX wrapper of Silero VAD v6 (one session, CPU, one thread) and `get_speech_timestamps` with the defaults (threshold 0.5, neg threshold 0.35, min speech 0, min silence 2000 ms, speech pad 400 ms) and `max_speech_duration_s` = `MAX_CHUNK_SECONDS` (26). `chunks` groups consecutive speech segments in order while `end − chunk start` ≤ 26 s. Public: `MAX_CHUNK_SECONDS`, `load()`, `unload()`, `chunks(audio)`. The ended-span fix of `8a9fe08` (a padding-only window does not reopen an ended segment) is kept. The header names the source, its version and its license, and points to `THIRD_PARTY_NOTICES.md` for the full notice | Speech detection is one concern for both backends | The no-speech decision; model calls | faster-whisper's `vad_filter` |
| R `runtime/silero_vad_v6.onnx` | File | Add | `SpeechActivity` | The model, byte-identical to faster-whisper 1.2.1's `assets/silero_vad_v6.onnx` (sha256 4cbf549b8326f60f80f2536d9eefeb450a9abe83365a098031c89719f1be17d2) | Shipped with the runtime, beside the module | — | — |
| R `runtime/THIRD_PARTY_NOTICES.md` | File | Add | — | One notice file for the third-party works shipped in the runtime archive (release/0.4 has none). It names `speech_activity.py`, adapted from faster-whisper 1.2.1 `vad.py` (MIT, "Copyright (c) 2023 SYSTRAN"), itself derived from snakers4/silero-vad (MIT, "Copyright (c) 2020-present Silero Team"), and `silero_vad_v6.onnx` (Silero VAD v6, MIT, "Copyright (c) 2020-present Silero Team"). It gives each copyright line and the full MIT license text. `build-runtime.sh` copies it into the archive beside the model | License compliance: MIT requires the notice in every copy distributed, and the archive is what is published (REQ-007) | Other licenses or packages | — |
| R `runtime/transcription_service.py` | File | Modify | `TranscriptionService` | Drop `silent` (import and `:54-55`) and `warm_up=True` (`:26`) | — | Any no-speech logic | `Backend` |
| R `runtime/transcription_server.py` | File | Modify | `Handler` | `:87` → `"models"`; `:108` → `"transcribed" if result.text else "no-speech"` | — | Text or audio in the line | — |
| R `runtime/voice_input_worker.py` | File | Modify | worker | Drop `is_probable_no_speech` (`:13,105-114`); `noSpeech: not result.text` (`:122`); `start_backend`: `backend.load()` then `backend.warm_up()` (`:25-29`), so the warm-up does not go through the rule; remove the `tempfile` import and its warm-up directory, and the `write_warm_up_clip` import (`:13`) | — | — | `Backend` |
| R `runtime/requirements-mlx.txt`, `runtime/requirements-faster-whisper.txt` | File | Modify | — | Add `onnxruntime>=1.14,<2` to both (a direct dependency of `speech_activity.py`; faster-whisper already requires the same range) | — | — | — |
| R `runtime/prepare_guard.py` | File | Modify | `bootstrap` | Under an OS lock on `ENV.parent / ".venv.lock"` (the existing `acquire`): create the venv when its python is missing; when the stamp's text is not the sha256 of `requirements-<backend>.txt`, run `run_pip_ipv4.py install --requirement` and write the hash to the stamp | — | — | — |
| R `runtime/voice-input-worker.sh`, `runtime/voice-input-worker.cmd` | File | Modify | Launchers | Always run `prepare_guard.py bootstrap --backend <backend>` before the worker; drop their own stamp checks (`.sh:7,52-54`; `.cmd:7,54-56`) | — | Stamp logic | `prepare_guard.bootstrap` |
| R `scripts/build-runtime.sh` | File | Modify | — | Add `speech_activity` to the module list (`:49`) and copy `silero_vad_v6.onnx` and `THIRD_PARTY_NOTICES.md` into the staging folder; `tests/build-runtime.test.mjs` asserts that all three are in the archive | — | — | — |
| R `run_pip_ipv4.py` | File | Keep | — | — | — | — | — |
| R `tests/test_voice_input_worker.py` | File | Modify | — | Remove `test_is_probable_no_speech_*` (`:44-58`), the RT-010 `pcm_rms` tests (`:300-319`), the `silent` clip fact (`:118,159`), the `warm_up` and `vad_filter` assertions (`:107-108,234,264-273`). Add, with a fake `SpeechActivity` and fake segments: too short → empty without the detector or the model; no chunks → empty without the model; each chunk → the model gets margin + chunk + margin (lengths checked), chunks in order, their segments joined by `spoken_text` and the first chunk with text giving the language; `spoken_text` keeps 2.4 and drops 2.41; with fake segments, a segment in a new window that opens with the chunk's last words (`" from yesterday's meeting?"` then `" yesterday's meeting."`) loses them and adds nothing, a new window repeating the tail and going on (`" the slides from yesterday's meeting? The weather"` after `"…from yesterday's meeting?"`) keeps `" The weather"` with its space; a run starting inside a word of the chunk text (`"…was outstanding"` then `" standing ovation"`) is kept whole; a new window repeating 5 letters is kept whole, a repeat inside the same window is kept, and a new chunk is never trimmed against the previous chunk; Chinese text is trimmed by characters; MLX and faster-whisper are called with `condition_on_previous_text=False` and no `vad_filter`; `warm_up()` calls the model on the tone; the worker's `noSpeech` follows the text | — | — | — |
| R `tests/test_speech_activity.py` | File | Add | — | With the real ONNX model (it ships with the runtime): digital zeros and white noise give `[]`; chunks are returned in samples, in order, padded per the options; a generated stretch of more than 26 s gives several chunks, none longer than 26 s, covering every segment (the split is also tested on score sequences, including the last dip over 98 ms and a forced cut that loses and repeats nothing, and the grouping with fake timestamps). Speech fixtures are not committed; speech detection is proven by API/E2E | — | — | — |
| R `tests/test_prepare_guard.py` | File | Modify | — | A missing stamp, an empty (old) stamp and a different hash run `pip` once and write the hash; a matching stamp skips `pip`; two bootstraps at once install once (the lock) | — | — | — |
| R `tests/test_transcription_service.py` | File | Modify | — | Add the reproduction: a CDD-level 65 dB SPL clip with 1.5 s pauses (RMS 89) reaches `backend.transcribe_pcm16`. Today `silent()` stops it, so the test fails | — | — | — |
| R `tests/test_transcription_server.py` | File | Modify | — | Outcomes `["transcribed","failed"]`, plus an empty-text POST → `no-speech` and a GET → `models` with a non-loopback caller (`:63`) | — | — | — |
| R `DESIGN.md` | File | Modify | — | `:57`: "Audio under 0.15 s, or audio in which Silero VAD finds no speech, is answered empty without the model; otherwise the model hears each speech chunk (at most 26 s) with 1 s of silence each side, and looping segments (`compression_ratio` > 2.4) are dropped; empty text means `noSpeech: true`." `:60`: the 30 s window reason for the 26 s chunk; `:79`: the AC-001/AC-002 re-sweep note for a new model or detector. `:67`: name `Backend` as the rule's owner and `SpeechActivity` as the detector. Replace "The stamp assumes identical requirements on overlay upgrades" with the requirements-hash rule. Add the outcome values to the HTTP paragraph | Project document (R) | — | — |
| X `voice-input/server/index.mjs` | File | Modify | — | `VERSION` set to the new runtime release, and exported (`export const VERSION`) so that tests read it instead of repeating it | — | — | — |
| X `voice-input/server/index.mjs` `install` | Function | Modify | `install` | Read the record. With none → return. When the settings lack `provider` (1.0 carry-over) or `record.runtimeVersion !== VERSION` → progress "Updating the transcription server and keeping the speech model." → `prepare(ctx, signal)` (overlay, the runtime's guarded `prepare`, publish). The signal: `install` takes the module's work slot, `clearWork()` then `work = new AbortController()`, and passes `work.signal`, so the module's `stop` aborts it. The node calls `stop` on a part that is installing (`extension-manager.ts:58,291-302`, 770 MP-1), so a node stop ends the install without waiting for the prepare process; the stdin lifeline stays the backstop. At the end (or on failure), `install` sets `work = null` when the slot still holds its own controller. The carry-over's settings and folder clean-up stay only on the carry-over branch | The Update hook | Its own overlay or publish calls | — |
| X `voice-input/extension.json`; `tests/voice-input.test.mjs:46,284,312` | File | Modify | — | The version follows X's RELEASE.md. Tests import `VERSION`, with no literal runtime version: the served manifest uses `VERSION` (`:46`), and the record assertions expect `VERSION` (`:284,312`). New tests: an install whose record holds an older version (a fixture value that is clearly not `VERSION`) and a saved `provider` runs the runtime's `prepare` (a fake launcher records it) and ends at `VERSION` with `models/` untouched; a record at `VERSION` runs nothing; a failed `prepare` throws and leaves the old record. `catalog.json` follows X's RELEASE.md at delivery | — | — | — |
| W `autobyteus-android/.../voice/VoiceRecorder.kt` | File | Modify | `VoiceWav`, `VoiceRecorder` | `VoiceWav.append` sets `sounded` when any appended byte is non-zero. `VoiceWav` exposes `samples` (`(position − 44) / 2`). After the loop, if not cancelled: when `!wav.sounded && wav.samples >= SILENT_TAKE_SAMPLES` (16,000), call `onFailure(Failure.INTERRUPTED)`; otherwise `onFinished` as today. This applies to a stop and to the limit (`wav.full`) | — | Level thresholds | — |
| W `.../test/.../VoiceWavTest.kt`, `VoiceRecorderTest.kt` | File | Modify | — | AC-004: 1 s of zeros → `INTERRUPTED`; 0.5 s of zeros → finished; 1 s of zeros plus one non-zero sample → finished; a cancel still gives no reply | — | — | — |
| W `autobyteus-web/stores/__tests__/extensions/phoneDictation.spec.ts` (the phone suite: the real phone home, bridge, store and transport; `voiceInputStore.spec.ts` covers the desktop only) | File | Modify | — | AC-004 on the page: a phone capture that gets `recordingEnded INTERRUPTED` (a) while `finish` is pending and (b) while still recording shows the interrupted text once, ends with `isTranscribing` and `isRecording` false, leaves the draft unchanged, and lets the next take start | — | — | — |
| W `autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts:133`; `autobyteus-web/tests/e2e/extensions/extensions-page-probe.mjs:291,380,402` | File | Modify (API/E2E) | — | Their literal `0.4.0` is replaced by the version read from the Voice Input package under test (its exported `VERSION`, or the `runtimeVersion` of the manifest it installs from), so a later release needs no test edit. These gated real-package probes run against published or packed assets that exist only at validation, so API/E2E updates them with AC-007 | Executable validation | — | — |
| W `VoiceRecordingCoordinator.kt`, `VoiceAudioInput.kt`, web `voiceInputStore.ts`, `shellVoiceCapture.ts`, `shellBridge.ts` | File | Keep | — | The existing mapping, end path and texts | — | — | — |

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| R `runtime/` | Mixed Justified | Yes | Low | Flat by the runtime's existing convention, and the build copies it flat; the ONNX file sits beside its module |
| W `.../voice/` | Main-Line | Yes | Low | Unchanged |

## Derived Layering

N/A. No layers change.

## Legacy Removal Policy (Mandatory)

- **Obsolete paths:** the RMS gate, `is_probable_no_speech`, `pcm_rms`, `ARRAY_TYPECODES`, faster-whisper's `vad_filter`, the `warm_up` parameter, the SR-003 `no_speech_prob` rule (never released), and the launchers' stamp checks.
- **Compatibility wrappers kept:** none.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `silent()` (R `speech_backends.py:43-51`) | Replaced. Its only callers are the service and `is_probable_no_speech` | `TOO_SHORT_SECONDS` and `SpeechActivity` in `Backend` | — |
| `pcm_rms`, `ARRAY_TYPECODES` (`:54-71`) | Dead once `silent` goes: its only caller | — | The `array` and `sys` imports go with them, when nothing else uses them |
| `is_probable_no_speech` (`:33-40`) | Its only caller is the worker `:105` | `Backend` | — |
| `vad_filter=not warm_up` (`:175`) | A second, backend-only detector | `SpeechActivity` for both backends | — |
| `warm_up` keyword on `transcribe_pcm16`, `transcribe_file` and `_transcribe_audio` | Its only use is `vad_filter` | `Backend.warm_up()` | Callers `transcription_service.py:26` and `voice_input_worker.py:27` call `warm_up()` |
| `write_warm_up_clip` (`speech_backends.py:206-213`) and the worker's warm-up `tempfile` folder | Only the worker's file-based warm-up used them | `Backend.warm_up()` on `warm_up_pcm()` in memory | `voice_input_worker.py:7,13,25-27` |
| `NO_SPEECH_ABOVE` and the `no_speech_prob` test in `spoken_text` (SR-003; in the unreleased implementation) | Measured unusable (SR-008) | `SpeechActivity` | — |
| Stamp checks in `voice-input-worker.sh:52` and `.cmd:54-55` | Duplicated decision | `prepare_guard.bootstrap` | — |
| Tests of the removed items | Removed | New tests above | — |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Plan |
| --- | --- | --- | --- |
| Keep the RMS gate with a lower threshold | Smallest change | Rejected | No level separates speech from bumps and breath (`segments.py`); remove it |
| Keep `vad_filter` for faster-whisper | Linux behavior unchanged | Rejected | One detector for both backends (`SpeechActivity`, the same Silero model) |
| Keep the empty-stamp rule and ask users to Prepare again | No launcher change | Rejected | A new dependency would crash updated nodes; the hash rule refreshes them |
| Keep `ok` alongside the new outcomes | Old log readers | Rejected | No code reads it |

## Concrete Examples / Shape Guidance

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| The rule | `chunks = activity.chunks(audio)`; `if not chunks: return empty`; `segs = [s for c in chunks for s in self._transcribe_audio(pad(audio[c]), language)[0]]`; `spoken_text(per_chunk_segments)`: per chunk, keep `c <= REPETITION_ABOVE`, and on a new `window` apply `repeated_head(chunk_text, t)`; join the chunks and strip once | A level threshold; a `no_speech_prob` threshold; the rule copied into each backend | One rule; speech presence from a trained detector |
| MLX mapping | `[(s["text"], s["compression_ratio"], s["seek"]) for s in transcribe(audio, …, condition_on_previous_text=False)["segments"]]` | Using `result["text"]` | `result["text"]` includes dropped segments |
| faster-whisper mapping | `[(s.text, s.compression_ratio, s.seek) for s in segments]`, `condition_on_previous_text=False` | `vad_filter=True` | One detector |
| Android | `if (!wav.sounded && wav.samples >= SILENT_TAKE_SAMPLES) onFailure(Failure.INTERRUPTED)` | Sending zeros to the server; a `recordingFailed` after start (hangs the page, AR-002); a new end reason (an older node's bridge drops it) | Errors are told apart from silence on every node version |
| Update | `if (!carryOver && record.runtimeVersion === VERSION) return` then `clearWork()`, `work = new AbortController()`, `await prepare(ctx, work.signal)` | `overlay` + `publish` alone (the venv would miss `onnxruntime`); checking the version in `start` and downloading there | Downloads and installs belong to Update and Prepare, which show progress |

## Change / Refactor Sequence

1. **R (branch from `release/0.4`):**
   - Write the reproduction test first: the 65 dB clip reaches the backend. It fails today.
   - Add `speech_activity.py` and the ONNX model, then the rule in `Backend` (detector, margin, repetition check, `warm_up()`), then remove the gate, the dead code, `vad_filter` and the SR-003 `no_speech_prob` rule.
   - Add `onnxruntime` to both requirements files; move the stamp decision into `prepare_guard.bootstrap` with the hash and the lock; simplify both launchers; extend the build.
   - Update the worker, the server outcomes, the tests, `DESIGN.md` and the third-party notice.
2. **X:** the new `VERSION`, exported; `install` calls `prepare` on a version mismatch; the Voice Input version; tests that read `VERSION`.
3. **W:** `VoiceWav.sounded` and `samples`; the `VoiceRecorder` check; the Android tests and the web store test.
4. **Validation:**
   - AC-001 and AC-002 against a test server on darwin (MLX) and a Linux runner (faster-whisper, DEC-003), including the SR-008 long takes (50 s of varied sentences, a 12 s pause mid-take, 30 s of quiet before speech);
   - the venv refresh: a node prepared on runtime 0.4.0 (MLX), updated to the new package, gains `onnxruntime`, keeps its model, and transcribes;
   - AC-003 to AC-006 on the emulator and test nodes, with the test Mac node first prepared on the current Voice Input (2.0.1) and then updated to the new package (DS-005);
   - AC-007: rerun only where the two sides meet.
5. **Release, at delivery (REQ-007; DEC-002, approved by the founder 2026-12-17; beta):** the runtime patch, Voice Input and the catalog, with versions set by the delivery engineer from each RELEASE.md; the Android change with the next AutoByteus release.

## Key Tradeoffs

- **A trained detector instead of a threshold on the model.** SR-003's `no_speech_prob` cut failed real short answers; SR-008 measured that no cut on the model's signals separates them from hallucinations, while Silero separated 86/86 from 0/19. The detector is the industry-standard companion to whisper (faster-whisper ships the same one).
- **One new dependency on MLX nodes.** `onnxruntime` (already on faster-whisper nodes) is installed into existing venvs at Update. The Update takes longer by one package download, and the launchers check the stamp through Python on each start (well under a second).
- **Cost.** The detector adds at most 45 ms per 10 s (QR-002: about 50 ms); silence no longer reaches the model at all.
- **The constants are tuned on whisper-small and Silero v6.** A future model or detector needs the AC-001 and AC-002 sweep again. This is recorded in R's DESIGN.md text.
- **Chunks instead of one long decode.** Each chunk is a separate model call, which costs the same total decoding time (measured: about 2 s per 26 s chunk with faster-whisper on CPU, about 0.4 s with MLX). Language detection runs per chunk in auto mode, so a take that changes language between pauses is handled per chunk.
- **Library defaults are kept.** Apart from `condition_on_previous_text=False` on both, the libraries keep their decoding defaults; our rule runs around them.

## Risks

- **faster-whisper on Linux** is measured here on macOS CPU only. Linux is confirmed by API/E2E on a runner (DEC-003); on failure, a Design Impact.
- **Real-world noise** beyond the synthetic set (typing, traffic, music) may contain speech-like sound that Silero passes. Then the model may answer with a short hallucination. That is within the non-goal "a perfect detector for every noise", and no worse than before.
- **A device that sends exact zeros for 1 s or more on a working microphone** would show "microphone unavailable" for true silence. Unlikely with `VOICE_RECOGNITION` (no noise suppression), and the text still asks the user to check the microphone.
- **Speech below 60 dB SPL** may still come back empty or garbled. This is out of scope (a model limit).
- **Takes over 26 s.** They are cut into chunks at pauses (`evidence/SR-010`). Speech with no pause of at least 100 ms for 26 s is cut just before 26 s, possibly inside a word; natural speech has breaths well within that. The same sentence repeated back to back many times collapses in the model, on runtime 0.4.0 as well; that is not dictation and is not a regression. Measured over 56 long takes per backend (7 noise seeds, `evidence/SR-011`): MLX 56/56 exact; faster-whisper 55/56, the one miss a single misheard word ("it" heard as "that") where a second window starts mid-sentence. Nothing is repeated or lost.
- **The repeated-head trim** could remove words a speaker really repeats across a window start inside one chunk (6 letters or more, exactly). That is rare, and it was never observed: over 112 long takes it fired only on a real repeat.
- **A failed `pip` at Update** (offline, a broken mirror) fails the Update and keeps the old package.
- **The interrupted text for a silent take** says "for example by a call". A cast or another app is the more likely cause, but the text is still true: the input was taken away.
- **An offline Update** fails, and the old package stays. Same as 853's carry-over.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Fixed | SR-003: 65 dB speech → model → segments kept → text. CRR-002: unpadded short Chinese answers were dropped by the `no_speech_prob` cut, and on MLX a long take with 30 s of quiet first looped. SR-008: speech → `SpeechActivity.span` → model on the span + 1 s margins → no loops dropped → text. CRR-004: on the 50.8 s varied take, one decode over the span repeated 21 characters at the 30 s window seam on both backends; on MLX a 44 s take lost a word at the seam (`evidence/SR-010`). SR-010: chunks of at most 26 s, each decoded alone → every varied long take exact on both backends, full text in order |
| UC-002 | Fixed | First pass: the MLX backend still used `result["text"]`, which would keep dropped segments. Fixed: build the text from `result["segments"]` only. SR-008: noise → no speech → empty without the model; measured 19/19 empty on both. SR-010 keeps it: chunks are cut only from speech segments |
| UC-003 | Fixed | First pass: any all-zero take failed, including a stop tapped before the first read (empty take) or startup zeros. Fixed: the 1 s minimum (requirements SR-003). ARCH-REV-001 AR-002: `recordingFailed` after start hangs the page (stop pending) or leaves it recording (limit). Fixed: `recordingEnded INTERRUPTED`. Walked: stop pending → finish rejected, `onEnded` → `endDictation` shows the text → `cleanup` bumps the generation → `finishDictation` returns → `finally` clears `isTranscribing`. At the limit → `onEnded` → `endDictation` → `cleanup`. On an older node page, `INTERRUPTED` is accepted (`shellBridge.ts:160`) |
| UC-001 on a prepared node | Fixed | ARCH-REV-001 AR-001: the Update kept runtime 0.4.0. Fixed: DS-005. SR-008: the new runtime needs `onnxruntime`, which an old venv lacks, and its empty stamp would skip bootstrap. Fixed: DS-006. Walked: Update → `install` → record 0.4.0 ≠ `VERSION` → `prepare` → overlay → guarded prepare → bootstrap: empty stamp ≠ hash → `pip install` adds `onnxruntime` → stamp = hash → model check (present) → publish → swap → `start` → launcher → bootstrap: stamp matches → server. A repeat Update → record at `VERSION` → skip. An old server restarting mid-Update → its launcher bootstraps under the same lock. Offline → throws → old package stays |
| UC-004 | Pass | One recorder per attempt; the service is FIFO; the rule has no state. After a silent take, `cleanup` and `finally` leave the store idle, so the next take starts (web store test) |
| UC-005 | Pass | POST with text → `transcribed`; empty → `no-speech` (also 0-frame, `seconds: 0`); GET → `models`; refusals unchanged |
| UC-006 | Pass | Desktop and iPhone go through the same `Backend`; third-party providers never reach R |
| Warm-up | Fixed | SR-008: through the rule, the tone has no speech, so the model would never load before `listening`. Fixed: `Backend.warm_up()` runs the detector and the model on the tone directly |
| Overlap check | Pass | One owner for the no-speech rule |
| Dependencies | Pass | New edges `Backend` → `SpeechActivity` → `onnxruntime` and the model file, each used by DS-001 step 3; removed and bypass edges listed as forbidden |
| Change inventory | Pass | Every area file appears; every removal has its replacement |

## Guidance For Implementation

- **Reproduction to start from:** `gate.py` in the probe folder (investigation-notes). As a unit test: a 65 dB SPL CDD-level clip with 1.5 s pauses (clip RMS ≈ 89) passed to `TranscriptionService.transcribe` with a mock backend must reach `backend.transcribe_pcm16`. It fails today.
- **Constants:** use them exactly as written: 0.15 s, the Silero defaults, 1.0 s margin, 2.4. Do not retune them without a new sweep.
- **Reference measurements:** `evidence/SR-008/pipeline.py` is the reference chain; the implementation must give the same results on its clips.
- **Superseded:** the SR-003 `no_speech_prob` rule already implemented in R is removed, not kept beside the detector.
- **Privacy:** no audio and no text in any log, test fixture output or report. Use synthesized clips only.
- **Releases:** R from `release/0.4` (patch); X from `main`. Both follow their RELEASE.md. The founder approved the release (REQ-007, DEC-002).

## Design Cases To Record

These are design mistakes found by ARCH-REV-001 and ARCH-REV-003. They go into the projects' `DESIGN.md` Design Cases sections with the founder's agreement, because project rule files change only with his agreement.

- **X (Voice Input): "a pin is not an install".** A new runtime pin reaches only nodes that run the code which installs that version. Check the Update path for nodes already installed (AR-001).
- **W (phone bridge): "a message is valid only in the states its receiver handles".** Before sending an existing message in a new lifecycle state, check what the receiver does in that state on every node version, including older pages that drop unknown values (AR-002).

- **R (runtime): "what ships needs its notice in the archive".** Third-party code or models adapted into the runtime ship in the release archive, so their license notice must be copied by the build into that archive and checked by the build test; a notice kept only in the repository does not reach users (AR-005).

## Versions

- **The founder's rule (2026-12-17):** never hard-code a version in requirements; versions are updated.
- **Version numbers.** This design names no future version. The runtime patch and the Voice Input release get their numbers at release, from each repository's RELEASE.md.
- **One source.** Voice Input's `VERSION` is the one place the runtime version is written in code. Tests and probes read it (or the manifest's `runtimeVersion`), so a release changes one line and no test.
- **Current versions in this document** (runtime 0.4.0, Voice Input 2.0.1) are facts about what is installed today, not targets.
