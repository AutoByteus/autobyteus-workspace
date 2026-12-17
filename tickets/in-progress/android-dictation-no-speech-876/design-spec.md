# Design Spec: autobyteus-876

## Solution And Approval Basis

- **Current solution revision ID:** SR-004. Revised after ARCH-REV-001 (Fail: AR-001 and AR-002).
- **Approved requirements baseline:** `requirements-doc.md` SR-004. The Solution Designer approved it within the direction: the founder approved the investigation and the fix in Task autobyteus-876. The founder is informed in the Solution Designer's conversation of 2026-12-17.
- **Behavior-defining supplements:** none.
- **User approval of the design:** not required. The direction does not ask for it, and no contract decision needs the founder (no migration, no deletion).
- **Design status:** Ready.
- **Canonical investigation notes:** `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/investigation-notes.md`.
- **Authorities read** (design reading gate):
  - `references/design-principles.md` and `references/design-examples.md`, read 2026-12-17;
  - W `DESIGN.md` (this worktree), read 2026-12-17;
  - R `DESIGN.md` at `origin/release/0.4`, lines 45–75, read 2026-12-17. It says "The backends share one no-speech rule"; this design keeps that rule and moves it.
  - X `DESIGN.md` was read for 853 and is unchanged since `2fef20f`. The X change here is a version pin.
- **Project design-principle conflicts:** none. R's DESIGN.md asks for one shared no-speech rule, but the current code has two: the RMS gate (`silent()`) and faster-whisper's `vad_filter`. This design brings it back to one.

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
  - **Three repositories.** In R, four runtime files and three test files. In X, the version pin and the Update path in `install`, with tests. In W, one Android file, its tests, and one web store test.
  - **Two releases.** A runtime patch release and a Voice Input release; the Android change ships with the next AutoByteus release. Version numbers are decided at release (see Versions).
  - **No new owner, file or contract shape.**
- **Architectural risk:** High.
- **Risk rationale:**
  - It changes what "no speech" means on every node that uses the AutoByteus server, on both backends: MLX on macOS, and faster-whisper on Linux and Windows.
  - It removes faster-whisper's VAD.
  - The thresholds are measured on MLX only; faster-whisper's are verified in validation.
  - A wrong threshold either invents words on noise or drops speech, for every user.
- **Escalation trigger:** any of these returns a Design Impact to the Solution Designer.
  - faster-whisper on a runner invents words for an AC-002 clip, or drops an AC-001 clip.
  - The MLX run of AC-001 and AC-002 on the release build does not match `sweep.py`.
  - The Android emulator shows a working microphone that delivers 1 s or more of exact zeros.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | R `speech_backends.py:33-71`, `transcription_service.py:53-55`, `voice_input_worker.py:105` | The RMS gate is applied in the service and in the stdin worker | Move the rule into `Backend` and remove the gate | — |
| Code | R `speech_backends.py:171-183` | faster-whisper is called with `vad_filter=not warm_up`; MLX has no VAD | One rule for both backends: remove `vad_filter` | faster-whisper without VAD: AC-001 and AC-002 on a runner |
| Probe | `segments.py`, `short.py`, `sweep.py` (investigation-notes) | Speech at 60–70 dB SPL has `no_speech_prob` ≤ 0.54. Every noise has ≥ 0.77 or no segment. "Thank you." on noise is caught only by `no_speech_prob`; looping garbage only by `compression_ratio` | The segment rule: drop when `no_speech_prob` > 0.65 or `compression_ratio` > 2.4 | MLX only |
| Probe | `model.py` | Zeros and σ 3 noise give empty text with the model alone | The too-short rule (< 0.15 s) stays only to avoid calling the model on nothing | — |
| Library | mlx-whisper 0.4.3 `transcribe()` returns `segments` dicts with `no_speech_prob`, `compression_ratio`, `text`. faster-whisper's `Segment` has the same fields (`faster_whisper/transcribe.py`, `Segment` NamedTuple) | Both backends expose the two signals per segment | One shared function over (text, no_speech_prob, compression_ratio) | — |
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

- **The speech model decides "no speech".** It drops segments it scores as non-speech or as looping repetition, instead of a loudness gate running before it. There is one rule in `Backend`, shared by MLX and faster-whisper.
- **The log names each outcome.** The server's metadata line says `transcribed`, `no-speech` or `models`.
- **Android reports a silent capture as an interruption.** A take of 1 s or longer that is all exact zeros ends as `recordingEnded` with `INTERRUPTED`, and nothing is sent.
- **The Update brings the new runtime.** Voice Input's `install` overlays the runtime when the installed record's `runtimeVersion` differs from the pinned one, keeping the venv and the model.

## Change Scope (Mandatory)

- **In scope:** UC-001, UC-003 and UC-005; UC-002 and UC-004 re-verified; UC-006 preserved. The areas changed:
  - R's no-speech rule, service, server log outcomes and stdin worker;
  - X's runtime pin and its Update path (`install`);
  - W's Android recorder, and one web store test for the existing end path.
