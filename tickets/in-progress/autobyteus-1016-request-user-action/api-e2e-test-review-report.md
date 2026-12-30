# API/E2E Test Review Report

## Review Meta

- Review Round: 1 of the test review (CRR-005)
- Trigger: API-REV-002, Pass; cumulative durable test changes of both API/E2E rounds
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`, SR-016, with the evidence decisions SR-014 and SR-017
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: N/A
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-004
- Implementation Revision Record Reviewed As Context: IR-003
- Original Code Review Report: `code-review-report.md` (CRR-004, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: API-REV-002
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: Pass
- Final Validation Confidence: 96.3%
- Prior unresolved test-review findings rechecked: None
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: `TESTING.md`; none
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Commits `b85169a0db`, `e1a61d4eb5`, `d00b992fd1`, `2a4be43d00`, `5a017df985`. Nothing moved or removed. S = `autobyteus-server-ts/tests`, W = `autobyteus-web/tests/e2e`.

| Durable Test Path | Change | Related Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `S/e2e/user-action-requests/request-user-action-live.e2e.test.ts` | Added | AC-001 to 003, 010, 012 | How often real models ask, wanted and unwanted, and one ask → restart → answer | Gated by `RUN_USER_ACTION_LIVE=1`; signed-in use must be named |
| `W/user-action-requests/mobile-request-cases.mjs` | Added | AC-001, 003 to 010, 015 to 018 | The request on a paired phone and the desktop: `MSP-1016-1` to `-4`, `-6` to `-11` | CR-006 |
| `W/user-action-requests/mobile-archive-cases.mjs` | Added | AC-009, 019 | Archive ends the request on every device: `MSP-1016-12` to `-14` | CR-006 |
| `W/phone/mobile-computers-996-cases.mjs` | Updated | AC-002, 004 | `MSP-1016-5`: Show and Done with a computer | CR-006 |
| `W/phone/mobile-shell-probe.mjs` | Updated | the above | Runs both modules; expected log line of `MSP-1016-7` | CR-006 |
| `S/e2e/runtime/teams/team-tools-real-runtimes.e2e.test.ts` | Updated | AC-013 | Each real runtime is offered the tool | |
| `S/architecture/others/application-framework-boundaries.test.ts` | Updated | AC-013 | Exact registration inventory | One row |
| `S/fixtures/agy-failure-cli.mjs` | Updated | the phone cases | Scripted agent makes the real tool call | |
| `S/fixtures/computers/probe-computers.mjs` | Updated | AC-002 | The run's own stand-in computer is usable | |
| `TEST-CATALOG.md` | Updated | N/A | Two new folders in `user-action-requests` | |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Fail | The grouping is right, but the 14 `MSP-1016-*` cases are numbers without a description (CR-006) |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They read the recipient's stored input, the live request feed and the visible form, not optimistic messages. The live file counts only a successful call that matches the owner's stored request |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | One scripted-agent step, the existing stand-in computers, history and pairing helpers |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Own runs and definitions, cleanup in `finally`, waits on conditions. `MSP-1016-5` now runs first on the stack of the 996 cases and no recorded run covered them together, so I ran all seven: Pass (`evidence/CRR-005-996-stack.txt`) |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | Each file has one subject. Finding a case by its number is CR-006 |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | The only skipped file is gated for real providers |
| Added, updated, moved, and removed coverage agrees with the coverage investigation and execution evidence | Pass | Both rounds' lists match the diff |
| Each test passes the reality check and enters through its scenario's real trigger | Pass | Taps and sends in the real UI, a real peer node, a real restart; only the model is scripted |
| Each added, moved or renamed test is in its group's folder and its name says what it proves | Pass | The three added files are in the two `user-action-requests` folders, with fitting names |
| The changed tests stay within the union of the Independent Group Pick | Pass | Outside: None |
| The catalog's check passes | Pass | `pnpm check:test-catalog`: OK, 3803 files in 82 groups |
| The Group Evaluation has an answer for every group with added, changed or moved tests, and the group's files bear it out | Pass | An answer for each touched group; `user-action-requests` holds 9 files on one subject |

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-006 (Low) | `mobile-shell-probe.mjs`, `mobile-request-cases.mjs`, `mobile-archive-cases.mjs`, `mobile-computers-996-cases.mjs`; `MSP-1016-1` to `-14` | The probe's header says what each case proves. It covers the other tickets' cases there or in their module, and none of the 14 new ones. A case prints only its number, so "MSP-1016-9 Fail" tells the next reader nothing without reading its code. `MSP-1016-5` is the hardest to find: the 996 module that holds it, and its import comment in the probe, name only 996 cases, while the header of `mobile-request-cases.mjs` lists it as if it were there. | Comments only. (1) In the headers of the two new modules, describe each case in a line or two with its AC. (2) In the 996 module's header, describe `MSP-1016-5` and say that it runs first on that stack and leaves the run list and the computers as they were. (3) In the header of `mobile-request-cases.mjs`, say where `-5` lives. (4) In the probe's header, add the `MSP-1016-1…14` entry in the form of the 986, 996 and 902 entries, with the modules' names. | `Local Fix`, `/api_e2e_engineer` |

No scenario needs a rerun for CR-006 if only comments change: a syntax check of the four files and `pnpm check:test-catalog` are enough.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Fail`
- Changed durable test paths reviewed: the ten above
- Unresolved finding IDs: CR-006
- Recommended Recipient: `/api_e2e_engineer`
- Notes: The tests prove what they claim, and API-REV-002's result and confidence are not in question. Only the case descriptions are missing.
