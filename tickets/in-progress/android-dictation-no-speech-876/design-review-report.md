# Design Review Report: autobyteus-876 (Android dictation reports "No speech detected")

The latest canonical report is authoritative; `architecture-review-revision-record.md` holds the round history.

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/requirements-doc.md` (SR-009, baseline SR-008 unchanged; UC-001 to UC-006, REQ-001 to REQ-007, AC-001 to AC-008)
- Upstream Investigation Notes: `…/android-dictation-no-speech-876/investigation-notes.md`
- Upstream Solution Revision Record: `…/android-dictation-no-speech-876/solution-revision-record.md` (SR-001 to SR-009)
- Reviewed Design Spec: `…/android-dictation-no-speech-876/design-spec.md` (SR-009, at `2d3105cd96`; HEAD `14c2a45adf` adds only the handoff's send line)
- Supplemental Task Artifacts Reviewed:
  - `handoff-architecture-review.md` ("Round 3", "Round 4");
  - `evidence/SR-008/README.md`;
  - `code-review-report.md` (CRR-002, the Design Impact that triggered SR-008);
  - `follow-ups.md` (FU-001, FU-002).
- Relevant Solution Revision IDs: SR-005 to SR-009 (SR-008 is the design change; SR-009 answers ARCH-REV-003; SR-005 to SR-007 change versions, evidence and the release only)
- Architecture Review Revision Record: `…/android-dictation-no-speech-876/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: the Solution Designer's re-review request for SR-009, after ARCH-REV-003 (Fail: AR-005; L-001 to L-003)
- Prior Review Round Reviewed: 3 (ARCH-REV-003, Fail)
- Latest Authoritative Round: 4
- Round 4 checks: the SR-009 diff of design-spec.md (`ef8f42fbf5..2d3105cd96`); snakers4/silero-vad `LICENSE` (MIT, "Copyright (c) 2020-present Silero Team"); X `index.mjs` `clearWork`/`stop` (`:345-355, :412-415`) for the new work slot; the overlay's unpack of plain files (`:87-121`) for the notice and the model.
- Current-State Evidence Basis. The bases are unchanged: R `origin/release/0.4` `b017a89`, X `origin/main` `2fef20f`, W this worktree. Checked in round 3 and still current:
  - R `runtime/prepare_guard.py:1-100`;
  - R `voice-input-worker.sh:47-55`, `voice-input-worker.cmd:50-60`;
  - R `scripts/build-runtime.sh:46-71`, `tests/build-runtime.test.mjs:57-64`;
  - R `speech_backends.py` (whole file), `transcription_service.py:1-60`, `voice_input_worker.py:1-30`, `transcription_server.py:18-19,174`;
  - R's local import graph, and R `origin/main`'s notice files (`THIRD_PARTY_NOTICES.json`, `licenses/`, `release/compliance/package-notices/`);
  - X `index.mjs:13, 117-138 (overlay/prepare), 345-412 (clearWork, begin, stop), 483-491 (install)`, and the X implementation diff `origin/main..2ab2024`;
  - W `extension-manager.ts:58, 291-302, 444-482`, `server-part-host.ts:67-79, 150-173`;
  - faster-whisper 1.2.1 in the probe venv: `assets/silero_vad_v6.onnx` (sha256 `4cbf549b…17d2`, as the design says), `LICENSE` (MIT, "Copyright (c) 2023 SYSTRAN"), and `vad.py` ("adapted from https://github.com/snakers4/silero-vad");
  - huggingface_hub 0.36.2 `file_download.py:1274-1276`: existing large model files are hashed, not downloaded again.

## Routing Classification Review

- Medium / High. Independent review is required: Yes. SR-008 changes the no-speech rule on every node, adds a dependency and changes how every installed venv is refreshed.
- User approval of the design: not required (design-spec.md:8). The founder approved the release (REQ-007, DEC-002).

## Use Cases And Behavior Basis

