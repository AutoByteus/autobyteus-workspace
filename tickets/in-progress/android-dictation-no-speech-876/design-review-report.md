# Design Review Report: autobyteus-876 (Android dictation reports "No speech detected")

The latest canonical report is authoritative; `architecture-review-revision-record.md` holds the round history.

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/requirements-doc.md` (SR-008; UC-001 to UC-006, REQ-001 to REQ-007, AC-001 to AC-008)
- Upstream Investigation Notes: `…/android-dictation-no-speech-876/investigation-notes.md`
- Upstream Solution Revision Record: `…/android-dictation-no-speech-876/solution-revision-record.md` (SR-001 to SR-008)
- Reviewed Design Spec: `…/android-dictation-no-speech-876/design-spec.md` (SR-008, at `ef8f42fbf5`)
- Supplemental Task Artifacts Reviewed:
  - `handoff-architecture-review.md` ("Round 3");
  - `evidence/SR-008/README.md`;
  - `code-review-report.md` (CRR-002, the Design Impact that triggered SR-008);
  - `follow-ups.md` (FU-001, FU-002).
- Relevant Solution Revision IDs: SR-005 to SR-008 (SR-008 is the design change; SR-005 to SR-007 change versions, evidence and the release only)
- Architecture Review Revision Record: `…/android-dictation-no-speech-876/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: the Solution Designer's request after CRR-002 (Design Impact: the SR-003 `no_speech_prob` rule failed AC-001 on both backends)
- Prior Review Round Reviewed: 2 (ARCH-REV-002, Pass)
- Latest Authoritative Round: 3
- Current-State Evidence Basis. The bases are unchanged: R `origin/release/0.4` `b017a89`, X `origin/main` `2fef20f`, W this worktree. Checked this round:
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

Pass. The handoff's "Round 3", SR-008, the requirements, the evidence README and the design agree. CRR-002's two failures (F-876-01, F-876-02) are each answered by the SR-008 chain and its walk.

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

Pass, with L-003.
- **Current local graph** (R `runtime/`, parsed from the imports): `voice_input_worker` → `speech_backends`, `transcription_server`; `transcription_server` → `speech_backends`, `transcription_service`; `transcription_service` → `speech_backends`; `speech_backends`, `prepare_guard` and `run_pip_ipv4` import no local module. There are no cycles.
- **The new edge** `speech_backends` → `speech_activity`, a new module that imports only `onnxruntime` and `numpy` and reads its model file, adds no cycle.
- **L-003.** The rule row "`transcription_server.py` → `speech_backends.py`: Forbidden (existing)" contradicts the code, which already has that import (see L-003).

## Interface Boundary Verdict

Pass, with L-001.
- `warm_up()` replaces the `warm_up` keyword on three signatures. `spoken_text` is a pure function of (text, compression_ratio) pairs. `span` returns samples or `None`.
- **L-001.** `install(ctx)` is specified to call `prepare(ctx, signal)`, but `install` receives no signal (see L-001).

## Subsystem Allocation, Reusable Structures, Shared Structure Tightness, File Responsibility, Placement

Fail: AR-005. The design ships Silero VAD's adapted code and its model in the runtime archive, but the archive does not carry their license notice.

## Removal / Decommission and Legacy Verdicts

Pass, with L-002.
- The gate, `pcm_rms`, `ARRAY_TYPECODES`, `vad_filter`, the `warm_up` keyword, the SR-003 `NO_SPEECH_ABOVE` rule and the launchers' stamp checks are each listed with what replaces them.
- **L-002.** The worker's warm-up helper is not listed (see L-002).

## Change / Refactor Safety, Example Adequacy

Pass.
- The sequence writes the failing reproduction first.
- The examples name the rejected shapes: a `no_speech_prob` threshold, `result["text"]`, `vad_filter=True`, and `overlay` + `publish` without bootstrap.
- Tests and probes read `VERSION`, so they do not repeat the version.

## Design Walk Verdict

Fail on the release artifact (AR-005). Every runtime walk passes. My walks, with the code:

