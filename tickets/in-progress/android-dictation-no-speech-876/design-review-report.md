# Design Review Report: autobyteus-876 (Android dictation reports "No speech detected")

The latest canonical report is authoritative; `architecture-review-revision-record.md` holds the round history.

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/requirements-doc.md` (SR-011; UC-001 to UC-006, REQ-001 to REQ-007, AC-001 to AC-008)
- Upstream Investigation Notes: `…/android-dictation-no-speech-876/investigation-notes.md`
- Upstream Solution Revision Record: `…/android-dictation-no-speech-876/solution-revision-record.md` (SR-001 to SR-011)
- Reviewed Design Spec: `…/android-dictation-no-speech-876/design-spec.md` (SR-011, at `b118bfb158`)
- Supplemental Task Artifacts Reviewed:
  - `handoff-architecture-review.md` ("Round 6");
  - `evidence/SR-011/README.md`, `join.txt`, `diag2.py`, `chunk2-AT-*.tsv`;
  - `follow-ups.md` (FU-003 added).
- Relevant Solution Revision IDs: SR-011; SR-010 reviewed in ARCH-REV-005
- Architecture Review Revision Record: `…/android-dictation-no-speech-876/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-006`
- Current Review Round: 6
- Trigger: the Solution Designer's request for SR-011. It came from measuring ARCH-REV-005's residual risk: a second decoding window inside a chunk repeated words.
- Prior Review Round Reviewed: 5 (ARCH-REV-005, Pass with L-004 to L-006)
- Latest Authoritative Round: 6
- Round 6 checks:
  - the SR-011 diff of design-spec.md (`bf531935c7..b118bfb158`);
  - how each library stamps a segment's window:
    - faster-whisper 1.2.1 `transcribe.py`: `Segment.seek` (`:48-59`) is yielded as `seek=previous_seek` (`:1356`), the window's start, for every segment of that window;
    - mlx-whisper 0.4.3 `transcribe.py`: `new_segment` sets `"seek": seek` (`:263-269`) and is called (`:372, :405`) before `seek` advances (`:384, :390, :412`); the other `seek` changes (`:429-487`) apply only with word timestamps, which stay off;
  - the R implementation at `d58bb5e`, for the round-5 Lows: `speech_backends.py:100-109`, `speech_activity.py`, `tests/test_speech_activity.py`, R `DESIGN.md:60,79`.
- Current-State Evidence Basis. The bases are unchanged. ARCH-REV-003 to ARCH-REV-005 hold for everything SR-011 does not change.

## Routing Classification Review

Medium / High; independent review is required. User approval of the design is not required (design-spec.md:8).

## Use Cases And Behavior Basis

- Overall Basis Status: Confirmed.
- SR-011 sharpens AC-001's long-take check. It measures the pipeline: nothing repeated, added or lost, against the model's own reading of each sentence. Single misread words are listed as model accuracy. That is a fair split between our pipeline and the model's hearing, and intended behavior is unchanged.
- FU-003 (mixed English/Chinese takes lose the English, 0.4.0 included) is correctly a follow-up: it predates the ticket and is outside the scope guardrail.

| UC ID | Design Alignment | Evidence | Spines Coherent | Review Status |
| --- | --- | --- | --- | --- |
| UC-001 | Pass | Pass (`chunk2-AT-*.tsv`: MLX 56/56; faster-whisper 55/56, the miss one misheard word with nothing repeated or lost; `join.txt`: spacing at chunk joins is right) | Pass | Confirmed |
| UC-002 | Pass | Pass (short and noise clips unchanged, `chunknt-*.tsv`) | Pass | Confirmed |
| UC-003 to UC-006 | Pass | Pass (carried) | Pass | Confirmed |

## Supplemental Artifact Coherence Verdict

Pass. The SR-011 README, its evidence files, SR-011 in the requirements and in the solution revision record, FU-003 and the design agree.

## Task Design Health Assessment Verdict

Pass. The restart happens inside whisper's own windowing. The response stays in the existing owner, `spoken_text` in `Backend`, as one more pure rule over the segments. The rejected alternative (no timestamps) is rejected on measured cost: Chinese punctuation and script.

## Data Contract Verdict

Pass (carried). The C-3 answer is unchanged. The segment tuple gains `window`, which stays internal to `speech_backends.py`.

## Persisted-Data Transition Verdict

Pass (carried). SR-011 changes no stored data.

## Spine Inventory Verdict

Pass. DS-001 step 3 now goes: each chunk → its segments → `spoken_text` per chunk (repetition check, then `repeated_head` on a new window) → the chunks joined in order.

## Boundary Encapsulation Verdict

Pass. The window key is read only inside the two backend classes, and only `spoken_text` uses it.

## Existing Capability / Subsystem Reuse Verdict

Pass. It reuses the libraries' own `seek` rather than deriving windows from timestamps.

## Ownership Overlap Verdict

Pass. The text the user receives has one owner: `spoken_text` (the repetition check, the head trim and the join).

## Dependency Graph Verdict

Pass. No module edge changes, and `unicodedata` is the standard library.

## Interface Boundary Verdict

Pass.
- `spoken_text(chunks)` is pure: a list of chunks, each a list of `(text, compression_ratio, window)`. `repeated_head(before, text)` is pure.
- **The window key holds.** Both libraries give every segment of one decoding window the window's start frame, and a new window gets a new value. Each chunk is decoded alone, so the values restart per chunk, and the rule compares them only within a chunk.

## Shared Structure Verdict

Pass, with L-008: the backend mapping examples still build two-field tuples.

## Subsystem Allocation, Reusable Structures, Shared Structure Tightness, File Responsibility, Placement

Pass, with L-007: the test row does not cover a partial trim.

## Removal / Decommission and Legacy Verdicts

Pass. Nothing new becomes obsolete.

## Design Walk Verdict

Pass. My walks:

| Case | Walk | Result |
| --- | --- | --- |
| The observed repeat (`diag2.py`) | chunk ≤ 26 s → faster-whisper: window 1 (seek 0) ends at the drifted 24.0 → window 2 (seek ≠ 0) decodes 24.0–26.45 again: " yesterday's meeting." → `before` ends "…from yesterday's meeting?" → the normalized run "yesterdaysmeeting" (17 ≥ 6) equals the end of `before` → the whole segment is trimmed → nothing added | Pass |
| A new window that repeats a tail and goes on | the run is removed, leading punctuation after the cut is dropped, and whisper's leading space is kept → " Next words…" joins correctly. Specified (design-spec.md:455) but not in the test row (L-007). | Pass |
| A repeat inside one window | same `window` → no trim, so a speaker's own "very very" inside a window is kept | Pass |
| Across chunks | the first segment of a chunk has no earlier segment in that chunk → no trim. Chunks are disjoint audio, so a repeat there is really spoken. | Pass |
| A short repeat (< 6 letters or digits) | kept. This leaves a possible short repeat, in exchange for never cutting real short words. In Chinese, 6 characters is a phrase, so a drifted restart that repeats only 2–5 characters stays. Not observed in the 56 Chinese and English takes. | Pass (recorded below) |
| A segment dropped by the repetition check | it adds nothing to `before`, so a later window is compared only with text the user gets | Pass |
| Language | the requested one, or the first chunk with a kept segment (as implemented, `speech_backends.py:106-108`) | Pass |

## Material Premise Validation

- MP-001 to MP-004: carried.
- MP-005 (a real repeat trimmed): a speaker repeats ≥ 6 letters exactly across a window start inside one chunk. It is reachable but rare. Over 112 long takes the trim fired only on the real repeat, and the consequence is bounded to the repeated words. The design records it as a risk (:624), which is proportionate.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`, with two Lows (L-007, L-008) for implementation to fix in passing.

