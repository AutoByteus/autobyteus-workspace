# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-001 handoff | N/A | Pass (10.0/10) | None |
| CRR-002 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-001 Fail (API-03, API-04) | Pass | Fail: Design Impact | None (F-876-01, F-876-02 are API/E2E's) |
| CRR-003 | `code-review-report.md` | Implementation Review, round 3 (Full Re-Audit) / IR-002 handoff | Fail: Design Impact (CRR-002) | Pass (10.0/10) | None |
| CRR-004 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-002 Fail (API-03, API-04 varied take) | Pass (CRR-003) | Fail: Design Impact | None (F-876-03 is API/E2E's) |
| CRR-005 | `code-review-report.md` | Implementation Review, round 5 (Full Re-Audit) / IR-003 handoff | Fail: Design Impact (CRR-004) | Pass (10.0/10) | None |
| CRR-006 | `code-review-report.md` | Implementation Review, round 6 (Full Re-Audit) / IR-004 handoff | Pass (CRR-005) | Pass (9.95/10, one Low) | CR-876-01 (Low) |
| CRR-007 | `api-e2e-test-review-report.md` | Proportional API/E2E Test Review, round 1 / API-REV-003 Pass | N/A (first test review) | Pass | None (CR-876-01 stays with Delivery) |

## Revision Entries

### CRR-001 — IR-001 full source review: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IMP-01–09)
- Relevant solution revision IDs: SR-001 to SR-005
- Relevant architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Relevant implementation revision IDs: IR-001 (R `3750c05654`; X `9fc4543a2a`, `2ab2024bcd`; W `b9577b6ed5`, `b7a9e1bca7`)
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Pass, every category 10
- What changed in the review result and why: the initial result. The code matches the design:
  - One no-speech rule in `Backend` (too short, plus the segment rule) for both backends and both entries; the RMS gate and the VAD are removed.
  - The log outcomes are `transcribed`, `no-speech` and `models`.
  - Android ends ≥ 1 s of exact zeros as `INTERRUPTED` through the existing end path.
  - `install` refreshes the runtime when the record's version differs from `VERSION`, with the cleanup kept on the carry-over branch only.
  - The tests read `VERSION`.
- Supported product scenario / material-premise basis changes: None. Candidates C-01 to C-07 were rejected. C-01 (the X README) goes to Delivery's documentation sync.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty:
  - the real-model sweeps (MLX and faster-whisper without VAD, the 45 s takes), the emulator, the prepared-node Update, and the SR-005 probe edits are API/E2E's;
  - the X README and the release numbers are Delivery's.

### CRR-002 — Failure-origin review of API-REV-001: Design Impact

- Canonical review report updated: `code-review-report.md` (the "Latest Round" section and Latest Authoritative Result)
- Review entry point and round: API/E2E Failure-Origin Review, round 2
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; F-876-01 (API-03, MLX 37/44), F-876-02 (API-04, Linux faster-whisper 38/44)
- Relevant solution revision IDs: SR-004, SR-005
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001 (unchanged)
- Relevant API/E2E revision IDs: API-REV-001 (evidence `0d5c3dfc17`)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-001)
- Current authoritative result: Fail; failure origin is Design Impact (Solution Designer)
- What changed in the review result and why:
  - The model's raw output had the right words for unpadded "是的" (all levels) and "对，可以" (65 dB on MLX; 60 and 65 dB on Linux). The design's rule dropped them at `no_speech_prob` 0.69–0.85 > 0.65.
  - Two clips were absent or wrong in the raw output.
  - MLX's 30 s-quiet 45 s take came back as raw non-target segments (0.96, 7.3) and ended empty.
  - The code implements the design's constants and calls exactly. The design's measurements (`short.py`, `sweep.py`) used only 0.5 s and 2 s pauses, never AC-001's 0 s. The 45 s take and faster-whisper were the design's named escalation triggers.
  - Not detectable in source review.
- Supported product scenario / material-premise basis changes: the design premise "speech ≤ 0.54" was reclassified as not holding for unpadded short answers.

#### Prior Finding Resolution

None. CRR-001 had no findings.

- New or remaining finding IDs: None (code review)
- Material score or classification changes: classification Design Impact; no source rescoring
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: whether any per-segment threshold can separate unpadded short Chinese answers from noise while keeping AC-002. Two misses are model-raw, so the recognition strategy itself may need revision.

### CRR-003 — IR-002 full re-audit: Pass

- Canonical review report updated: `code-review-report.md` (rewritten for the latest result; CRR-001/002 are summarized under Earlier Rounds)
- Review entry point and round: Implementation Review, round 3
- Review scope: `Full Re-Audit`. IR-002 adds an owner on DS-001 (`SpeechActivity`), replaces the rule in `Backend`, changes DS-005 (`install` → `prepare`) and DS-006 (hash stamp under `.venv.lock`), and spreads to the launchers, the build and both requirements files.
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (W `9a8b5713ad`); rework of F-876-01/02
- Relevant solution revision IDs: SR-006 to SR-009
- Relevant architecture-review revision IDs: ARCH-REV-003, ARCH-REV-004
- Relevant implementation revision IDs: IR-002 (R `324fd8b652`, `8a9fe08437`; X `f3ae3460da`)
- Relevant API/E2E revision IDs: API-REV-001 (the failure this rework answers)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, Design Impact (CRR-002)
- Current authoritative result: Pass, 10.0/10
- What changed in the review result and why:
  - The code implements SR-009. Silero VAD v6 span → 1 s margins → model → `compression_ratio ≤ 2.4`, one rule in `Backend` for both backends.
  - The detector is a faithful adaptation of faster-whisper 1.2.1, traced by hand and confirmed 105/105 (IMP-13).
  - The venv refresh is owned by `bootstrap` alone.
  - `install` prepares before publishing and can be stopped.
  - The `ast` graph adds only the planned edges.
- Supported product scenario / material-premise basis changes: S-1 now includes unpadded short answers and long leading pauses (SR-008). S-6 (node stop during an Update install, 770 MP-1) was added as an explicit edge.

#### Prior Finding Resolution

None. CRR-001 and CRR-002 had no code-review findings. CRR-002's Design Impact was resolved upstream by SR-008/SR-009 and is implemented here.

- New or remaining finding IDs: None. Candidates C-01 to C-14 were rejected or closed, with reasons in the report.
- Material score or classification changes: Pass, 10 in every category
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty:
  - API/E2E's real-model sweeps (Mac MLX, Linux faster-whisper), the prepared-node Update and the emulator route;
  - Delivery's README sync (C-01, C-08) and AC-008.

### CRR-004 — Failure-origin review of API-REV-002: Design Impact

- Canonical review report updated: `code-review-report.md` (new "Latest Round" section and Latest Authoritative Result; CRR-003 kept below as context)
- Review entry point and round: API/E2E Failure-Origin Review, round 4
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (W `543be31f59`); F-876-03 (API-03/API-04, varied 50.82 s take, 565 vs 544 normalized characters)
- Relevant solution revision IDs: SR-008, SR-009
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-002 (unchanged)
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-003)
- Current authoritative result: Fail; the failure origin is Design Impact (Solution Designer)
- What changed in the review result and why:
  - Both decoders repeat the last 21 characters of sentence 7 at the start of sentence 8, at the model's 30 s window boundary (raw segment 63 characters from source offset 26, `compression_ratio` 1.454).
  - The approved filter keeps it. The code is the design's chain.
  - The design's long-take evidence (`evidence/SR-008/long.py`) used an "at least as often" sentence count that cannot detect added text, and it returns True on the failing reply.
  - Not detectable in source review.
