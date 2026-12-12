# API/E2E Test Review Report — autobyteus-83 `turn-failure-error-and-continue`

## Review Meta

- Review Round: 1 (the first API/E2E Pass; rounds 1 and 2 failed and went to failure-origin review, CRR-003 and CRR-007)
- Trigger: API/E2E `API-REV-003` Pass (95%, post-repository 91%), at evidence commit `4c7acb67c6`; product code `84c86ccc0f`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-004, REQ-005, REQ-009, REQ-011; AC-001..AC-017; DEC-021)
- Investigation Notes Reviewed As Context: as cited by the coverage investigation
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (to SR-015)
- Design Spec Reviewed As Context: `design-spec.md` (SR-013..SR-015 walks)
- Supplemental Task Artifacts Reviewed As Context: Product UI/UX spec (VIS-016, UXJ-001, TR-008)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (to ARCH-REV-013)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (to IR-006)
- Original Code Review Report: `code-review-report.md` (CRR-008 Pass 10/10)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-009`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001..003)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: `Pass`
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: none (first test review)
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: `TESTING.md`, including the built-server, phone-probe, test-vault and fresh-start sections.
  - No conflict.
  - API/E2E fixed one discrepancy itself: `pnpm test:e2e` is the repository root's script, and the Server E2E rows now say so.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

All durable test code API/E2E added or changed in this ticket (`7b60c7b3c4`, `8001605b71`, `4c7acb67c6`). Logs, JSON evidence and screenshots are evidence, not test code.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` | Added (1,237 lines, 28 tests; round 3 adds TFC-16..18, `orgEntry` and TFC-13's catalog read) | UC-004, UC-005, UC-007, UC-013; AC-001..AC-016; REQ-004/005/009; DEC-021; SR-015 | A failed turn and the user's Continue on the built server, for every kind of run (standalone, Team, Org direct and Team unit), live, stopped and restarted. Plus two gated groups: real Claude (TFC-14) and the large-Team read cost (TFC-15) | One surface. The file is divided into sections by kind of run, each with its own helpers, so it is easy to find a case |
| `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs` | Added (582 lines; round 3 adds MSP-83-3's Org-row checks) | AC-001..AC-003, AC-005, AC-008, AC-012..AC-016; VIS-014/016; DEC-021 | The phone module MSP-83-1..6: card, Error rows (member, unit, collapsed Team, Org), Continue, Switch and continue, two phones, refused switch, empty picker | Wired into `mobile-shell-probe.mjs` like the other modules, with its own node |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | Updated (+7: catalog comment, import, call) | — | Registers the module | Same pattern as its neighbors |
| `autobyteus-web/tests/e2e/turn-failure-desktop-probe.mjs` | Updated (+83: TF-D-07) | DEC-021, SR-015 | The desktop Org row: Error live and stopped, out of Error after Continue | Added to the implementer's probe in its own style |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` (LT90-E2E-003) | Updated | AC-002 | A refused turn now leaves Error (`last_turn_failed`), not idle | This ticket made the old assertion untrue. The new one is the approved behavior |
| `autobyteus-server-ts/tests/e2e/runtime/native-model-handover-built-server.e2e.test.ts` (MH-01) | Updated | REQ-011, AC-016 (b) | The hand-over is the typed message's `preface`, never a row of its own | Stronger than before: it pins which row carries the preface and its content |
| `autobyteus-server-ts/tests/e2e/runtime/runtime-switch-native-built-server.e2e.test.ts` (RS-10) | Updated | AC-001 (one `turn_failure` record) | Stored trace kinds now include the failed turn's record, live and archived | Exact-sequence assertions are kept |
| `autobyteus-server-ts/tests/fixtures/codex-usage-limit-app-server.mjs` | Updated | — (fixture realism) | Turn ids are unique across processes, as real Codex ids are | It fixes a fixture artifact that merged two turns after a restart (MSP-83-3) |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Every test name states the scenario, its state and the expected result, with its AC or DEC IDs (for example "TFC-17 an archived Org's direct agent unit: Switch and continue is refused, 'the run was archived', and nothing starts"). Sections are grouped by kind of run. The phone module's header lists each case with its ACs |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Assertions are on what users and clients see: frames (`TURN_FAILED` count, `status: error`, `last_turn_failed`), `CONTINUE_TURN_RESULT` outcomes and reasons, the provider request (hand-over then the continue sentence), stored launch and metadata, feed entries, and the phone and desktop row dots. Failure messages carry diagnostics (node-log excerpts, switch records) |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Shared builders: `org()`/`failedOrg()`, `failedAgent()`, `ask()`, `pickerReading()`, `orgEntry()`, `continueTurnsOnCodex()`, the scripted Codex and AutoByteus fixtures. The phone module reuses the probe's `runCase`/`waitFor`/`assert` and its helpers |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Each case makes its own definitions and runs. TFC-16 switches Model Routing off again in a `finally`. Positive conditions are polled with `until`/`waitFor` and deadlines. Fixed waits mostly come before "nothing more happened" checks (no second turn, launch unchanged), which is how absence is shown at this level. Observation, not a finding: TFC-18 reads the feed once per state and depends on a timing window (a 12 s scripted hold against an immediate scripted failure, then a 1 s settle). The margin is wide and it passed, but `until(orgEntry …)` would make it timing-free. The TFC-13 race found this round was fixed by waiting on its real precondition (the node lists the model), which is the right fix |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | The 1,237-line suite covers one feature on one surface, in sections. The two gated groups are separate `describe.skipIf` blocks |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | Skips are gates with reasons: `LIVE_CLAUDE` (test vault) and `LARGE_TEAM` (cost). The three assertions this ticket made untrue were rewritten to the approved behavior, not deleted or weakened; MH-01 is stricter than before. API/E2E searched for further stale assertions (API-47). No `.only`, `.todo` or commented-out cases |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | The report's Cases table maps to these tests. Round 3: TFC 27 passed and 1 gated skip (`API-10-…-round3.log`); MSP-83-1..6 Pass (`API-30-msp83-round3.json`); TF-D-01..07 Pass (`API-54-desktop-probe-round3.json`). The deferred-check lists in MSP-83-2 and 83-3 are asserted at the end of each case (`mobile-turn-failure-cases.mjs:399, 461`), so they are not only recorded |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Each case traces to an approved AC, REQ or DEC (REQ-009 for TFC-04h/04k; SR-015 and 646 DEC-003 for TFC-16 and TFC-17; DEC-021 for TFC-18, MSP-83-3 and TF-D-07). The scripted providers stand in for real ones, and TFC-14 runs a real Claude |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | Runs are created, failed and continued through the app's own GraphQL and WebSocket commands. Restarts and stops are real node restarts and terminations. The phone and desktop cases drive the real bundle in a browser. Archiving uses the product mutation. TF-D-07 sends the Org's message and Continue as the app's own frames, because its subject is the Org row; the card clicks are covered by TF-D-01..06 and MSP-83 |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-007, FU-016, FU-017, FU-018 and FU-019 stay as recorded.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the eight paths above
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - Observation for whoever next edits TFC-18: poll the feed entry instead of reading it once.
  - The phone module, TF-D-07 and the built-server suite now prove DEC-021 and SR-015 on the real surfaces.
