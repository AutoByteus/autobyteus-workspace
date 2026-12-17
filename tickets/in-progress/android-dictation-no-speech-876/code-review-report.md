# Code Review Report — autobyteus-876 (Android dictation "No speech detected")

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004; REQ-001–006, AC-001–007)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001–005)
- Design Spec Reviewed As Context: `design-spec.md` (read in full)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001, FU-002); `handoff-architecture-review.md`
- Relevant Solution Revision IDs: SR-001 to SR-005
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-001 Fail: AR-001, AR-002; ARCH-REV-002 Pass)
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (W tip `1f0058fcac`)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: `/implementation_engineer` IR-001 handoff
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Failure-origin fields: N/A

**Reviewed source** (all on branch `codex/android-dictation-no-speech-876`; all trees clean):

| Tree | Base | Reviewed |
| --- | --- | --- |
| R `…/android-dictation-no-speech-876-runtime` | `b017a89` (origin/release/0.4) | `3750c05654` |
| X `…/android-dictation-no-speech-876-extensions` | `2fef20f` (origin/main) | `9fc4543a2a`, `2ab2024bcd` |
| W `…/android-dictation-no-speech-876` | `ec69b5d018` | `b9577b6ed5`, `b7a9e1bca7` (source and test helper); later commits are ticket records |

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: three repositories within existing owners. The change alters what "no speech" means on both backends, on every node that uses the server, and adds a persisted-record read at Update. The classification holds.

## Review Scope

- **Changed implementation and behavior reviewed:**
  - R: `speech_backends.py` (the segment rule, too-short check, both backends), `transcription_service.py`, `transcription_server.py` (outcomes), `voice_input_worker.py`, `DESIGN.md`, and the three Python suites.
  - X: `voice-input/server/index.mjs` (`export const VERSION`, `install`, the removed redundant abort check), `extension.json`, `tests/voice-input.test.mjs`.
  - W: `VoiceRecorder.kt` (`VoiceWav.samples`/`sounded`, the silent-take end), `VoiceRecorderTest.kt`, `VoiceWavTest.kt`, `phoneDictation.spec.ts`.
- **Files / areas reviewed:** every changed file. The unchanged consumers were read for the paths that rely on them:
  - `VoiceRecordingCoordinator.kt:58-110`;
  - `VoiceAudioInput.kt`;
  - `server-part-host.ts:110`, which loads only `default`, so the new named `VERSION` export is harmless.
- **Explicit exclusions:**
  - the real-model sweeps, the emulator and the prepared-node Update, which are API/E2E's (AC-001–003, AC-005–007);
  - the two W real-package probes, which API/E2E updates under SR-005;
  - release numbers and the catalog (DEC-002).

## Use Cases And Behavior Basis

