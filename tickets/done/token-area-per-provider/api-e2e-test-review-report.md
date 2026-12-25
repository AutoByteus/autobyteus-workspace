# API/E2E Test Review Report: token-area-per-provider (autobyteus-687)

## Review Meta

- Review Round: 2
- Trigger: API-REV-003 (Pass) by the API/E2E engineer, after delivery's release smoke check failed on the merged code `5aba31aaea`
- Requirements Doc Reviewed As Context: `requirements-doc.md`, REQ-030 and AC-028
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md`, C-5
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`, ARCH-REV-004
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`, IR-003
- Original Code Review Report: `code-review-report.md` (CRR-004, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-006`
- Coverage Investigation: `api-e2e-coverage-investigation.md`, "Round 3"
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md`, API-REV-003
- Delivery Revision Record Reviewed As Context (delivery re-entry only): `release-deployment-report.md`, `evidence/delivery/release-smoke-failure.txt`
- API/E2E Result: `Pass`
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: None. The four files of round 1 (CRR-005) are unchanged since the merge
- Project testing guideline(s) applied: `TESTING.md`, `TEST-CATALOG.md`. No conflict or discrepancy found
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

All changes are in `8e4290d804`. No product code differs from the merged `5aba31aaea`. Paths are below `autobyteus-server-ts/tests/e2e/`.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `helpers/grok-release-turn.ts` | `Updated` | REQ-030, AC-028 | The signed-in check before a tag, and its controls | Count must equal Grok's own number |
| `helpers/grok-provider-turns.ts` | `Updated` | Same | Turns that Grok starts itself | One parameter less |
| `runtime/grok-runtime/grok-build-real-versions.e2e.test.ts` | `Updated` | Same | Real Grok 1.x and 2.x with a local model | Control "wrong call count" added |
| `runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts` | `Updated` | Same | Grok on an account | Not run |
| `runtime/token-usage/token-meter-tps-live.e2e.test.ts` | `Updated` | AC-006; C-5 | Speed reading per call | Two Antigravity cases ran |
| `runtime/deepseek-runtime/deepseek-harness-scripted-provider.e2e.test.ts` | `Updated` | Same | Log line only | Ran |
| `runtime/deepseek-runtime/deepseek-harness-live.e2e.test.ts` | `Updated` | Same | Report per model call | Not run |
| `runtime/claude-runtime/claude-prompt-cache-ttl-live.e2e.test.ts` | `Updated` | Same | Cache writes per call | Not run |
| `runtime/autobyteus-runtime/autobyteus-native-output-limit-recovery-live.e2e.test.ts` | `Updated` | Same | One report per call | Not run |
| `runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` | `Updated` | Same | Turn of each request | Its case without a gate ran |
| `credential-proxy/codex-login-token-relay-docker.e2e.test.ts` | `Updated` | Same | Evidence only, no assertion | Not run |

- No durable test file changed: `No`
- Review result when no durable test file changed: N/A

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | `Pass` | `noCallCount` became `callsEqual`; the new control is named for what it breaks |
| Assertions prove approved requirements instead of incidental implementation details | `Pass` | REQ-030 wants the calls counted that Grok's turn total names. The local-model tests compare the run's count with the calls the model got; the signed-in check compares it with Grok's own `modelCalls`, read before the product handles it. A report without a number fails |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | `Pass` | Single reports come from the existing `watchRecordedUsage`; the member's stream from the existing `memberStreamPath` |
| Test isolation and determinism are appropriate for the exercised boundary | `Pass` | A usage event is sent after its report is recorded, so the report is there when the frame arrives. Every watcher is stopped. The worker's own stream is open before its first message, as in `stop-nothing-to-stop` |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | `Pass` | No new subject in any file |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | `Pass` | I searched all tests and the shared live harness for readers of the usage event and of `modelCallCount`: no other reads a removed field from the page's event or wants 0 calls |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | `Pass` | API-41: 21 failed before, 54 of 54 pass after, on Grok 1.0.116 and 2.0.25. "wrong call count" fails only `callsEqual`. API-42: 6 of 6. API-43: 2 failed before, 2 pass after. All changed tests are in groups of the pick |
| Each test passes the reality check and enters through its scenario's real trigger | `Pass` | The scenarios did not change |

Checks I ran on `972bebefa5`: `check:test-catalog` OK (3,739 files, 66 groups); `scripts/check_secrets.sh origin/personal..HEAD` PASS (3 commits, evidence included). I did not rerun the tests.

## Findings

None.

Observation, no action needed now: `token-meter-tps-live` compares a reading's tokens with the recorded report only when there is one. That is meant for the case that runs against an external server (API-L09), and its header says so. In the usual mode a missing report would also pass this one comparison silently, except in API-L06, which needs the report.

**Not proven by a run:** six corrected suites use an account or a paid key. I read their changes and found them right; they are type-checked. The signed-in Grok check before the tag is the first real run of its new condition on an account.

## My Own Review Gap

These tests should have been found in source review (CRR-001, CRR-002, CRR-004). The change removed fields from a shared event and changed what is counted, and I did not search the gated tests for readers of either. I also repeated "live suites with paid models not run" without checking it for each file.

## Follow-ups

- Follow-ups this review added: None. FU-006 (API/E2E) is rightly outside this ticket: Grok 2.x gave no speed for a call before it

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the eleven above
- Unresolved finding IDs: None
- Recommended Recipient: `delivery_engineer`
- Notes: for the documentation sync: `autobyteus-server-ts/docs/modules/grok_build_runtime.md` lines 357 to 359 and `RELEASE.md` line 284 still describe a turn total without a call count
