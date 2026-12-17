# Code Review Report — autobyteus-876 (Android dictation "No speech detected")

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` SR-010. AC-001's long takes are now compared in full order, a 0.3 s-pause take is added, and DEC-001 brings in the founder's phone.
- Investigation Notes Reviewed As Context: `investigation-notes.md`; `evidence/SR-010/` (`long2.py`, `long2-*.tsv`)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001–010)
- Design Spec Reviewed As Context: `design-spec.md` SR-010 (the SR-010 diff read in full on top of the SR-009 read in CRR-003)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-005 Pass, with L-004, L-005, L-006)
- Relevant Architecture Review Revision IDs: ARCH-REV-001 to ARCH-REV-005
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (W `fcee551f8c`)
- Relevant Implementation Revision IDs: IR-003 (on IR-001, IR-002)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Current Review Round: 5 (the third implementation review)
- Review Scope: **`Full Re-Audit`** of R. IR-003 changes DS-001's core: `SpeechActivity.span` becomes `chunks`, and `Backend` decodes chunk by chunk and selects the language across chunks. All structural checks and the full scorecard were rerun for R. X (`f3ae3460da`) and W product code are unchanged since CRR-003. Their checks carry forward on CRR-003's evidence and on API-REV-002, which passed AC-002–007 on that code.
- Trigger: `/implementation_engineer` IR-003 handoff (CRR-004 Design Impact → SR-010 → ARCH-REV-005 Pass)
- Prior Review Rounds: CRR-003 (Pass, IR-002); CRR-004 (failure-origin, Design Impact, F-876-03)
- Latest Authoritative Round: 5

**Reviewed source** (branch `codex/android-dictation-no-speech-876`; trees clean apart from the architecture reviewer's own two pending files in W, which are not mine):

| Tree | Base | Reviewed now | Earlier rounds |
| --- | --- | --- | --- |
| R `…/android-dictation-no-speech-876-runtime` | `b017a89` | `8a9fe08437 → d58bb5e560` (5 files) | `3750c05654` (CRR-001), `8a9fe08437` (CRR-003) |
| X `…/android-dictation-no-speech-876-extensions` | `2fef20f` | unchanged `f3ae3460da` | CRR-003 |
| W `…/android-dictation-no-speech-876` | `ec69b5d018` | no product change since `b7a9e1bca7` | CRR-001 |

## Routing Classification Review

- Task size `Medium`, architectural risk `High`, route `Implementation Review`, independent review required: `Yes`.
- Unchanged and still correct. IR-003 changes the decoding of every take on both backends, within the existing owners.

## Review Scope

- **Changed in IR-003:**
  - R `runtime/speech_activity.py`: `span`/`_span` are replaced by `_segments`, `_padded`, `_group` and `chunks`;
  - R `runtime/speech_backends.py`: decoding per chunk, language selection, `_keep`;
  - R `DESIGN.md`;
  - R `tests/test_speech_activity.py`, `tests/test_voice_input_worker.py`.
- **Rechecked unchanged code on the path:** `transcription_service.py`, `transcription_server.py`, `voice_input_worker.py`, `prepare_guard.py`, the launchers and the build (all unchanged since CRR-003).
- **Read against the reference:** faster-whisper 1.2.1 `get_speech_timestamps`, with `max_speech_duration_s`, its last-dip and forced-cut logic, and its padding loop.
- **Explicit exclusions:**
  - the ordered AC-001/002 sweeps on the packaged servers (Mac and Linux, DEC-003), the client intersections and the DEC-001 phone run, which are API/E2E's;
  - AC-008 and the README sync, which are Delivery's.

## Use Cases And Behavior Basis

- **Approved basis:** Yes. A long dictation must come back in full and in order, with nothing added or missing (AC-001 SR-010). Short answers, noise, the Update and Android behave as in CRR-003.
- **Design checked against the code:** Yes; see the table below.
- **Design review:** ARCH-REV-005 Pass. L-004 (the language rule), L-005 (tests on score sequences, the `DESIGN.md` reason and re-sweep note) and L-006 (`span` removal) are all resolved in the code (below).
- **Behavior-basis status:** `Confirmed`. Changed or newly discovered behavior: none.

| UC / Spine | Status | Implementation path and evidence |
| --- | --- | --- |
| UC-001 / DS-001 | Confirmed | `transcribe_pcm16` (`speech_backends.py:85-109`): too short → empty; `chunks = activity.chunks(audio)`; `[]` → empty without the model. For each chunk in order: `np.pad(audio[start:end], 16000)` → `_transcribe_audio` → `list(segments)`, so a lazy faster-whisper decode finishes before the next starts. `spoken_text` runs over all chunks' segments in order. Empty → `("", None)`. Otherwise the language is `language_mode`, or else that of the first chunk with a segment that `_keep` accepts (L-004's wording). That chunk always exists, because non-empty text needs a kept segment, so `next()` cannot raise. |
| UC-001 detector cuts | Confirmed | `_segments` (`speech_activity.py:24-61`) is faster-whisper 1.2.1's state machine, with `dip` = `prev_end`, `resume` = `next_start`, `silence` = `temp_end`. In the same order as fw: threshold reset and resume; the limit `position − start > MAX_SPEECH` (`26 × 16000 − 2 × 6400 − 512`, fw's `max_speech_samples`); then the low-score branch. The limit cuts at the last dip (> 1568 samples, fw's 98 ms) and restarts at `resume`, or, without a dip, cuts at the current window and restarts at the next speech window. A segment ends after 2 s of silence. The IR-002 padding-window guard is kept (`:31-33`), and a final `start < length` matches fw's last check. |
| UC-001 padding and grouping | Confirmed | `_padded` (`:64-69`) equals fw's padding loop. A gap under 2 × 6400 is split at its midpoint; otherwise each side gets 6400; both ends are clamped. Every cut position is a multiple of 512, so gaps are even and fw's `−g//2` equals the midpoint exactly. Ranges therefore touch or have gaps but never overlap. `_group` (`:72-80`) merges ranges in order while `end − chunk start ≤ 416,000`. A single padded segment is at most 402,944 + 12,800 = 415,744 samples, so every chunk is ≤ 26 s, and with 2 × 1 s margins it stays under whisper's 30 s window. Parity: 114/114 real-detector fixtures and 512/512 generated score sequences against fw + grouping (IMP-19). |
| UC-002 | Confirmed | No segment → `[]` → empty without the model. Real ONNX on zeros and σ 150 noise gives `[]` and leaves the input unchanged (`test_speech_activity.py:67-80`). |
| Warm-up / load | Confirmed | `warm_up()` runs `chunks(tone)` and then the model on the tone directly (`:77-83`); load and unload unchanged. |
| UC-003–006, DS-002, DS-004–006 | Confirmed (carried) | No code change since CRR-003 / CRR-001. The worker's file entry still runs through `transcribe_pcm16` (IMP-20 worker replays on both backends). |