## Findings

### L-007 (Low, category 9): the test row does not cover a partial trim

- The `test_voice_input_worker.py` row (design-spec.md:528) tests a whole segment trimmed to nothing, a 5-letter repeat kept, a same-window repeat kept, no trim across chunks, and Chinese trimmed by characters.
- It leaves out the case that needs the most care: a new window that repeats the tail and then goes on. There the normalized run has to be mapped back to the original text, punctuation after the cut dropped, and whisper's leading space kept (:455).
- Add, for example: `before` = " … from yesterday's meeting?" and a new-window segment " yesterday's meeting. Next we test." → " Next we test." Add one Chinese partial case too.

### L-008 (Low, category 8): the mapping examples still build two-field tuples

- The Concrete Examples build `(s["text"], s["compression_ratio"])` for MLX and `(s.text, s.compression_ratio)` for faster-whisper (design-spec.md:587-588).
- The interface and the shared-structure row are now `(text, compression_ratio, window)` (:454, :493, :516).
- Add `s["seek"]` and `s.seek`.

### Round-5 Lows (handed to implementation at ARCH-REV-005): resolved in the implementation

The design text is unchanged. I verified the code at R `d58bb5e`:
- **L-004:** the language comes from the first chunk with a kept segment (`speech_backends.py:106-108`).
- **L-005:** the split is tested on score sequences, including the last dip over 98 ms, a forced cut that loses and repeats nothing, and grouping (`tests/test_speech_activity.py:31-61`). R `DESIGN.md` gives the 30 s window reason (`:60`) and the re-sweep note (`:79`).
- **L-006:** `span` and `_span` are gone (`speech_activity.py`: `_segments`, `_padded`, `_group`, `chunks`).
- Suggestion: bring the design's language sentence (:291), the `test_speech_activity.py` row (:529) and the R `DESIGN.md` row (:533) in line with the code when the spec is next edited.

