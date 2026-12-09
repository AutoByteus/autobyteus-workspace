# API/E2E Test Review Report

## Review Meta

- Review Round: 2
- Trigger: API/E2E Pass (API-REV-002) on code `db89ac26d3`; test fixes platform `5d4ed954e3`, Lead Radar `961567b` (round 1: API-REV-001, platform `d95b2799c5`, Lead Radar `f14f698` on `932b5ca`)
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-004, REQ-011, AC-004, AC-006, AC-007, AC-008, AC-009, AC-014; the Lead Radar Delete description, l.177)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as needed for scenario basis)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (through SR-011)
- Design Spec Reviewed As Context: `design-spec.md` (the `agentExecution.delete` contract l.142, SCN-003 refusal l.195)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-010…FU-014); `docs/custom-application-development.md` Refusals paragraph
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-009)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-004)
- Original Code Review Report: `code-review-report.md` (CRR-005 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-007`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`; evidence `evidence/ARD-01-04-application-run-deletion.txt`, `evidence/API-80-06-refusal-and-retry.txt`, `evidence/UI-80-lead-radar-ui-suite-full.txt`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001, API-REV-002); round-2 evidence `evidence/R2-ARD-01-03-API-80-06-rerun.txt`
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: Pass
- Final Validation Confidence: 94.6% (as reported)
- Prior unresolved test-review findings rechecked: TR-001, TR-003, TR-004 (CRR-006): all resolved, see Prior Finding Resolution
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: workspace `TESTING.md` (server E2E under `env -i`, gated suites, "a suite that needs a prepared build output names it when it is missing"); Lead Radar `TESTING.md` (`RUN_LEAD_RADAR_E2E=1`). Discrepancy noted, not a finding: `application-runs-outside-collaboration.e2e.test.ts` gates on `dist` existing with `describe.runIf(ENABLED)`, so a missing build skips the suite instead of naming it. Other server e2e files (`message-sender-built-server`, `read-file-large-built-server`) do the same, so this is the repository's practice, not this ticket's.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change (`Added`/`Updated`/`Removed`) | Related Use Case / Requirement (`UC-*`, AC) | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-run-deletion.e2e.test.ts` | Added | UC-002, UC-021, UC-010; AC-006, AC-008, AC-014 | Deleting an application's binding with its runs, through the built server and a packaged probe app (ARD-01…04) | TR-003 (ARD-03), TR-004 (ARD-01, ARD-02) |
| `autobyteus-server-ts/tests/e2e/applications/application-runs-outside-collaboration.e2e.test.ts` | Added | UC-006; REQ-011 | Application runs stay outside the user's collaboration (AOC-01…04) | Clean; 1 s sleeps only before "nothing happened" checks; AOC-03 depends on AOC-02's run, asserted with a message |
| `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` | Updated | UC-002 | Probe app gains `deleteProbeBinding`, which returns the refusal as its message | Mirrors the existing `sendProbeInput`; the real SDK call |
| `autobyteus-lead-radar` `tests/e2e/search-deletion.e2e.test.ts` | Added | UC-001, UC-004, UC-020; AC-004, AC-007, AC-009 | Lead Radar's delete through the node (API-80-01, 02, 03, 05, 06, 07) | TR-001 (API-80-06). Capability-probe skip in API-80-06 comes from the process identity, not chance, and says why |
| `autobyteus-lead-radar` `tests/e2e/lead-radar.ui.e2e.test.ts` | Updated | UC-001; AC-007, AC-009; DS-006 | UI-80-01 (Delete question, Cancel, "Deleting…", next search, running search), UI-80-02 (run view live/read-only/ended/reload, Runs dot, Agent activity re-read); shared `enterApplication` updated to the current studio | Clean. UI-80-02 deletes through `deleteSearch` (the request the page's Delete sends), with the reason stated; the panel covers the page |

- No durable test file changed: `No`
- Review result when no durable test file changed: N/A

## Proportional Test-Code Checks

| Check | Result (`Pass`/`Fail`/`N/A`) | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case IDs and names state the AC; file headers list each case, its boundary, gate and run command |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Round 2: TR-003 and TR-001 resolved (see Prior Finding Resolution). Round 1: TR-003: ARD-03's "the team view shows a working member" is `toContain("running")` over the JSON of every frame. The `AGENT_STATUS` payload has a field named `background_tasks_running`, so an offline member also passes (see `evidence/ARD-01-04…txt:151-158`, the after-delete frames are `"status":"offline"` and still contain the string). TR-001: API-80-06 proves the refusal only by `status >= 400` and body length > 20; a generic `{"detail":"Internal Server Error"}` would pass. Otherwise strong: `expectPresent`/`expectGone`, exact row counts, the exact question texts, `Deleting…|disabled` |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Lead Radar reuses `support/harness.ts` (`runSearch`, `bindingOf`, `gate`/`heldBy`, `playSteps`); the server tests reuse the `build-package.mjs` probe app and add one query beside `sendProbeInput` |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Round 2: TR-004 resolved, and TR-003's sleep is gone. Round 1: TR-004: ARD-01 l.316 and ARD-02 l.345 read the feed revision right after the call to check that nothing was published; a late publish would arrive after the read. The check is vacuous unless the test waits. TR-003's `sleep(1_000)` before a positive check is the same pattern. Elsewhere, waits poll for the condition, and fixed sleeps come only before "nothing happened" checks (UI-80-01 Cancel and late reply, AOC, ARD-03 traces). Temp folders and servers are cleaned up in `afterAll` with a SIGKILL fallback |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | 439 / 397 / 419 lines, each one surface; the UI file grows by two cases of the same page |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | No disabled tests. The `enterApplication` update fixes a stale label used by the new cases; the other stale studio cases are FU-012 (red on the base) |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | The cases match the execution report: API-80 6 passed, ARD 4 passed, AOC 4 passed, UI-80-01/02 passed (`UI-80-lead-radar-ui-suite-full.txt`) |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Each case traces to a REQ/AC; the probe app's `deleteProbeBinding` calls the real SDK `agentExecution.delete` |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | Deletes go through the application's backend command or the page's Delete button; runs start from the page or the app's own launch; the API-80-06 read-only folder stands in for a storage failure on a real node, and is restored in `finally` |

## Findings

All findings below are resolved in round 2 (see Prior Finding Resolution); kept for the record.

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-003 (Medium, Resolved) | `application-run-deletion.e2e.test.ts` ARD-03 l.355-358 (AC-008: the team view shows the real status when opened) | `await sleep(1_000); expect(JSON.stringify(team.messages)).toContain("running")`. Any `AGENT_STATUS` frame contains `background_tasks_running`, including the offline frames recorded after the delete. The check cannot fail on the regression it guards (a team view opening as offline). It also depends on a fixed 1 s sleep | Wait (`waitUntil`) for the frame that carries the member's status, the execution view snapshot's member or an `AGENT_STATUS` for `run.memberRunId`. Assert its status field is the working value, not offline. Drop the sleep | `Local Fix` / `api_e2e_engineer` |
| TR-001 (Low, Resolved) | Lead Radar `search-deletion.e2e.test.ts` API-80-06 l.345-346 (AC-004: the page shows the node's message; design l.142: the error says why) | `expect(refusal.status).toBeGreaterThanOrEqual(400); expect(JSON.stringify(refusal.body).length).toBeGreaterThan(20)`. The recorded body is `{"detail":"Run '<runId>' was removed from history, but filesystem cleanup failed. …"}`, but the assertions would accept any error body | Assert that the refusal carries the node's reason. For example, `body.detail` names `held.runId`, or it matches the cleanup failure. Keep the wording loose enough to survive FU-011 changing the message, e.g. check for the run's ID or "clean"/"remove" | `Local Fix` / `api_e2e_engineer` |
| TR-004 (Low, Resolved) | `application-run-deletion.e2e.test.ts` ARD-01 l.316, ARD-02 l.345 (AC-006: a repeated or foreign delete publishes nothing) | `expect(revisionOf(appA)).toBe(revisionAfter)` runs right after the call returns. The feed is pushed over a socket, so a wrong publish could land after the read | Before checking that nothing was published, settle briefly, as the file does elsewhere (e.g. `sleep(1_500)` before the trace check), or wait for a later feed message | `Local Fix` / `api_e2e_engineer` |

Candidates considered and not promoted:

- The developer guide's Refusals paragraph (`docs/custom-application-development.md:503-504`, "The binding and its runs stay") against API-80-06's in-between state (run gone from the Runs list, binding TERMINATED but present). From the application's side the binding and the run's data stay and a retry completes, which matches design SCN-003 ("binding kept"). The history-before-folders order and the message belong to the shared run removal and are already FU-011. Rejected as a separate finding.
- UI-80-02 turns `AUTOBYTEUS_SHOW_APPLICATION_RUNS` on and does not turn it off. The environment is the suite's own temporary node, and no later case reads the setting. Rejected.
- UI-80-01 asserts that the first search in the list is shown after the delete, where the requirement says "the next search". The page lists searches in that order, and the test names it. Accepted.
- AOC's `describe.runIf` on `dist` existing: the repository's practice (see Review Meta). Not a finding of this ticket.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the five paths above. Round 2 changed `application-run-deletion.e2e.test.ts` (+16/-3) and Lead Radar `search-deletion.e2e.test.ts` (+2/-1); nothing else outside `tickets/`
- Unresolved finding IDs: none
- Recommended Recipient: `delivery_engineer`
- Notes: Round 2 reruns cover only the changed cases (ARD-01…03: 3 passed twice; API-80-06 under setpriv: 1 passed). The rest of round 1's evidence stands, because the other cases did not change.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-003 | Open (Medium) | Resolved | API-REV-002, `5d4ed954e3` | `memberStatus()` returns the member's own `status`: the latest `AGENT_STATUS` with `agent_run_id === run.memberRunId`, else that member's entry in `TEAM_EXECUTION_VIEW_SNAPSHOT.agent_statuses`. A `waitUntil` replaces the fixed sleep, and the test asserts `toBe("running")`. An offline member now fails. A snapshot with no entry for the member keeps the wait going until it times out (a loud failure). Rerun receipt l.19: `"status": "running"` |
| TR-001 | Open (Low) | Resolved | API-REV-002, Lead Radar `961567b` | `expect(String(refusal.body?.detail ?? "")).toContain(held.runId)`. A generic error body now fails, and FU-011 can reword the message. Receipt l.25: the detail names `lead_radar_af94af0e…`; 1 passed under setpriv |
| TR-004 | Open (Low) | Resolved | API-REV-002, `5d4ed954e3` | `sleep(1_500)` before each "revision unchanged" check (ARD-01 after the second delete, ARD-02 after app B's three calls). This matches the file's settle before the trace check, and a fixed sleep fits a check that nothing happened |