- **Derived consumers:**
  - **`installation.json`'s `runtimeVersion`** is now read at Update by `install`. `start` and Prepare are unchanged.
  - **The metadata line's `outcome`** is read only by people reading `extension.log`; Voice Input passes it through unparsed (X `index.mjs:202`). Decision: no consumer change.
  - **The stdin worker's `noSpeech`** has no product consumer (FU-002). Decision: it now means "empty text".
- **Deliberately left alone:**
  - The web store, the shell capture, the bridge and their texts. The existing `recordingEnded INTERRUPTED` path covers the silent take on every node version.
  - Voice Input's `send()`: `noSpeech: !text` stays right.
  - The C-3 HTTP answer.
  - iOS: FU-001.
  - The speech model and the libraries' own decoding defaults.
  - Voice Input 1.0 and runtime 0.3.x.
  - The phone's microphone-open path (`DeviceMicrophoneInput`, audio focus): it already reports an unavailable microphone correctly, as the 13:18 screenshot shows.
- **Follow-ups:**
  - FU-001: iOS silenced-capture detection.
  - FU-002: the runtime's stdin `serve` mode has no consumer since Voice Input 2.0.

## Terminology

- **Segment rule:** the shared rule that keeps a model segment only when `no_speech_prob` ≤ 0.65 and `compression_ratio` ≤ 2.4.
- **Too short:** audio under 0.15 s. It is answered with empty text without calling the model.
- **Silent take (Android):** a take of at least 1 s (16,000 samples) in which every sample is exactly zero.
- **Runtime refresh at Update:** `install` runs `overlay` and `publish` when the installed record's `runtimeVersion` is not `VERSION`.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path / Lifecycle (Evidence) | Target Production Path / Lifecycle | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Recorder → page → N-2 → Voice Input `send()` → server → service `silent()` → **empty** → "No speech detected" | The same up to the service → `Backend.transcribe_pcm16` → model → segment rule → text → the draft. On a node updated from 2.0.x, the Update installs the new runtime first (DS-005) | DS-001, DS-005 |
| UC-002 | Passing through | As above; the gate answers empty | Model → segment rule drops every segment → empty → "No speech detected" | DS-001 |
| UC-003 | Changed | An all-zero take is sent; the gate answers empty → "No speech detected" | `VoiceRecorder` sees a silent take → `onFailure(INTERRUPTED)` → `recordingEnded INTERRUPTED` → `shellVoiceCapture` rejects a pending finish and calls `onEnded` → `endDictation` → "Recording was interrupted, for example by a call. Nothing was sent."; nothing is sent | DS-003 |
| UC-004 | Passing through | Takes are independent: one `Attempt` and one `VoiceRecorder` per take (W `VoiceRecordingCoordinator.kt`); the service is FIFO | Unchanged | DS-001, DS-003 |
| UC-005 | Changed | `do_POST` `finally` → stderr line with `outcome: ok` → `extension.log` | The same line with `transcribed`, `no-speech` or `models` | DS-002 |
| UC-006 | Passing through | Desktop and iPhone use DS-001 from their own recorders; third-party providers do not reach R | Unchanged apart from the segment rule | DS-001 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876-probe/` (not committed) | The measurement scripts and synthesized clips | REQ-001, REQ-002; AC-001, AC-002 | The thresholds' evidence. Their clip recipe (CDD-level scaling) is the recipe for AC-001 and AC-002 | Disposable; deleted at ticket end |

## Task Design Health Assessment (Mandatory)

- **Change posture:** Bug Fix.
- **Current design issue found:** Yes.
- **Structural triggers that fire:**
  - **One fact decided in several places.** "Is this no speech?" is decided by `silent()` in the service, `is_probable_no_speech` in the worker, and `vad_filter` in one backend (R `transcription_service.py:54`, `voice_input_worker.py:105`, `speech_backends.py:175`). Response: one owner, `Backend`, applying one rule for both backends and both entries.
  - **A policy based on the wrong signal.** Loudness is not a speech signal (`window.py`, `segments.py`). Response: use the model's own signals.
  - **Ruled out:**
    - persisted data: none is stored;
    - API shape: C-3 and N-2 are unchanged;
    - file placement: every change sits in its existing owner.
- **Deliberate deviations from a principle:** none.
- **Root cause classification:** Duplicated Policy Or Coordination, with a wrong rule.
- **Refactor needed now:** Yes, a small one: the rule moves into `Backend`, and the dead gate is removed.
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
| Stdin worker reply | R stdout | `noSpeech` | Now `text == ""` (too short, or the segment rule dropped everything) | R `voice_input_worker.py` | No product consumer (FU-002) |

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
| UC-001 | Update from 2.0.x with an older runtime record | `installation.json` | Runtime files and a record at `VERSION`; `.venv` and `models/` kept | Yes |
| UC-001 | Update when offline, or with no asset for `VERSION` | `installation.json` | Nothing; `install` throws and the old package stays | Yes |

- **Checks run:** none needed. No stored data, and nothing parses `outcome` (X `index.mjs:202`, grep).
- **Contract changes the validation caused:** none.

## Persisted Data / State Transition Decision

- **Stored subject:** Voice Input's installed runtime: `runtime/` program files and `installation.json` `{runtimeVersion, backendKind, entrypoint, modelId}`, one per node. `.venv` and `models/` sit beside it.
- **Change:** the program files change (installed 0.4.0 → the new `VERSION`). The record's shape is unchanged; its `runtimeVersion` value changes.
- **Normal reader and writer:** `start` reads the record (X `:409`); `overlay` and `publish` write both (X `:123-135`).
- **Required semantics:** a node runs the runtime its Voice Input pins.
- **Decision:** Directly Usable, no migration of data. The installed program is refreshed at Update by `install` through the existing `overlay` and `publish`, the same step 853's 1.0 carry-over uses.
- **Rationale:**
  - The requirements files are unchanged, so the venv and its bootstrap stamp stay valid (R DESIGN.md: "The stamp assumes identical requirements on overlay upgrades").
  - The model is untouched.
  - A repeat is safe: `overlay` rewrites the same files, and once the record says `VERSION` the next Update skips.
  - A failure throws, the server keeps the old package (W `extension-manager.ts:467-482`), and the user can retry the Update.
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

**Area:**
- W:
  - `VoiceAudioInput.kt`, `VoiceRecorder.kt` (`VoiceWav`, `VoiceRecorder`), `VoiceRecordingCoordinator.kt`;
  - `voiceInputStore.ts`.
- X:
  - `index.mjs` (`send`, `VERSION`, `ctx.log` pass-through);
  - `tests/voice-input.test.mjs`.
- R:
  - `transcription_server.py`, `transcription_service.py`, `speech_backends.py`, `voice_input_worker.py`;
  - the three test files;
  - `DESIGN.md`.

## Primary Execution Spine(s)

- **DS-001:**
  1. `DeviceMicrophoneInput` → `VoiceRecorder` (DS-003) → `VoiceRecordingCoordinator` → page `voiceInputStore`.
  2. → N-2 → Voice Input `transcribe` → `send()` → HTTP.
  3. → `Handler.dispatch` → `TranscriptionService.transcribe` → `Backend.transcribe_pcm16`, which returns empty text when the audio is too short, and otherwise runs the model's `_transcribe_audio` and applies `spoken_text(segments)`.
  4. → `{text}` → `send()` `noSpeech: !text` → store → the draft, or the notice.
- **DS-005:** the server's Update → `install(ctx)` from the staged package. When there is no record → return. When it is a 1.0 carry-over or `record.runtimeVersion !== VERSION` → `overlay` → `publish`; the carry-over then also writes its settings. → `swapIn` → `start` with the `VERSION` record.
- **DS-004:** `voice_input_worker.main` → `Backend.transcribe_file`, with the same too-short check (read from the WAV header) and the same model run and `spoken_text` → reply `noSpeech: not text`.

## Return Or Event Spine(s)

- **DS-002, attached at `Handler.do_POST`:** `dispatch` sets `outcome` through `send_json`/`fail` → `finally` → a JSON line on stderr (non-loopback callers only) → Voice Input `ctx.log` → `extension.log`.

## Bounded Local / Internal Spines

- **DS-003, attached at `VoiceRecorder` (DS-001):** `input.start()` → `onStarted` → loop of `input.read` → `VoiceWav.append` (records whether any non-zero byte arrived) → stop or the limit → `input.stop()`. Then:
  - a silent take → `onFailure(Failure.INTERRUPTED)` → coordinator `ended(id, "INTERRUPTED")` (`:77`, unchanged) → bridge → `shellVoiceCapture` rejects a pending `finished` and calls `onEnded("INTERRUPTED")` → store `endDictation` shows the interrupted text, and its `cleanup` makes the pending `finishDictation` return silently;
  - otherwise → `onFinished(base64, full)`.
- **Why it matters:** it is the only place that sees the samples before they leave the phone.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The take travels unchanged to the server. The service only admits requests in order. The backend answers empty text for audio under 0.15 s. Otherwise it runs the model and keeps the text of the segments the rule accepts, joined as whisper joins them. Empty text becomes "No speech detected." on the page | take, WAV, segments, text | `Backend` for the no-speech decision | Admission (service); log (DS-002) |
| DS-002 | Each non-loopback request ends with one metadata line naming its outcome | metadata line | `Handler` | Privacy: no audio, no text |
| DS-003 | The recorder fills `VoiceWav`, which notes whether any sound arrived. At the end, a take of 1 s or more with no sound ends as interrupted, through the end path the page already handles; anything else is delivered as today | take | `VoiceRecorder` | — |
| DS-005 | At Update, Voice Input's `install` sees that the installed runtime is not the pinned one and overlays it, keeping the venv and the model | runtime record | X `install` | Progress text |
| DS-004 | The worker asks the backend, then reports `noSpeech` from the empty text | reply | worker | — |

## Spine Actors / Main-Line Nodes

- W: `VoiceRecorder`, `VoiceWav`, `VoiceRecordingCoordinator`.
- X: `send()`.
- R: `Handler`, `TranscriptionService`, `Backend` (`MlxBackend`, `FasterWhisperBackend`).

## Ownership Map

```text
Backend (R runtime/speech_backends.py; existing, modified)
- Decides: Now: nothing about silence for MLX. faster-whisper's VAD decides for Linux and Windows (:175).
  After: the one no-speech rule, for both backends and both entries: too short (< 0.15 s) → empty, without the model;
  otherwise, keep only segments that pass the segment rule (spoken_text). An empty result carries language None.
