# API/E2E Test Review Report — compaction-card-placement-60 (autobyteus-60)

## Review Meta

- Review Round: 1
- Trigger: API/E2E round 1 Pass (API-REV-001), durable test code changed
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-003..FU-005), `evidence/API-16-stop-cases-cause.log`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Original Code Review Report: `code-review-report.md` (CRR-001 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: None (first test review)
- Project testing guideline(s) applied: `TESTING.md` Rule 9 (baseline fixes) and Rule 12 (wait for what the product writes at a turn end). No conflict.
- Supported Product Scenario Basis Confirmed: `Yes` (SCN-001..SCN-007)

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `test-support/conversation-order/compaction-card.integration.test.ts` | Added | SCN-001..SCN-004, SCN-007; AC-001..AC-004, AC-009 | Each way of opening (live, stopped, opened at any step, reconnected at any step, connection lost around each report) compared with the order the work happened in, for six provider shapes | Uses the server's real memory writer, accumulator, projection and snapshot, and the web's real fold |
| `test-support/conversation-order/syntheticRunHistory.ts` | Updated | same | `HistoryBuilder` exported; `compact` part emits the runtime's own `COMPACTION_STATUS` payloads | — |
| `test-support/conversation-order/conversationEntryPoints.ts` | Updated | SCN-007 | `followAgentStream` takes an optional lost-connection window | `connect()` unsubscribes first, so a reconnect at the end is safe |
| `test-support/conversation-order/README.md` | Updated | — | Explains the new file and the stored-history cut (FU-003) | — |
| `autobyteus-server-ts/tests/fixtures/claude-compaction/claude-scripted-turn-cli.mjs` | Added | AC-007 | Scripted Claude CLI with gates; frames match the recorded SDK shapes | The gate wait has no limit, but the CLI exits when the node closes its stdin (`readline` `close`), and the caller's `reached` waits are bounded (60 s) |
| `autobyteus-web/tests/e2e/mobile-compaction-card-cases.mjs` | Added | AC-007 on the phone | MSP-60-1 (a) successful, (b) failed compactions | TR-001 |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | Updated | — | Calls MSP-60-1 | — |
| `autobyteus-web/tests/e2e/fixtures/stop-generation-wire.mjs` | Updated (baseline fix, Rule 9) | MSP-80..84, SGD-01..08 | The Stop recorder also samples on every change of the button (`MutationObserver`) | Cause in `API-16-stop-cases-cause.log`; correct fix: a mutation callback sees every rendered state, which a late timer misses |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | `describe.each` per provider shape; case names state the way of opening; MSP-60-1's header states (a) and (b). |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Full row lists against the order the work happened in, not against another view (README explains why). The stored-history cut is the real node's output (real writer and projection), documented in `run_history.md`, and recorded as FU-003. |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Reuses the harness's `SyntheticNode`, `HistoryBuilder` and recorded Claude frames; payloads come from each runtime's own builder or tracker and converter. |
| Test isolation and determinism are appropriate for the exercised boundary | Fail | TR-001: MSP-60-1 (a) waits a fixed `sleep(1_000)` before reopening a run whose stored turn decides the expected rows. The integration test is deterministic (fake `Date`, a fresh Pinia store per view, temp folders removed in `dispose`). |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | — |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | No `.skip`/`.only`/`.todo`. |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | API-15/API-16 rows; 24 new cases red on the base files; MSP-60-1 red on the base bundle. |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | SCN-001..SCN-007 come from the requirements. |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | Phone: a real node, the real Claude backend and SDK, a paired phone bundle, `/ws/agent` send. Integration: frames recorded by the node's own writer, then read through the node's own snapshot. |

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 | `autobyteus-web/tests/e2e/mobile-compaction-card-cases.mjs`, MSP-60-1 (a) "reopened after the turn" | After "the turn ended live" the case runs `await sleep(1_000)` and then reopens the run and expects `[card(completed), LAST_BLOCK]`. Those rows exist only once the node has stored the turn. Before that, the snapshot carries the turn as unconfirmed frames and the phone shows the whole turn: the integration test's `connectedBefore` expects exactly this split. So the 1 s sleep decides which of two results appears. `expectRows`' 45 s wait cannot fix it: the page is opened once and does not trim itself later. On a loaded machine the case can go red by chance. TESTING.md Rule 12: a case that reads what the product writes when a turn ends waits for it with a bounded, labelled limit. Case (b) in the same file already does this (`waitFor('the second run\'s turn stored', … agentRunHistoryPage … includes('TURN_COMPLETED'), 60_000)`). | Replace the `sleep(1_000)` with the same bounded `waitFor` on the stored turn that (b) uses, for example a small `turnStored(runId)` helper shared by (a) and (b). Then run MSP-60-1 again. | `Local Fix` / `api_e2e_engineer` |

## Follow-ups

- Follow-ups this review added: None.
- I challenged FU-003 (a reload after a successful compaction shows only what came after the last card). It stays a follow-up: it is the node's documented archive behavior in the history projection, which the requirements leave out of scope, and every card the node serves is placed correctly. The Solution Designer should note how it affects the "after a reload" reading of AC-003 and AC-007 when sending it.

## Latest Authoritative Result

- Result: `Fail`
- Changed durable test paths reviewed: the eight above (commits `15380a6342`, `ce3a8c3963`; the merge `89a7a07962` brings in autobyteus-55 and is not this review's scope)
- Unresolved finding IDs: TR-001
- Recommended Recipient: `api_e2e_engineer`
- Notes: a one-line fix. After it, rerun MSP-60-1 only, then return for this review (expected to be quick).
