# API/E2E Revision Record: autobyteus-910

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md`, round 1 | SR-011 (SR-012 during the round), ARCH-REV-003, IR-001, CRR-001 | N/A | Fail / 86% |
| API-REV-002 | `code_reviewer`, `code-review-report.md`, round 2 | SR-013, ARCH-REV-006, IR-002, CRR-002, CRR-003 | Fail / 86% | Pass / 93% |

## Revision Entries

### API-REV-001: first API/E2E round; a fresh sign-in does not survive a stop

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md` (source review passed), round 1
- Triggering finding or case IDs: none; baseline
- Related revision IDs: SR-011, SR-012, ARCH-REV-003, IR-001, CRR-001
- Why this revision was recorded: baseline
- Coverage decisions or durable test paths changed:
  - Added MKC-01 to MKC-04 (second suite) to `autobyteus-server-ts/tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts`
  - `helpers/engine-test-node.ts`: `newRun()`
  - `plain-computer-live.e2e.test.ts`: PLC-01 expects `name: null`
- Cases added, changed, removed, or rechecked: API-01 to API-13 and the reused R-01 (API-13 added during execution)
- Commands, environment, fixture, or broader-validation delta: baseline

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-910-09, FU-910-10), `evidence/API-*`
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`; 86% (requirement proof 50%: AC-001 fails)
- New or remaining failure IDs: API-02, API-04 (AC-001: signed in after a stop); API-13 reproduces it. API-08 is red without this ticket's changes (FU-910-10).
- Recommended owner: `solution_designer` (`Design Impact`), after the failure-origin review
- Remaining risks, blocked evidence, or untested scope: no real-model run; macOS arm64 only; SKL-01 to SKL-12 and the node-image suites not rerun

### API-REV-002: round 2; a fresh sign-in is kept

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md` (source review passed), round 2
- Triggering finding or case IDs: CR-002 (from API-02, API-04), answered by IR-002 (`e5dec70f34`)
- Related revision IDs: SR-013, ARCH-REV-006, ARCH-REV-003, IR-002, CRR-002, CRR-003
- Why this revision was recorded: rerun after the fix
- Coverage decisions or durable test paths changed:
  - `computer-engine-shared-kept-live.e2e.test.ts`: MKC-05 (user's Stop and Restart right after a sign-in), MKC-06 (frozen browser), MKC-07 (computer With AutoByteus; optional `COMPUTER_ENGINE_LIVE_E2E_RELEASE_IMAGE`); one cookie per named sign-in
  - SKL-06 keeps its 35 s wait (the SKL suite cannot run here; MKC-05 covers the case)
- Cases added, changed, removed, or rechecked: API-01 to API-05 and API-12 rerun; API-14, API-15, API-16 added; API-06 to API-11, API-13 and R-01 reused
- Commands, environment, fixture, or broader-validation delta: published server image pulled into the test VM for API-16; one run of MKC-05 with the fix switched off in the scratch build (it failed, as it should)

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-02 (signed in after a stop) | Design Impact | Resolved by DS-006 | API-02, API-14, API-16 |
| API-04 (signed in after a node restart) | Design Impact | Resolved by DS-006 | API-04 |
| API-13 (reproduction) | diagnostic | Answered; not rerun | API-02, API-14 |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/*r2*`
- Prior result and confidence: `Fail`; 86%
- Current result and confidence: `Pass`; 93%
- New or remaining failure IDs: none of this ticket's. API-08 stays red without this ticket's changes (FU-910-10).
- Recommended owner: `code_reviewer` (proportional test-code review)
- Remaining risks, blocked evidence, or untested scope: no real-model run; Apple silicon Mac only; idle stop not run; a stop during a start only with held steps; logins lost at quit, Restart now, Off and Update stay out of scope (FU-910-11)