- Holds or writes: the thresholds TOO_SHORT_SECONDS = 0.15, NO_SPEECH_ABOVE = 0.65, REPETITION_ABOVE = 2.4 (module constants).
- Creates: TranscriptionResult.
- Starts: none.
- Publishes to: none.
- Used by: DS-001 step 3; DS-004.
- Does not own: admission and idle unload (TranscriptionService); HTTP and logs (Handler).

MlxBackend / FasterWhisperBackend (same file; existing, modified)
- Decides: only how to call their library and how to read its segments into (text, no_speech_prob, compression_ratio).
  After: no warm_up flag and no vad_filter.
- Does not own: the rule.

TranscriptionService (R runtime/transcription_service.py; existing, modified)
- Decides: Now: FIFO admission, idle unload, and the silent() gate (:54).
  After: admission and idle unload only.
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
  After: also refresh the runtime when installation.json.runtimeVersion !== VERSION, through overlay + publish.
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
| Warm-up clip | DS-001 (load) | `TranscriptionService`, worker | Load the model through the real call | 853 / runtime 0.4 | It now passes through the segment rule; its result was always discarded |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| No-speech rule | `silent`, `no_speech`, `vad`, `noSpeech`, `rms` | R, X, W (excluding tickets) | R `speech_backends.py:33-71,175`; `transcription_service.py:54`; `voice_input_worker.py:105`; X `index.mjs:301` (mapping only) | Extend `Backend`; remove the others | — |
| Take-ended outcome after start | `INTERRUPTED`, `recordingEnded`, `MICROPHONE_UNAVAILABLE` | W Android and web | `VoiceRecorder.Failure`, coordinator `:62,77-78`, `shellVoiceCapture.ts:46-65`, `shellBridge.ts:160`, `voiceInputStore.ts:44-47` | Reuse `INTERRUPTED` | — |
| Runtime refresh | `overlay`, `runtimeVersion`, `install` | X `index.mjs` | `overlay` `:123-135`, `install` `:482-491` | Extend `install` | — |
| Log outcome | `outcome` | R, X | `transcription_server.py:57-74` | Extend | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Segment filter | `spoken_text(segments)` | Yes | Yes | Low | — |
| Too-short constant | `TOO_SHORT_SECONDS` | Yes | Yes | Low | — |
| `VoiceWav` flag | `sounded` | Yes | Yes | Low | — |
| Outcome values | `transcribed`, `no-speech`, `models` | Yes | Yes: `no-speech` is also the web store's outcome name | Low | — |