## Supported Product Scenario And Reachability Gate (Mandatory)

S-1 to S-6 are carried from CRR-003. They are unchanged apart from S-1, which now requires the full ordered text of long takes (SR-010).

| Scenario ID | Related IDs | Kind | Actor | Goal | Entry | Shape | Forward Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, REQ-001, REQ-005, AC-001 | User | Android user | dictate, including a 50 s take, a take with 0.3 s pauses, or a long leading pause | phone mic → N-2 | Normal | recorder → X `send` → service → `Backend` → `chunks` → model per chunk → `spoken_text` | the full words in order | requirements SR-010; CRR-004; `evidence/SR-010` | Supported Normal Scenario | Use |
| S-7 | AC-001 (design §Risks) | User | speaker with no 0.1 s pause for 26 s | dictate | same | Explicit edge (bounded by the design) | forced cut → touching chunks | no sample lost or repeated; one word may be split | design §Risks; ARCH-REV-005 table row | Supported Explicit Edge Scenario | Use (checked as no loss or overlap) |

### Candidate Finding And Mechanism Gate

C-01 and C-03 to C-14 are carried from CRR-003 with the same dispositions. C-02 stays closed. They are not repeated here; see `code-review-revision-record.md` CRR-003 and the report at W `97c7e1f7f7`.