- Supported product scenario / material-premise basis changes: the design premise "correct on 50 s of 12 sentences" no longer holds.

#### Prior Finding Resolution

None. CRR-003 had no findings. F-876-01/02 (CRR-002) are confirmed resolved by API-REV-002.

- New or remaining finding IDs: None (code review)
- Material score or classification changes: classification Design Impact; no rescoring
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: whether runtime 0.4.0 also duplicates on this clip is not measured. MLX now sets `condition_on_previous_text=False`, and the span plus margins shift the window boundaries.

### CRR-005 — IR-003 full re-audit: Pass

- Canonical review report updated: `code-review-report.md` (rewritten for the latest result; earlier rounds summarized)
- Review entry point and round: Implementation Review, round 5
- Review scope: `Full Re-Audit` of R. DS-001's core changed: `span` became `chunks`, with decoding per chunk and language selection. X and W are unchanged since CRR-003 and carried forward.
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (W `fcee551f8c`); rework of F-876-03
- Relevant solution revision IDs: SR-010
- Relevant architecture-review revision IDs: ARCH-REV-005 (L-004, L-005, L-006)
- Relevant implementation revision IDs: IR-003 (R `d58bb5e560`)
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, Design Impact (CRR-004)
- Current authoritative result: Pass, 10.0/10
- What changed in the review result and why:
  - The cut is faster-whisper 1.2.1's `get_speech_timestamps` with `max_speech_duration_s` = 26: last dip over 98 ms, forced cut, fw padding, then grouping ≤ 26 s. Traced by hand and confirmed by IMP-19 (114/114, 512/512).
  - Every chunk plus 2 × 1 s margins stays under 30 s.
  - The chunks are decoded in order and joined by `spoken_text`. The language follows L-004.
  - L-005 and L-006 are resolved in the code and in `DESIGN.md`.
  - The ordered replay is 544/544 on both Mac backends (IMP-20).