## Ownership Overlap Check (Mandatory)

**Pass 1**

| Pass | Item | Owners | Verdict | Owner Chosen, Or Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "This audio has no speech" | R `transcription_service.py:54`, `voice_input_worker.py:105`, `speech_backends.py:175` | One owner | `Backend` | Remove the gate from the service and the worker; remove `vad_filter` |
| 1 | Too-short threshold | `speech_backends.py:48` (inside `silent`) | One owner | `Backend` | Moves into `transcribe_pcm16` and `transcribe_file` as one constant |
| 1 | "The microphone gave nothing" | W coordinator `:59-63` (mode/focus); `VoiceRecorder` (start failure, read error, new: silent take) | Separate owners | By lifecycle: the coordinator decides before the recorder starts; the recorder decides after, and ends the take as `INTERRUPTED`. A requirement change to either touches one place | Silent take added in `VoiceRecorder` |
| 1 | "Install runtime VERSION" | X `overlay` (`:123-135`), called from `prepare` and `install` | One owner | `overlay`; `install` and `prepare` only decide when | `install` calls it on a version mismatch |
| 1 | How a phone take ends after start | W coordinator `ended`/`failed`; `shellVoiceCapture` | One owner | The existing end path; the silent take reuses `INTERRUPTED` rather than adding a second path | None |
| 1 | Library-internal no-speech skipping (mlx-whisper and faster-whisper: `no_speech_threshold` 0.6 combined with `logprob_threshold` −1.0) | the libraries | Separate owners | It is the dependency's decoding, not our rule. Our rule runs on its output and is the only one we own. Defaults are left alone | None |

