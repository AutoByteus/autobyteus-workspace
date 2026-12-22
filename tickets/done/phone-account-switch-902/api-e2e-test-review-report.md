# API/E2E Test Review Report

`T/` is this ticket's folder, `W/` is `autobyteus-web/`.

## Round 2: The Relay Records No Query (CRR-004, latest)

- Trigger: `/api_e2e_engineer`, `API-REV-003`, Pass, 92%. Delivery's secret gate had blocked the first push (DR-001): the relay fixture
  wrote each request line with its query, so a throwaway test node's phone access token went into the relay logs.
- Changed: `W/tests/e2e/fixtures/network-loss-relay.mjs` (`9d54511d89`); `TESTING.md`, "Evidence and cleanup" (`abcd269e88`). No product code.

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| The fix is where the value was recorded | `Pass` | `nameOf` is the only place request text enters `events`; the path now ends before `?`. Headers and bodies were never recorded, only a GraphQL operation's name |
| Users of the recorded names still work | `Pass` | `switchRequests` and `givenUp` compare operation names only, which did not change; MSP-902-11 to 14 pass (API-14) |
| Shown red before, green after | `Pass` | API-14: the unchanged fixture gives a log that the gate refuses, the fixed one gives four that it accepts |
| No value is left | `Pass` | Run by this review: `scripts/check_secrets.sh origin/personal..HEAD` passes over 26 commits; the `access_token=` lines left hold only the redaction mark |
| The new rule in `TESTING.md` is right | `Pass` | It names the cause and the gate, and says that a commit on top does not remove a value from history |

Also run: `node --check`, `check:test-catalog`, artifact hygiene: all pass.

My round 1 should have caught this. I searched the new evidence for real email addresses, not for credentials, and did not run the
secret gate. Findings: `None`.

## Review Meta (round 1)

- Review Round: 1
- Trigger: `/api_e2e_engineer`, `API-REV-002`, Pass (replaces the Fail of `API-REV-001`)
- Requirements Doc: `T/requirements-doc.md` (approved; SR-011)
- Investigation Notes, Solution Revision Record: `T/investigation-notes.md`, `T/solution-revision-record.md`
- Design Spec: `T/design-spec.md` as passed in ARCH-REV-002 (SR-010); SR-013 corrected two facts (E-11, K-1)
- Supplemental Task Artifacts: `T/ui-direction.md`, the UI specification named in the design
- Architecture Review Revision Record: `T/architecture-review-revision-record.md` (ARCH-REV-002)
- Implementation Revision Record: `T/implementation-revision-record.md` (IR-001)
- Original Code Review Report: `T/code-review-report.md`
- Code Review Revision Record: `T/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `T/api-e2e-coverage-investigation.md`
- Execution Coverage Report: `T/api-e2e-execution-coverage-report.md`
- API/E2E Revision Record: `T/api-e2e-revision-record.md`
- Delivery Revision Record: `N/A`
- API/E2E Result: `Pass`; Final Validation Confidence: 92%
- Prior unresolved test-review findings rechecked: `None`
- Project testing guideline applied: `TESTING.md`; no conflict
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `W/tests/e2e/fixtures/network-loss-relay.mjs` | `Added` | UC-005, AC-004 | Takes the network away under real connections | |
| `W/tests/e2e/phone/mobile-accounts-902-cases.mjs` | `Updated` | MSP-902-11 to 14: AC-004; MSP-902-15: AC-001, AC-006 | Accounts on the built phone page | MSP-902-16 was added and removed again |
| `W/tests/e2e/phone/mobile-shell-probe.mjs` | `Updated` | — | Comments: case range and duration | |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | `Pass` | One section for the lost network; the header says what each case proves |
| Assertions prove approved requirements | `Pass` | What the screen says, which line is green and which account the node uses. 11 also checks that a reading ends after 5 s, a design rule |
| Fixtures and helpers reuse meaningful repetition | `Pass` | `runLossy` sets up and restores for four cases; `pairedPhone` and `driver` were extended, not copied |
| Isolation and determinism | `Pass` | Own node, own relay and port; each case starts from its own accounts. Waits are for a state, with limits; the fixed ones prove that nothing changes |
| Large files remain coherent | `Pass` | One surface |
| No stale, duplicated or disabled tests remain | `Pass` | No trace of MSP-902-16 outside `tickets/`. `dropDead` is still used (11, and the clean-up) |
| Coverage agrees with the investigation and the evidence | `Pass` | Planned as API-03 and API-04; groups within the pick. See the note on the log below |
| Callers and fixtures exercise an established scenario | `Pass` | A connection that drops during a switch: AC-004. 14: the late delivery the design names as K-1. A relayed node: AC-001, AC-006 |
| Entry through the real trigger, no set-up real use does not produce | `Pass` | Taps on the built page; the relay only does what a lost network does. The one case that failed this check, MSP-902-16, is gone |

Checks run by this review: `node --check` on the three files, `check:test-catalog` (OK), `git diff --check` (clean), and a search of the
new evidence for real email addresses (none).

Note: the hand-over names `a25fcacdf6` as the tested commit. The log `API-02-phone-probe-run.log` is from `ca3b71cf80`. There
MSP-902-1 to 15 pass, and the only later change to the tests is that MSP-902-16 was taken out. The conclusion stands.

## Findings

`None`

## Follow-ups

- Added by this review: `None`. `FU-902-09` (the double send) replaces CR-002; see `code-review-report.md`, round 3.

## Design State

SR-012, written to fix CR-002, was withdrawn by the Solution Designer (SR-013) before any of it was built. The design of SR-010, as
built and tested, stands. The user can still ask for the change (`FU-902-09`).

## Latest Authoritative Result

- Result: `Pass` (CRR-004, round 2)
- Changed durable test paths reviewed: `network-loss-relay.mjs` in round 2; the three files above in round 1
- Unresolved finding IDs: `None` (test code); CR-001 (Low, source comments) stays open and does not block
- Recommended Recipient: `/delivery_engineer`
- Notes: —
