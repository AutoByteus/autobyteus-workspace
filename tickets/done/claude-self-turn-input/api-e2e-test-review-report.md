# API/E2E Test Review Report

## Review Meta

- Review Round: 1
- Trigger: API/E2E Pass, API-REV-001 (`7c6ad50286`); durable tests in `8ced0e2e34`, tested at `5faf26657c`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (to SR-003)
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`, `evidence/api-e2e/` (V-02, V-03, V-07, FU-001 logs)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (to ARCH-REV-003)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-002)
- Original Code Review Report: `code-review-report.md` (CRR-002 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: Pass
- Final Validation Confidence: 94%
- Prior unresolved test-review findings rechecked: none (first test review)
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: `TESTING.md` (live gates `RUN_CLAUDE_E2E` / `RUN_GROK_E2E`, `env -i` allowlisted environment, in-process server for live runtime e2e). No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`. The founder's report (a message sent while Claude's own background-task turn runs fails with "Provider input result conflicted with the canonical turn identity") and REQ/AC-001..006.

## Changed Durable Test Scope

| Durable Test Path | Change (`Added`/`Updated`/`Removed`) | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/claude-self-turn-input.e2e.test.ts` | Added (292 lines) | SCN-001..003; AC-001..004, AC-006 (STI-01 standalone, STI-02 Team, STI-03 Monitor) | Messages sent beside Claude's own provider turns, standalone and Team, through the real WebSocket/GraphQL routes and both Claude CLIs | STI-03 fails on base with the founder's error (V-03: standalone 1, Team 2) and passes on head (V-02 9/9; two more STI-03 runs, one more STI-01 run). STI-01/02 pass on base: regression coverage only, stated as such in the coverage report |
| `autobyteus-server-ts/tests/e2e/runtime/grok-build-live-runtime.e2e.test.ts` | Updated (+109, two cases) | AC-005 on the second ACP runtime | In-order case: two messages while Grok's own turn runs; late case: claim slowed 6 s so Grok's own turn starts during it | Late case fails on base with `AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION`, passes on head. The in-order case passes on base and head (regression only) |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result (`Pass`/`Fail`/`N/A`) | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Names say who acts and what must hold ("a Claude Team member answers every message while its Monitor keeps waking it"); STI/AC IDs are in the names; `scenario` and `monitorScenario` are parameterized by CLI and load and do not duplicate code |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Each message's exact reply token; no `ERROR`; no failed input (`RUNTIME_REJECTED`, `AGENT_RUN_INPUT_*`, failed status/kind); exactly one provider-origin start where origins are on the stream (REQ-001 origin contract). The Grok in-order case checks each message's own ended turn (`_ONE` then `_TWO`) and that the message turns are not the provider turn |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Uses the existing `NativeRuntimeLiveHarness`; `loadPipeline` and `slowClaims` are small named helpers; the frame-text reader handles both `SEGMENT_CONTENT` and `SEGMENT_CONTENT_BATCH` (the gap FU-001 found in the older suite) |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Live-gated; unique tokens per run; `afterEach` restores mocks and the Grok late spy is restored through cleanup; runs and teams are terminated in `finally`. Model nondeterminism is handled openly: one documented setup retry when Haiku skips the Bash call, and `selfTurnsStartedWhileWaiting` is recorded rather than asserted |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | 292 lines, one behavior (input beside provider turns); the Grok cases sit with the other Grok live cases |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | No skips beyond the live gate; nothing removed or left stale |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | V-02 9/9 on head; V-03 base failures; V-07 Grok base/head. One gap, recorded: the Grok in-order case's revised per-turn assertion is typechecked (V-01) but has not run live, because Grok usage ran out (429). Its earlier form passed live twice on head. FU-002 covers the rerun, and AC-005's stated proof is the scripted ACP integration test |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | The scenarios come from the founder's report and the approved requirements, not from the tests |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | Real Claude/Grok CLIs; messages go through the WebSocket route; the agent's own turn comes from a real background Bash job or Monitor. Two spies add load. `loadPipeline` delays event processing; `slowClaims` (STI-03, Grok late) delays the `start_turn` claim so the provider turn starts during it. These simulate a busy node, the condition under which the founder hit the defect. They change timing only, not a contract, and the base failures show that they open the real defect window rather than a test-made one |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-001 (urgent, already sent) and FU-002 were recorded by API/E2E and are correct as written.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/runtime/claude-self-turn-input.e2e.test.ts`, `autobyteus-server-ts/tests/e2e/runtime/grok-build-live-runtime.e2e.test.ts` (the two autobyteus-695 cases)
- Unresolved finding IDs: none
- Recommended Recipient: `delivery_engineer`
- Notes: Nothing was rerun. The review used the recorded evidence, and the quiet window may still be in force. Residual risk: the Grok in-order per-turn assertion has not run live (FU-002).
