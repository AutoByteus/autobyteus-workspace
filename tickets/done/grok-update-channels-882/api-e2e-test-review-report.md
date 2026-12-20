# API/E2E Test Review Report — autobyteus-882

The tests API/E2E added and changed for agent runs on Grok 2.x prove what they claim. **Result: Pass**, no open findings. CR-006, the signed-in check that could not say why it failed, is fixed.

## Review Meta

- Review Round: 1 for the test code (eighth review result of the ticket)
- Trigger: API-REV-005, `Pass`, from `/api_e2e_engineer`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md), to SR-018 and DEC-019
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts Reviewed As Context: [API-12i](evidence/grok-2-agent-runs/API-12i-pair.txt), [API-15d](evidence/grok-2-agent-runs/API-15d-controls.txt), [API-15e](evidence/grok-2-agent-runs/API-15e-signed.txt), [API-14j](evidence/grok-2-agent-runs/API-14j-controls.txt)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md), to IR-006
- Original Code Review Report: [code-review-report.md](code-review-report.md)
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-008`
- Coverage Investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- API/E2E Revision Record Reviewed As Context: [api-e2e-revision-record.md](api-e2e-revision-record.md), to API-REV-005
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: `Pass`; size and risk stay Medium / High
- Final Validation Confidence: 98%
- Prior unresolved test-review findings rechecked: CR-006 (from CRR-007), resolved
- Project testing guideline(s) applied: root `TESTING.md` and `TEST-CATALOG.md`; no conflict
- Supported Product Scenario Basis Confirmed: `Yes`

Reviewed at `e1a8de183c`. Last test change: `7856706ec3`.

## Changed Durable Test Scope

Paths are under `autobyteus-server-ts/tests/` unless they start with another folder. Tests the implementation changed were judged in CRR-002 to CRR-006 and are not repeated here.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts` | Added | UC-013 to 021; AC-017 to 024, 026, 028, 031 | Real Grok 1.x and 2.x run AutoByteus agents against a local model | 41 cases, plus 9 for the signed-in check itself |
| `support/grok-local-model.ts` | Added | Same | The scripted model both Grok versions talk to | Replaces only the model, not Grok or Studio |
| `e2e/helpers/grok-provider-turns.ts` | Added | UC-018, AC-022 | Turns Grok starts itself: background command, goal, watched output, joined messages, Stop | Run by the suite above on each line |
| `e2e/helpers/grok-release-turn.ts` | Added | UC-013, 019; AC-017, 024 | One signed-in turn: instructions, tool, token total | Shared by the live test and its 9 controls |
| `e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts` | Updated | AC-017, 022, 024 | Signed-in runs, behind their gates | Adds the release check; 2.x branch for token totals |
| `e2e/runtime/grok-runtime/grok-build-runtime-replay.e2e.test.ts`, `e2e/helpers/grok-fake-cli.ts` | Updated | AC-022, DEC-018 | Recorded 1.x traffic: a message joins Grok's own turn | The old "wait until it ends" rule is gone |
| `unit/available-agent-runtimes/available-agent-runtimes-service.test.ts` | Updated | UC-020, AC-025 | Wording when Grok gives no plan numbers | Uses the real parser |
| `e2e/runtime/runtime-management/available-agent-runtimes-graphql.e2e.test.ts`, `fixtures/agent-runtimes-fake-cli.mjs` | Updated | UC-020, AC-025 | Limits, blocking and clearing over GraphQL | The 1.x answer stays the default |
| `e2e/runtime/mcp-and-tool-lists/tool-list-reopen-failure.e2e.test.ts` | Updated | AC-019, 031 | A failed reopen sends no prompt | Model and effort now precede the prompt |
| `e2e/runtime/runtime-switch/runtime-switch-native-built-server.e2e.test.ts` | Updated | AC-027, 031 | Grok exits after a switch is committed (RS-07) | Exit moved after the two new answers |
| `e2e/runtime/runtime-switch/runtime-switch-members-extended-built-server.e2e.test.ts` | Updated | AC-027 | Runtime switch of Org members (EX-01) | Separate baseline fix, `5a5f5f731b` |
| `autobyteus-server-ts/vitest.config.ts` | Updated | AC-029 | The real-version suite refuses inherited `GROK_*` and `XAI_*` settings | Only when that suite is switched on |
| `TESTING.md`, `TEST-CATALOG.md` | Updated | AC-029 | The rule to start a real agent on each offered version, and where the tests are | |

- No durable test file changed: `No`
- Review result when no durable test file changed: N/A

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Titles say the behavior; the suite header gives the exact command |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They check the request the model received, the frames the app shows, files on disk and the token ledger. One exception, see Notes |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | One model stand-in, one helper for Grok's own turns, one release check used by the live test and its controls |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Temporary homes, invented key. Joined messages use held answers, not guessed delays. Teardown fails on an open turn or a Grok left running |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | The real-version file covers one surface |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | No test or fixture of the old waiting rule is left; the option that printed a session ID is removed. The 1.x cases are a current requirement (DEC-017) |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | The changed files are in the picked groups or recorded as affected tests. I ran the catalog check: 3664 files in 65 groups, OK. No test removed |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Each case maps to UC-013 to UC-021 |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | Runs are created over GraphQL and spoken to over WebSocket. Fault cases (Grok stopped, tool list late) inject the fault only |

### CR-006, rechecked

| What the fix had to do | Result |
| --- | --- |
| Report instructions, tool and tokens separately, all three even if one fails | Done: `releaseTurn` collects all three, then decides |
| Keep no reply, arguments, numbers or session ID | Done: only true/false facts, tool names and the stop reason are printed |
| Accept text around the marker, refuse a missing marker | Done: controls "before tool", "after marker" and "missing marker" |
| Fail on a denied tool, no tool, an empty reply | Done: one control each |
| Fail on a wrong token total | Done: a difference of one token fails only the total |
| Leave API-15c a failure | Done: it stays `Fail`, cause unknown |

The same code passed once signed in (API-15e): marker present, one `list_available_agents`, totals equal.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-008 from CRR-006 stays recorded, not urgent.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: all in the table above
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - **The grown real-version file has not yet run in one piece.** 41 cases passed together (API-12i); the 9 new controls and the first 2.x case passed later (API-15d). Run the whole file once on the merged tree.
  - **Two controls depend on how Grok 2.0.25 retries an empty answer** ("empty" and "empty twice" expect exactly three model requests). If only these two fail on a later Grok, check for a changed retry first. It isn't a finding: the failure is loud and the product does not rely on the count.
  - **`RELEASE.md` and the release smoke check do not yet ask for the signed-in check.** It is skipped unless `RUN_GROK_RELEASE_TURN=1` is set. Delivery must add it for AC-030, and treat a skipped check as a failure.
  - This review authorizes no merge, release or deployment. The hold on releases from `personal` stays.
