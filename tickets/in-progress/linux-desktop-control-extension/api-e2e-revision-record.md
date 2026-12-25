# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-003, ARCH-REV-002, IR-001, CRR-001 | N/A | Fail / 81% |
| API-REV-002 | `/code_reviewer`, `code-review-report.md`, round 2 | SR-004, IR-002, CRR-003 | Fail / 81% | Fail / 78% |
| API-REV-003 | `/code_reviewer`, `code-review-report.md`, round 3 | SR-005, IR-003, CRR-005 | Fail / 78% | Pass / 95% |
| API-REV-004 | `/code_reviewer`, `code-review-report.md`, round 4 | SR-006, ARCH-REV-004, IR-004, CRR-007, DR-001 | Pass / 95% | Pass / 95% |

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

### API-REV-003 — The permission holds across starts, a reboot and a real update

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 3
- Triggering finding or case IDs: API-V02 (to recheck first)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-005,
  IR-003, CRR-004, CRR-005
- Why this revision was recorded: completed round 3
- Coverage decisions or durable test paths changed: one fix in
  `tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts` (`480003c013`: a missing build left teardown
  waiting on a publisher that never started). `TESTING.md` gained how to test a real update of a managed install and what
  Remove must leave behind. New surfaces: the app's own installer and updater on the virtual desktop; a headless GNOME
  of Ubuntu 24.04
- Cases added, changed, removed, or rechecked: rerun D01 (after the fix), E02 to E05, E07, V01 to V04; new P08, P09,
  P10, V05, V07; reused R01 to R05, D02, P01 to P04, P06, P07, V06, E01, E08, E09; P05 and E06 stay superseded
- Commands, environment, fixture, or broader-validation delta: the managed install is made by the app's installer, not by
  script; two builds with a loopback test origin for a real update; scripts in `evidence/API-V-vm-scripts/` and
  `evidence/API-E-journey-scripts/`

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-V02 (AC-002): a start under another systemd scope lost the permission | `Design Impact`, `solution_designer` | Resolved by SR-005 and IR-003: one fixed app id registered in every session. Six starts with three kinds of scope, a reboot and a real update acted with no window | V02, V05 |
| Round 2's cases left for after the fix | `Next Round` | Run | E02 to E05, E07, V05 |

- Canonical artifacts and sections updated: investigation (round 3 delta, planned cases, reality checks), execution report
  (rewritten for round 3), progress log, this record, `follow-ups.md` (FU-009 extended, FU-012), `TESTING.md`
- Prior result and confidence: `Fail`, 78%
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: —
- Remaining risks, blocked evidence, or untested scope: AC-007, AC-010 and the last part of AC-002 are the user's; AC-011
  is delivery's; FU-011 (intermittent missing picture, cause unknown); FU-012 (wording of a call cut off by a lock)

### API-REV-004 — Contract version 6 on the merged base

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 4
- Triggering finding or case IDs: none failing; delivery's DR-001 (autobyteus-834 released contract version 5)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-006,
  ARCH-REV-004, IR-004, CRR-007, DR-001
- Why this revision was recorded: completed round 4
- Coverage decisions or durable test paths changed: none
- Cases added, changed, removed, or rechecked: new R06, R07, V08 to V13; earlier cases reused (implementation's merge
  rerun covered R02, R03, D01, D02; the rest run unchanged code)
- Commands, environment, fixture, or broader-validation delta: the published 1.5.21-beta.5 app on the virtual desktop,
  then the merged build over its data; a stand-in for the unreleased file server; a throwaway catalog of the four
  published packages and the two new ones

#### Prior Failure Resolution

None open from round 3.

- Canonical artifacts and sections updated: investigation (round 4 delta, group pick, planned cases, reality checks),
  execution report (rewritten for round 4), progress log, this record, `follow-ups.md` (FU-009 extended)
- Prior result and confidence: `Pass`, 95%
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: —
- Remaining risks, blocked evidence, or untested scope: AC-007, AC-010 and the last part of AC-002 are the user's;
  AC-011 is delivery's (its older-node sentence is now shown on beta.5); `origin/personal` `427c1c59b9` is not merged
  here; autobyteus-945 also uses contract version 6; an Off Shared File System with a connection was read, not run;
  FU-011, FU-012

### API-REV-005 — Contract version 7 on the merged base

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 7
- Triggering finding or case IDs: none failing; autobyteus-945 released contract version 6 in beta.7
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-006
  (DEC-012, DEC-013), ARCH-REV-004, IR-005, CRR-009, DR-002
- Why this revision was recorded: completed round 5 (delta only; the release waits)
- Coverage decisions or durable test paths changed: none
- Cases added, changed, removed, or rechecked: new R08, V14, V15; one case dropped at its reality check (a call before
  `start()`); earlier cases stand
- Commands, environment, fixture, or broader-validation delta: the merged built server in the container test desktop
  with a real portal; the published beta.7 AppImage in the same desktop; today's published catalog plus version 7

#### Prior Failure Resolution

None open from round 4.

- Canonical artifacts and sections updated: investigation (round 5 delta, group pick, planned cases, reality checks),
  execution report (rewritten for round 5), progress log, this record
- Prior result and confidence: `Pass`, 95%
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: —
- Remaining risks, blocked evidence, or untested scope: AC-007, AC-010 and the last part of AC-002 are the user's, after
  the release; AC-011 is delivery's (its older-node sentence is now shown on beta.7); the packaged build of the merged
  code is first produced by the release; FU-011, FU-012