**Pass 2:** nothing new.

## Ownership Boundaries

- R's public boundary is `Backend.transcribe_pcm16` / `transcribe_file`. The service and the worker call only these; they never look at segments or levels.
- The libraries are reached only inside the two backend classes.
- On the phone, `VoiceRecorder` is the boundary for audio. The coordinator receives only `onFinished` or `onFailure`.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers | Forbidden Bypass Shape | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `Backend.transcribe_pcm16` / `transcribe_file` | Too-short check, model call, `spoken_text` | `TranscriptionService`, worker | A caller checking level, length or segments itself | Extend `Backend` |
| `VoiceRecorder` | `VoiceWav.sounded`, 1 s minimum | `VoiceRecordingCoordinator` | The coordinator inspecting samples | Extend `VoiceRecorder` |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `TranscriptionService` (R `transcription_service.py`) | `Backend` (R `speech_backends.py`) | DS-001 step 3 | Allowed (existing) |
| `voice_input_worker.py` | `Backend` | DS-004 | Allowed (existing) |
| `transcription_service.py` / `voice_input_worker.py` | `silent`, `is_probable_no_speech`, `pcm_rms` | — | Forbidden: removed |
| `transcription_server.py` | `speech_backends.py` | — | Forbidden: the server goes through the service only (existing) |
| W `VoiceRecordingCoordinator` | `VoiceWav` | — | Forbidden: through `VoiceRecorder` only (existing) |

- **Runtime contracts:** none new.
- **Collaborators:** all passed by constructor, as today. No singleton is added.

## Interface Boundary Mapping

| Interface | Subject Owned | Responsibility | Accepted Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `Backend.transcribe_pcm16(pcm, language_mode)` | One PCM16 16 kHz clip | Text, or empty for no speech | bytes | The `warm_up` keyword is removed |
| `Backend.transcribe_file(audio_path, language_mode)` | One WAV file | Same | path | The `warm_up` keyword is removed |
| `spoken_text(segments)` | The model's segments | Joined text of the kept segments | iterable of (text, no_speech_prob, compression_ratio) | Module function, not a class: pure |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguity Risk | Action |
| --- | --- | --- | --- | --- |
| `transcribe_pcm16` / `transcribe_file` | Yes | Yes | Low | — |
| `spoken_text` | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spine | Owner Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| R speech backends | The no-speech rule | DS-001, DS-004 | `Backend` | Extend | — |
| R HTTP server | Outcomes | DS-002 | `Handler` | Extend | — |
| W Android voice | Silent take | DS-003 | `VoiceRecorder` | Extend | — |
| X Voice Input | Runtime pin | — | — | Reuse | — |

## Draft File Responsibility Mapping

The same as the Final mapping. No extraction was needed.

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Segment → text (MLX joins with `result["text"]`; faster-whisper with `" ".join`) | `spoken_text` in `speech_backends.py` | R backends | Both backends must apply one rule and one joining. Whisper segment texts carry their own leading space, so the join is `"".join(...).strip()`. This also stops faster-whisper inserting spaces into Chinese | Yes | Yes | A place for library-specific calls |

## Shared Structure Tightness Check

| Shared Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| (text, no_speech_prob, compression_ratio) tuple | Yes | Yes | Low | — |

## Final File Responsibility Mapping

