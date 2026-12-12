# API/E2E Test Review Report — autobyteus-774

## Review Meta

- Review Round: 1
- Trigger: API/E2E round 2 (API-REV-002) Pass, 96%, on branch `codex/autobyteus-774-api-e2e` at `b1a5a5a52f`. That commit sits on round 1 (`8909f41dac`), which sits on ticket head `cef56b449e` (IR-003 code `2183723713`).
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004, plus REQ-017 at SR-007)
- Investigation Notes Reviewed As Context: through the design spec's citations
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-008, SR-009)
- Design Spec Reviewed As Context: `design-spec.md` (walks (a)–(c), the CR-005 readiness walk, R-006 and R-007)
- Supplemental Task Artifacts Reviewed As Context: Product UI/UX spec (Dialogs, UXJ-003 / TR-007) as the probes cite it
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-004
- Implementation Revision Record Reviewed As Context: IR-002, IR-003
- Original Code Review Report: `code-review-report.md` (CRR-001..CRR-004)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Coverage Investigation: `/private/tmp/api774/wt/tickets/in-progress/autobyteus-774-applications-page/api-e2e-coverage-investigation.md` (at `b1a5a5a52f`)
- Execution Coverage Report: `/private/tmp/api774/wt/tickets/in-progress/autobyteus-774-applications-page/api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001, API-REV-002)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 96%
- Prior unresolved test-review findings rechecked: none (first test review)
- Project testing guideline(s) applied: `TESTING.md` › Browser probes and Rules 2, 6, 9 and 12; QR-003 (clean child environment, own HOME). No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

`cef56b449e..b1a5a5a52f`, both API/E2E rounds. IR-003's own spec changes were reviewed with its source in CRR-004.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-launch-settings.e2e.test.ts` | Added | UC-014; AC-013, AC-015, AC-016, AC-017; walks (a)–(c); CR-005 | What an app's team actually launches with after Configure saves, read from the node's team-run record; readiness on Antigravity and Grok | LS-01..LS-06 on a built server, scripted Codex, Antigravity and Grok, test-owned runtime root |
| `autobyteus-server-ts/tests/e2e/applications/standalone-application-configuration.e2e.test.ts` | Updated | REQ-014 (every entry checked) | Standalone host start | Points `ANTIGRAVITY_CLI_COMMAND` at the existing scripted Antigravity, because the fixture's team now gets a sign-in check |
| `autobyteus-web/tests/e2e/application-listing-probe.mjs` | Updated (rewrite) | UC-001..UC-010, UC-012; AC-001..AC-010 | The Applications page journey, P01–P14 | Allowlisted child environment and own HOME; signed loopback list; P08 covers F-1 and F-2 |
| `autobyteus-web/tests/e2e/application-setup-without-default-runtime-probe.mjs` | Updated (rewrite) | UC-014; AC-013, AC-014, AC-015, AC-017, AC-018; CR-005 | Configure on the run settings card, S01–S05 | S05 covers Antigravity and Grok signed out, and Grok signed in |
| `autobyteus-web/tests/e2e/projects-feature-probe.mjs` | Updated | AC-011 (removed capability) | Projects probe | `applicationsCapability` replaced by the node's other settings; waits for `application-runs-card` |
| `autobyteus-web/tests/e2e/standalone-agent-error-stop-probe.mjs` | Updated | UC-011 (running-applications feed always on) | Fixture boundary | Stubs `/ws/applications/running` with the server's real `RUNNING_APPLICATIONS` shape (`running-applications-feed.ts:23-27, 72-73`) |
| `autobyteus-web/tests/e2e/application-links-desktop-probe.mjs` | Updated | REQ-014 (every entry checked) | Packaged desktop links | The scripted `agy` goes first on PATH for the packaged app's embedded node |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case IDs with their AC or walk in each name (LS-01..LS-06, P01–P14, S01–S05); each file's header lists its cases and its boundary |
| Assertions prove approved requirements instead of incidental implementation details | Pass | LS cases compare each launched member's runtime, model and settings from `getTeamRunResumeConfig(...).executionTree`, the node's own record (Rule 12). LS-06 asserts every issue carries `SIGN_IN_REQUIRED`, none says unsupported or unavailable, and the launch is refused. The probes assert DOM, API and state; screenshots are evidence only |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Reuses `buildConfigurationProbePackage`, `agent-runtimes-fake-cli.mjs` and `agy-failure-cli.mjs` (both existing), `test-runtime-bootstrap.mjs`, and `probe-node-access.mjs`. `PackageFolder.setTeam` and `launch()` remove repetition across LS cases |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Children get an allowlisted environment with their own HOME (QR-003). Every run uses a test-owned runtime root, ports and temp folders, removed in `afterAll` / `finally`. Signed-out reads are waited for with a bounded, labelled `waitUntil`. LS-02..LS-06 run after LS-01's import in one server, and each resets its saved row: a deliberate shared fixture for an expensive built server, run in order |
| Large files remain coherent and navigable | Pass | 490, 752 and 548 lines, each one surface: launch settings, the page, the Configure panel |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | The removed `applicationsCapability` and `applications-feature-toggle` references are gone from the probes. Nothing is skipped or disabled |
| Coverage agrees with the coverage investigation and execution evidence | Pass | Each case maps to the report's Acceptance-Criteria Proof. The API-06 whole server E2E passed (153 files, 0 failed). P08 `replacedMark` and `escClosed` are true after IR-003, against the before-fix record |
| Test callers and fixtures exercise an independently established scenario | Pass | Every case traces to a REQ/AC, a design walk or CR-005. LS-05's direct SQLite write stages a row a released build wrote (persisted data of an earlier version, the AC-016 scenario); it does not invent one |
| Each test enters through its scenario's real trigger | Pass | Saves go through the REST route the panel uses. Launches go through the app's own backend query (`ensure-ready` → page → `launchProbeRun`), as its page asks. App updates are a package edit plus Reload. The probes drive the owner's clicks, files and keyboard. S05 saves its runtime choice through REST, as setup: the choice itself is the panel save S02 drives; S05's subject is the notice and the entry gate |

Notes (no action required):
- In `application-launch-settings.e2e.test.ts`, the constant `HIGH` holds `{ reasoning_effort: "medium" }`. The scripted Codex offers "medium" as its Thinking value, per the setup probe's header. The value is consistent throughout, but the name reads as a different level.
- The listing probe's P08 records F-1 and F-2 as product findings and continues, then fails the run while any finding stands (`application-listing-probe.mjs:721`). So the soft check still fails a regression.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-005 and FU-006 were recorded by API/E2E and sent as Task autobyteus-784.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the seven listed above
- Unresolved finding IDs: none
- Recommended Recipient: `delivery_engineer`
- Notes:
  - Source review of IR-003 passed in the same round (CRR-004, `code-review-report.md`).
  - No suite was rerun for this review: every changed assertion was judged from the diff and the API/E2E evidence.