- Supported product scenario / material-premise basis changes:
  - S-1 now requires the full ordered text (SR-010).
  - S-7 (a forced cut with no pause) was added as a bounded explicit edge.
  - The design's long-take evidence now compares the full ordered text (`long2.py`). This closes CRR-004's premise failure.

#### Prior Finding Resolution

None. CRR-003 and CRR-004 had no code-review findings. CRR-004's Design Impact (F-876-03) was resolved by SR-010 and is implemented here, pending API/E2E.

- New or remaining finding IDs: None (C-15 to C-19 rejected, with reasons)
- Material score or classification changes: Pass, 10 in every category
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty:
  - API/E2E's full ordered AC-001 and AC-002 on Mac and Linux, raw boundary spacing, and the DEC-001 phone run;
  - Delivery's AC-008 and README sync.

### CRR-006 — IR-004 full re-audit: Pass with one Low

- Canonical review report updated: `code-review-report.md` (rewritten for the latest result)
- Review entry point and round: Implementation Review, round 6
- Review scope: `Full Re-Audit` of R. The segment tuple gains `window`, `spoken_text` takes chunks, and `repeated_head` is added on DS-001. X and W are carried forward.
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (W `412355a7f8`); the internal decoder restart the Solution Designer measured (SR-011)
- Relevant solution revision IDs: SR-011 and its word-start amendment
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-004 (R `58e69f0848`)
- Relevant API/E2E revision IDs: API-REV-003 (checkpoint)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-005)
- Current authoritative result: Pass, 9.95/10
- What changed in the review result and why:
  - The trim follows SR-011 exactly: per chunk; only at a change of `seek`; the longest run of ≥ 6 normalized letters or digits; a word start where the text has spaces; mapped back to the original text, and the text is kept whenever the mapping is unsure.
  - The adapters forward `seek`.
  - IMP-23 gives 544/544 after one restart.
  - CR-876-01 (Low): R `DESIGN.md` does not state the new rule.
- Supported product scenario / material-premise basis changes: S-1 restated by SR-011 (alignment against the model's own reading).

#### Prior Finding Resolution

None. CRR-005 had no findings.

- New or remaining finding IDs: CR-876-01 (Low, open, does not block)
- Material score or classification changes: category 10 at 9.5; Pass
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer` naming CR-876-01
- Remaining risks or uncertainty: API/E2E's packaged runs (Mac, Linux), the client intersections and DEC-001; C-16 and C-22 bounded by the design

### CRR-007 — Proportional review of API/E2E durable test edits: Pass

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Proportional API/E2E Test Review, round 1
- Review scope: the durable W test edits `ec69b5d018..586af1def3`. These are `autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts` and `autobyteus-web/tests/e2e/extensions/extensions-page-probe.mjs`, changed in API-REV-001 (`921dc0da87`, `a1f75c971e`, `e22078900a`, `8d335fa3eb`).
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (API-REV-003 Pass, 96.1%)
- Relevant solution revision IDs: SR-005 (tests read the package pin), SR-011 current
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-001 to API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for test review; the implementation review stands at CRR-006 Pass
- Current authoritative result: Pass
- What changed in the review result and why:
  - Both probes now read the runtime pin from the package's own `VERSION` instead of the literal `0.4.0`.
  - The web probe builds its Update variants as patch+1 and patch+2 of the catalog version, so they stay newer after any release.
  - The web probe stops the Test by the button's accessible name and waits for that state to end, not by coordinates.
  - The assertions for AC-003 and AC-008 are unchanged in strength. The catalog placement matches, and the real runs passed.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None. CR-876-01 (Low, the R `DESIGN.md` sentence) goes to Delivery's documentation sync with C-01 and C-08 (the README updates).
- Material score or classification changes: N/A (Pass/Fail review)
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - The real-package probes are gated, not routine CI.
  - API-08, the physical-phone part of AC-003, is Accepted Unverified Risk under DEC-001 option b.
  - FU-003 is a follow-up.
  - This review authorizes no release (DEC-002 and AC-008 are Delivery's).
