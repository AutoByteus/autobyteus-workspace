# Code Review Report — autobyteus-876 (Android dictation "No speech detected")

## Latest Round: API/E2E Failure-Origin Review (CRR-004)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Current Code Review Revision ID: `CRR-004`
- Current Review Round: 4
- Review Scope: `N/A` (failure-origin; the CRR-003 implementation review below is context and is not rescored)
- Trigger: `/api_e2e_engineer` API-REV-002 Fail (86.6%)
- Reports reviewed:
  - `api-e2e-execution-coverage-report.md` (§Failure-origin review required — F-876-03);
  - `api-e2e-revision-record.md` (API-REV-002);
  - `evidence/API-03-recipe.md`.
- Failing Case: **F-876-03**, API-03 (MLX) and API-04 (Linux faster-whisper, DEC-003 50081528662), AC-001 / REQ-001. The case is the SR-008 varied take: six sentences said twice, 65 dB, 50.82 s.
- Exact Commands / Execution Mode:
  - the packaged 0.4.1 `serve-http`, real multipart C-3, auto language;
  - observer `runtime/.venv/bin/python -B <check>/varied.py <backend> runtime`, through the shipped `Backend` (API-03b, API-04b; DEC-003 50082191377).
- Failure Evidence:
  - `evidence/API-03.log:151,155-159` and `evidence/API-04.log:157,163-166`: `wrong (expectedLen=544 gotLen=565)`;
  - segments `[(47,1.69,0),(42,1.69,47),(48,1.69,89),(46,1.69,137),(45,1.69,183),(44,1.69,228),(47,1.69,0),(63,1.454,26),(48,1.454,89),…]`;
  - `edit insert … source of extra 26 immediate duplicate True`, identical on both backends.
- Everything else passed: 45/46 speech and 19/19 non-speech on each platform; F-876-01/02 are resolved; AC-002–007 passed, including the real prepared-node Update and the Android → shared Mac route.
- Code under test: R `8a9fe08437`, X `f3ae3460da`, W `97c7e1f7f7`. The same code CRR-003 passed; no product change since.
- Task size / risk: Medium / High (unchanged)

### The failing scenario represents approved behavior

- SR-008 put this exact take into AC-001: "varied sentences; a 12 s pause mid-take" (`requirements-doc.md:13`). REQ-005 asks that long takes get their correct outcome.
- A 50 s dictation is a Supported Normal Scenario (UC-001, UC-004).
- The outcome is invented text in the draft: 21 normalized characters of sentence 7 are repeated at the start of sentence 8. REQ-001/REQ-002 forbid words that were not spoken.
- The harness compares normalized text in order, with the probe's own normalization. The test is valid.

### Where the extra text comes from

- **It is the decoder's own output, and the filter keeps it correctly.** The 8th raw segment is 63 characters, starting at source offset 26 (the last 21 characters of sentence 7), where sentence 8 alone is 42. Its `compression_ratio` is 1.454, under 2.4, so `spoken_text` keeps it exactly as the design says.
- **The duplication sits at the model's 30 s window boundary.** The compression value changes from 1.69 to 1.454 at the same segment on both backends. That is consistent with whisper's long-form seek re-hearing the tail of the first window. Both libraries hold the same model, so the same output on MLX and on faster-whisper points to the model and its windowing, not to either adapter.
- **The code implements the design's chain exactly.** CRR-003 verified it against `evidence/SR-008/pipeline.py`:
  - the Silero span;
  - 1 s of zeros on each side;
  - `condition_on_previous_text=False`;
  - faster-whisper `beam_size=1`;
  - only `compression_ratio > 2.4` dropped.
- **The detector did not cause it.** The span covers the whole take (one region, the pauses are 1.5 s). No samples are cut or repeated before decoding; `np.pad` only adds zeros at the ends.
- **The design's evidence could not have caught it.** `evidence/SR-008/long.py` checked `text.count(sentence) >= expected` for each whole sentence (`all-occurrences`). That check passes when text is added. The recorded `long-mlx.txt` and `long-fw.txt` ("body 12 sentences … all-occurrences True") were therefore never evidence of correct output. The same check returns True on today's reply ([2,2,2,2,2,2]). The design's claim "the whole chain is correct on both backends … 50 s of 12 sentences" (design §Architecture Investigation Evidence, SR-008 `pipeline.py`/`long.py` row) rests on that check.