- Overall Basis Status: Confirmed.
- SR-008 keeps the intended behavior. It adds two long takes to AC-001 and updates ASM-001. SR-007 adds REQ-007 and AC-008 (the release). SR-005 removes fixed future versions.

| UC ID | Design Alignment | Evidence | Spines Coherent | Review Status |
| --- | --- | --- | --- | --- |
| UC-001 | Pass | Pass. Measured on both backends (`evidence/SR-008/pipe-*.tsv`, `long-*.txt`); Linux on the runner (DEC-003). | Pass. DS-001 now uses `SpeechActivity`. DS-005 runs `prepare`, and DS-006 refreshes the venv. | Confirmed |
| UC-002 | Pass | Pass (19/19 noise clips empty) | Pass | Confirmed |
| UC-003 | Pass | Pass (carried) | Pass (carried) | Confirmed |
| UC-004 | Pass | Pass | Pass | Confirmed |
| UC-005 | Pass | Pass | Pass | Confirmed |
| UC-006 | Pass | Pass | Pass | Confirmed |

## Supplemental Artifact Coherence Verdict

Pass. The handoff's "Round 3" and "Round 4", SR-008 and SR-009, the requirements, the evidence README and the design agree. CRR-002's two failures (F-876-01, F-876-02) are each answered by the SR-008 chain and its walk.

## Task Design Health Assessment Verdict

Pass. The design names the root cause: one fact ("no speech") was decided in three places, by the wrong signal. Its response is one owner, `Backend`, which asks one detector, `SpeechActivity`. It also names the second trigger, a dependency that cannot reach installed venvs, and answers it with DS-006.

## Data Contract Verdict

| Record / Message | Field Meaning | Lifecycle | Flows Walked | Real Data | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Request metadata line `outcome` | Pass | Pass | Pass | Pass | Pass | Pass (carried) |
| C-3 answer | Pass | Pass | Pass | Pass | Pass | Pass (carried) |
| N-2 `recordingEnded` `reason` | Pass | Pass | Pass | Pass | Pass | Pass (carried) |
| `installation.json` `runtimeVersion` | Pass | Pass. `install` reads it; `prepare` → `publish` writes it last. | Pass | Pass (X `:78, :174-175, :483-491`) | Pass | Pass |
| Requirements stamp `.venv/.bootstrap-complete` | Pass. Its content changes from empty to the requirements' sha256. | Pass. `bootstrap` writes it only after `pip` succeeds, so a killed or failed `pip` leaves a mismatch and the next bootstrap retries. | Pass (walk below) | Pass. Today it is read by `prepare_guard.py:61` and the two launchers (`.sh:52`, `.cmd:54-55`); after the change, by `bootstrap` only. | Pass | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Sufficient | Choice Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Voice Input's installed runtime (`runtime/`, `installation.json`, `.venv` with its stamp, `models/`) | Directly usable. At Update, `install` runs `prepare`: overlay → guarded bootstrap (refresh on a hash mismatch) → model check → publish | Pass | Pass. It reuses the Prepare path, with its lock and stdin lifeline, instead of adding a second installer. | Pass, as checked below | Pass | |

Migration safety, against the code:
- The old instance is stopped before `install` runs (`runUpdate` → `unload`, `extension-manager.ts:444-450`), so `pip` never changes a venv that a running server uses.
- The guarded child keeps 853's guards: the OS lock on `prepare.lock` and the stdin lifeline (`prepare_guard.py:83-93`). The new `.venv.lock` is always taken inside `prepare.lock` or alone (launchers), so the two locks cannot deadlock.
- An old empty stamp never equals a hash, so the first bootstrap after the overlay installs `onnxruntime` into the existing venv. On faster-whisper nodes, `pip` finds it already installed.
- The model is kept. `prepare_model_install` calls `snapshot_download` into the existing folder, and huggingface_hub 0.36.2 hashes the existing large files rather than downloading them (`file_download.py:1274-1276`). The pin `huggingface_hub>=0.28,<1` keeps that behavior. Validation step 4 checks it.
- `publish` is the last step, so an Update that fails anywhere keeps the 0.4.0 record and offers the Update again.

