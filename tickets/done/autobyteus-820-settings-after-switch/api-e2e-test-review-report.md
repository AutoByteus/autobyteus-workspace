# API/E2E Test Review Report

## Review Meta

- Review Round: 1
- Trigger: API/E2E Pass, API-REV-001. The test head is bec6bdc0d1 and the evidence commit is 0d8f652214; the product is unchanged from 9aad078bc4.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-003; DEC-009/010 recorded by the Solution Designer)
- Investigation Notes Reviewed As Context: as cited by the coverage investigation
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-003)
- Supplemental Task Artifacts Reviewed As Context: the Product UI/UX spec (switch-model-settings-820) and DEC-008
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-002
- Implementation Revision Record Reviewed As Context: IR-001
- Original Code Review Report: `code-review-report.md` (CRR-001, Pass with CR-001 Low)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 96.4% (the report's own figure). Residuals: no live provider inference; a post-commit failure is proven at the unit, handler and card layers only.
- Prior unresolved test-review findings rechecked: none (first test review)
- Project testing guidelines applied: `TESTING.md` at 7c9fd105d8 (impact-based test selection, DEC-010; the load rule). No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes` (UC-001..007, AC-001..009)

## Changed Durable Test Scope

| Durable Test Path | Change | Related UC / AC | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` | Updated (TFC-820) | UC-006, AC-006/009 | Built-server Continue with a switch | <ul><li>An invalid `reasoning_effort` is refused before commit: the metadata is unchanged and Codex gets no turn.</li><li>The corrected `high` setting reaches the first Codex `turn/start` and is stored.</li><li>`SwitchTo` gains an optional `llm_config`.</li></ul> |
| `autobyteus-server-ts/tests/e2e/runtime/agy-switch-back-built-server.e2e.test.ts` | Updated | AC-009 (preserved switch-back) | Switch back to AGY for an Org member and a delegated copy | <ul><li>Commands go to the root; turn endings are watched on the member's own stream.</li><li>The old per-stream `turnEnded` guesses are removed. `talk` and `attempt` are merged into one `post`, which also reports refusals.</li></ul> |
| `autobyteus-web/components/conversation/segments/__tests__/TurnFailureSegment.spec.ts` | Updated | AC-009 | Refusal text on the card | Pins the `switched_not_continued` text (post-commit failure). |
| `autobyteus-web/tests/e2e/fixtures/switch-settings-model.mjs` | Added | AC-001..008 | LM Studio stand-in | Scripted inference only, with `delegate_task`, `submit_runtime_switch` and a failure toggle. The real delegation and routing tools still run. |
| `autobyteus-web/tests/e2e/switch-settings-cases.mjs` | Added | UC-001..007, AC-001..008 | Paired phone and desktop switch matrix (SW-agent/team/org/copy/dirty/draft/crew) | See the checks below. |
| `autobyteus-web/tests/e2e/turn-failure-desktop-probe.mjs` | Updated | AC-001..009 | Desktop failure probe; the `--settings` mode hosts the matrix | Without `--settings`, it runs TF-D unchanged. The locale init script is now limited to the frontend origin, which fixes it on blank pages. |
| `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs` | Updated | UC-005, AC-006/009 | Phone failed-turn cases | <ul><li>`holdScriptedModel` now drives the real phone Runtime and Model sheets: the Suggested help, exactly one runnable option, already selected.</li><li>The empty state asserts that Cancel is the only button.</li></ul> |
| `autobyteus-web/tests/e2e/turn-failure-demo-probe.mjs` | Updated | UC-005, AC-006 | Demo journey on the phone | <ul><li>The assertion on the removed explanation is gone.</li><li>The suggestion's help, the suggestion listed first, the blocked model not offered, and no help after another pick are asserted on the sheets.</li></ul> |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | <ul><li>Case IDs SW-* and TFC-820.</li><li>The matrix's header comment gives the command and the filter.</li><li>`seed`, `switchOn`, `checkDesk` and `checkPhone` read as the journey steps.</li></ul> |
| Assertions prove approved requirements | Pass | <ul><li>The form shows only model settings, the suggested model and the default setting.</li><li>Codex's first turn carries `effort: high`, and the launch is stored with `source.origin`.</li><li>Settings shows no earlier choice, no "View decision" and no Team default; the model locks while running.</li><li>DEC-008 note text: "This run now uses" and "editordraft now uses". The edit is kept and Save is disabled; Refresh clears the note.</li><li>Reload and restart are covered.</li><li>The automatic switch: `model_router` source, null settings, no "View decision".</li><li>TFC-820 proves refusal before commit at the stored-metadata and Codex-log level.</li></ul> |
| Fixtures and helpers reuse repetition | Pass | <ul><li>One `seed` covers all seven kinds.</li><li>The model stand-in is shared.</li><li>`readRunTree`, `ownerHeaders` and the probe's own `runCase`, `gql` and `restart` are reused rather than copied.</li></ul> |
| Isolation and determinism for the boundary | Pass | <ul><li>Each case uses fresh definitions and runs.</li><li>The phone browser is separate and never shares the desktop's credentials (it pairs on its own).</li><li>Provider failures are toggled deterministically.</li><li>Waits are condition-based (`waitFor`), not sleeps.</li><li>The provider closes in `finally`, and cleanup is recorded in the evidence.</li></ul> |
| Large files coherent | Pass | <ul><li>The new matrix (296 lines) covers one journey across seven run kinds.</li><li>The desktop probe only gains an opt-in branch. TF-D cases are skipped in that mode, and the normal mode is unchanged (API-07T passed in normal mode).</li></ul> |
| No stale or duplicated tests | Pass | <ul><li>The selectors for the removed explanation, chip and desktop menu on the phone are gone; I found no remaining references.</li><li>The agy probe's old per-root `turnEnded` and `attempt` helpers are removed (grep: none left).</li></ul> |
| Coverage agrees with the investigation and evidence | Pass | <ul><li>The execution report maps the commits to rows 02R, 07D/T/P, 08, 09C/D and 03S.</li><li>The historical Fail rows (02, 09A/B, 03R) were harness errors, fixed in these files and re-run.</li><li>CR-001's reselect sequence was not exercised (09D uses Refresh), which is accepted: CR-001 stays the reviewed Low.</li></ul> |
| Callers and fixtures exercise an established scenario | Pass | The scenarios are UC-001..007 from the requirements. The fixture replaces inference only, and the switch and delegation go through the real tools and the server. |
| Each test enters through the real trigger | Pass | <ul><li>A provider failure produces the failed-turn card, and the person switches through the real form, on phone or desktop.</li><li>Edits are made in phone Configure.</li><li>The automatic switch comes from real model routing, a Codex `limit` and a new message.</li><li>The server test uses the real Continue websocket command.</li></ul> |

## Findings

None.

Observation, not a finding: the browser matrix shows the switched note on the phone only. The desktop editor's note, Save block and Refresh are proven by `ExistingRunConfigEditor.savedSnapshot.spec.ts` and are reached through the same stores. This is proportionate.

## Follow-ups

- Follow-ups this review added: None. FU-001 (the extended switch probe still observes turns on the root streams) was recorded by API/E2E; I agree it is outside this ticket.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the eight files listed above, at bec6bdc0d1
- Unresolved finding IDs: none from this review. CR-001 (Low, source) is carried from CRR-001.
- Recommended Recipient: `delivery_engineer`
- Notes: I re-ran nothing: the load was over 40, and the recorded evidence covers each changed assertion. AC-010 (the beta after merge) belongs to delivery.
