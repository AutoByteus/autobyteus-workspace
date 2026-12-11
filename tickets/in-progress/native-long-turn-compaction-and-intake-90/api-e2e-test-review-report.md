# API/E2E Test Review Report

## Review Meta

- Review Round: `2`
- Trigger: API/E2E `API-REV-002` sends back the TR-001 fix (`530a64c5c9`). Round 1 was API/E2E `API-REV-001` (Pass), with the tests changed in `a923442636` and reports in `ce8b6774b2`.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (UC-001..UC-016, REQ-001..REQ-013, AC-001..AC-012)
- Investigation Notes Reviewed As Context: the parts cited by the coverage investigation
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-007)
- Design Spec Reviewed As Context: `design-spec.md` (DS-001..DS-006)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; `evidence/API-02-03-06-long-turn-suite/final/`, `API-05-output-limit-olr-007/`, `API-07-server-e2e-suite/`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-004)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001..IR-003)
- Original Code Review Report: `code-review-report.md` (CRR-003, Pass 10/10)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001, API-REV-002)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): `N/A`
- API/E2E Result: `Pass`
- Final Validation Confidence: 95.5 %
- Prior unresolved test-review findings rechecked: TR-001 (CRR-004). Resolved; see the Findings section
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: `TESTING.md` (Test layers, Environments, Test vault, Forcing compaction early) and `AGENTS.md`. There is no conflict with this skill. The coverage investigation's note about "Forcing compaction early" is its own and was not reopened here.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change (`Added`/`Updated`/`Removed`) | Related Use Case / Requirement (`UC-*`, AC) | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` | Added | UC-001/AC-002 (LT90-E2E-001); UC-007..UC-010/AC-009, REQ-008..011 (LT90-E2E-002); UC-006/REQ-003, CR-004 (LT90-E2E-003) | Native long turns on the built server: mid-turn compaction, in-turn intake, size refusal without a token budget | 001 and 002 are gated (`RUN_NATIVE_LONG_TURN_LIVE_E2E=1` + vault). 003 runs whenever `dist` exists, against a local endpoint (passed in API-07: 1 passed, 2 skipped) |
| `autobyteus-server-ts/tests/fixtures/provider-call-recorder.mjs` | Added | supports LT90-E2E-001/002 | `NODE_OPTIONS=--import` fetch wrapper that records provider request bodies, timing and usage | Never records headers; drops query strings; local hosts pass through unrecorded; write errors are swallowed |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-compaction-cache-reuse-live.e2e.test.ts` | Updated | UC-001 (compaction now inside T3) | Native compaction on the agent's own model with cache reuse | `runToPendingCompaction` becomes `runToCompaction(prefix, maxTokens, beforeT3)`; CCR-E2E-002 rewritten. TR-001 (stale header text) is resolved in `530a64c5c9` |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-output-limit-recovery-live.e2e.test.ts` | Updated | UC-006, REQ-003 (OLR-E2E-007) | Native output-limit and stop recovery | OLR-E2E-007 now proves stop → hard-cap compaction → one resend → task done |

- No durable test file changed: `No`
- Review result when no durable test file changed: `N/A`

## Proportional Test-Code Checks