| Candidate ID | Observation | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-15 | The language comes from the first chunk with a kept segment, even if that segment's text is only whitespace | L-004; C-3 `language` | — | — | `speech_backends.py:104-108` | Reject | — | This is exactly L-004's stated rule, and the test covers a dropped first chunk (`test_decode_each_chunk_with_margins_and_use_first_kept_language`) |
| C-16 | A forced cut can split a word between two chunks | S-7 | 26 s with no dip of 98 ms or more | one garbled word | design §Risks:618; ARCH-REV-005 | Reject | — | Design-accepted bounded risk. The code guarantees touching ranges with no loss (`test_forced_cuts_touch_without_dropping_or_repeating_a_sample`) |
| C-17 | Spacing between chunks relies on whisper's leading space on each chunk's first English segment; the normalized comparison hides spacing | S-1 | — | "word1word2" in a draft if a chunk began without a space | IMP-20: 4/4 English boundaries spaced, raw join matches | Reject as a code finding | API/E2E | The implementation joins exactly as the design specifies (`spoken_text`, design §Reusable Structures). The handoff flags raw-spacing checks to API/E2E. |
| C-18 | In auto mode each chunk detects its language on its own | S-1 | — | a take that switches language decodes each part in its own language | design §Key Tradeoffs | Reject | — | Design intent |
| C-19 | The same sentence repeated back to back collapses | — | — | — | design §Risks; `long2-*.tsv` (runtime 0.4.0 too) | Reject | — | A model limit that predates the ticket; not dictation |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table. Traced boundaries: 2 s silence (0.35 is not silence); last dip > 98 ms used and 96 ms ignored; the limit hit during a pause waits for resume; forced cuts touch, with nothing lost or repeated; grouping accepts exactly 26 s; first-kept-language; requested language wins; all-dropped → `("", None)` | — |
| Data contract followed | 2 | Pass | C-3 shape unchanged; `language` per L-004; no stored-data change in IR-003 | — |
| Persisted-data transition | 2 | Pass (carried) | Directly Usable; IR-003 touches no stored data | — |
| Reusable owned structures / tightness | 2 | Pass | `SampleRange`; `Segment`; `_keep` is the one repetition predicate, used by `spoken_text` and by the language choice | — |
| Spines preserved | 3 | Pass | DS-001: `Backend` → `SpeechActivity.chunks` → model per chunk → `spoken_text`; the other spines are unchanged | — |
| Off-spine clarity | 3 | Pass | Warm-up unchanged apart from `chunks` | — |
| Design health / ownership | 4 | Pass | `SpeechActivity` decides where speech is and how it is cut for the model; `Backend` alone decides empty and the language; no caller looks at chunks | — |
| Duplication | 4 | Pass | The repetition rule is written once (`_keep`) | — |
| Empty indirection | 4 | Pass | `_segments`/`_padded`/`_group` each own one step of the cut, testable on score sequences (L-005) | — |
| Authoritative Boundary Rule | 4 | Pass | The service, server and worker use `Backend` only | — |
| Dependency graph | 5 | Pass | Python `ast` at HEAD: identical edges to CRR-003 (`speech_backends → speech_activity, numpy`; `speech_activity → numpy, onnxruntime`); no new module pair, no cycle | — |
| Visible dependencies | 5 | Pass | unchanged: `build_backend` passes `SpeechActivity()` | — |
| Interface clarity | 6 | Pass | `chunks(audio) -> list[(start, end)]`, half-open, `[]` for no speech; `MAX_CHUNK_SECONDS` public as designed | — |
| Separation / placement | 7 | Pass | Cutting stays with the detector; decoding and joining stay with `Backend` | — |
| Naming | 8 | Pass | `chunks`, `_segments`, `_padded`, `_group`, `dip`, `resume`, `MIN_DIP`, `MAX_SPEECH`, `_keep` | — |
| No legacy retention | 9 | Pass | `span`/`_span` removed (L-006); `git grep -w span` over runtime, tests and docs finds nothing | — |
| Cleanup completeness | 10 | Pass | No unused imports (`ast` check); the old span tests are rewritten as chunk tests | — |
| Test scenarios and assertions | 11 | Pass | Score-sequence tests for every cut rule (L-005), the real-ONNX zeros/noise test, three new `Backend` tests (order, margins, language, all dropped). Worker and load tests updated | — |
| Test Plan: catalog | 11 | `N/A — no test catalog` (R); no W test change | — | — |
| API/E2E readiness | 11 | Pass | The handoff asks for full ordered AC-001 (incl. the 0.3 s-pause take), raw English boundary spacing, AC-002 incl. Linux (DEC-003), the client intersections and the DEC-001 phone run with notice to the founder before playback | — |

