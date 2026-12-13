# API/E2E Test Review Report

This is the proportional review of the durable test code that API/E2E added or changed for autobyteus-789 (rounds 1–3, cumulative). It does not repeat the implementation review (`code-review-report.md`, CRR-001..006) or rerun API/E2E.

## Review Meta

- Review Round: 3 (CRR-012: the Lead Radar durable test delta `2bab84a` of API-REV-005/006, after IR-006 / CRR-011). Round 2 (CRR-009) reviewed `b62fe26077`; round 1 (CRR-007) reviewed the cumulative 27 paths of API/E2E rounds 1–3; that section stands.
- Trigger: API/E2E `API-REV-006` Pass, 96%, on IR-006 / CRR-011 (round 3); round 2: `API-REV-004` Pass, 96% (`/api_e2e_engineer`), on IR-005 / CRR-008 (round 2); round 1: `API-REV-003` Pass, 96%, on IR-004 / CRR-006
- Requirements Doc Reviewed As Context: `requirements-doc.md` (AC-008, AC-011, AC-013, REQ-013..017, SR-009 turn-end contract)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as needed)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (DEC-017, DEC-018, DEC-019, SR-012)
- Design Spec Reviewed As Context: `design-spec.md` (as needed)
- Supplemental Task Artifacts Reviewed As Context: `handoff-base-update-810.md`, `follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: N/A for this entry point
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-004)
- Original Code Review Report: `code-review-report.md` (CRR-006, Pass with Low CR-009)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-012` (round 2: `CRR-009`; round 1: `CRR-007`)
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (section "Durable Coverage Changed In The Codebase")
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001..003)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: Pass
- Final Validation Confidence: 96%
- Prior unresolved test-review findings rechecked: none (first test-code review)
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: AutoByteus `TESTING.md` (Rules 4, 6, 9, 12; gates; live Codex model `gpt-6.1-terra`) and Lead Radar `TESTING.md`. Known conflict already recorded upstream: Lead Radar's real-Tavily path reads `LEAD_RADAR_TAVILY_KEY` from the environment, against AGENTS.md; it was not used (FU-002, DEC-015). No new conflict.
- Supported Product Scenario Basis Confirmed: `Yes`

Reviewed heads: AutoByteus `codex/autobyteus-789-api-e2e` `6dfffe01c5` (on `205b517820`); Lead Radar `codex/autobyteus-789-api-e2e` `01b4d07` (on `6d7e094`). Test commits: AutoByteus `7bc072f712`, `e573930f8a`, `99b2ee8482`, `2f53131bcc`, `3be7e2db06`, `8449f8823e`, `927801d105`, `aeb6f88677`, `d2cf0d95c4`; Lead Radar `b984dd5`, `f8313b9`, `9ba0f15`, `01b4d07`. `4b99c0e345` and `6dfffe01c5` hold only ticket evidence and reports.

## Round 3 (CRR-012): Lead Radar `2bab84a` (API-REV-005/006)

- **Scope:** one durable file, Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` (+81/−14, on `21aa4cc`).
  - No other durable test changed: AutoByteus `8fb0e34690..bb71c77b68` holds only ticket evidence and reports.
  - IR-006's SDK controller tests were reviewed under CRR-011.
- **UI-789-02 (new; AC-005, AC-014, DS-F4; F-7):**
  - It enters through the real trigger: the user types and clicks Send in the panel, and the scripted model answers the turn with a 400.
  - It holds the real `sendChatMessage` 200 in transit (`page.route`, `times: 1`; released in `finally`) until the stored history shows the user message and the `TURN_FAILURE`, `ended: true`, and the work has ended. The setup asserts this on the node's own read (`conversationOf`).
  - This makes the "binding ended before attach" case happen every time (TESTING.md Rule 12), with no state that real use does not produce.
  - Then it waits, bounded and labelled, for the error line and for Working to hide. It asserts one error and one user bubble.
  - It was red on the unfixed panel (API-REV-005, `API-07-r5-full.log`) and is green on the fix packed from `5520d355c8` (`API-07-r6-full.log`, 9/9). The trace `API-07-r6-trace.log:48` shows the same `TARGET_NOT_AVAILABLE` / `ESTABLISHMENT_FAILED`, then `history 5 ended=true`, 7 ms after the close.
- **Stop and running-search targeting (baseline test defects found in DR-003):**
  - `stopSearchButton()` scopes Stop to `#detail .progress-head` with an exact name, so a previous search's "Stopped" history button can no longer match.
  - `waitForRunningDetail()` waits until the named search is `running` in the list, its detail shows that request, and its history row is selected, before Stop or delete.
  - UI-80-01/02 then act on the intended running search ID. A new assertion checks that the earlier Cal.com search survives the delete.
  - `onTestFinished(() => held.release())` releases the held model call even when a case fails, which improves isolation.
  - No assertion was loosened. The replaced lines are narrowed or moved into the helper.