| Case | Walk | Result |
| --- | --- | --- |
| UC-001, 65 dB with pauses | the service admits it (the gate is gone) → `transcribe_pcm16` → ≥ 0.15 s → `span` finds speech → `_transcribe_audio(1 s zeros + span + 1 s zeros)` → segments → `spoken_text` keeps those ≤ 2.4 → text → `transcribed` | Pass |
| UC-001, unpadded "好" on MLX (F-876-01) | the span is padded 400 ms by VAD, then 1 s of zeros → the model hears it with context (evidence: `pipe-*.tsv`) | Pass |
| UC-001, 30 s of quiet then a sentence on MLX (CRR-002 loop) | the span starts at the speech, so the model never hears the quiet, and `condition_on_previous_text=False` stops the carry-over loop | Pass |
| UC-002, noise | `span` → `None` → empty without the model → `no-speech` | Pass |
| Warm-up, server | `TranscriptionService._load` → `backend.load()` (the model library and the ONNX session) → `backend.warm_up()`: the detector runs once on the tone, then the model runs once on it directly → `listening`. Idle unload releases both, and the next request repeats the load. Through the rule, the tone has no span and the model would not load. The bypass is right. | Pass |
| Warm-up, stdin `serve` (DS-004) | `start_backend` → `load()` → `warm_up()`. See L-002: the file-mapping row says only "drop `warm_up=True`". | Pass, with L-002 |
| Update, 2.0.x node with a 0.4.0 record (MLX) | stop the old instance → `install` (staged) → record ≠ `VERSION` → `prepare`: overlay (download, checksum, unpack) → guarded child: `prepare.lock` → `bootstrap`: `.venv.lock` → python present → empty stamp ≠ sha256 → `pip install --requirement` adds `onnxruntime` → stamp = hash → unlock → `prepare_model_install` (existing files kept) → exit 0 → `fs.access(model)` → `publish` → swap → `start` → launcher → `bootstrap` → hash matches → server | Pass |
| Update repeated | record = `VERSION` → return | Pass |
| Update offline | `overlay`'s manifest download fails before any write → throw → the old package stays | Pass |
| Update, `pip` fails after the overlay | the guarded child exits non-zero → `prepare` throws → no publish → the old package restarts with the new files → its launcher (now the new one) bootstraps under `.venv.lock` → `pip` again. Online, it starts on the new runtime; offline, `start-failed` until the Update is retried. Record 0.4.0, so the Update is offered again. | Pass (recoverable) |
| Node stops during the Update's `pip` | `stopAll` stops the installing part (`extension-manager.ts:291-302`); the staged module's `stop` has no `work` to abort (L-001) → the node exits → the child's stdin closes → `watch_parent` sets `stopped` → `pip` is terminated → the stamp is unchanged → the next start or Update bootstraps again | Pass (lifeline); L-001 |
| Launcher start while a Prepare runs `pip` | the launcher's `bootstrap` waits on `.venv.lock`, then sees the new stamp and returns | Pass |
| The old package's Prepare after a failed Update | overlays 0.4.0 again; its launcher checks only that the stamp exists → runs 0.4.0 with an extra package in the venv | Pass |
| Release (REQ-007, AC-008): the runtime archive reaches nodes | `build-runtime.sh` stages the module list, the requirements files and the launcher (`:49-63`); the design adds `speech_activity` and `silero_vad_v6.onnx` (design-spec.md:512) → `tar` → release asset → X `overlay` unpacks it on every node. The archive carries MIT-licensed code (adapted from faster-whisper, itself adapted from silero-vad) and Silero's model, but no license notice. | **Fail: AR-005** |

## Material Premise Validation