## Spine Inventory Verdict

Pass. DS-001 step 3 now shows the full chain: too short → `SpeechActivity.span` → model on margin + span + margin → `spoken_text`. DS-005 goes through `prepare`. DS-006 is a bounded local spine with its two attach points: the guarded prepare and every launcher start.

## Boundary Encapsulation Verdict

Pass.
- `SpeechActivity` is internal to `Backend`. `build_backend` creates it, and the service, server and worker are forbidden to reach it.
- `prepare_guard.bootstrap` becomes the only reader and writer of the stamp; the launchers stop reading it.
- `prepare` stays the only path that installs a runtime version. `install` only decides when it runs.

## Existing Capability / Subsystem Reuse Verdict

Pass.
- The code to adapt is faster-whisper's own VAD. Importing faster-whisper into the MLX venv would pull in ctranslate2 and tokenizers, so the design adapts the code instead.
- The `acquire` helper is reused for `.venv.lock`.
- X's Prepare path is reused for the Update.

## Ownership Overlap Verdict

| Item | Owners | Holds Against Code | Problem |
| --- | --- | --- | --- |
| "This audio has no speech" | `Backend` (was: `silent()` in the service, `is_probable_no_speech` in the worker, `vad_filter` in faster-whisper) | Pass: all three sites are found and removed (`transcription_service.py:5,54-55`; `voice_input_worker.py:13,105`; `speech_backends.py:33-71,175`) | |
| Where speech is in a clip | `SpeechActivity` | Pass | |
| Whether the venv matches its requirements | `prepare_guard.bootstrap` (was: also both launchers) | Pass | |
| "Install runtime VERSION" | `prepare` (overlay inside it) | Pass | |
| Library-internal no-speech skipping | the libraries, left at their defaults | Pass. It is the dependency's own decoding, and it runs only on audio the detector already called speech. | |

## Dependency Graph Verdict

Pass.
- **Current local graph** (R `runtime/`, parsed from the imports): `voice_input_worker` → `speech_backends`, `transcription_server`; `transcription_server` → `speech_backends`, `transcription_service`; `transcription_service` → `speech_backends`; `speech_backends`, `prepare_guard` and `run_pip_ipv4` import no local module. There are no cycles.
- **The new edge** `speech_backends` → `speech_activity`, a new module that imports only `onnxruntime` and `numpy` and reads its model file, adds no cycle.
- **L-003 resolved.** The server's rule now matches the code: it is the composition root, and it imports `build_backend` only to compose (`transcription_server.py:18,174`). It transcribes, loads and unloads only through `TranscriptionService` (design-spec.md:431).

## Interface Boundary Verdict

Pass.
- `warm_up()` replaces the `warm_up` keyword on three signatures. `spoken_text` is a pure function of (text, compression_ratio) pairs. `span` returns samples or `None`.
- **L-001 resolved.** `install` takes the module's work slot (`clearWork()`, then a new `AbortController`) and passes `work.signal` to `prepare`. It clears the slot at the end only if the slot still holds its own controller (design-spec.md:244, :524, :578). Checked against X:
  - `stop` → `clearWork` → `work?.abort()` (`:345-355, :412-415`), and the node calls `stop` on an installing part (`extension-manager.ts:58, 291-302`). So a node stop now ends the guarded child through `prepare`'s `killTree`, and the lifeline remains the backstop.
  - The staged package is loaded from its own folder, so it is a separate module instance, and its slot cannot disturb the stopped old instance.

## Subsystem Allocation, Reusable Structures, Shared Structure Tightness, File Responsibility, Placement

