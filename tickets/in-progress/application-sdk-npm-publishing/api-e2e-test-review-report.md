# API/E2E Test Review Report — application-sdk-npm-publishing (autobyteus-45)

Latest result: test-code review round 2 (`CRR-007`), after API/E2E round 4 (API-REV-004). Round 1 (`CRR-005`, Not Applicable) is at commit `33a8e1e647`.

## Review Meta

- Review Round: 2 (test-code review)
- Trigger: API/E2E `API-REV-004` Pass after the CR-007 fix (`27d0c1a6f8`); round-3 test base `eefbea40df`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (AC-009; REQ-006/QR-003)
- Investigation Notes Reviewed As Context: unchanged
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-006)
- Design Spec Reviewed As Context: `design-spec.md` at SR-006 (R4 `ready`, DS-002, tests row)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-003, FU-007, FU-008), `TESTING.md` rule 12 (`b5ed7b1d28`)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-004)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001, IR-002: the origin of the three cases)
- Original Code Review Report: `code-review-report.md` (CRR-006, failure origin, CR-007)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-007`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (API-REV-004)
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-004)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A (DR-002 resumes after this review)
- API/E2E Result: Pass
- Final Validation Confidence: 93% (the gap is AC-011, DEC-006 and API-23, which this environment cannot reach)
- Prior unresolved test-review findings rechecked: CR-007 (CRR-006): resolved, see below
- Project testing guideline(s) applied: `TESTING.md` rule 12 now says the `dev` cases assert the late-watcher line and wait for the "is up" line, which matches the test file. No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`. The cases reproduce a developer's save under `dev` (restart, crash recovery, force-stop). A developer saves long after the watcher is up, so waiting for it removes no real step and adds no state that real use lacks.

## Changed Durable Test Scope

Product source is unchanged since `df62bd338f`: `git diff --stat df62bd338f HEAD -- . ':!tickets'` lists only these files and `TESTING.md`.

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-application-devkit/tests/autobyteus-cli-engine.test.mjs` | Updated (`eefbea40df`, `27d0c1a6f8`) | AC-004/AC-005/AC-007, REQ-006/QR-003 (dev restart, crash recovery, force-stop) | The devkit CLI against a fake engine, one coherent surface | `watcherIsUp(output, label)` before the first edit of three cases; late-watcher preload on every `dev` run; `SLOW_WATCHER_NOTICE` assertions kept |
| `autobyteus-application-devkit/tests/helpers/slow-watcher-hooks.mjs` | Added (`eefbea40df`), updated (`27d0c1a6f8`) | the same | Test-only module hooks: start the watcher 1.5 s late and print when it is up | Prints `SLOW_WATCHER_UP_NOTICE` after the real `watchApplicationProject` resolves, i.e. after chokidar's own `ready` (`application-project-watch.ts` l.57) |
| `autobyteus-application-devkit/tests/helpers/slow-watcher.mjs` | Added (`eefbea40df`) | the same | `--import` preload that registers the hooks | Unchanged this round |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case names unchanged. `watcherIsUp` says what is awaited; each call has a label (`dev`, `dev after the crash`) that appears in a timeout message. The force-kill comment now gives the correct order (watcher up → edit → restart ready → handler in place) |
| Assertions prove approved requirements instead of incidental implementation details | Pass | The assertions are unchanged and still prove the behavior: a second host with the first one closed; a new host after a crash; force-stop within the budget with exit 0 and no process left. The wait is synchronization, not an assertion. It depends only on the watcher's own `ready` resolution, which is the product's real readiness |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | One helper, three call sites. The marker reuses the existing preload rather than adding a second mechanism |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | It is deterministic: no retries and no sleeps. The edit happens only after the watcher reports ready, and the 1.5 s late start forces the worst ordering on every run. API-31: 13/13 three runs in a row under load 4.1–5.1. API-33: GitHub run 47088828729 success (72/72), the same workflow that failed in 47066818772 |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | +24 lines to one CLI-surface file |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | No test removed or skipped. The comments that described the old ordering were updated |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | It matches the CRR-006 preferred fix. API-32: removing each `watcherIsUp` alone brings back its round-3 failure ("a second host", "a new host", "dev restarted into the wedged engine"). So each wait is needed, and the fault still bites |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | The scenarios come from the design (DS-002; the tests row), not from the helper |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | Real CLI process, a real file edit, a real SIGINT to the process group. The preload changes only *when* the watcher starts (later, as on a loaded machine) and adds a log line. It does not change what the watcher or the session does |

Non-finding observation: the two `process.stdout.write(${JSON.stringify(…)})` lines in the generated hook source are formatted differently. The first writes `\n`; the second has a literal line break inside its inner template. Both produce the same escaped string, and API-31 shows the marker matched. This is cosmetic only and needs no action.

## Findings

None.

Prior finding resolution: **CR-007 Resolved**. The three `dev` cases wait for the watcher before their first edit, through the preferred marker. The late-watcher fault stays on, and its assertions are kept (API-31, API-32, API-33).

## Follow-ups

- Follow-ups this review added: None. FU-007 (start-up edits are missed) and FU-008 (`/tmp/abx-*`) stand as recorded in CRR-006. The fix does not change them, since it is test-only by design.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `autobyteus-cli-engine.test.mjs`, `helpers/slow-watcher-hooks.mjs`, `helpers/slow-watcher.mjs`
- Unresolved finding IDs: none
- Recommended Recipient: `delivery_engineer`
- Notes:
  - The package is ready for Delivery to resume DR-002: tag, publish, then the registry check (AC-011).
  - AC-001..AC-010 are Proven.
  - API-34 also reran the full shutdown set on the released beta.8 minimum, all matching beta.7.
  - Open: AC-011, the publish job, DEC-006, API-23 (Not Tested; no OpenAI key in the vault), and FU-003..FU-008.