### Classification

- **F-876-03: Design Impact**, owned by the Solution Designer.
  - The approved chain produces a duplicated phrase at the model's window boundary on both backends. The design's long-take evidence used a check that cannot detect added text.
  - Deciding how long takes are decoded is the design's job: recognition strategy, window and segment handling, and conditioning. So is how legitimately repeated speech is kept.
  - Not an implementation defect: the code is the design's chain.
  - Not a test problem: the real packaged server, an AC-001 clip, and an in-order comparison.
  - Not environment: identical on two platforms and two libraries.
- **Not established: whether the base runtime (0.4.0) produced the same duplication on this clip.** 0.4.0 has MLX with its default `condition_on_previous_text=True`, faster-whisper with `vad_filter`, and no margins. Whatever the answer, the failure keeps an in-scope AC from passing, so it is this ticket's work (ticket-scope). The comparison would tell the Solution Designer whether this ticket's decode changes cause it: `condition_on_previous_text=False` on MLX, and the span plus margins.
- **Review gap:** none in source review. CRR-003 checked that the code reproduces the reference chain, which holds. The duplication is an empirical property of the model's windowing, which the design assigned to validation. For the record: the weakness of `long.py`'s check was visible in that file. It belongs to the design's evidence, which architecture review owns, not to implementation source.
- **No new code-review finding; no score change.** No implementation work until the Solution Designer revises the design. No threshold or parameter tuning without a measured sweep. Any new long-take evidence must compare the full ordered text, not occurrence counts.

### Routing

- Recommended recipient: `/solution_designer` (Design Impact).
- After the revision come implementation, source review, then API/E2E. API/E2E reruns F-876-03 first, then the affected AC-001/002 cases on both platforms and the client intersections.

---

## Implementation Review (CRR-003, context for the round above)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-008; REQ-001–007, AC-001–008, QR-001–002)
- Investigation Notes Reviewed As Context: `investigation-notes.md`; `evidence/SR-008/` (`pipeline.py`, `vad.py`)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001–009)
- Design Spec Reviewed As Context: `design-spec.md` SR-009 (read in full)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001, FU-002)
- Relevant Solution Revision IDs: SR-006 to SR-009 (on SR-001 to SR-005)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-004, Pass)
- Relevant Architecture Review Revision IDs: ARCH-REV-001 to ARCH-REV-004
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (W `9a8b5713ad`)
- Relevant Implementation Revision IDs: IR-002 (on IR-001)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3 (the second implementation review)
- Review Scope: **`Full Re-Audit`**. IR-002 changes the data-flow spine (a new owner `SpeechActivity` on DS-001, a new rule in `Backend`) and the venv bootstrap (DS-006). It also changes the Update path (DS-005) and spreads across both launchers, the build and both requirements files. All structural checks and the full scorecard were rerun.
- Trigger: `/implementation_engineer` IR-002 handoff (rework after CRR-002 Design Impact → SR-008/SR-009, ARCH-REV-004 Pass)
- Prior Review Round Reviewed: CRR-001 (Pass, IR-001) and CRR-002 (failure-origin, Design Impact)
- Latest Authoritative Round: 3

**Reviewed source** (all on branch `codex/android-dictation-no-speech-876`; trees clean):