Pass. **AR-005 resolved.** The file mapping now names one notice, R `runtime/THIRD_PARTY_NOTICES.md` (design-spec.md:508):
- It gives the full MIT text with both copyright lines: "Copyright (c) 2023 SYSTRAN" (faster-whisper 1.2.1 `vad.py`) and "Copyright (c) 2020-present Silero Team" (silero-vad, for the code it derives from and for the v6 model). I checked both against the LICENSE files.
- `build-runtime.sh` copies it into the staging folder beside the model, and `tests/build-runtime.test.mjs` asserts the module, the model and the notice are in the archive (:515).
- The `speech_activity.py` header points to it (:506).
- The "or" alternative is gone.
- X's overlay unpacks plain files of any name (`:87-121`), so the notice reaches every node's `runtime/` with the model.

## Removal / Decommission and Legacy Verdicts

Pass. **L-002 resolved.**
- The worker row now says `start_backend` calls `backend.load()` then `backend.warm_up()`, and removes `tempfile`, the warm-up directory and the `write_warm_up_clip` import (:511).
- The `speech_backends.py` row removes `write_warm_up_clip` (`:206-213`) and makes `load()` the one load point for the model and the ONNX session (:505). The Ownership Map agrees (:286-289).
- The Removal / Decommission table itself does not list `write_warm_up_clip`. The file mapping that implementation follows is unambiguous, so I do not score this.

## Change / Refactor Safety, Example Adequacy

Pass.
- The sequence writes the failing reproduction first.
- The examples name the rejected shapes: a `no_speech_prob` threshold, `result["text"]`, `vad_filter=True`, and `overlay` + `publish` without bootstrap.
- The Update example now shows the work slot.
- Tests and probes read `VERSION`.

## Design Walk Verdict

Pass. My walks, with the code:

| Case | Walk | Result |
| --- | --- | --- |
| UC-001, 65 dB with pauses | the service admits it (the gate is gone) → `transcribe_pcm16` → ≥ 0.15 s → `span` finds speech → `_transcribe_audio(1 s zeros + span + 1 s zeros)` → segments → `spoken_text` keeps those ≤ 2.4 → text → `transcribed` | Pass |
| UC-001, unpadded "好" on MLX (F-876-01) | the span is padded 400 ms by VAD, then 1 s of zeros → the model hears it with context (evidence: `pipe-*.tsv`) | Pass |
| UC-001, 30 s of quiet then a sentence on MLX (CRR-002 loop) | the span starts at the speech, so the model never hears the quiet, and `condition_on_previous_text=False` stops the carry-over loop | Pass |
| UC-002, noise | `span` → `None` → empty without the model → `no-speech` | Pass |
| Warm-up, server | `TranscriptionService._load` → `backend.load()` (the model and the ONNX session) → `backend.warm_up()`: the detector runs once on the tone, then the model runs once on it directly → `listening`. Idle unload releases both, and the next request repeats the load. | Pass |
| Warm-up, stdin `serve` (DS-004) | `start_backend` → `load()` → `warm_up()`; no temporary WAV | Pass |
| Update, 2.0.x node with a 0.4.0 record (MLX) | stop the old instance → `install` (staged) → record ≠ `VERSION` → work slot → `prepare`: overlay (download, checksum, unpack, including the notice and the model) → guarded child: `prepare.lock` → `bootstrap`: `.venv.lock` → empty stamp ≠ sha256 → `pip` adds `onnxruntime` → stamp = hash → unlock → `prepare_model_install` (existing files kept) → exit 0 → `fs.access(model)` → `publish` → slot cleared → swap → `start` → launcher → `bootstrap` → hash matches → server | Pass |
| Update repeated | record = `VERSION` → return | Pass |
| Update offline | `overlay`'s manifest download fails before any write → throw → the old package stays | Pass |
| Update, `pip` fails after the overlay | the guarded child exits non-zero → `prepare` throws → no publish → the old package restarts with the new files → its launcher bootstraps under `.venv.lock` → `pip` again. Online, it starts on the new runtime; offline, `start-failed` until the Update is retried. Record 0.4.0, so the Update is offered again. | Pass (recoverable) |
| Node stops during the Update's `pip` | `stopAll` → the installing part's `stop` → `clearWork` aborts the slot → `prepare`'s `cancel` → `killTree` (SIGTERM, then SIGKILL after 2 s) → `pip` ends → stamp unchanged → the next start or Update bootstraps again | Pass |
| Launcher start while a Prepare runs `pip` | the launcher's `bootstrap` waits on `.venv.lock`, then sees the new stamp and returns | Pass |
| The old package's Prepare after a failed Update | overlays 0.4.0 again; its launcher checks only that the stamp exists → runs 0.4.0 with an extra package in the venv | Pass |
| Release (REQ-007, AC-008) | `build-runtime.sh` stages the modules (with `speech_activity`), the model and `THIRD_PARTY_NOTICES.md` → the build test asserts all three → `tar` → release asset → `overlay` on every node | Pass |

