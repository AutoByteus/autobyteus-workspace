# Design Review Report: autobyteus-876 (Android dictation reports "No speech detected")

The latest canonical report is authoritative; `architecture-review-revision-record.md` holds the round history.

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/requirements-doc.md` (SR-010; UC-001 to UC-006, REQ-001 to REQ-007, AC-001 to AC-008)
- Upstream Investigation Notes: `…/android-dictation-no-speech-876/investigation-notes.md`
- Upstream Solution Revision Record: `…/android-dictation-no-speech-876/solution-revision-record.md` (SR-001 to SR-010)
- Reviewed Design Spec: `…/android-dictation-no-speech-876/design-spec.md` (SR-010, at `1719fcea49`; HEAD `bf531935c7` adds only the handoff's send line)
- Supplemental Task Artifacts Reviewed:
  - `handoff-architecture-review.md` ("Round 5");
  - `evidence/SR-010/README.md`, `long2.py`, `long2-mlx.tsv`;
  - `code-review-report.md` (CRR-004, F-876-03);
  - `follow-ups.md`.
- Relevant Solution Revision IDs: SR-010 (the design change); SR-005 to SR-009 reviewed in ARCH-REV-003 and ARCH-REV-004
- Architecture Review Revision Record: `…/android-dictation-no-speech-876/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: 5
- Trigger: the Solution Designer's request after CRR-004 (Design Impact, F-876-03: one decode over the speech span repeats or loses words at whisper's 30 s window seam)
- Prior Review Round Reviewed: 4 (ARCH-REV-004, Pass)
- Latest Authoritative Round: 5
- Round 5 checks:
  - the SR-010 diff of design-spec.md and requirements-doc.md (`14c2a45adf..1719fcea49`);
  - faster-whisper 1.2.1 `vad.py:66-190` (`get_speech_timestamps` with `max_speech_duration_s`, and the padding);
  - the implemented R `runtime/speech_activity.py` helper `_span` and `tests/test_speech_activity.py` (R worktree, `8a9fe08`);
  - the SR-010 probe `long2.py` (its normalization and its join).
- Current-State Evidence Basis. The bases are unchanged: R `origin/release/0.4` `b017a89`, X `origin/main` `2fef20f`, W this worktree. ARCH-REV-003 and ARCH-REV-004 hold for everything SR-010 does not change.

## Routing Classification Review

- Medium / High. Independent review is required: Yes. SR-010 changes how every take over 26 s is decoded, on both backends.
- User approval of the design: not required (design-spec.md:8).

## Use Cases And Behavior Basis

- Overall Basis Status: Confirmed.
- SR-010 tightens AC-001: the long takes compare the full text in order, and a varied take with 0.3 s pauses is added. It also adds the founder's phone to AC-003 (DEC-001), with rules that protect his installed app and data. Intended behavior is unchanged.

| UC ID | Design Alignment | Evidence | Spines Coherent | Review Status |
| --- | --- | --- | --- | --- |
| UC-001 | Pass | Pass. On every varied long take, chunked decoding gives the exact text, in order, on both backends (`long2-*.tsv`; limits of 15–28 s give the same results). | Pass. DS-001 step 3 decodes each chunk with margins; DS-005 and DS-006 are unchanged. | Confirmed |
| UC-002 | Pass | Pass. Chunks come only from speech segments, so noise still gives `[]`. | Pass | Confirmed |
| UC-003 to UC-006 | Pass | Pass (carried) | Pass | Confirmed |

## Supplemental Artifact Coherence Verdict

Pass.
- The SR-008 evidence row and the SR-008 README are corrected to say what `long.py` could not see.
- The SR-010 README, the TSVs, SR-010 in the requirements and the design agree.
- CRR-004's F-876-03 is answered by the chunk rule and its walk.

## Task Design Health Assessment Verdict

Pass. The seam fault predates this ticket (runtime 0.4.0 fails on MLX too). The response stays inside the existing owners: `SpeechActivity` decides where to cut, and `Backend` decodes and joins. No new owner or edge is added.

## Data Contract Verdict

Pass (carried). The C-3 answer's shape is unchanged. Its `language` is now chosen across chunks; see L-004.

## Persisted-Data Transition Verdict

Pass (carried from ARCH-REV-004). SR-010 changes no stored data and no requirements file.

## Spine Inventory Verdict

Pass. DS-001 step 3 is redrawn as: too short → `chunks` → for each chunk in order, `_transcribe_audio(margin + chunk + margin)` → all segments → `spoken_text`.

## Boundary Encapsulation Verdict