| Tree | Base | IR-001 (reviewed in CRR-001) | Reviewed now |
| --- | --- | --- | --- |
| R `…/android-dictation-no-speech-876-runtime` | `b017a89` (origin/release/0.4) | `3750c05654` | `324fd8b652`, `8a9fe08437` |
| X `…/android-dictation-no-speech-876-extensions` | `2fef20f` (origin/main) | `2ab2024bcd` | `f3ae3460da` |
| W `…/android-dictation-no-speech-876` | `ec69b5d018` | `b7a9e1bca7` | no product change since IR-001. The only non-ticket diff from `b7a9e1bca7` is API/E2E's two gated probes (API-REV-001 scope; its test review covers them). |

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: still correct. The changes stay inside existing owners plus one new owner (`SpeechActivity`). The new rule changes "no speech" on both backends for every node, adds a dependency (`onnxruntime`) and changes how installed venvs are refreshed.

## Review Scope

- **Changed implementation reviewed (IR-001 → IR-002):**
  - R: `speech_activity.py` (new), `silero_vad_v6.onnx` (new), `THIRD_PARTY_NOTICES.md` (new), `speech_backends.py`, `transcription_service.py`, `voice_input_worker.py`, `prepare_guard.py`, `voice-input-worker.sh`, `voice-input-worker.cmd`, both `requirements-*.txt`, `scripts/build-runtime.sh`, `DESIGN.md`, and the tests (`test_speech_activity.py` new, `test_voice_input_worker.py`, `test_prepare_guard.py`, `test_transcription_server.py`, `test_transcription_service.py`, `build-runtime.test.mjs`).
  - X: `voice-input/server/index.mjs` (`install`, `takeWork`, required `signal`), `tests/voice-input.test.mjs`.
- **Rechecked unchanged code on the paths:**
  - R `transcription_server.py` (outcomes from IR-001, imports);
  - X `prepare`, `overlay`, `publish`, `stop`, `change`;
  - W `extension-manager.ts:444-483`: Update unloads the old part, then loads the staged package and runs its `install`;
  - `server-part-host.ts:110`: one `import()` per package path, so the staged module is a separate instance.