- MP-001 and MP-002: Reachable (ARCH-REV-001), walked and resolved.
- MP-003 (AR-005): the runtime archive is distributed to nodes. Reachable: REQ-007 requires the release, and AC-008 requires the asset to be published and installed by the Update (X `overlay`, `:123-135`). Not circular: the trigger is the approved release, not the review.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`: one Medium (AR-005) in category 9. Classification: Design Impact.

## Findings

### AR-005 (Medium, Design Impact, category 9): the runtime archive ships the adapted Silero code and model without their license notice

- **Protects:** REQ-007 and AC-008 (the runtime patch is published), and UC-001, whose detector code and model reach every node in that archive.
- **Problem.**
  - The design adapts code from faster-whisper 1.2.1 `vad.py` (MIT, "Copyright (c) 2023 SYSTRAN"; the file says it is itself adapted from snakers4/silero-vad, MIT). It also ships Silero VAD v6's model byte-identical.
  - MIT's one condition is that its copyright and permission notice be included in all copies or substantial portions. The copy that leaves the repository is the release archive: `build-runtime.sh` tars only the staging folder (`:46-71`).
  - The design's build row adds only `speech_activity` and the `.onnx` to that folder, and "the build test checks both" (design-spec.md:512).
  - The notice file is placed in the repository instead, as "R `THIRD_PARTY_NOTICES.md` (or the repository's existing notice file)" (design-spec.md:505). That file never reaches the archive. Also, `release/0.4` has no existing notice file, so the alternative names nothing.
  - The `speech_activity.py` header only "names the source, its version and its license" (design-spec.md:503). That does not say it carries the notice, and the model file can carry nothing.
  - So, built as designed, the published patch distributes both works without their notices. The design's own "License compliance" row is not achieved by its file mapping.
- **Proportionate response:**
  - Name one notice file. `release/0.4` has none. On `origin/main`, R's notices ship with each package (`release/compliance/package-notices/*`), so the precedent is a notice that travels with the artifact.
  - The file holds the full MIT text with each copyright line: faster-whisper's for the adapted code, and Silero VAD's for the code it derives from and for the model.
  - `build-runtime.sh` copies it into the staging folder beside `silero_vad_v6.onnx`, and `tests/build-runtime.test.mjs` asserts it is in the archive with the module and the model.
  - The `speech_activity.py` header names the source and points to the notice.
  - Drop "or the repository's existing notice file".

### L-001 (Low, category 7): `install` has no signal for `prepare`

- The design writes `prepare(ctx, signal)` inside `install` (design-spec.md:244, :521, :575). But `install(ctx)` receives no signal (`server-part-host.ts:150-158`), and `prepare` uses `signal` without `?.` (X `:158, :166, :172-173`).
- Implementation would have to pick one. Name it in the design: an `AbortController` that the module's `stop` aborts. That keeps 770 MP-1 ("the node's stop stops it too", `extension-manager.ts:58`) without depending on the process exiting. The stdin lifeline remains the backstop.
- Both choices end in the same state (walk above), so this is a writing gap, not a structural one.

### L-002 (Low, category 10): the worker's warm-up row and an unlisted dead helper

- The `voice_input_worker.py` row says "drop `warm_up=True` (`:27`)" (design-spec.md:508). Read literally, that leaves `transcribe_file(write_warm_up_clip(…), "en")`, which goes through the rule and never loads the model.
- The Removal Plan (:553) and the Interface table (:439) say the worker calls `warm_up()`. Say so in the row too.
- With that change, `write_warm_up_clip` (`speech_backends.py:206-213`) and the worker's `tempfile` use (`:7, :25`) become dead. List them in the Removal Plan.
- Also, the Ownership Map says `warm_up()` "loads SpeechActivity" (:286), while the file mapping has `load()` load it (:502). State one place.

### L-003 (Low, category 6): a dependency rule that the code already breaks

- The Dependency Rules forbid "`transcription_server.py` → `speech_backends.py` … the server goes through the service only (existing)" (design-spec.md:428).
- But `transcription_server.py:18` imports `build_backend` and calls it at `:174`: the server is the composition root that the design itself names (:432).
- Restate the rule: the server may import `build_backend` to compose, and transcribes only through `TranscriptionService`.

### Prior findings

- AR-001 (runtime pin on prepared nodes): still resolved. SR-008 strengthens it: `install` now goes through `prepare`, so the venv is refreshed too.
- AR-002 (end after start): still resolved; SR-008 does not change W.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 10 | |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 9.5 | L-003 |
| 7 | Interface Boundaries | 9.5 | L-001 |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 8 | AR-005 |
| 10 | Removal And Legacy | 9.5 | L-002 |
| 11 | Design Walk | 10 | (the release walk fails on AR-005, scored once, in category 9) |

Overall: 106.5/11 = 9.7. It fails the bar, because category 9 is below 9.5.

## Classification

Design Impact (AR-005). No requirement changes: compliance with the reused code's existing license is not new policy, and the design already set it as its goal ("License compliance", design-spec.md:505).

## Recommended Recipient

`/solution_designer`.

## Residual Risks

- **faster-whisper on Linux and real-world noise:** as the design says (DEC-003 on the runner; noise beyond the synthetic set is a non-goal).
- **An Update killed during the local unpack:** carried from ARCH-REV-002, and sharper now. If new `speech_backends.py` is written but the process dies before `speech_activity.py` or the launcher, the old launcher sees a stamp, skips bootstrap and fails to import. Built-in shows `start-failed`, and retrying the Update completes it (the record still says 0.4.0).
- **A launcher stopped during its own bootstrap:** the `.sh` launcher runs `bootstrap` as a child, and `startServer`'s stop signals only the launcher. A `pip` started at launch (only after a failed Update) can finish on its own and then write the stamp, which is harmless. This is the same as 0.4.0.
- **Constants tuned on whisper-small and Silero v6:** a model or detector change needs the sweep again, as the design records for R's DESIGN.md.

## Latest Authoritative Result

- Review Decision: Fail (Design Impact).
- Material-Premise Gate: Pass (MP-003 reachable through REQ-007).
- Score: overall 9.7. Category 9 = 8 (AR-005); categories 6, 7 and 10 = 9.5 (L-003, L-001, L-002); all others 10.
- Notes:
  - The SR-008 runtime design holds against the code: the rule, the detector, the warm-up bypass, DS-006's lock and hash, and the Update through `prepare`.
  - The one blocking gap is that the release archive lacks the license notice.
  - The three Lows can be fixed in the same revision.