| Check | Result (`Pass`/`Fail`/`N/A`) | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case IDs map to ACs in each header. Each `it` name states the outcome it proves. The live and ungated cases are in separate `describe` blocks with their own server |
| Assertions prove approved requirements instead of incidental implementation details | Pass | LT90-E2E-001 checks the order crossing → summary → next request, that the card is inside the turn, and the shape of request N+1 (summary first, current tool call kept without thinking). LT90-E2E-002 checks the note counts per request `[[0,0,0],[1,0,0],[1,1,0],[1,1,1]]`, the arrival windows, the turn ids, the sender heading, and stored history once and in order. LT90-E2E-003 checks one request, the exact REQ-003 message and code, no compaction frames, and that the refused text is kept (REQ-013). OLR-E2E-007 checks that no tool runs before the compaction completes, the resend is smaller and carries the summary, and the file is written |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Reuses `startBuiltTestServer`, `executeGraphql`, `agentStreamFramesOf`, `HISTORY_WINDOW_QUERY`/`historyEntriesOfFrames`, `summaryRequestMode`/`requestMessages`, the AGY scripted CLI and the harness's `rewriteNextResponse`. The recorder is a new shared fixture |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Each `describe` owns its runtime root, removes it in `afterAll` and terminates its sockets. Settings are reset to high values (`highTrigger`; OLR-007 `finally`). Every wait is bounded (`until` with a deadline). LT90-E2E-002's timing windows are asserted rather than assumed, so a slow delivery fails visibly instead of passing wrongly. This suits a gated live test. LT90-E2E-003 is deterministic (local endpoint) |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | The 509-line new file covers one surface: native long turns on the built server |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | Round 2: TR-001 is resolved. `grep target_unattainable` in the file returns 0. Both comments now name `no_recent`/`partial` or the cannot-fit end (REQ-005, REQ-007). The reworded "no input budget" clause holds: `token-budget.ts:89` floors the budget at 0, and the planner then answers `cannot_fit`. Round 1 evidence follows. | The obsolete "compaction stayed pending through T3" and "context-window stop, no recovery" assertions were correctly replaced. But in the cache-reuse file, the header the change edited (`:10-14`) and the settings comment (`:73-81`) still say a budget too small for the history "is refused as `target_unattainable`". This ticket removed that code: `grep target_unattainable` finds nothing in `autobyteus-ts/src` or `autobyteus-server-ts/src`. A too-small budget now plans `no_recent`/`partial` or ends with `cannot_fit` (TR-001) |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | Cases API-02..API-08 in the execution report match the files. `LT90-receipts.json` and the OLR-007 `case-results.json` hold the asserted facts. API-07 shows LT90-E2E-003 passing in the whole-suite run |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | The scenarios come from the requirements: AC-002 and AC-009 are written as built-server live runs, and CR-004 / CR-MP-01 cover a model without metadata. The scripted AGY lead is the team coordinator, and the note path it drives is the real `send_message_to` → server dispatch → native intake |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | GraphQL and WebSocket as the app uses them. The Settings changes are a user's Settings action. The context-window stop in OLR-007 is a rewrite of a real response on a conversation Settings puts near the window; the reason is recorded in the header. LT90-E2E-003 uses a custom OpenAI-compatible provider created through `createCustomProvider`, as a user would |

## Findings

None open.

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 (resolved, round 2) | `autobyteus-compaction-cache-reuse-live.e2e.test.ts` `:10-14`, `:73-82` | The fix is `530a64c5c9`. The stale `target_unattainable` text is replaced with the current outcomes; the file has 0 matches. The optional item is also done: `autobyteus-native-long-turn-live-built-server.e2e.test.ts:264` now asserts `long.frames.some(TURN_COMPLETED for turnId)` with the message "the turn completed", the same condition as before. Comments and an assertion message only, so no rerun is needed | None | — |

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed:
  - `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts`
  - `autobyteus-server-ts/tests/fixtures/provider-call-recorder.mjs`
  - `autobyteus-server-ts/tests/e2e/runtime/autobyteus-compaction-cache-reuse-live.e2e.test.ts`
  - `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-output-limit-recovery-live.e2e.test.ts`
- Unresolved finding IDs: None
- Recommended Recipient: `delivery_engineer`
- Notes:
  - TR-001 is resolved.
  - The package is ready for delivery.
  - Residual risks are as the execution report states:
    - no live mid-turn check on other providers (DEC-009);
    - the context-window stop is a rewrite of a real response;
    - FU-004 and FU-005 are pre-existing;
    - desktop packaging was not run.
  - The branch is behind `personal`, which delivery integrates.