- **Judgment:** Pass.
  - The names state the behavior, and the waits are bounded and labelled.
  - The cases reuse the suite's helpers (`gate`, `waitFor`, `waitWorkEnded`, `conversationOf`, `searchOf`).
  - The file stays one surface (Lead Radar in Studio's web frontend).
  - One small gap: UI-789-02 proves "no resend" only through the single user bubble. The SDK controller test asserts `send` once, so this is not a finding.
- **Findings:** none. Follow-ups added: none. FU-014 (reconnect) is from CRR-011.

## Round 2 (CRR-009): API-REV-004 delta

- Scope: one durable change, AutoByteus `b62fe26077` (labelled baseline fix). `application-agent-conversation.e2e.test.ts:170-171` adds `PRAGMA busy_timeout = 5000` to the test's own read-only `DatabaseSync` journal observer. No other test or product file changed since CRR-008 (`git diff --stat c34f1d1e51 HEAD -- . ':!tickets'`: this file, +2). Lead Radar unchanged at `01b4d07`.
- Cause found first (TESTING.md Rule 9). CONV-03 failed with `ERR_SQLITE_ERROR` errcode 5 `database is locked` on the `sqlite_master` query (`API-05-r4.log`). Before that, CONV-03's own product assertions had held: the failure counts in the read were 1/2/3 at each ERROR. `API-05-r4-busy-control.log` reproduces it with a controlled writer: the read-only connection's default `busy_timeout` is 0, so it fails at once while the writer holds the lock, and the same query succeeds with the bounded wait after the commit.
- Judgment: Pass.
  - The wait is bounded at 5 s and applies only to the test's observer connection; a comment says why.
  - The node's database and HTTP waits are untouched, and no assertion changed.
  - A live node writing its journal while the test reads it is the real condition, so waiting for the lock is the right reading discipline (Rule 12, "wait for what the assertion reads"). It does not mask a product failure: errcode 5 here is an observer-side contention error, not node behavior.
  - Rerun: the affected cases passed 6/6, including their prerequisites (`API-05-journal-r4.log`). The other two cases had passed on the first run.
- Findings: none. Follow-ups added: none. FU-012 (the inherited untracked `.tmp-tests` and SDK `dist` folders) was recorded by API/E2E.

## Changed Durable Test Scope (round 1, CRR-007)

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| AB `autobyteus-server-ts/tests/e2e/applications/application-agent-conversation.e2e.test.ts` | Added | SR-009 turn ends, conversation read/reopen/interrupt/idle shutdown, restart, DEC-017, DEC-018 | One app agent's conversation on a built node (CONV-01..08) | Gated (`describeIf`); scripted native model; one shared run in narrative order |
| AB `.../application-agent-conversation-codex-failure.e2e.test.ts` | Added | SR-009 (ERROR from TURN_FAILED on Codex) | One failed Codex turn as the app sees it (CONV-C01) | Gated `RUN_CODEX_E2E=1`, model `gpt-6.1-terra` |
| AB `.../application-agent-conversation-claude-background-task.e2e.test.ts` | Added | DEC-018 / Known Risk 1 (Claude) | Background command outliving its turn (CONV-C02) | Gated `RUN_CLAUDE_E2E=1`; bounded labelled waits |
| AB `.../standalone-application-configuration.e2e.test.ts` | Updated | Standalone page read/reopen/interrupt | Standalone host with the probe package (API-19) | `expect.poll` with 60 s bound; scripted AGY `interrupt_resend` |
| AB `tests/e2e/shutdown/busy-application-terminate-fixture.mjs`, `native-standalone-host-fixture.mjs`, `tests/e2e/runtime/fixtures/deepseek-harness-standalone-host-fixture.mjs` | Updated | Frontend contract 7 | Fixtures declare contract "7" | Clean cut; no "6" left |
| AB `autobyteus-web/tests/e2e/mobile-applications-789-cases.mjs` | Added | AC-013, REQ-013..017 | Phone Configure (MSP-789-1, MSP-789-2) | Wired in `mobile-shell-probe.mjs` |
| AB `autobyteus-web/tests/e2e/mobile-applications-781-cases.mjs`, `mobile-shell-probe.mjs` | Updated | REQ-015 (sheet rows) | MSP-781-3 to the sheet row; case wiring | |
| AB `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs` | Updated (baseline fix) | autobyteus-83 AC-008, AC-015 | MSP-83-5 two-phone Continue race | See check 4 |
| AB `autobyteus-application-devkit/tests/application-devkit.test.mjs` | Updated | Contract 7 in packed starters | Both packed starter manifests declare 7 | |
| AB `autobyteus-application-devkit/tests/application-config-command.test.mjs`, `application-config-terminal.test.mjs` | Updated (baseline fixes) | Existing devkit config cases | Signed-out AGY in an empty HOME; wait-only PTY step | Labelled baseline fixes (Rule 9) |
| LR `tests/e2e/lead-radar.e2e.test.ts` | Updated + Added | 1.2.0 request, run-end rules, API-789-01..09 | Lead Radar on a real node | |
| LR `tests/e2e/lead-radar.ui.e2e.test.ts` | Updated + Added | Chat in Studio, UI-789-01, API-33, API-36 | Lead Radar in Studio's web frontend | `01b4d07` targets the newly first draft |
| LR `tests/e2e/lead-radar.phone.e2e.test.ts` | Added | Phone chat sheet | PHONE-789-01 | Height settles inside a bounded `waitFor` |
| LR `tests/e2e/search-deletion.e2e.test.ts` | Updated + Added | Deletion with a conversation (API-789-10) | Deleting a search on a real node | Existing `context.skip` keeps its stated reason (root `CAP_DAC_OVERRIDE`) |
| LR `tests/e2e/upgrade-from-1.1.0.e2e.test.ts` | Added | AC-011, DEC-017 | 1.1.0 search after upgrade | Gated on base server and 1.1.0 file |
| LR `tests/e2e/live/live-full-run.ts`, `live/live-upgrade-run.ts` | Updated / Added | Live chat steps, live upgrade | Manual live scripts | Not in the default suite |
| LR `tests/e2e/support/{harness,scripted-model,tavily-stub,corpus,studio-web}.ts` | Updated | API-06..10 | Shared helpers | Dev-proxy owner credential; chat helpers |
| LR `tests/agent-instructions.test.ts` | Added | DEC-019 (age rules), CR-008 (first-search stop) | Pins instruction wording, not model adherence | CR-008 pin is implementation's |

- No durable test file changed: `No`
- No durable test was removed.

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case IDs name the behavior: CONV-01..08, CONV-C01/C02, API-19, MSP-789-1/2, PHONE-789-01, UI-789-01, API-789-10. Every assertion message states the rule it checks (for example "each failed turn: TURN_STARTED, then its one end ERROR", `REQ-014 a tap turns a site off and the sheet stays`). |
| Assertions prove approved requirements instead of incidental implementation details | Pass | CONV-03 and CONV-C01 assert the exact event sequence `TURN_STARTED, ERROR` with nothing after (SR-009) and the read's TURN_FAILURE at the ERROR. CONV-08 asserts only what DEC-018 decided (`shutDownIfIdle` false while the task runs, true after) and logs the Known Risk 1 detail without asserting it. `agent-instructions.test.ts` pins wording, not model output (DEC-019). UI-789-01 (`01b4d07`) is now stricter: same draft ID after the rewrite, approval reset, the other three texts unchanged. MSP-83-5 now also asserts the wire results, one `accepted` and one `already_continued`. |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Server cases reuse `buildConfigurationProbePackage({ agent: true })` and the scripted AGY/native model. Lead Radar cases share `support/harness.ts`, `scripted-model.ts` and `studio-web.ts`. The phone cases reuse the probe's `runCase`, `waitFor` and `assert`. |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Waits for product writes are bounded and labelled (`waitUntil`, `waitFor`, `expect.poll`). The remaining fixed sleeps are mostly absence checks after something is released or ended: no late Tavily call after `held.release()`, nothing after the ERROR, no late reply taken after Stop, exactly one continue turn. Each runs in a throwaway node, data folder and HOME. CONV-* share one run on purpose and run in file order, which is the e2e narrative. Two non-blocking observations are below. |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | `lead-radar.e2e.test.ts` (+371) and `lead-radar.ui.e2e.test.ts` (+279) each cover one surface. The live Codex and Claude cases sit in their own gated files instead of growing the default conversation suite. |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | No `.only`, `it.todo` or `xit`. Skips are gates (`describeIf`, `skipIf`, `runIf`) plus one existing `context.skip` that keeps its stated reason. Contract-6 fixtures are updated, not kept. API-09 proves the approved upgrade path (AC-011) and is not a compatibility branch. |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | Every path in the execution report's durable table matches a commit listed above. The round-3 additions (API-19, MSP-83-5, UI-789-01 top card) match `aeb6f88677`, `d2cf0d95c4` and `01b4d07`. |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Each case maps to an approved AC/REQ, an SR-009 contract or a DEC. The scripted model and AGY stand in only for inference. Product paths (GraphQL `launchProbeAgentRun`/`sendProbeInput`, the page routes, the phone UI) are real. |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | MSP-83-5 holds the two phones' real outgoing `CONTINUE_TURN` frames, unchanged, until both clicks land, then sends them over the original sockets. Server responses are never held. This makes the real two-phone race happen every time instead of losing it to Playwright's actionability checks (Rule 12, "make that start late on purpose"). The devkit baseline fixes give a signed-out empty HOME the existing AGY failure fixture and skip a zero-byte PTY write; neither changes what the cases assert. |

### Observations (not findings; no action required for this ticket)

- **CONV-08 `sleep(12_000)`** (`application-agent-conversation.e2e.test.ts:465`) waits a fixed time for a 4 s background task and the platform's notice before `shutDownIfIdle` is expected to stop the run. Rule 12 prefers a bounded `until`. Here, though, polling `shutDownIfIdle` would stop the run at its first idle moment and lose the Known Risk 1 observation the case logs. The margin is three times the task. Deterministic enough for this boundary.
- **MSP-789-1 `sleep(400)`** (`mobile-applications-789-cases.mjs:127`) comes before reading the text field's focus, after `input.waitFor()`. If it ever flakes on a slow device, the fix is a `waitFor` on `document.activeElement`. It passed in all 151 default phone IDs and on the handsets.
- The MSP-83-5 header comment now says "the loser receives a refusal" instead of "the loser's card refuses". The code never asserted the card line. The new wire assertion is stronger, and the card-line question is recorded as FU-009.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. Existing FU-001..FU-009 stay as recorded in `follow-ups.md`.

## Latest Authoritative Result

- Result: `Pass` (CRR-012, round 3: Lead Radar `2bab84a`; CRR-009, round 2: `b62fe26077`, the one delta after CRR-007; round 1 CRR-007 Pass stands for the cumulative paths)
- Changed durable test paths reviewed: round 3, Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` (`2bab84a`); round 2, `autobyteus-server-ts/tests/e2e/applications/application-agent-conversation.e2e.test.ts` (+2); round 1, all 27 cumulative paths in the table above (AutoByteus 14, Lead Radar 13 incl. 5 support files)
- Unresolved finding IDs: none from this review. Carried from the source review: CR-009 (Low, category 8, LR `src/backend/services/search-result-service.ts:23-35`, `FIRST_SEARCH_COMPLETE` between `eligibleResults` and its doc comment). It passed the bar and is open for delivery to tidy at its discretion.
- Recommended Recipient: `delivery_engineer`
- Notes: open release-gate items carried, not test findings:
  - AC-002 real Tavily is open (DEC-009/015/016) and needs the founder's key before the Lead Radar release.
  - FU-005, AppleDouble packing, is urgent before the 1.2.0 release.
  - `application_communication_model.md` lines 45-52 must describe ERROR as the failed turn's end from TURN_FAILED (API-17 docs sync).
  - Release notes must tell contract-6 projects to declare "7".
  - The SDK 0.4.0 bump and its compatibility row are made at release (RELEASE.md Steps 1–2).
  - The branch workflow (gh returned `[]`) and the published consumer must be confirmed.
