# API/E2E Test Review Report

## Review Meta

- Review Round: 1
- Trigger: API/E2E engineer, API-REV-001 Pass (final confidence 95%), proportional review of the durable addition `ef8b56b473`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (UC-001/002/003/006, AC-012)
- Investigation Notes Reviewed As Context: N/A (not needed for this test)
- Solution Revision Record Reviewed As Context: N/A (SR-006 unchanged since CRR-002)
- Design Spec Reviewed As Context: `design-spec.md` (standalone switch sources, page routes)
- Supplemental Task Artifacts Reviewed As Context: none
- Architecture Review Revision Record Reviewed As Context: N/A (ARCH-REV-003 unchanged)
- Implementation Revision Record Reviewed As Context: N/A (IR-002 unchanged; no product edits since `80858a3ec7`)
- Original Code Review Report: `code-review-report.md` (CRR-002 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `api-e2e-coverage-investigation.md` (API-09 decision: Add Durable Coverage at this path)
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (API-09, AC-012)
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: none (first test review for 844)
- Project testing guideline(s) applied: `TESTING.md`. That includes node credentials: the rule for a suite that spawns its own node applies to Studio nodes. The standalone application host serves its own page routes, and the existing standalone-host e2e fixtures (`native-standalone-host-fixture.mjs`, `deepseek-harness-standalone-host-fixture.mjs`, `native-application-tool-search.e2e.test.ts`) fork it the same way without the owner credential. No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`. A user of an app on the standalone host hits a usage limit, switches the model and continues (UC-001/002/003/006, AC-012).

## Changed Durable Test Scope

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts` | Added (`ef8b56b473`, 109 lines) | UC-001, UC-002, UC-003, UC-006; AC-012 | standalone host: a failed turn switches to another runtime and continues exactly once, through the host's public page routes | the only durable test change in API/E2E; no product edits |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | one `it`, "standalone: a failed turn switches to another runtime and continues exactly once"; header names AC-012, the scripted runtimes and the run command |
| Assertions prove approved requirements | Pass | v2 page `model` = Codex; failure `usageLimit`, `continuable`, `resetsAt` = scripted reset (UC-001); options include AGY and exclude the failed model (UC-002); `/model` → `SWITCHED`; `/continue` → `ACCEPTED`, then `ALREADY_CONTINUED` (UC-006); final page: model AGY, idle, failure no longer continuable, `MODEL_CHANGED` then `CONTINUED` notices, the hand-over answer in the same conversation (UC-003) |
| Fixtures, setup, helpers reuse meaningful repetition | Pass | reuses `buildConfigurationProbePackage` and the existing scripted runtimes `codex-usage-limit-app-server.mjs` and `agy-failure-cli.mjs`; host fork follows the existing standalone-host fixtures |
| Isolation and determinism | Pass | temporary root with its own HOME, TMPDIR and data dir, `env` built from scratch, local model hosts pointed at a dead port, port 0; polls with timeouts; child closed via IPC with a SIGKILL fallback; root removed in `finally` |
| Large files coherent | N/A | 109 lines |
| No stale, duplicated, disabled-without-reason or compatibility-only tests | Pass | `skipIf` covers Windows and an unbuilt server, the same guard as the sibling `application-agent-conversation-switch.e2e.test.ts:39`; the header documents the build step |
| Coverage agrees with investigation and evidence | Pass | investigation API-09 "Add Durable Coverage" at this path; `API-09-standalone.log`: 1/1 passed; `API-09-gates.log`: `check:test-catalog` 3610 files, 65 groups, OK |
| Callers and fixtures exercise an established scenario | Pass | AC-012 and UC-001..006 come from the requirements; the test only reproduces them |
| Enters through the real trigger and follows the real steps | Pass | built `dist/index.js` host started by `startStandaloneApplicationHost`. The run is launched through the app's backend query, and the actions go through the page routes in the SDK's default order: switch-options → model → reopen → continue. No internal hooks |

Placement: the file sits in `tests/e2e/applications/app-pages/` (group `app-pages`, picked in the plan), beside the Studio switch e2e. Its name says what it proves. No new catalog entry is needed.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts`
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - The test discards host stdout and stderr, so an early host exit reports only its exit code. That is acceptable for this boundary.
  - Items that stay with delivery from the API/E2E report:
    - the release note for the `readConversation` return type;
    - the SDK 0.5.0 stamp and Lead Radar dependency after publication;
    - 771 SR-010 coordination: whichever ticket merges second needs root-aware `proposalFor` / `PersonSwitchRecorder.record`, then a retest;
    - `origin/personal` advanced to `940936fd26`;
    - `COPYFILE_DISABLE=1` for the Lead Radar package on macOS (789 FU-005).