Pass. The chunks stay internal to `Backend`, and callers still see one `TranscriptionResult`.

## Existing Capability / Subsystem Reuse Verdict

Pass. The design reuses the detector's own `max_speech_duration_s` split (faster-whisper 1.2.1) instead of a second cutting rule, and `chunks` only groups the segments that split produces.

## Ownership Overlap Verdict

| Item | Owners | Holds Against Code | Problem |
| --- | --- | --- | --- |
| Where to cut long speech | `SpeechActivity.chunks` | Pass | |
| Decoding and joining the chunks | `Backend.transcribe_pcm16` and `spoken_text` | Pass | |
| "This audio has no speech" | `Backend` (`chunks == []`) | Pass | |

## Dependency Graph Verdict

Pass. No module edge changes. `MAX_CHUNK_SECONDS` lives with `SpeechActivity`, and `Backend` does not need it.

## Interface Boundary Verdict

Pass, with L-004. `SpeechActivity.chunks(audio)` → `[(start, end)]` replaces `span`, and `[]` means no speech.

## Subsystem Allocation, Reusable Structures, Shared Structure Tightness, File Responsibility, Placement

Pass, with L-005 (the `test_speech_activity.py` and R `DESIGN.md` rows).

## Removal / Decommission and Legacy Verdicts

Pass, with L-006 (`span` and `_span` are not listed). `write_warm_up_clip` is now in the Removal table (`e377f89744`).

## Change / Refactor Safety, Example Adequacy

Pass. The rule example (design-spec.md:581) shows the per-chunk loop and the join over all chunks' segments.

## Design Walk Verdict

Pass. My walks, against faster-whisper 1.2.1 `vad.py:66-190`:

| Case | Walk | Result |
| --- | --- | --- |
| Each chunk stays under the 30 s window | `max_speech_samples` = 26 × 16000 − 512 − 2 × 6400 (≈ 25.2 s). A segment is cut once it exceeds that, so its length is ≤ 25.2 s plus one window. Padding adds ≤ 0.4 s each side, so each padded segment is ≤ 26 s. Grouping keeps each chunk ≤ 26 s, and the 1 s margins make ≤ 28 s < 30 s. | Pass |
| Cut at a pause | while speech continues, a dip below 0.35 lasting more than 98 ms sets `prev_end` (the last such dip). At the limit, the segment ends at `prev_end`, and the next one starts at `next_start`, or after the silence. Padding splits gaps under 0.8 s evenly, so neighboring chunks touch and no audio is lost or repeated. The 0.3 s-pause take is exact on both backends. | Pass |
| Forced cut inside speech (no dip of 98 ms or more for about 25 s) | `end = window × i`, and the next window ≥ 0.5 starts a new segment one window later. Padding splits that 32 ms gap evenly, so the chunks are contiguous with nothing lost. A word that spans the cut is heard half in each chunk, each decoded alone, so at most that word can be garbled. Needs about 25 s without a 0.1 s breath, which natural dictation does not produce (speech babble in the background could). The design records it (:618). No take measures this path; see L-005. | Pass (bounded risk) |
| Takes ≤ 26 s | one chunk, the same as SR-008's span | Pass |
| 30 s of quiet then speech; a 12 s pause | the chunk starts at the speech; a pause inside a chunk stays in it (measured exact) | Pass |
| Join across chunks | `spoken_text` = `"".join` of the kept texts of all segments, then `strip`. English chunks join through whisper's leading space on each segment, as they do within one decode today (the released MLX code strips `result["text"]` for that reason). Chinese has no spaces. Note: the SR-010 probe joins differently (`" ".join` of stripped texts, `long2.py:80`), and its normalization and AC-001's both drop spaces. So the spacing at a chunk boundary is not measured; see Residual Risks. | Pass |
| Language across chunks | the requested one; otherwise the first chunk "with text". Which text is meant is not fixed (L-004). Per-chunk detection lets a take that switches language between chunks decode each part in its own language. | Pass, with L-004 |
| Identical repeats | collapse with every decode, 0.4.0 included: a model limit, not dictation, recorded under Risks | Pass |
| Warm-up | `chunks(tone)` → `[]`; the model runs on the tone directly | Pass |
| Cost | one decode per chunk; about the same total time (measured `diag.py`) | Pass |

## Material Premise Validation

- MP-001 to MP-003: carried, resolved.
- MP-004 (the forced cut): about 25 s of continuous speech with no dip below the detector's 0.35 for 98 ms or more. Its trigger is not a supported dictation case, because natural speech breathes well within that. The only trigger is background speech under a long dictation, which is within the approved non-goal of real-world noise. The consequence is bounded at one word at the cut. So the design needs no machinery for it, and recording it as a risk is right.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`, with three Lows (L-004, L-005, L-006) for implementation to fix in passing.