## Material Premise Validation

- MP-001 and MP-002: Reachable (ARCH-REV-001), walked and resolved.
- MP-003 (AR-005): Reachable through REQ-007 and AC-008; walked and resolved.
- No new premise.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None open.

### AR-005 (Medium, category 9): the runtime archive shipped the adapted Silero code and model without their license notice

Resolved in SR-009. Verified:
- at design-spec.md:232, :308-309, :506, :508, :515, and the third design case;
- against `build-runtime.sh:46-71`, `tests/build-runtime.test.mjs:57-64`, X `index.mjs:87-121`, and both LICENSE files.

### L-001 (Low, category 7): `install` had no signal for `prepare`

Resolved. Verified at design-spec.md:244, :524, :578, against X `:345-355, :412-415` and `extension-manager.ts:58, 291-302`.

### L-002 (Low, category 10): the worker's warm-up row and an unlisted dead helper

Resolved. Verified at design-spec.md:286-289, :505, :511.

### L-003 (Low, category 6): a dependency rule that the code already broke

Resolved. Verified at design-spec.md:431, against `transcription_server.py:18,174`.

### Earlier rounds

AR-001 and AR-002 are still resolved, and SR-009 does not touch them.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 10 | |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 | (L-003 resolved) |
| 7 | Interface Boundaries | 10 | (L-001 resolved) |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | (AR-005 resolved) |
| 10 | Removal And Legacy | 10 | (L-002 resolved) |
| 11 | Design Walk | 10 | |

Overall: 10/10. Every category is 10, and there are no Low findings.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary pass rule), then an informational note to `/solution_designer`.

## Residual Risks

- **faster-whisper on Linux and real-world noise:** as the design says (DEC-003 on the runner; noise beyond the synthetic set is a non-goal).
- **An Update killed during the local unpack:** carried from ARCH-REV-002, and sharper since SR-008. If new `speech_backends.py` is written but the process dies before `speech_activity.py` or the launcher, the old launcher sees a stamp, skips bootstrap and fails to import. Built-in shows `start-failed`, and retrying the Update completes it (the record still says 0.4.0).
- **A launcher stopped during its own bootstrap:** the `.sh` launcher runs `bootstrap` as a child, and `startServer`'s stop signals only the launcher. A `pip` started at launch (only after a failed Update) can finish on its own and then write the stamp, which is harmless. This is the same as 0.4.0.
- **A node stop in the moment before `install` takes its slot:** `stop` then finds no slot, and the stdin lifeline ends the child when the node exits.
- **Constants tuned on whisper-small and Silero v6:** a model or detector change needs the sweep again, as the design records for R's DESIGN.md.
- **The three design cases** wait for the founder's agreement, as the design says.

## Latest Authoritative Result

- Review Decision: Pass.
- Material-Premise Gate: Pass (MP-001 to MP-003 walked).
- Score: overall 10/10. No category is below 10, and there are no Low findings.
- Notes: AR-005 and L-001 to L-003 are resolved and verified against the code. The SR-008 runtime design holds: the rule, the detector, the warm-up bypass, DS-006's lock and hash, and the Update through `prepare`. Implementation may proceed.