| File | Area | Owner | Concrete Concern | Why One File | Shared Structure? |
| --- | --- | --- | --- | --- | --- |
| R `runtime/speech_backends.py` | Backends | `Backend` | The rule, its constants, `spoken_text`, and the two backends | Existing home of the backends and the shared rule | `spoken_text` |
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
| R `runtime/speech_backends.py` | File | Modify | `Backend` | Add `TOO_SHORT_SECONDS`, `NO_SPEECH_ABOVE`, `REPETITION_ABOVE` and `spoken_text`. In `transcribe_pcm16`, return empty when `len(pcm) < TOO_SHORT_SECONDS * 32000`. In `transcribe_file`, read the frame count with `wave` and return empty when too short. `MlxBackend` maps `result["segments"]`; `FasterWhisperBackend` maps segment attributes and drops `vad_filter`. Remove `warm_up` from every signature. Fix the `warm_up_pcm` docstring | The shared rule lives with the backends | Level checks | — |
| R `runtime/transcription_service.py` | File | Modify | `TranscriptionService` | Drop `silent` (import and `:54-55`) and `warm_up=True` (`:26`) | — | Any no-speech logic | `Backend` |
| R `runtime/transcription_server.py` | File | Modify | `Handler` | `:87` → `"models"`; `:108` → `"transcribed" if result.text else "no-speech"` | — | Text or audio in the line | — |
| R `runtime/voice_input_worker.py` | File | Modify | worker | Drop `is_probable_no_speech` (`:13,105-114`); `noSpeech: not result.text` (`:122`); drop `warm_up=True` (`:27`) | — | — | `Backend` |
| R other runtime files: `prepare_guard.py`, `run_pip_ipv4.py`, launchers, `requirements-*.txt` | File | Keep | — | — | Requirements unchanged keep the bootstrap stamp valid | — | — |
| R `tests/test_voice_input_worker.py` | File | Modify | — | Remove `test_is_probable_no_speech_*` (`:44-58`), the RT-010 `pcm_rms` tests (`:300-319`), the `silent` clip fact (`:118,159`), the `warm_up` and `vad_filter` assertions (`:107-108,234,264-273`). Add `spoken_text` cases from `sweep.py`'s measured values (speech 0.54 kept; 0.77 and compression 12.5 dropped; boundary 0.65 kept); too short → empty without a model call; the worker's `noSpeech` follows the text | — | — | — |
| R `tests/test_transcription_service.py` | File | Modify | — | Add the reproduction: a CDD-level 65 dB SPL clip with 1.5 s pauses (RMS 89) reaches `backend.transcribe_pcm16`. Today `silent()` stops it, so the test fails | — | — | — |
| R `tests/test_transcription_server.py` | File | Modify | — | Outcomes `["transcribed","failed"]`, plus an empty-text POST → `no-speech` and a GET → `models` with a non-loopback caller (`:63`) | — | — | — |
| R `DESIGN.md` | File | Modify | — | `:57`: "Audio under 0.15 s, and model segments scored as non-speech (`no_speech_prob` > 0.65) or looping (`compression_ratio` > 2.4), are dropped; empty text means `noSpeech: true`." `:67`: name `Backend` as the rule's owner. Add the outcome values to the HTTP paragraph | Project document (R) | — | — |
| X `voice-input/server/index.mjs` | File | Modify | — | `VERSION` set to the new runtime release, and exported (`export const VERSION`) so that tests read it instead of repeating it | — | — | — |
| X `voice-input/server/index.mjs` `install` | Function | Modify | `install` | Read the record. With none → return. When the settings lack `provider` (1.0 carry-over) or `record.runtimeVersion !== VERSION` → progress "Updating the transcription server and keeping the speech model." → `overlay` → `publish`. The carry-over's settings and folder clean-up stay only on the carry-over branch | The Update hook | Model download; venv bootstrap | — |
| X `voice-input/extension.json`; `tests/voice-input.test.mjs:46,284,312` | File | Modify | — | The version follows X's RELEASE.md. Tests import `VERSION`, with no literal runtime version: the served manifest uses `VERSION` (`:46`), and the record assertions expect `VERSION` (`:284,312`). New tests: an install whose record holds an older version (a fixture value that is clearly not `VERSION`) and a saved `provider` ends at `VERSION` with `models/` and `.venv` untouched; a record at `VERSION` skips the download; a failed download throws and leaves the old record. `catalog.json` follows X's RELEASE.md at delivery | — | — | — |
| W `autobyteus-android/.../voice/VoiceRecorder.kt` | File | Modify | `VoiceWav`, `VoiceRecorder` | `VoiceWav.append` sets `sounded` when any appended byte is non-zero. `VoiceWav` exposes `samples` (`(position − 44) / 2`). After the loop, if not cancelled: when `!wav.sounded && wav.samples >= SILENT_TAKE_SAMPLES` (16,000), call `onFailure(Failure.INTERRUPTED)`; otherwise `onFinished` as today. This applies to a stop and to the limit (`wav.full`) | — | Level thresholds | — |
| W `.../test/.../VoiceWavTest.kt`, `VoiceRecorderTest.kt` | File | Modify | — | AC-004: 1 s of zeros → `INTERRUPTED`; 0.5 s of zeros → finished; 1 s of zeros plus one non-zero sample → finished; a cancel still gives no reply | — | — | — |
| W `autobyteus-web/stores/__tests__/extensions/phoneDictation.spec.ts` (the phone suite: the real phone home, bridge, store and transport; `voiceInputStore.spec.ts` covers the desktop only) | File | Modify | — | AC-004 on the page: a phone capture that gets `recordingEnded INTERRUPTED` (a) while `finish` is pending and (b) while still recording shows the interrupted text once, ends with `isTranscribing` and `isRecording` false, leaves the draft unchanged, and lets the next take start | — | — | — |
| W `autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts:133`; `autobyteus-web/tests/e2e/extensions/extensions-page-probe.mjs:291,380,402` | File | Modify (API/E2E) | — | Their literal `0.4.0` is replaced by the version read from the Voice Input package under test (its exported `VERSION`, or the `runtimeVersion` of the manifest it installs from), so a later release needs no test edit. These gated real-package probes run against published or packed assets that exist only at validation, so API/E2E updates them with AC-007 | Executable validation | — | — |
| W `VoiceRecordingCoordinator.kt`, `VoiceAudioInput.kt`, web `voiceInputStore.ts`, `shellVoiceCapture.ts`, `shellBridge.ts` | File | Keep | — | The existing mapping, end path and texts | — | — | — |

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| R `runtime/` | Mixed Justified | Yes | Low | Flat by the runtime's existing convention: four files |
| W `.../voice/` | Main-Line | Yes | Low | Unchanged |