- **Approved requirements basis understood:** Yes. Normal-level Android speech reaches the model. Silence and noise stay empty through the model's own segment scores. A take of 1 s or more of exact zeros ends as an interrupted recording on the phone. The log names `transcribed`, `no-speech` and `models`. A prepared node gets the new runtime at Update.
- **Design spec's use cases and production paths verified against the implementation:** Yes; see the table below.
- **Design review report and round confirmed:** ARCH-REV-002 Pass, after AR-001 (pin vs install) and AR-002 (recordingFailed after start).
- **Behavior-basis status:** `Confirmed`
- **Changed or newly discovered behavior:** None.
- **Remaining material ambiguity:** None for source review. The thresholds' fitness on faster-whisper is the design's escalation trigger, which API/E2E checks.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `TranscriptionService.transcribe` no longer gates (R `transcription_service.py`: `silent` and its import removed) and calls `backend.transcribe_pcm16(pcm, language)`. `Backend.transcribe_pcm16` returns empty only for `len(pcm) < 0.15 × 32000` (`speech_backends.py:57-63`), otherwise runs `_transcribe_audio`. MLX builds text from `result["segments"]` through `spoken_text` (`:122-128`); faster-whisper does the same from segment attributes, with `vad_filter` removed (`:148-156`). The reproduction `test_cdd_65_db_with_pauses_reaches_backend` failed before (IMP-01: `0 != 1`) and passes after (IMP-02). DS-005: X `install` overlays and publishes when `installed.runtimeVersion !== VERSION` (`index.mjs:482-492`). |
| UC-002 | Confirmed | `spoken_text` keeps a segment only when `no_speech_prob ≤ 0.65` and `compression_ratio ≤ 2.4`, joined as whisper spaces them and stripped once (`speech_backends.py:36-41`). Empty text carries `language None` on both backends. X `send()` `noSpeech: !text` is unchanged. |
| UC-003 | Confirmed | `VoiceWav.append` records `sounded` on the first non-zero byte among the appended bytes (`VoiceRecorder.kt:15-19`); `samples = (position − 44) / 2`. After the loop and `input.stop()`, a cancel returns with no reply. Otherwise `!sounded && samples ≥ 16,000` → `onFailure(INTERRUPTED)`, else `onFinished` (`:85-88`). This holds for stop and for the limit (`wav.full`). The coordinator maps `INTERRUPTED` → `recordingEnded` (`VoiceRecordingCoordinator.kt:77`, unchanged). The page path is checked in `phoneDictation.spec.ts` for "stop pending" and "10-minute limit": one interrupted toast, no N-2, no draft change, and the next start works. |
| UC-004 | Confirmed | One `VoiceWav` and `VoiceRecorder` per attempt; `spoken_text` is stateless; the service is still FIFO (its tests pass). The retry after an interrupted take is in the spec above. |
| UC-005 | Confirmed | `transcription_server.py:87`: GET → `models`. `:108`: `transcribed` when the text is non-empty, else `no-speech`. Refusals are unchanged. The server test asserts the line keys are exactly `{type, at, from, seconds, outcome}`, the outcomes `transcribed, failed, no-speech, models` and the seconds `1, 1, 0, 0`, with no "private" or "secret" in the log. |
| UC-006 | Confirmed | Desktop and iPhone reach the same `Backend`. Third-party endpoints never reach R. C-3 is unchanged (`{text}` with `language` only when detected). |
| DS-004 (worker) | Confirmed | `voice_input_worker.py` drops `is_probable_no_speech`. `noSpeech: not result.text`. `transcribe_file` checks the frame count from the WAV header (`speech_backends.py:65-70`). |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry | Shape | Forward Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, REQ-001 | User | Android user | dictate normal speech | phone mic → N-2 | Normal | recorder → page → X `send` → R service → `Backend` → model → `spoken_text` | words in the draft | requirements; investigation (`gate.py`, `model.py`) | Supported Normal Scenario | Use |
| S-2 | UC-002, REQ-002 | User | same | say nothing | same | Normal | same → every segment dropped → "" | "No speech detected." | 848 | Supported Normal Scenario | Use |
| S-3 | UC-003, REQ-003 | User / System | Android user while another app or the system silences capture | dictate | same | Normal | `VoiceRecorder` → `INTERRUPTED` → `recordingEnded` | interrupted text; nothing sent | requirements UC-003 | Supported Normal Scenario | Use |
| S-4 | UC-005, REQ-004 | Operational | server owner | diagnose | `extension.log` | Normal | `Handler.do_POST` finally → stderr → X `ctx.log` | distinguishable outcomes | 853 REQ-009 | Supported Normal Scenario | Use |
| S-5 | UC-001 on prepared nodes, AR-001 | Operational | owner updates Voice Input | get the fix | node Update → `install` | Normal | record ≠ `VERSION` → overlay → publish | new runtime, venv and model kept | design DS-005 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | X `README.md:24, 37-38, 49` still say "runtime 0.4.0", "Updating from 2.0.0 to 2.0.1 … without downloading the runtime" and "a manifest for 0.4.0". After this change an Update from 2.0.x does download the runtime program | S-5 | — | the README describes the previous release | grep | Reject as an implementation finding | This ticket, owned by Delivery's documentation sync | The implementer handed the README to Delivery with the release numbers (handoff: Known Risks), which are set at release under DEC-002/SR-005. It is noted for Delivery under Residual Risks. |
| C-02 | The design's Dependency Rules list `transcription_server.py → speech_backends.py` as "Forbidden … (existing)", but the server imports `build_backend` from it at base and head | DS-001 | — | — | the `ast` import listing below | Reject | — | The change neither adds nor extends the edge. 853's approved plan allows it (server start builds the backend). The 876 row is an inaccurate statement in the design text, not a code problem. |
| C-03 | An interrupted overlay at Update can leave mixed runtime modules under the old record | S-5 | an interruption during unpack | a start failure until a retry | design §Risks; handoff | Reject | — | Interrupted execution is out of scope by default (Principle 2); the design accepts it, as 853's carry-over did; retrying the Update recovers |
| C-04 | `VERSION = '0.4.1'` and package `2.0.2` are concrete numbers, while SR-005 says not to hard-code future versions | SR-005 | — | — | `index.mjs:13`, `extension.json` | Reject | — | Code needs a value. SR-005 binds the requirements and design documents and the tests (which now read `VERSION`). The handoff leaves the final numbers to Delivery. |
| C-05 | R tests use `assertTrue(a == b)` instead of `assertEqual` | QR-001 | — | — | test diff | Reject | — | Deliberate: a failure prints no audio or text (design §Guidance: no audio or text in test output) |
| C-06 | A node that prepared Built-in but now uses an endpoint also gets the runtime overlay at Update | S-5 | — | one runtime-archive download | `install` | Reject | — | It is what the design asks (the decision rests only on the record), and it keeps the node ready to switch back |
| C-07 | A working microphone that delivers ≥ 1 s of exact zeros would be reported as interrupted | S-3 | — | — | design §Risks, escalation trigger | Reject | — | Design-accepted; the emulator check belongs to API/E2E's escalation trigger |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table above. Boundaries are traced: 0.15 s exactly reaches the model (`test_short_pcm_and_files_skip_model_but_exactly_150_ms_reaches_it`); 0.65 and 2.4 are inclusive and 0.651 and 2.401 are dropped; a cancel wins over a silent take; the limit path ends as interrupted | — |
| Behavior-defining supplements | 1 | N/A | none | — |
| Data contract followed | 2 | Pass | The metadata `outcome` values match the design's table. C-3 is unchanged. `recordingEnded.reason` stays within {BACKGROUND, INTERRUPTED}. The `installation.json` shape is unchanged; it is now read by `install` | — |
| Persisted-data transition | 2 | Pass | Directly Usable. No migration; the runtime is refreshed through the existing `overlay`/`publish`. The carry-over-only cleanup and settings write stay on the carry-over branch (`index.mjs:489-491`) | — |
| Reusable owned structures | 2 | Pass | `spoken_text` is the one join and filter for both backends; the faster-whisper `" ".join` is removed | — |
| Shared-structure tightness | 2 | Pass | the (text, no_speech_prob, compression_ratio) tuple | — |
| Spines preserved | 3 | Pass | DS-001 through `Backend`; DS-002 at `Handler.do_POST`; DS-003 in `VoiceRecorder` after `input.stop()`; DS-005 in `install` before the swap | — |
| Off-spine clarity | 3 | Pass | Warm-up goes through the rule and its result is ignored; the log stays in `Handler` | — |
| Design health preserved | 4 | Pass | Duplicated policy resolved: `silent()`, `is_probable_no_speech` and `vad_filter` are gone; one rule in `Backend` | — |
| Ownership boundary | 4 | Pass | No caller checks level, length or segments; the coordinator does not touch `VoiceWav` (`grep`: only `VoiceAudioInput` reads `VoiceWav.RATE`, as before) | — |
| Capability reuse | 4 | Pass | The existing `INTERRUPTED` end path, `overlay`/`publish` and `send_json` outcome are reused | — |
| Coordination ownership | 4 | Pass | `install` decides when; `overlay` alone installs | — |
| Duplication | 4 | Pass | none | — |
| Empty indirection | 4 | Pass | none added | — |
| Authoritative Boundary Rule | 4 | Pass | The service and the worker call only `transcribe_pcm16`/`transcribe_file` | — |
| Dependency graph | 5 | Pass | R, Python `ast`, names imported from `speech_backends`. Base: service {TranscriptionResult, normalize_language_mode, silent, warm_up_pcm}, server {build_backend}, worker {…, is_probable_no_speech, …}. Head: service {normalize_language_mode, warm_up_pcm}, server {build_backend}, worker without `is_probable_no_speech`. Module edges are unchanged and the forbidden names are gone. W Kotlin: no import changed. X: only a test edge (`tests/voice-input.test.mjs → voice-input/server/index.mjs` for `VERSION`) | — |
| Visible dependencies | 5 | Pass | nothing new | — |
| Interface clarity | 6 | Pass | `transcribe_pcm16`/`transcribe_file` lose `warm_up`; `spoken_text(segments)` | — |
| Separation / file responsibility | 7 | Pass | Each change sits in its owner. X `index.mjs` stays at 500 non-empty lines (853's one-module deviation; reason holds) | — |
| File placement | 7 | Pass | — | — |
| Flat-vs-over-split | 7 | Pass | — | — |
| Naming | 8 | Pass | `spoken_text`, `TOO_SHORT_SECONDS`, `NO_SPEECH_ABOVE`, `REPETITION_ABOVE`, `sounded`, `samples`, and the outcomes `transcribed`/`no-speech`/`models`; `no-speech` keeps the meaning it has in the web store | — |
| Patch-on-patch | 9 | Pass | The gate is replaced, not wrapped | — |
| Test scenarios and assertions | 11 | Pass | The reproduction runs first; the boundaries of both thresholds and the too-short check on both entries are tested; the stop and limit zero takes, startup zeros and a single non-zero sample; the read count asserts no extra (error-simulating) read; the page's two end states and the retry | — |
| Fixtures/helpers | 11 | Pass | `preparedNode(runtimeVersion)`, `checkTake`; the `start()` helper now waits for a new post (fixes IMP-07's timeout correctly, not by a longer wait) | — |
| No stale/compat-only tests | 11 | Pass | The RMS, RT-010, VAD and `warm_up` tests are removed; the literal `0.4.0`/`0.3.2` in X tests is replaced by `VERSION`/`previousRuntime` | — |
| Test Plan: outside picked groups | 11 | None | The W tests changed are in android-app (`VoiceRecorderTest`, `VoiceWavTest`) and extensions (`phoneDictation.spec.ts`), both picked. R and X: `N/A — no test catalog` | — |
| Test Plan: folder and name | 11 | Pass | Existing files; the new cases are named for what they prove | — |
| Test Plan: catalog | 11 | Pass | No entry needed; `check:test-catalog` OK (IMP-08: 3659 files, 65 groups) | — |
| API/E2E readiness | 11 | Pass | The handoff lists the real-model sweeps (MLX and faster-whisper, including the 45 s takes), the emulator, the prepared-node Update and the SR-005 probe edits | — |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R `speech_backends.py` | ≈170 | 142 | Pass | shrinks | backends and the rule | right | — | — |
| R `transcription_service.py` / `transcription_server.py` / `voice_input_worker.py` | — | 52 / 172 / 107 | Pass | small | one owner each | right | — | — |
| X `voice-input/server/index.mjs` | 500 | 500 | Pass (at the limit; 853's recorded one-module deviation) | +8/−8 | sections by owner | right | — | — |
| W `VoiceRecorder.kt` | ≈74 | 84 | Pass | small | `VoiceWav` + `VoiceRecorder` | right | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | No `ok` outcome kept; no old-gate fallback; no `warm_up` shim |
| No legacy old-behavior retention | Pass | `silent`, `pcm_rms`, `ARRAY_TYPECODES`, `is_probable_no_speech`, `vad_filter` and `warm_up` removed (`grep` over R runtime, tests and docs: none left) |
| Dead code removed | Pass | the `array`/`sys` imports; the redundant `throwIfAborted` after a synchronous SHA-256 (`index.mjs:129`; no await between it and the preceding check) |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the no-speech rule, the log outcomes and the Update behavior.
- Files: R `DESIGN.md` (updated in this change). X `README.md`: lines 24, 37-38 and 49 are for Delivery with the release numbers (C-01).

## Additional Material Premise Validation

None. The premises used are the design's (AR-001, AR-002 and the escalation triggers), all reflected in the code.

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

- Follow-ups this review added: None (FU-001 and FU-002 are the designer's).

## Classification

N/A (Pass).

## Recommended Recipient

- `/api_e2e_engineer`, then an informational notice to `/implementation_engineer`.

## Checks

I read the recorded checks (IMP-01 to IMP-09) and did not rerun them: the code has not changed since they ran.
- IMP-01: the reproduction failed (`0 != 1`).
- IMP-02: 24/24 on each of 3 Pythons.
- IMP-04: 23/23 twice.
- IMP-06: BUILD SUCCESSFUL.
- IMP-07: 72 + 1 timeout, then 73/73, with the helper fixed.
- IMP-08: the test catalog OK.

My own run was the import listing with Python `ast`, base vs head.

## Residual Risks

- API/E2E's:
  - the real-model sweeps on MLX and on Linux faster-whisper without VAD, including the two 45 s takes (the rule works per 30 s window); a miss is a Design Impact;
  - the emulator and the prepared-node Update (AC-003 to AC-006);
  - AC-007 at the intersections;
  - the two W real-package probes, which must read `VERSION` or the manifest's `runtimeVersion` (SR-005).
- Delivery's:
  - the release numbers (DEC-002);
  - X `README.md` lines 24, 37-38 and 49 (C-01);
  - the design cases to record (design §Design Cases To Record), with the founder's agreement.
- Design-text discrepancy (C-02): the server's existing import of `build_backend` is listed as forbidden in this design's Dependency Rules. The code follows 853's approved graph.

## Latest Authoritative Result

- Review Decision: **Pass**
- Review Entry Point: Implementation Review
- Supported Product Scenario Gate: Pass
- Material-Premise Gate: Pass
- Score: 10.0/10; every category 10
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: No release authorized (DEC-002).
