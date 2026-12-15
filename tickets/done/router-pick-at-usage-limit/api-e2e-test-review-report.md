# API/E2E Test Review Report

## Review Meta

- Review Round: 1 (proportional test-code review after API-REV-011)
- Trigger: API-REV-011 passed (92.1% repository, then 95.7% after the required broader validation). Validation code `2f0f3f736f` (usage-limit cold check and ordered receipts) and `fb78d01af3` (paired notices). Evidence commit `8b3282adc3`.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (UC-002, UC-004; V32, V37''; DEC-026/027/032/033/034)
- Investigation Notes Reviewed As Context: as referenced by the coverage investigation
- Solution Revision Record Reviewed As Context: SR-025 B, SR-028, SR-033, SR-034, SR-034a
- Design Spec Reviewed As Context: `design-spec.md` § SR-033, SR-034, SR-034a
- Supplemental Task Artifacts Reviewed As Context: `evidence/API-04R11-final.log`, `API-04R11-study.log`, `API-08R11-gates.log`
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-022 (retained)
- Implementation Revision Record Reviewed As Context: IR-016 to IR-019
- Original Code Review Report: `code-review-report.md` (latest CRR-028, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-029`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (API-REV-011)
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md`
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: Pass
- Final Validation Confidence: as reported by API/E2E (95.7% after broader validation)
- Prior unresolved test-review findings rechecked: none (first test-code review). The test corrections from code review were checked:
  - CRR-023, record before propose: `checkCold` requires the write after the search and before the proposal, and does not assert its order relative to listing.
  - CRR-027/028, a skill load before the read: `checkCold` finds the missing-file read anywhere, and requires the search after it.
- Project testing guideline(s) applied: `TESTING.md` (Rules 1–12, test vault, one heavy run, no emulator or phone) and `TEST-CATALOG.md` rules 1–10. `check:test-catalog` passed: 3643 files in 65 groups (`API-08R11-gates.log:12–13`). No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` | Updated (+~1230) | UC-002/004, V32, V37'', SR-025 B, SR-028, SR-033/034 | Usage-limit switching on a built server: scripted cases UL-01…32 and the live-gated router cases UL-16/23/31 | `checkCold` uses a relative read index; `openedSkill` and `proposedChoice` are trace-only |
| `autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` | Updated (+~430) | Peer delegation, routing windows, exhaustion across peers (RC-771*) | Two-server delegation | One 3 s bounded wait before an absence check (RC-771I); see observations |
| `autobyteus-server-ts/tests/e2e/model-routing/model-routing-delegation.e2e.test.ts` | Updated | AC-002/004/006, MR-01…09 | Delegation through the router | Follows approved changes: tool rename, 50 s budget and 60 s call bound, configured-equals-enabled (DEC-007/020), MR-08 tool set |
| `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` | Updated | Picker reads the per-turn proposal (771) | Failure → continue / picker | Replaces `fallbackLaunchSuggestion` with `switchProposal` per root and turn |
| `autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-peer-run.e2e.test.ts` | Updated | Peer automatic recovery needs a configured router and auto-approve | Peer usage-limit run | Signed-out configured router; the node decides |
| `autobyteus-server-ts/tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts` | Updated | V31, standalone picker | Standalone app switch | Asserts no wait through the Studio window and no proposal or switch files |
| `autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs` | Updated | Scripted router and delegation steps | AGY fake CLI | Renamed request and tool; a streamed delegation step |
| `autobyteus-server-ts/tests/fixtures/codex-usage-limit-app-server.mjs` | Updated | Ordinary error mode; RC-771H peer-budget probe | Codex fake app server | The probe only hits loopback http and checks `tool_timeout_sec` |
| `autobyteus-server-ts/tests/unit/model-routing/usage-limit-router-deadline.test.ts` | Added | AR-002: startup and answering share one budget | Router deadline with fake timers | Barrier-driven and deterministic |
| `autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs` | Updated | Desktop failure card | Desktop probe | Small |
| `autobyteus-web/tests/e2e/fixtures/switch-settings-model.mjs` | Updated | Switch settings | Shared fixture | Small |
| `autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs` | Updated | Model Routing decisions page | Decisions probe | |
| `autobyteus-web/tests/e2e/phone/mobile-delegation-card-cases.mjs` | Added | Mobile delegation card | Mobile cases (production web build, no emulator) | |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` | Updated | Mobile shell hooks the cases | Mobile probe | Small |
| `autobyteus-web/tests/e2e/settings/switch-settings-cases.mjs` | Updated | Switch settings cases | Settings cases | |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case IDs (UL-*, MR-*, RC-771*) carry the requirement in their names. The file headers list each case. |
| Assertions prove approved requirements instead of incidental implementation details | Pass | `checkCold` asserts the product condition: a miss, then a search with the journal identity, then the lesson written and saved, then the proposal. It does not assert call zero or the order relative to listing. The MR-* updates follow approved changes (budget, tool name, DEC-007/020). |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | `coldCall`, `checkCold`, `openedSkill`, `proposedChoice` and `budgetOf` are shared by UL-16/23/31. The AGY `step` helper was moved up so delegation and routing both use it. |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Test-owned loopback roots and synthetic journals. Live runs are gated (`RUN_USAGE_LIMIT_SWITCH_LIVE_ROUTER`, test vault). The unit deadline test uses fake timers and barriers. One bounded 3 s wait before an absence check (see observations). |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | The usage-limit suite is large but covers one surface: switching at a usage limit on a built server, scripted and live. |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | No `.only`, `.skip`, `xit` or `todo` was added. Only env-gated `skipIf`. The old `submit_launch_choices` / `fallbackLaunchSuggestion` uses were replaced, and MR-08 asserts the old tools are absent. |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | Matches the investigation's group pick, and the catalog check passed. The live traces (`API-04R11-final.log`) match the assertions: ls19 read at index 0, and qs19's `Skill:answer-runtime-request` at 0 with the read at 1. |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Each case reproduces a supported scenario from the requirements (usage limit, delegation, peer, restart, standalone). Fixtures script runtimes only. |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | Limits come from the scripted Codex app server's real terminal signals. Delegations go through `delegate_task` over scoped MCP. The router answers through `propose_runtime_and_model`. The live router uses the real Claude Sonnet 5.5. |

## Findings

None.

Observations (not findings; no action required):
- `usage-limit-switch-built-server.e2e.test.ts`: the comment "V32 runs alone on an empty test-owned node…" now sits above the new `proposedChoice` and `openedSkill` helpers instead of directly above UL-23. It is a cosmetic placement.
- `remote-delegation-two-server.e2e.test.ts` RC-771I waits a fixed 3 s before asserting that no second limit was persisted. For an absence check, a bounded wait is the usual pattern here. A slow reader would make the test pass falsely, not fail, and the positive path (one remembered limit) is awaited with `until`.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the 15 paths listed above
- Unresolved finding IDs: none
- Recommended Recipient: `delivery_engineer`
- Notes: No merge or release was requested by API/E2E. The residuals API/E2E recorded (instruction variability, app reopen after 60 s, a thrown peer Start showing "starting" until restart, an untested external relay, signing and other platforms) are for delivery to carry forward.