## Derived Layering

N/A. No layers change.

## Legacy Removal Policy (Mandatory)

- **Obsolete paths:** the RMS gate, `is_probable_no_speech`, `pcm_rms`, `ARRAY_TYPECODES`, faster-whisper's VAD, and the `warm_up` parameter.
- **Compatibility wrappers kept:** none.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `silent()` (R `speech_backends.py:43-51`) | Replaced. Its only callers are the service and `is_probable_no_speech` | `TOO_SHORT_SECONDS` in `Backend`, plus `spoken_text` | — |
| `pcm_rms`, `ARRAY_TYPECODES` (`:54-71`) | Dead once `silent` goes: its only caller | — | The `array` and `sys` imports go with them, when nothing else uses them |
| `is_probable_no_speech` (`:33-40`) | Its only caller is the worker `:105` | `Backend` | — |
| `vad_filter=not warm_up` (`:175`) | A second, backend-only rule | `spoken_text` | — |
| `warm_up` keyword on `transcribe_pcm16`, `transcribe_file` and `_transcribe_audio` | Dead: its only use is `vad_filter` | — | Callers `transcription_service.py:26` and `voice_input_worker.py:27` drop it |
| Tests of the removed items | Removed | New tests above | — |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Plan |
| --- | --- | --- | --- |
| Keep the RMS gate with a lower threshold | Smallest change | Rejected | No level separates speech from bumps and breath (`segments.py`); remove it |
| Keep `vad_filter` for faster-whisper | Linux behavior unchanged | Rejected | One rule (R DESIGN.md). Verified on a runner; failure → Design Impact |
| Keep `ok` alongside the new outcomes | Old log readers | Rejected | No code reads it |