### Earlier findings

AR-001, AR-002, AR-005 and L-001 to L-003 are still resolved.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 10 | |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 | |
| 7 | Interface Boundaries | 10 | (L-004 resolved in implementation) |
| 8 | Shared Structures | 9.5 | L-008 |
| 9 | Owner-To-File Mapping | 9.5 | L-007 (L-005 resolved in implementation) |
| 10 | Removal And Legacy | 10 | (L-006 resolved in implementation) |
| 11 | Design Walk | 10 | |

Overall: 109/11 = 9.9. Every category meets the 9.5 bar.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary pass rule), then an informational note to `/solution_designer`.

## Residual Risks

- **Suggestion: align the run to a word start in `before`.** For text with spaces, the run is compared on letters only, so it can start mid-word in `before`. Example: `before` ends "…was outstanding" and the next window opens " standing ovation". The run "standing" (8 letters) matches and would remove a word the speaker said. This needs a window restart exactly there and a following word that equals the tail of the previous one, so it is rarer than the accepted MP-005. Requiring the run, for text with spaces, to start at a word start in `before` closes it with no cost to the observed case, because restarts repeat whole words. This is a suggestion to the Solution Designer, not a finding.
- **The asymmetric minimum:** 6 letters is one or two English words; 6 Chinese characters is a phrase. A drifted restart repeating 2–5 Chinese characters is kept. Not observed.
- **One misheard word at a mid-chunk restart** (faster-whisper, 1 of 56): model accuracy at a window start, which AC-001 now lists separately.
- **Mixed-language takes** lose the English on every decode, 0.4.0 included: FU-003.
- Carried: the unmeasured forced cut; Linux faster-whisper on the runner; an Update killed mid-unpack; the design cases wait for the founder.

## Latest Authoritative Result

- Review Decision: Pass.
- Material-Premise Gate: Pass (MP-005: rare, bounded, recorded).
- Score: overall 9.9. Categories 8 and 9 = 9.5 (L-008, L-007); all others 10.
- Notes:
  - The window key is sound in both libraries, and the trim is correctly scoped to a chunk and to a new window.
  - The minimum of 6 is backed by 112 measured takes.
  - The round-5 Lows are fixed in the code.
