# API/E2E Test Review Report — autobyteus-951: connecting a phone over AutoByteus VPN

`T` is this ticket folder.

## Review Meta

- Review Round: 3
- Trigger: API/E2E round 3, `Pass`, after the release job of extension package 1.1.0 failed at its Test step (run 51891634812)
- Requirements Doc Reviewed As Context: `T/requirements-doc.md`
- Investigation Notes Reviewed As Context: `T/investigation-notes.md`
- Solution Revision Record Reviewed As Context: `T/solution-revision-record.md` (SR-007)
- Design Spec Reviewed As Context: `T/design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `T/follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: `T/architecture-review-revision-record.md` (ARCH-REV-003)
- Implementation Revision Record Reviewed As Context: `T/implementation-revision-record.md` (IR-003)
- Original Code Review Report: `T/code-review-report.md` (CRR-004, `Pass`)
- Code Review Revision Record: `T/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-006`
- Coverage Investigation: `T/api-e2e-coverage-investigation.md`
- Execution Coverage Report: `T/api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `T/api-e2e-revision-record.md` (API-REV-003)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): `T/delivery-revision-record.md` (DR-001)
- API/E2E Result: `Pass`
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: None open
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: `TESTING.md` of autobyteus-extensions; none with this skill
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Repository autobyteus-extensions, branch `codex/autobyteus-951-release-test`, `dbd64c6a..d2067fe`.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `tests/private-network-autobyteus.test.mjs` | Updated | AC-012 (the released parts); the test's own subject is unchanged | The VPN extension's server part and page | One test installs before it fakes `setTimeout`; the file refuses a download while it is faked |

- No durable test file changed: `No`
- Changed beside it: `TESTING.md` (the rule, and the Node version of the release job) and `private-network-autobyteus/extension.json` (version 1.1.0 to 1.1.1). No product code

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | `Pass` | Names unchanged; the guard's comment gives the reason and its message says what to do |
| Assertions prove approved requirements | `Pass` | No assertion of the changed test was altered or weakened. Its subject is what happens after `start`, and `start` still runs with the timers faked |
| Fixtures, setup, helpers reuse repetition | `Pass` | One guard for the file; `recordFetch` saves and restores whatever `fetch` is there, so the two work together |
| Isolation and determinism | `Pass` | The cause is removed, not retried or caught. `fetch` is put back in `after`; each test file has its own process. The guard fails in the test at fault, on Node 22.23.1 and 22.24.0 (API-51) |
| Large files remain coherent | `Pass` | |
| No stale, duplicated or disabled tests | `Pass` | |
| Agrees with the coverage investigation and evidence | `Pass` | Investigation, Round 3; API-50 to API-53. I ran the changed file once more on 22.23.1: 31 of 31 |
| Reality check, real trigger | `Pass` | No user sequence: this is the release job's own command |
| Test catalog | `N/A` | That repository has none |

Other suites: `tests/computer-engine.test.mjs` is the only other one that fakes timers. It fakes `Date` only, so the same fault cannot occur there.

## Failure Origin

Test code, confirmed. No defect in the extension's product code.

- `probes/api-e2e/release-timer-probe.mjs` shows the fault without any code of ours: on Node 22.24.0 a download while `setTimeout` is faked ends the process with this error, the same download with real timers does not
- In the product `setTimeout` is never faked, so an owner's node does not reach this state
- The order (fake first, then install) is older than this ticket. The ticket's longer test file made it show
- Source review could not reasonably have seen it: it needs the runner's Node 22.24.0, and every earlier run used 22.23.1, which does not show it

## Version 1.1.1

Accepted. The tag `private-network-autobyteus-v1.1.0` is pushed, has no release, and is not moved. The packages differ in the version line only (API-52), and nothing in the extensions repository names 1.1.0 for this extension any more.

## Findings

None.

Observation, no action needed for the release: `TESTING.md` says the job "installs the newest Node 22". The job's log says "Found in cache": it takes the Node 22 that the runner holds. The instruction to test with the job's version is right.

## Follow-ups

- Follow-ups this review added: None. FU-007 and FU-008 (API/E2E, urgent) cover older tests that fail now and then

## Residual Risks

- The release job may still fail by chance: 3 of 15 full Linux runs of main before the ticket failed on tests of FU-007 or FU-008. A failure in only those named tests is a reason to run the job again; "parser.deref" in the log is not, and comes back to API/E2E
- Not run: the Publish step, an x64 runner
- Beta.14's published notes, `T/release-notes.md` and `T/handoff-summary.md` still name 1.1.0; delivery changes them to 1.1.1

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `tests/private-network-autobyteus.test.mjs` (autobyteus-extensions)
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes: the source review result `Pass` (CRR-004) stands; no product code changed after it but the checksums of `vpn-v0.2.0` that delivery filled in