## Concrete Examples / Shape Guidance

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| The rule | `def spoken_text(segments): return "".join(t for t, p, c in segments if p <= NO_SPEECH_ABOVE and c <= REPETITION_ABOVE).strip()` | A level threshold, or the rule copied into each backend | One rule; based on the model's signals |
| MLX mapping | `spoken_text((s["text"], s["no_speech_prob"], s["compression_ratio"]) for s in result["segments"])` | Using `result["text"]` | `result["text"]` includes dropped segments |
| faster-whisper mapping | `spoken_text((s.text, s.no_speech_prob, s.compression_ratio) for s in segments)` | `vad_filter=True` | — |
| Android | `if (!wav.sounded && wav.samples >= SILENT_TAKE_SAMPLES) onFailure(Failure.INTERRUPTED)` | Sending zeros to the server; a `recordingFailed` after start (hangs the page, AR-002); a new end reason (an older node's bridge drops it) | Errors are told apart from silence on every node version |
| Update | `if (!carryOver && record.runtimeVersion === VERSION) return` then `overlay` + `publish` | Checking the version in `start` and downloading there | Downloads belong to Update and Prepare, which show progress |

## Change / Refactor Sequence

1. **R (branch from `release/0.4`):**
   - Write the reproduction test first: the 65 dB clip reaches the backend. It fails today.
   - Add the rule in `Backend`, then remove the gate, the dead code and `vad_filter`.
   - Update the worker, the server outcomes, the tests and `DESIGN.md`.
   - `requirements-*.txt` unchanged.
2. **X:** the new `VERSION`, exported; the runtime refresh in `install`; the Voice Input version; tests that read `VERSION`.
3. **W:** `VoiceWav.sounded` and `samples`; the `VoiceRecorder` check; the Android tests and the web store test.
4. **Validation:**
   - AC-001 and AC-002 against a test server on darwin (MLX) and a Linux runner (faster-whisper);
   - AC-003 to AC-006 on the emulator and test nodes, with the test Mac node first prepared on the current Voice Input (2.0.1) and then updated to the new package (DS-005);
   - AC-007: rerun only where the two sides meet.
5. **Release, at delivery (REQ-007; DEC-002, approved by the founder 2026-12-17; beta):** the runtime patch, Voice Input and the catalog, with versions set by the delivery engineer from each RELEASE.md; the Android change with the next AutoByteus release.

## Key Tradeoffs

- **The model always runs.** Silence now costs a model call (about 0.2 s for MLX on 5 s; `model.py`) instead of nothing. QR-002 limits the *gate's* cost; the gate is now the model's own output, so it adds nothing. The service is FIFO with a queue of 5, which is unchanged.
- **The thresholds are tuned on whisper-small.** A future model needs the AC-001 and AC-002 sweep again. This is recorded in R's DESIGN.md text.
- **Library defaults are kept.** The libraries keep their own decoding defaults (temperature fallback, internal no-speech skipping); our rule runs on their output.

## Risks

- **faster-whisper without VAD** may produce segments on long silence that MLX does not. Covered by AC-002 on a runner; on failure, a Design Impact.
- **A device that sends exact zeros for 1 s or more on a working microphone** would show "microphone unavailable" for true silence. Unlikely with `VOICE_RECOGNITION` (no noise suppression), and the text still asks the user to check the microphone.
- **Speech below 60 dB SPL** may still come back empty or garbled. This is out of scope (a model limit).
- **Takes over 30 s.** whisper scores `no_speech_prob` and `compression_ratio` per 30 s window, so the rule keeps or drops whole windows. AC-001 now includes two 45 s takes; a failure returns a Design Impact.
- **The interrupted text for a silent take** says "for example by a call". A cast or another app is the more likely cause, but the text is still true: the input was taken away.
- **An offline Update** fails, and the old package stays. Same as 853's carry-over.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Pass | 65 dB speech → service → `transcribe_pcm16` → model → segments kept → text → draft |
| UC-002 | Fixed | First pass: the MLX backend still used `result["text"]`, which would keep dropped segments. Fixed: build the text from `result["segments"]` only |
| UC-003 | Fixed | First pass: any all-zero take failed, including a stop tapped before the first read (empty take) or startup zeros. Fixed: the 1 s minimum (requirements SR-003). ARCH-REV-001 AR-002: `recordingFailed` after start hangs the page (stop pending) or leaves it recording (limit). Fixed: `recordingEnded INTERRUPTED`. Walked: stop pending → finish rejected, `onEnded` → `endDictation` shows the text → `cleanup` bumps the generation → `finishDictation` returns → `finally` clears `isTranscribing`. At the limit → `onEnded` → `endDictation` → `cleanup`. On an older node page, `INTERRUPTED` is accepted (`shellBridge.ts:160`) |
| UC-001 on a prepared node | Fixed | ARCH-REV-001 AR-001: the Update kept runtime 0.4.0. Fixed: DS-005. Walked: Update → `install` → record 0.4.0 ≠ `VERSION` → `overlay` (venv and model kept) → `publish` → swap → `start` reads the new record → the new server. A repeat Update → record at `VERSION` → skip. Offline → throws → old package stays |
| UC-004 | Pass | One recorder per attempt; the service is FIFO; the rule has no state. After a silent take, `cleanup` and `finally` leave the store idle, so the next take starts (web store test) |
| UC-005 | Pass | POST with text → `transcribed`; empty → `no-speech` (also 0-frame, `seconds: 0`); GET → `models`; refusals unchanged |
| UC-006 | Pass | Desktop and iPhone go through the same `Backend`; third-party providers never reach R |
| Warm-up | Pass | The 440 Hz tone runs through the model (it loads the model); its result is ignored |
| Overlap check | Pass | One owner for the no-speech rule |
| Dependencies | Pass | No new edges; the removed edges are listed as forbidden |
| Change inventory | Pass | Every area file appears; every removal has its replacement |

## Guidance For Implementation

- **Reproduction to start from:** `gate.py` in the probe folder (investigation-notes). As a unit test: a 65 dB SPL CDD-level clip with 1.5 s pauses (clip RMS ≈ 89) passed to `TranscriptionService.transcribe` with a mock backend must reach `backend.transcribe_pcm16`. It fails today.
- **Thresholds:** use the constants exactly as written. Do not retune them without a new sweep.
- **Privacy:** no audio and no text in any log, test fixture output or report. Use synthesized clips only.
- **Releases:** R from `release/0.4` (patch); X from `main`. Both follow their RELEASE.md, and the release waits for the founder (DEC-002).

## Design Cases To Record

These are design mistakes found by ARCH-REV-001. They go into the projects' `DESIGN.md` Design Cases sections with the founder's agreement, because project rule files change only with his agreement.

- **X (Voice Input): "a pin is not an install".** A new runtime pin reaches only nodes that run the code which installs that version. Check the Update path for nodes already installed (AR-001).
- **W (phone bridge): "a message is valid only in the states its receiver handles".** Before sending an existing message in a new lifecycle state, check what the receiver does in that state on every node version, including older pages that drop unknown values (AR-002).

## Versions

- **The founder's rule (2026-12-17):** never hard-code a version in requirements; versions are updated.
- **Version numbers.** This design names no future version. The runtime patch and the Voice Input release get their numbers at release, from each repository's RELEASE.md.
- **One source.** Voice Input's `VERSION` is the one place the runtime version is written in code. Tests and probes read it (or the manifest's `runtimeVersion`), so a release changes one line and no test.
- **Current versions in this document** (runtime 0.4.0, Voice Input 2.0.1) are facts about what is installed today, not targets.