## Source File Size And Structure Audit

| Source File | Before (CRR-003) | After | `>500` | `>220` Delta | Action |
| --- | --- | --- | --- | --- | --- |
| R `speech_activity.py` | 61 | 99 | Pass | +38 | — |
| R `speech_backends.py` | 143 | 155 | Pass | +12 | — |
| Others | unchanged | — | — | — | — |

## Legacy / Backward-Compatibility Verdict

Pass. `span`/`_span` and the single-decode path are removed with no shim. The IR-002 padding-window guard is kept on purpose, inside `_segments`.

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- R `DESIGN.md` is updated (L-005). It states the 26 s limit and why (26 + 2 × 1 s < 30 s), the dip and grouping, the language rule, and the re-sweep note "comparing the entire normalized text in order, not just sentence counts".
- R and X READMEs stay with Delivery (C-01, C-08).

## Additional Material Premise Validation

- **Reference parity of the cut.** Traced by hand against faster-whisper 1.2.1, including the evenness of gaps that makes the midpoint equal fw's `g//2`. Confirmed by IMP-19: 114/114 fixtures, 512/512 random score sequences, every range ≤ 26 s, ordered, never overlapping.
- **The design's long-take evidence now compares the full ordered text.** `evidence/SR-010/long2.py:91-97` checks `norm(text) == norm(want)`. This closes CRR-004's premise failure.
- **The window-seam fault predates this ticket.** Runtime 0.4.0's decode returns 638/544 characters on the varied take on MLX (`long2-mlx.tsv`).
- **Ordered replay on both Mac backends** (IMP-17 → IMP-20): the CRR-004 take went from 565 to 544/544, and the 0.3 s-pause take is 544/544, with the raw join equal to the normalized match.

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

None added.

## Classification

N/A (Pass).

## Recommended Recipient

`/api_e2e_engineer`, then an informational notice to `/implementation_engineer`.

## Checks

I read the recorded checks and did not rerun them; they ran on R `d58bb5e560`.
- IMP-17: 565 vs 544 reproduced on both Mac backends.
- IMP-18: 37/37 with dependencies, 36 + 1 skip on three bare Pythons; packaging tests and four archives.
- IMP-19: detector parity and median 25.84 ms per 10 s (QR-002).
- IMP-20: ordered 544/544 on both backends, spaced boundaries, worker replays.

My own runs:
- the `ast` import graph and unused-import check at HEAD;
- `git grep` for `span`/`_span`;
- a hand trace of `_segments`/`_padded`/`_group` against fw 1.2.1.

## Residual Risks

- API/E2E's:
  - the full ordered AC-001 on the packaged Mac and Linux servers, including the 0.3 s-pause take and raw boundary spacing (C-17);
  - AC-002 on both platforms;
  - the client intersections;
  - DEC-001 on the founder's phone: test application ID, synthetic clips only, notice before playback, nothing of the founder's touched.
- A forced cut inside a word (C-16; bounded and design-accepted).
- Delivery's: AC-008, the README sync and the design cases.

## Earlier Rounds

- CRR-001 Pass (IR-001).
- CRR-002 Design Impact (the `no_speech_prob` rule).
- CRR-003 Pass 10/10 (IR-002, a full re-audit including X `install` and the bootstrap).
- CRR-004 Design Impact (F-876-03, the 30 s window seam; resolved by SR-010 and implemented here).

## Latest Authoritative Result

- Review Decision: **Pass** (CRR-005, Full Re-Audit of IR-003)
- Score: 10.0/10; every category 10
- Findings: none
- Recommended Recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Notes: no release authorized by this review (AC-008 is Delivery's).
