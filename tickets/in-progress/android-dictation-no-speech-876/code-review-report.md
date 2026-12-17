# Code Review Report — autobyteus-876 (Android dictation "No speech detected")

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` SR-011. AC-001's long-take comparison is now an alignment against the model's own reading of each sentence: nothing repeated, added or lost, and a single misread word is listed as model accuracy.
- Investigation / evidence reviewed: `evidence/SR-011/` (`chunk2.py`, `chunk2-*.tsv`, `chunknt-*`, `punct.txt`, `script.txt`, `README.md`)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001–011, including the SR-011 word-start amendment)
- Design Spec Reviewed As Context: `design-spec.md` SR-011 (the diff since CRR-005 read in full)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-006 Pass; L-007, L-008; the word-start suggestion)
- Relevant Architecture Review Revision IDs: ARCH-REV-001 to ARCH-REV-006
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (W `412355a7f8`)
- Relevant Implementation Revision IDs: IR-004 (on IR-001 to IR-003)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-006`
- Current Review Round: 6 (the fourth implementation review)
- Review Scope: **`Full Re-Audit`** of R. IR-004 changes a shared data shape on DS-001: the segment tuple gains `window`, and `spoken_text` now takes chunks instead of a flat stream. It also adds a text rule (`repeated_head`) on the main line. The R structural checks and the full scorecard were rerun. X (`f3ae3460da`) and W product code are unchanged since CRR-003 and carried forward.
- Trigger: `/implementation_engineer` IR-004 handoff (the Solution Designer's own measurement after ARCH-REV-005 → SR-011 → ARCH-REV-006 Pass + amendment)
- Prior Review Round Reviewed: CRR-005 (Pass, IR-003)
- Latest Authoritative Round: 6

**Reviewed source** (branch `codex/android-dictation-no-speech-876`; trees clean):

| Tree | Base | Reviewed now | Earlier rounds |
| --- | --- | --- | --- |
| R `…-runtime` | `b017a89` | `d58bb5e560 → 58e69f0848` (`speech_backends.py`, `test_voice_input_worker.py`) | CRR-001, -003, -005 |
| X `…-extensions` | `2fef20f` | unchanged `f3ae3460da` | CRR-003 |
| W `…-876` | `ec69b5d018` | no product change since `b7a9e1bca7` | CRR-001 |

## Routing Classification Review

Medium / High, Implementation Review: unchanged and still correct. IR-004 changes the text of every long take on both backends, within `Backend`.

## Review Scope

- **Changed:** R `speech_backends.py`:
  - `Segment` gains `window`; both adapters forward `seek`;
  - `_keep`, `_letters`, `repeated_head`, `_after_prefix`;
  - `spoken_text(chunks)`.
- **Changed tests:** R `test_voice_input_worker.py`.
- **Rechecked unchanged code on the path:** `speech_activity.py` (CRR-005), `transcribe_pcm16` and the language choice (L-004), the worker, service and server.
- **Explicit exclusions:**
  - API/E2E's API-REV-003 checkpoint on the packaged servers (Mac, Linux per DEC-003);
  - the client intersections and the DEC-001 phone decision;
  - Delivery's AC-008.

## Use Cases And Behavior Basis

- **Approved basis:** a long take comes back with every sentence once per saying, in order, with nothing repeated, added or lost (AC-001 SR-011). Short answers, noise, the Update and Android are as in CRR-003/005.
- **Design review:** ARCH-REV-006 Pass. The word-start suggestion was taken into SR-011 (amendment `f2395252d9`), and the code applies it.
- **Behavior-basis status:** `Confirmed`. Changed or newly discovered behavior: none.

| UC / Spine | Status | Implementation path and evidence |
| --- | --- | --- |
| UC-001 / DS-001 | Confirmed | `transcribe_pcm16` (`:132-160`) decodes each chunk alone and in order (unchanged), then calls `spoken_text(segments for segments, _ in decoded)`. `spoken_text` (`:83-98`) works per chunk: it keeps segments with `compression_ratio ≤ 2.4`. A kept segment whose `window` differs from the previous segment's in the same chunk, when the chunk already has text, first loses `repeated_head(kept, text)`. A dropped segment still marks its window, as the design's interface row says ("differs from the previous segment's in the chunk"). Chunks are joined in order and stripped once, and nothing is compared across chunks. |
| `window` source | Confirmed | MLX `s["seek"]` (`:221`) and faster-whisper `Segment.seek` (`:238`): the start of the decoding window that produced the segment, shared by every segment of one window. |
| `repeated_head` | Confirmed | `:52-67`. Letters and digits after NFKC and lower case. It finds the longest run, at least `MIN_REPEATED_CHARS` (6), that ends `before` and opens `text`. With spaces in `before + text`, the run must start at a word start in `before` (the character before it is not alphanumeric). `_after_prefix` (`:70-80`) maps the run back onto the original `text` without rewriting the rest. If NFKC expansion makes the mapping impossible, the text is left whole. Following spaces and punctuation are dropped, and whisper's leading space is kept when words follow. Every uncertain branch keeps the text, so the rule can only remove a proven repeat. |
| Language (L-004) | Confirmed | `_keep` takes the 3-tuple; the first chunk with a kept segment gives the language, as in CRR-005. |
| UC-002 to UC-006, DS-002 to DS-006 | Confirmed (carried) | No code change. |

## Supported Product Scenario And Reachability Gate (Mandatory)

S-1 to S-7 are carried (CRR-003, CRR-005). S-1 is restated by SR-011.

| Scenario ID | Related IDs | Kind | Actor | Goal | Entry | Shape | Forward Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, AC-001 SR-011 | User | Android user | dictate a long take | phone mic → N-2 | Normal | … `chunks` → decode per chunk; whisper restarts a window inside a chunk → `repeated_head` | every sentence once, in order | `evidence/SR-011/chunk2-*` (MLX 56/56, faster-whisper 55/56 with one misread word); IMP-21 → IMP-23 (561 → 544/544) | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

C-01 to C-19 are carried with their dispositions (CRR-003, CRR-005).

| Candidate ID | Observation | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CR-876-01 | R `DESIGN.md:60-61` (the worker contract and the rule the project keeps) still says "Looping segments … are dropped. The rest are joined in order with the model's own spacing". It omits the new rule: a restarted window's opening words that repeat the chunk's text (≥ 6 letters or digits, from a word start) are removed. The rule's one risk, a real repeat across a window restart being dropped, is model-specific and belongs beside the existing re-sweep note | Project document (`project-documents.md`); R `DESIGN.md` "Callers depend on it" | a later model or decoder change | a maintainer changes the model without knowing the trim exists or what it can remove | `git diff d58bb5e560 58e69f0848 --stat` (no `DESIGN.md`); `DESIGN.md:56-63` | **Promote (Low)** | This ticket: in a file this ticket edits, describing behavior this ticket adds, and a small fix | It is a documentation gap, not a behavior defect. The design's `DESIGN.md` row (SR-011) also did not list it, so implementation followed the design. One sentence closes it. |
| C-20 | `speech_backends.py` cumulative delta is 239 lines (> 220) | Principle 15 | — | — | `git diff --numstat b017a89`: +142/−97; 198 effective lines | Reject | — | The file stays under 220 effective lines with one owner. The design's file mapping (ARCH-REV-006) puts the rule, its constants and both adapters there. The new helpers are pure parts of that rule, and splitting would add a module to the packaged runtime for one decision. The handoff records the assessment. |
| C-21 | `spaced` is computed over `before + text`, so a Chinese chunk containing any whitespace applies the word-start check, under which a CJK character counts as alphanumeric | S-1 (Chinese) | a restart in such a chunk that begins right after a CJK character | the repeat is kept (not trimmed) | `:58-64` | Reject | — | The check only makes the rule trim less, never remove words. Restarts begin at segment starts, normally after "。" or "，", which pass. IMP-23's Chinese takes are exact on both backends. |
| C-22 | A real repeat of ≥ 6 letters across a window restart inside one chunk would be removed | S-1 | the speaker repeats words exactly at a restart | lost words | design §Risks (SR-011) | Reject | — | Design-accepted and bounded: it never fired on correct text in 112 takes. The word-start amendment narrows it further. |
| C-23 | A dropped (looping) segment still marks its window, so a later kept segment of that window is not compared | S-1 | a restart whose first segment loops | a possible kept repeat | `test_dropped_segment_is_not_in_the_text_but_still_marks_its_window` | Reject | — | It follows the design's interface row literally, and it fails safe (keeps text) |
| C-24 | SR-011 changes AC-001 to list a single misread word as model accuracy | Requirements | — | — | `requirements-doc.md` AC-001 | Not a code-review matter | — | A requirements decision the Solution Designer approved within the direction. It is recorded for API/E2E's comparison. |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Traced:
- a full-tail repeat becomes empty;
- a repeat that goes on keeps the continuation, with its space;
- a run starting mid-word is kept;
- 5 letters are kept;
- a repeat inside one window or across chunks is kept;
- fullwidth/ligature/accented NFKC mapping, with an unmappable split kept whole;
- Chinese is trimmed by characters;
- several segments are repeated after a restart. | — |
| Data contract | 2 | Pass | The C-3 shape is unchanged; the internal segment tuple is `(text, compression_ratio, window)` as designed | — |
| Shared-structure tightness | 2 | Pass | `window` is read only by `spoken_text`; `_keep` is the one repetition predicate | — |
| Spines preserved | 3 | Pass | DS-001 unchanged in order; the trim sits inside `spoken_text`, the rule's owner | — |
| Ownership / boundary | 4 | Pass | The adapters only map library fields; `Backend`'s module functions alone decide the text; no caller sees segments | — |
| Duplication | 4 | Pass | `_letters` is shared by the tail and head normalization | — |
| Empty indirection | 4 | Pass | `_after_prefix` and `_letters` each own one step that can be tested alone | — |
| Dependency graph | 5 | Pass | Python `ast`: only `unicodedata` (stdlib) is new; module edges identical to CRR-005; no unused import | — |
| Interface clarity | 6 | Pass | `spoken_text(chunks)` and `repeated_head(before, text)` match the design's interface rows | — |
| Separation / placement | 7 | Pass | C-20 | — |
| Naming | 8 | Pass | `repeated_head`, `MIN_REPEATED_CHARS`, `window`, `kept`, `_after_prefix` | — |
| No legacy retention | 9 | Pass | The flat `spoken_text(segments)` is replaced, not kept beside the new one | — |
| Cleanup completeness | 10 | **9.5** | CR-876-01: R `DESIGN.md` omits the new rule | Low |
| Tests | 11 | Pass | Seven new or rewritten `spoken_text`/`repeated_head` cases; both adapter tests now include a restart (`seek` 0 → 200) that is trimmed end to end; 42/42 with dependencies | — |
| Test Plan: catalog | 11 | `N/A — no test catalog` (R) | — | — |
| API/E2E readiness | 11 | Pass | The handoff asks for API-REV-003 resumed with the SR-011 alignment on the packaged Mac and Linux servers, the changed intersections and the DEC-001 decision | — |

## Source File Size And Structure Audit

| Source File | Before (CRR-005) | After | `>500` | `>220` Delta | Action |
| --- | --- | --- | --- | --- | --- |
| R `speech_backends.py` | 155 | 198 | Pass | cumulative 239 vs base (C-20, assessed) | — |

## Legacy / Backward-Compatibility Verdict

Pass. There is no dual join path; the 2-tuple shape is gone from code and tests.

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- **Yes.** R `DESIGN.md` needs one sentence for the restart trim (CR-876-01).
- READMEs are with Delivery (C-01, C-08).

## Additional Material Premise Validation

- **The restart is real and the trim fixes it.** IMP-21 reproduced it on the faster-whisper Mac build (561 vs 544, `untrimmed 561`). IMP-23 on the final code gives 544/544 with 1 restart trimmed. The Chinese and 0.3 s-gap takes are exact on both backends, with 12 Chinese punctuation marks kept.
- **The design measurement's comparison is in order and complete** (`chunk2.py` compares normalized full text). The amendment only narrows the trim, and the measured trim began at a word start (solution-revision-record SR-011 amendment).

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
| 10 | Cleanup Completeness | 9.5 | CR-876-01 (Low) |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 9.95/10. Every category ≥ 9.2, so this is a Pass.

## Findings

### CR-876-01 (Low, category 10): R `DESIGN.md` does not state the restart trim

- **Where:** R `DESIGN.md:60-61`, the worker contract and the no-speech rule that `Backend` owns.
- **Problem:** the text says the kept segments "are joined in order with the model's own spacing". Since IR-004 the opening words of a restarted decoding window are removed when they repeat the chunk's text so far. A maintainer reading the project's rules would not know the trim exists, what it can remove, or that it depends on whisper's restart behavior.
- **Fix:** add one sentence after the join. For example: "Inside a chunk, a segment that opens a new decoding window loses its opening words when they repeat the chunk's text so far (at least 6 letters or digits, starting at a word start); a real repeat at that point can be removed." The re-sweep note already covers model changes.
- **Owner:** implementation, in passing; or Delivery's docs sync if the ticket reaches it first. The design's `DESIGN.md` row should name it too (Solution Designer, informational).

## Follow-ups

None added.

## Classification

Pass, with one Low (CR-876-01).

## Recommended Recipient

`/api_e2e_engineer`, then an informational notice to `/implementation_engineer` naming CR-876-01.

## Checks

I read the recorded checks and did not rerun them; they ran on R `58e69f0848`.
- IMP-21: the 561 reproduction.
- IMP-22: 42/42 with dependencies, 41 + 1 skip on three bare Pythons; packaging and four archives.
- IMP-23: 3/3 ordered per backend, spacing and punctuation kept, worker replays.

My own runs:
- `ast` imports and unused-import check;
- `git grep` of the new names;
- a hand trace of `repeated_head`/`_after_prefix` against the test cases and the NFKC edge paths.

## Residual Risks

- API/E2E: resume API-REV-003 with the SR-011 alignment on the packaged Mac and Linux servers, including the restart case, raw spacing and the Chinese punctuation, then AC-002, the client intersections and the DEC-001 phone decision.
- Bounded and design-accepted: C-16 (a forced cut inside a word) and C-22 (a real repeat at a restart).
- FU-003 (a language switch inside a take loses the English; 0.4.0 does the same) is the designer's follow-up.

## Earlier Rounds

- CRR-001 Pass.
- CRR-002 Design Impact.
- CRR-003 Pass.
- CRR-004 Design Impact (F-876-03).
- CRR-005 Pass 10/10 (IR-003 chunked decoding).

## Latest Authoritative Result

- Review Decision: **Pass** (CRR-006, Full Re-Audit of IR-004)
- Score: 9.95/10; category 10 at 9.5 (CR-876-01, Low); all others 10
- Findings: CR-876-01 (Low), passed with it
- Recommended Recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Notes: no release authorized by this review.
