# API/E2E Revision Record: autobyteus-39 (app chat voice)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-002, ARCH-REV-002, IR-002, CRR-002 | N/A | Pass / 95.3% |
| API-REV-002 | `/code_reviewer`, `code-review-report.md`, round 3 | IR-003, CRR-004, DR-001 | Pass / 95.3% | Pass / 95.3% |

## Revision Entries

### API-REV-001 — Baseline: browser coverage extended, packaged desktop with real dictation

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 1
- Triggering finding or case IDs: none (first validation)
- Related revision IDs: SR-002, ARCH-REV-002, IR-002, CRR-002
- Why this baseline was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed:
  `autobyteus-web/tests/e2e/app-pages/application-voice-input-probe.mjs` (VI-06 extended, VI-15 added)
- Cases added, changed, removed, or rechecked: API-R1 to R6 (reused), API-00 to API-09
- Commands, environment, fixture, or broader-validation delta: packaged Linux desktop with the real Voice Input extension
  and real Lead Radar on a private audio server

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, progress log, follow-ups
  (FU-004 evidence, FU-008)
- Prior result and confidence: N/A
- Current result and confidence: Pass / 95.3%
- New or remaining failure IDs: none in scope; NAS-83 to 89 guard (ticket 884) and the links probe's closing count
  (FU-004) fail outside this change
- Recommended owner: N/A
- Remaining risks, blocked evidence, or untested scope: real phone; packaged macOS and Windows; physical microphone; merged
  tree with `origin/personal`

### API-REV-002 — Result confirmed on the merged tree

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, implementation review round 3
- Triggering finding or case IDs: delivery DR-001 (`MSP-39-1` failed on the merged tree; fixed in IR-003)
- Related revision IDs: IR-003, CRR-003, CRR-004, DR-001
- Why this revision was recorded: the base `6303ae9239` was merged after `API-REV-001`
- Coverage decisions or durable test paths changed: none by API/E2E (`mobile-applications-39-cases.mjs` was changed by
  implementation and reviewed by code review)
- Cases added, changed, removed, or rechecked: `API-R3` rerun on the merged tree with a base control; `API-R4` now rests on
  the merged-tree runs; all others stand
- Commands, environment, fixture, or broader-validation delta: the server architecture folder only; no broader validation

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| `API-R3`, `NAS-83` to `NAS-89` guard | Outside this change | Fixed by the merged base; the same guard now misses only `NAS-86`, also on the base (FU-902-05) | `API-R3` |
| `MSP-39-1` on the merged tree (delivery DR-001) | `Local Fix` (implementation) | Fixed at `ff7a9bb2e5` | `API-R4` |

- Correction to round 1: its `API-R3` note said `origin/personal` had tests naming all of `NAS-83` to `89`. I had searched
  for the range, not each ID; `NAS-86` has no test there.
- Canonical artifacts and sections updated: investigation (Round 2 rerun plan), execution report (Round, ENV-5, `API-R3`,
  `API-R4`, AC-014, confidence note), progress log
- Prior result and confidence: Pass / 95.3%
- Current result and confidence: Pass / 95.3%
- New or remaining failure IDs: none in scope
- Recommended owner: N/A
- Remaining risks, blocked evidence, or untested scope: real phone; packaged macOS and Windows; physical microphone