## Findings

### L-004 (Low, category 7): the language rule's "first chunk with text" does not say which text

- The rule says: "the requested one, or the one detected for the first chunk that has text" (design-spec.md:288, :511, :523).
- `spoken_text` runs over all chunks' segments together, so whether a chunk "has text" before or after the repetition check is left open. A chunk whose only segments loop would give the answer's language but none of its words.
- State it: the first chunk with at least one segment kept by the repetition check (`compression_ratio` ≤ 2.4). Have the `test_voice_input_worker.py` case include a first chunk whose segments are all dropped.
- The language reaches the C-3 answer and Voice Input's detected-language label.

### L-005 (Low, category 9): the `test_speech_activity.py` and R `DESIGN.md` rows

- **The test row (:524)** asks the real model to split "a generated stretch of more than 26 s" into several chunks. Without speech fixtures, which the row rules out, generated audio does not make Silero detect speech.
  - The implementation already tests the detector's decisions as a pure function of per-window scores (`_span(scores, length)`, R `tests/test_speech_activity.py`).
  - Test the new split there, on score sequences:
    - a cut at the last dip of more than 98 ms;
    - a forced cut with no dip, where the chunks touch and no sample is lost;
    - each padded chunk ≤ 26 s;
    - grouping in order.
  - The real-model test keeps zeros and noise → `[]`.
  - The forced cut is reached by no measured take, so this test is its only check.
- **The R `DESIGN.md` row (:528)** gives the chunk limit but not why (26 s + 2 × 1 s stays under whisper's 30 s window). It also leaves out the re-sweep note that Key Tradeoffs says is "recorded in R's DESIGN.md text" (:608). Add both.

### L-006 (Low, category 10): `span` is not listed for removal

- The implementation's `SpeechActivity.span` and its helper `_span` (R `8a9fe08`, unreleased) are replaced by `chunks`. The Removal / Decommission table does not list them, although it lists the unreleased SR-003 rule.
- Add a row: `span` and `_span` are replaced by `chunks` and its segment helper. The ended-span fix of `8a9fe08` is kept in the new helper, as the file mapping says (:512).

### Prior findings

AR-001, AR-002, AR-005 and L-001 to L-003 are still resolved. SR-010 does not touch them.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 10 | |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 | |
| 7 | Interface Boundaries | 9.5 | L-004 |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 9.5 | L-005 |
| 10 | Removal And Legacy | 9.5 | L-006 |
| 11 | Design Walk | 10 | |

Overall: 108.5/11 = 9.9. Every category meets the 9.5 bar.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary pass rule), then an informational note to `/solution_designer`.

## Residual Risks

- **The spacing at chunk boundaries is not measured.** Both the SR-010 normalization and AC-001's drop spaces, and the probe joins chunks with `" ".join` rather than the design's `"".join`. Whisper's leading space on each segment makes the design's join right. Recommendation for API/E2E: check one long English take's raw text at a chunk boundary (a space between the sentences, none doubled). A Chinese one should have no inserted space.
- **The forced cut** (MP-004): one word may be garbled at a cut in about 25 s of breathless speech or under background speech. It is not measured; L-005's score tests cover the mechanics.
- **Varied Chinese long takes over 26 s** are not in the SR-010 probe. Per-chunk language detection on Chinese chunks is expected to hold, as the short Chinese answers do in auto mode. AC-001's long takes on the release build are the check.
- **Identical back-to-back repeats** collapse with every decode: a model limit, recorded by the design.
- Carried: Linux faster-whisper on the runner (DEC-003); an Update killed mid-unpack, recovered by a retry; the three design cases wait for the founder.
- **The founder's phone (DEC-001):** a requirements decision with its own protections (a side-by-side test build, his app and data untouched, synthesized sound only). It does not change the design.

## Latest Authoritative Result

- Review Decision: Pass.
- Material-Premise Gate: Pass (MP-004: not a supported trigger, bounded consequence, recorded as a risk).
- Score: overall 9.9. Categories 7, 9 and 10 = 9.5 (L-004, L-005, L-006); all others 10.
- Notes:
  - SR-010's chunk rule holds against faster-whisper's split and padding: every chunk stays under the 30 s window, neighboring chunks touch, and nothing is lost or repeated at a cut.
  - The three Lows are writing gaps for implementation to fix in passing.
