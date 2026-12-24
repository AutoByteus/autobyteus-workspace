# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-003, ARCH-REV-002, IR-001, CRR-001 | N/A | Fail / 81% |
| API-REV-002 | `/code_reviewer`, `code-review-report.md`, round 2 | SR-004, IR-002, CRR-003 | Fail / 81% | Fail / 78% |

## Revision Entries

### API-REV-001 — Baseline: a screen change while a session is held

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 1
- Triggering finding or case IDs: none (first validation)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-003,
  ARCH-REV-002, IR-001, CRR-001
- Why this baseline was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: added
  `tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts` and
  `tests/integration/desktop-control/desktop-control-composition.integration.test.ts` (both in `autobyteus-server-ts`),
  and the two folders in `TEST-CATALOG.md`
- Cases added, changed, removed, or rechecked: API-R01 to R05, D01, D02, P01 to P05, E01 to E09
- Commands, environment, fixture, or broader-validation delta: baseline; see the execution report

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, execution report, progress log, this record, `follow-ups.md` (FU-006)
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 81%
- New or remaining failure IDs: API-P01, API-P02
- Recommended owner: `implementation_engineer` (`Local Fix`; `Design Impact` if the fix needs a new session end)
- Remaining risks, blocked evidence, or untested scope: AC-002 (last part), AC-007, AC-010 and DEC-008 need the user

### API-REV-002 — The screen changes are fixed; the permission does not survive a change of the app's identity

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 2
- Triggering finding or case IDs: API-P01, API-P02 (to rerun)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-004
  (REQ-013 and AC-011, delivery-owned), IR-002, CRR-003
- Why this revision was recorded: completed round 2
- Coverage decisions or durable test paths changed: no durable test changed. New validation surface: the installed app on
  a virtual Ubuntu desktop, tried because the user asked to be involved only if needed. `TESTING.md` gained the section
  "Linux desktop session behaviour"
- Cases added, changed, removed, or rechecked: rerun P01 to P04, R04, D01, D02; new P06, P07, V01 to V06; reused R01 to
  R03, R05, E01, E08, E09; P05 superseded by V04, E06 by V03; E02 to E05, E07 and V05 to the next round
- Commands, environment, fixture, or broader-validation delta: ENV-5 (QEMU/KVM); its scripts are in
  `evidence/API-V-vm-scripts/`

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-P01: a click after a scale or orientation change was reported done and landed elsewhere | `Local Fix`, `implementation_engineer` | Resolved by IR-002: refused with "so nothing was sent" | P01, P06, V06 |
| API-P02: after the shared screen was unplugged, a click reached the unshared screen | `Local Fix`, `implementation_engineer` | Resolved by IR-002 | P02 |
| Round 1's report said AC-007, AC-010, part of AC-002 and DEC-008 need the user | Correction noted in that report: a virtual machine had not been tried | Tried: AC-007 and AC-010 behave as required there (still his to confirm); AC-002 fails there; DEC-008 is V05, next round | V01 to V04 |

- Canonical artifacts and sections updated: investigation (round 2 delta, planned cases, reality checks, not tested),
  execution report (rewritten for round 2), progress log, this record, `follow-ups.md` (FU-008, FU-009), `TESTING.md`
- Prior result and confidence: `Fail`, 81%
- Current result and confidence: `Fail`, 78% (lower because a better surface showed a failing critical criterion)
- New or remaining failure IDs: API-V02 (AC-002)
- Recommended owner: `solution_designer` (`Design Impact`; `Local Fix` if declaring a fixed app id needs no design rule)
- Remaining risks, blocked evidence, or untested scope: V05 (an app update) and E02 to E05, E07 after the fix; one
  unexplained refusal of a key call (API-P04); AC-007 and AC-010 are the user's to confirm; AC-011 is delivery's