- **W Android and web** are unchanged since CRR-001. That review's findings and scores for them carry forward.
- **Explicit exclusions:**
  - the real-model sweeps (AC-001/002 incl. Linux, DEC-003), the prepared-node Update and the emulator route (AC-003–006), which are API/E2E's;
  - the two W probes (API/E2E's own changes);
  - release numbers and AC-008 (Delivery, DEC-002).

## Use Cases And Behavior Basis

- **Approved requirements basis understood:** Yes. Normal Android speech, including unpadded short answers and long leading pauses, reaches the model. Silence and noise stay empty without invented words. A silent Android take ends as interrupted. The log names outcomes. A prepared node gets the new runtime and its dependency at Update.
- **Design spec's use cases and production paths verified against the implementation:** Yes; see the table below.
- **Design review confirmed:** ARCH-REV-004 Pass (after AR-005 and L-001–L-003).
- **Behavior-basis status:** `Confirmed`
- **Changed or newly discovered behavior:** None.
- **Remaining material ambiguity:** None for source review. Detection quality on real recognition is empirical; it is API/E2E's escalation trigger.

| UC / Spine | Status | Implementation path and evidence |
| --- | --- | --- |
| UC-001 / DS-001 | Confirmed | `TranscriptionService.transcribe` admits FIFO and calls `backend.transcribe_pcm16` (no gate). `Backend.transcribe_pcm16` (`speech_backends.py:79-94`): `len(pcm) < 0.15 × 32000` → empty; float32; `activity.span(audio)` → `None` → empty without the model; else `np.pad(audio[start:end], 16000)` (1 s of zeros each side) → `_transcribe_audio` → `spoken_text` → text, with `language` only when the text is non-empty. MLX passes `condition_on_previous_text=False` and reads `result["segments"]` (`:153-158`); faster-whisper passes `beam_size=1, condition_on_previous_text=False`, no `vad_filter` (`:170-174`). IMP-10 → IMP-13: 2/7 → 7/7 on both backends for the CRR-002 failure classes. |
| UC-001 detector | Confirmed | `SpeechActivity.span` (`speech_activity.py:55-75`) reproduces faster-whisper 1.2.1's `SileroVADModel.__call__`: pad to the next 512 (a full window even on a boundary), 64-sample context rolled from the previous window, first context zero, and the last window's tail zeroed (fw's in-place view side effect). Batches of 10,000 carry `h`/`c`, and the state is fresh per call. `_span` (`:17-35`) is the first-start/last-end reduction of fw's `get_speech_timestamps` with the defaults: 0.5 / 0.35, a 2 s minimum silence measured as `position − silence ≥ 32,000` (fw: `not < min_silence_samples`), 400 ms padding clamped to `[0, length]`, an open last region ending at `length`. A padding-only final window can neither start nor reopen a region. In fw it would start a region that the final `> min_speech_samples` check discards, so the result is the same. Detector boundaries matched fw on 105/105 fixtures (IMP-13). |
| UC-002 / DS-001 | Confirmed | No span → empty, the model not called. A span → `spoken_text` drops segments with `compression_ratio > 2.4` (inclusive at 2.4), joins with `""` and strips once. IMP-13's controls (84, 100) are empty on both backends. `test_speech_activity` runs the real bundled ONNX on zeros and σ 150 noise (`None`, and the input is not mutated). |
| UC-001 load / warm-up | Confirmed | `load()` loads the detector, then the model. `warm_up()` runs `span` on the tone and the model on the tone directly, consuming lazy fw segments. `unload()` releases both. The service (`_load`) and the worker (`start_backend`) call `load()` then `warm_up()`. `write_warm_up_clip` and the temp folder are gone. |
| UC-003, UC-004 (Android) | Confirmed (carried from CRR-001) | W product code unchanged since `b7a9e1bca7`. |
| UC-005 / DS-002 | Confirmed (carried) | `transcription_server.py:87,108` unchanged: `models` / `transcribed` / `no-speech`. |
| UC-006 | Confirmed | Desktop and iPhone use the same `Backend`; C-3 unchanged. |
| DS-004 (worker) | Confirmed | `transcribe_file` reads a 16 kHz mono PCM16 WAV with `wave` (else `ValueError`, including `wave.Error`/`EOFError`), then calls `transcribe_pcm16`; `noSpeech: not result.text`. |
| DS-005 (Update) | Confirmed | X `install` (`index.mjs:477-492`): `takeWork()` claims the module's abort slot synchronously, before any await, so `stop` can cancel even the first record read. No record → return. A saved provider with a record at `VERSION` → return. Otherwise `throwIfAborted`, progress, then `prepare(ctx, signal)`: overlay → the runtime's guarded `prepare` (bootstrap, then the model check) → `fs.access(model)` → `publish`. Only the carry-over then cleans `temp`/`downloads` and saves settings (now with `signal`). `finally` releases the slot only if it still holds its own controller. A failure throws before `publish`, so the old record stays. The node keeps the old package (`extension-manager.ts:455-459`). |
| DS-006 (bootstrap) | Confirmed | `prepare_guard.bootstrap` (`:61-75`) runs under `<runtime>/.venv.lock` (the existing `acquire`). With no venv python: the stamp is removed and the venv created. A stamp equal to the requirements' SHA-256 → return. Otherwise `pip install --requirement`, then the hash is written, only on success (a failed pip raises `SystemExit` first). Both launchers now always delegate (`.sh:51`, `.cmd:53`), and nothing outside `prepare_guard.py` mentions the stamp (grep). Lock order is acyclic: guarded prepare takes `prepare.lock` → `.venv.lock` (released) → model; a launcher start takes `.venv.lock` only. |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry | Shape | Forward Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, REQ-001, AC-001 | User | Android user | dictate normal speech, including an unpadded short answer or a long leading pause | phone mic → N-2 | Normal | recorder → page → X `send` → R service → `Backend` → `SpeechActivity.span` → model on span + margins → `spoken_text` | words in the draft | requirements; CRR-002; `evidence/SR-008` | Supported Normal Scenario | Use |
| S-2 | UC-002, REQ-002, AC-002 | User | same | say nothing in a quiet or noisy room | same | Normal | same → no span → "" | "No speech detected." | requirements; `evidence/SR-008/out-vad.tsv` | Supported Normal Scenario | Use |
| S-3 | UC-003, REQ-003 | User / System | Android user while capture is silenced | dictate | same | Normal | `VoiceRecorder` → `INTERRUPTED` → `recordingEnded` | interrupted text; nothing sent | CRR-001 | Supported Normal Scenario | Use |
| S-4 | UC-005, REQ-004 | Operational | server owner | diagnose | `extension.log` | Normal | `Handler` → stderr → X `ctx.log` | distinguishable outcomes | CRR-001 | Supported Normal Scenario | Use |
| S-5 | UC-001 on prepared nodes, AC-003, AC-008 | Operational | owner updates Voice Input on a node prepared on 0.4.0 | get the fix | node Update → staged `install` | Normal | record ≠ `VERSION` → `prepare` → overlay → bootstrap refreshes the venv (`onnxruntime`) → model check → `publish` → swap → `start` → launcher bootstrap (stamp matches) | the new runtime runs; settings and model kept | design DS-005/DS-006 | Supported Normal Scenario | Use |
| S-6 | DS-005, 770 MP-1 | Operational | the node stops while an Update installs | shut down | `extension-manager.ts:295-301` → staged part's `stop` | Explicit edge (MP-1 contract) | `stop` → `clearWork` aborts `install`'s signal → `prepare` kills the child → `install` rejects; the old record stays | prompt stop; a retry finishes | X tests (IMP-15) | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 (carried) | X `README.md` lines 24, 37-38 and 49 still describe runtime 0.4.0 and an Update without a runtime download | S-5 | — | stale docs | CRR-001 | Reject as an implementation finding | This ticket, Delivery's docs sync | Release numbers are set at release (DEC-002); the handoff names it |
| C-02 (resolved by design) | CRR-001: the design listed the server's `build_backend` import as forbidden | — | — | — | design-spec Dependency Rules (now: "may import `build_backend` only to compose the service") | Closed | — | SR-009 corrected the design text; the code imports only `build_backend` (`transcription_server.py:18`) |
| C-03 (carried) | An interrupted overlay can leave mixed runtime modules | S-5 | interruption mid-unpack | start failure until a retry | design §Risks | Reject | — | Interrupted execution is out of scope by default (Principle 2); a retry recovers |
| C-04 (carried) | Concrete `VERSION` / package numbers | SR-005 | — | — | `index.mjs:13` | Reject | — | Code needs a value; tests read `VERSION`; Delivery sets the numbers |
| C-05 (carried) | `assertTrue(a == b)` style in R tests | QR-001 | — | — | test diff | Reject | — | Deliberate: a failure prints no audio or text |
| C-06 (carried, widened) | A node that prepared Built-in but now uses an endpoint also runs `prepare` at Update (pip refresh and model check) | S-5 | — | an extra download; an Update that fails if Hugging Face cannot be reached | `install` | Reject | — | The design's rule rests on the record, as SR-009 decided. The node stays ready to switch back, and a failure keeps the old package. |
| C-07 (carried) | A working microphone that delivers ≥ 1 s of exact zeros would be reported as interrupted | S-3 | — | — | design §Risks | Reject | — | Design-accepted; the emulator check is API/E2E's escalation trigger |
| C-08 | R `README.md:43` says the bundle has "no model or Python environment"; it now carries the Silero detector model | S-5 | — | stale docs | grep | Reject as an implementation finding | This ticket, Delivery's docs sync | Named in the handoff (Known Risks) for Delivery; R `DESIGN.md` is already updated |
| C-09 | The stdin `serve` entry now accepts only a 16 kHz mono PCM16 WAV; R `DESIGN.md` says the worker contract changes "only by adding" | DS-004 | — | a non-16 kHz WAV would be refused | `speech_backends.py:96-104` | Reject | — | The design decided it (SR-008/009, ARCH-REV-004). The mode has no consumer (FU-002 grep), and the former Electron caller wrote 16 kHz mono PCM16. IR-001 already required WAV. R `DESIGN.md` states the format. |
| C-10 | Both launchers now start the system Python for `bootstrap` on every start | DS-006 | every start | under a second per start | design §Key Tradeoffs | Reject | — | Design-accepted cost of one stamp owner |
| C-11 | A launcher start whose stamp mismatches runs pip with no lifeline (`stopped` never set) | DS-006 | a start right after a failed Update | — | `prepare_guard.py:85-87` | Reject | — | Pre-existing behavior (the old launcher bootstrapped the same way). DS-005 refreshes the venv before `publish`, so a normal start finds a matching stamp. |
| C-12 | `install`'s `takeWork()` would stop a running server (`life`) on the same module instance | S-5 | — | — | `index.mjs:344-354` | Reject: not reachable | — | The node unloads the old part first and imports the staged package as a separate module (`extension-manager.ts:448-475`, `server-part-host.ts:110`), so `life` is `null` there. |
| C-13 | `Backend.load` loads the detector before the model; a model-load failure leaves the session loaded | DS-001 | model load error | — | `speech_backends.py:63-65` | Reject | — | No consequence. The service retries `load` (the session is replaced) and the worker exits on a start failure. |
| C-14 | `write`, `overlay` and `unpackTarGz` now require `signal` (`signal?.` → `signal.`) | DS-005 | — | a missing signal would throw | `index.mjs:24-29,115,128-131`; every caller (`persist`, `prepare`, `install`) passes one | Reject (improvement) | — | A required collaborator is no longer optional (Principle 13). The search found no caller without a signal. |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table. Boundaries traced: 0.15 s (`bytes(4798)` empty without the detector; `4800` reaches it); margin lengths exact (`33900 = 1900 + 2 × 16000`); 2.4 kept, 2.41 dropped; detector parity with fw at the 2 s silence edge (`0.35` is not silence; 64 windows) and the padding-only window; the failed pip leaves the stamp; concurrent bootstraps install once; abort before and during `prepare`; retry succeeds | — |
| Behavior-defining supplements | 1 | N/A | none | — |
| Data contract followed | 2 | Pass | The stamp holds the requirements' SHA-256 (the design's one changed shape). The `outcome` values, C-3, N-2 and `installation.json` are unchanged | — |
| Persisted-data transition | 2 | Pass | Directly Usable. An old empty stamp never equals a hash, so the first bootstrap refreshes in place; no migration code. Weights untouched (IMP-14: inode, size and mtime) | — |
| Reusable owned structures | 2 | Pass | One `spoken_text` for both backends; one `SpeechActivity` built by `build_backend` per backend | — |
| Shared-structure tightness | 2 | Pass | `(text, compression_ratio)`; `no_speech_prob` is gone from the tuple | — |
| Spines preserved | 3 | Pass | DS-001 runs through `Backend` → `SpeechActivity` → model → `spoken_text`; DS-005 in `install` → `prepare`; DS-006 in `bootstrap`, attached at the guarded prepare and the launchers | — |
| Off-spine clarity | 3 | Pass | Warm-up bypasses the rule by design (the tone is not speech) and exercises both engines; the license notice ships with the archive | — |
| Design health preserved | 4 | Pass | One owner of "no speech" (`Backend`); one owner of "where speech is" (`SpeechActivity`); one owner of venv freshness (`bootstrap`); one installer (`prepare`) | — |
| Ownership boundary | 4 | Pass | The service, server and worker never touch spans, segments or the detector. The launchers never touch the stamp. `install` never calls `overlay`/`publish` directly | — |
| Capability reuse | 4 | Pass | The existing `acquire`, `run`, `prepare` and `takeWork`/`clearWork` slot; fw's VAD adapted rather than imported (the MLX venv has no faster-whisper; design §Reuse) | — |
| Coordination ownership | 4 | Pass | `install` decides when; `prepare` installs; `bootstrap` decides pip | — |
| Duplication | 4 | Pass | `start` and `begin` now share `takeWork()`; no copied rule | — |
| Empty indirection | 4 | Pass | `SpeechActivity` holds a session and the span rule; `takeWork` combines the clear with the claim for three callers | — |
| Authoritative Boundary Rule | 4 | Pass | Callers use `Backend.load/warm_up/transcribe_*/unload` only | — |
| Dependency graph | 5 | Pass | R, Python `ast` over `runtime/*.py` at `b017a89`, `3750c05654` and HEAD. The only new edges are `speech_backends → speech_activity` and `speech_activity → numpy, onnxruntime`, which the design plans (Dependency Rules). No cycle. No edge from the service, server or worker to `speech_activity`. The server imports only `build_backend`. X: no import changed. W: no change | — |
| Visible dependencies | 5 | Pass | `SpeechActivity` is passed to the `Backend` constructor by `build_backend` (the composition point); no lookup or singleton | — |
| Interface clarity | 6 | Pass | `span(audio) -> (start, end) | None`, half-open samples; `warm_up()` replaces the `warm_up` keyword; `transcribe_file` states its format | — |
| Separation / file responsibility | 7 | Pass | Detection in `speech_activity.py`; the rule in `speech_backends.py`; the stamp in `prepare_guard.py` | — |
| File placement | 7 | Pass | Flat `runtime/` by convention; the model sits beside its module, as the build copies it | — |
| Flat-vs-over-split | 7 | Pass | — | — |
| Naming | 8 | Pass | `SpeechActivity.span`, `MODEL_MARGIN_SECONDS`, `REPETITION_ABOVE`, `takeWork`, `digest`/`STAMP` | — |
| Patch-on-patch | 9 | Pass | The SR-003 `no_speech_prob` rule is removed, not kept beside the detector. The padding-window fix (`8a9fe08`) corrects the adaptation to match the reference, with its own test | — |
| Test scenarios and assertions | 11 | Pass | Decision tests cover short, no span, the margin and the filter. Both library call shapes are checked with exact kwargs. Detector tests: span reduction, plus real ONNX on zeros and noise when the dependencies are installed. Guard tests: missing, empty and different stamps, failure then retry, concurrency. X tests: prepare at Update, prepare failure, stop while waiting for the lock and then retry, stop during the record read, same-pin skip | — |
| Fixtures/helpers | 11 | Pass | The scripted `run_pip_ipv4.py` and the `TEST_PREPARE_FAIL` launcher switch | — |
| No stale/compat-only tests | 11 | Pass | The `no_speech_prob` and temp warm-up tests are removed; the `.bootstrap-complete` keep-file fixture is renamed so it no longer fakes a stamp | — |
| Test Plan: outside picked groups | 11 | None | R and X: `N/A — no test catalog`. W: no test changed by implementation in IR-002 | — |
| Test Plan: folder and name | 11 | Pass | `tests/test_speech_activity.py` follows R's layout | — |
| Test Plan: catalog | 11 | N/A | no W test change | — |
| API/E2E readiness | 11 | Pass | The handoff lists F-876-01/02 first on the packaged server, full AC-001/002 on Mac and the Linux runner, the prepared-node Update with an empty stamp, the emulator route and the AC-007 intersections | — |

## Source File Size And Structure Audit

Effective non-empty lines (implementation source only):

| Source File | Base | Head | `>500` | `>220` Delta | SoC | Placement | Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R `speech_backends.py` | 163 | 143 | Pass | shrinks | the rule and both backends | right | — |
| R `speech_activity.py` | new | 61 | Pass | new, small | the detector | right | — |
| R `prepare_guard.py` | — | 95 | Pass | +7 | bootstrap and guarded prepare | right | — |
| R `transcription_service.py` / `voice_input_worker.py` | — | 52 / 105 | Pass | small | — | right | — |
| X `voice-input/server/index.mjs` | 500 | 500 | Pass (at the limit, not grown; 853's recorded one-module deviation) | +27/−27 | sections by owner | right | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | No old-stamp branch: an empty stamp simply mismatches. No kept `no_speech_prob` rule. No `vad_filter` |
| No legacy old-behavior retention | Pass | `grep` over R runtime, tests and docs: no `NO_SPEECH`, `no_speech`, `vad_filter`, `is_probable`, `pcm_rms`, `silent`, `write_warm_up_clip` or `BOOTSTRAP_STAMP` |
| Dead code removed | Pass | The `tempfile` import, the launchers' stamp variables and `goto` labels, and the duplicated slot code in `start`/`begin`. An `ast` check of `runtime/*.py` finds no unused import |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`.
- R `DESIGN.md`: updated (bundle contents, launcher delegation, the rule, detector and stamp).
- R `README.md:43` (C-08) and X `README.md` (C-01): Delivery's docs sync.
- `THIRD_PARTY_NOTICES.md` ships in the archive and is asserted by `build-runtime.test.mjs`.

## Additional Material Premise Validation

- Detector parity with faster-whisper 1.2.1: traced by hand (above) and confirmed by IMP-13 (105/105).
- The design premise "the chain reproduces `evidence/SR-008/pipeline.py`" matches the code: Silero defaults, first-to-last span, 1 s zero margin, `condition_on_previous_text=False`, fw `beam_size=1`, drop `compression_ratio > 2.4`.
- The full sweep and Linux remain API/E2E's escalation triggers.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10.0/10.

## Findings

None.

## Follow-ups

- Added by this review: None. FU-001 and FU-002 are the designer's.

## Classification

N/A (Pass).

## Recommended Recipient

- `/api_e2e_engineer`, then an informational notice to `/implementation_engineer`.

## Checks

I read the recorded checks and did not rerun them: they ran on the reviewed heads (R `8a9fe08437`, X `f3ae3460da`).
- IMP-10: 2/7 before.
- IMP-11: 31 cases on three bare Pythons (one real-ONNX skip each) and 31/31 with dependencies, including the red padding-window case before `8a9fe08`.
- IMP-12: four archives and their manifests.
- IMP-13: 7/7 on each backend, 105/105 detector parity, median 30.52 ms per 10 s (QR-002 ≤ about 50 ms).
- IMP-14: the missing dependency installed into the existing venv, with the weights untouched; a fresh install.
- IMP-15: 26/26.
- IMP-16: 140/140, checksum OK.

My own runs:
- the Python `ast` import graph of `runtime/*.py` at base, IR-001 and HEAD;
- an `ast` unused-import check;
- `git grep` for removed names, stamp references and launcher labels.

## Residual Risks

- API/E2E's:
  - F-876-01/02 rechecked first, on the packaged server;
  - full AC-001/002 on MLX and on Linux faster-whisper (DEC-003), including the long takes;
  - the prepared-node Update with an empty stamp and a missing dependency;
  - the emulator route (AC-003–006) and AC-007.
- Real-world noise beyond the synthetic set (design §Risks).
- Delivery's: AC-008 (release under DEC-002), R `README.md:43`, X `README.md` (C-01, C-08), and the design cases with the founder's agreement.

## Earlier Rounds

- CRR-001: Pass 10/10 on IR-001.
- CRR-002: failure-origin review of API-REV-001. F-876-01/02 were a Design Impact (the `no_speech_prob` rule's evidence excluded unpadded short answers), resolved by SR-008/SR-009 and implemented in IR-002. History is in `code-review-revision-record.md`.

## Latest Authoritative Result

- Review Decision: **Fail** (CRR-004, failure-origin); the origin is Design Impact
- Review Entry Point: API/E2E Failure-Origin Review
- Supported Product Scenario Gate: Pass. The 50 s varied take is in AC-001 (SR-008); a long dictation is a Supported Normal Scenario.
- Material-Premise Gate: Fail for the design premise "the chain is correct on 50 s of 12 sentences". `long.py`'s occurrence check cannot detect added text.
- Score: not rescored. CRR-003's 10.0/10 stands for the code as written; no implementation finding.
- Failure Origin: Design Impact (F-876-03)
- Recommended Recipient: `/solution_designer`
- Notes:
  - Keep AC-002 (19/19) and the now-passing F-876-01/02 cases through any revision.
  - No release authorized.
