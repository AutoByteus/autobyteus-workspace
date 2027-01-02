# API/E2E Test Review Report — autobyteus-7

## Review Meta

All documents are in this ticket folder.

- Review Round: 2
- Trigger: API/E2E fixed CR-004 and CR-005 and passed again (`API-REV-002`); round 1 (`CRR-002`) failed on them
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md` (read in CRR-001)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (`SR-010`)
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `evidence/api-e2e/`
- Architecture Review Revision Record Reviewed As Context: `ARCH-REV-002`
- Implementation Revision Record Reviewed As Context: `IR-001`
- Original Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (`API-REV-002`)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): `N/A`
- API/E2E Result: `Pass`
- Final Validation Confidence: 96%
- Prior unresolved test-review findings rechecked: CR-004 and CR-005, both resolved. Source-review findings CR-001 and CR-003 are resolved by these test changes (see `CRR-002`)
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: `TESTING.md`, `TEST-CATALOG.md`; none
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Commits `65124f9e7f`, `dd49e6e975` and, for this round, `1fc1c9e6ce`. Round 2 looked at that commit and its evidence; the other checks carry over, because nothing else changed.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/skills/old-skill-links-after-package-move.e2e.test.ts` | `Added` (5) | UC-001 to UC-004, AC-001 to AC-007 | Old links on a real node: removal, refusal, replacement, agent in use, team member | CR-004 resolved |
| `autobyteus-server-ts/tests/e2e/skills/old-skill-links-without-a-card.e2e.test.ts` | `Added` (2) | UC-005, AC-008 | The same refusals as text, for a delegating agent and an application | Delegation part gated, with the reason and the command in the header |
| `autobyteus-web/tests/e2e/phone/mobile-old-skill-links-cases.mjs` | `Added` (MSP-7-1) | UC-003, AC-004, AC-006 | The card and its button on the phone | CR-005 resolved |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` | `Updated` | — | Wires the case | |
| `autobyteus-server-ts/tests/unit/agent-execution/backends/shared/skills/old-workspace-skill-links.test.ts` | `Updated` (1 case) | REQ-006, AC-006 | Relative link in a shared folder (CR-001) | Fails with the base line: `API-02-negative-control.log` |
| `autobyteus-server-ts/tests/e2e/applications/app-pages/application-update-skill-folders.e2e.test.ts` | `Updated` | UC-006 | Header comment (CR-003) | |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each title says what is refused, removed or kept |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Whole link folders are compared before and after, a refused message must reach no runtime, an accepted one must complete its turn; the phone case counts every error card (CR-005) |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Built-server bootstrap, collaboration harness, application probe package, scripted Codex and stream helpers are the existing ones. The small package writer exists once per file |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | A killed node's record of running runs is removed with it, so no run comes back in the middle of a case (CR-004) |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | |
| Added, updated, moved, and removed coverage agrees with the coverage investigation and execution evidence | Pass | API-02 to API-05, API-07 |
| Each test passes the reality check and enters through its scenario's real trigger | Pass | Settings mutations, prepared run plus first message, `delegate_task`, `startAgent`, phone taps. The kill stands for the forced quit and leaves links whose agent does not come back, as a team's other members do (API-26) |
| Test catalog: folder and name of each added test | Pass | `tests/e2e/skills/` is the `skills` group's folder; the phone case is in `phone` |
| Test catalog: changed tests within the Independent Group Pick | Pass | `skills`, `phone`, `app-pages`, all picked |
| Test catalog: the check passes | Pass | `node scripts/test-catalog/check.mjs`: `3847 test files in 83 groups, 775 folder lines; OK` |
| Test catalog: Group Evaluation has a right answer for every touched group | Pass | `skills`, `phone`, `app-pages`: still one feature; the files bear it out |

## Findings

None open.

| Finding ID | Round 1 | Status | Evidence checked |
| --- | --- | --- | --- |
| CR-004 (`Medium`) | `old-skill-links-after-package-move.e2e.test.ts` passed only while a killed run had been open for a few seconds at most; a longer one came back at the next start with its links (`evidence/code-review/CRR-002-restart-record-race.txt`) | Resolved in `1fc1c9e6ce` | `killNode()` removes the record through the product's own `runningRunRecordPath`, on the data folder the node was started with; the comment says why. 5 of 5 as is, and 5 of 5 with 6 s pauses before each kill and after each start; the old file fails 2 under the same pauses (`API-03-round2-old-skill-links-e2e.log`, `API-27-paused-fixed.log`, `API-27-paused-before.log`) |
| CR-005 (`Low`) | MSP-7-1's "one card" counted only cards with the button | Resolved in `1fc1c9e6ce` | It counts `.error-segment` in the conversation. Passes; with a temporary second card without the button it fails on "one card" (`API-05-round2-phone-probe.log`, `API-28-control-second-card.log`) |

## API/E2E's Observations

- **6 (the "still used" refusal shows its lines run together): follow-up FU-005, not urgent.** AC-007 asks that the message names the agent and says to stop it; it does, and that sentence comes first. The design decided "Other errors look as today" for every error but the one with the button.
- **7 (a collision with a link another run holds always says "old location"): no change in this ticket.** For agents a person starts, the word is right: every skill name resolves to one copy in the catalog, and an import that would add a second copy is refused (`autobyteus-server-ts/docs/modules/skills.md`, REQ-023), so a held link to another folder comes from an earlier copy. Only an application whose own agents carry different skills of one name can get it with two current copies. That start was refused before too, and the advice is right. UC-006 is about which links are made, used and kept, and that did not change. The word is mentioned in FU-005.
- **1 (agents left open come back with their old links): for the user, at delivery.** Existing behavior; the refusal tells him what to do.

## Follow-ups

- Follow-ups this review added: FU-005

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: all six
- Unresolved finding IDs: none in the tests. CR-002 (`Low`, source, an unread return value) stays open, as in CRR-001
- Recommended Recipient: `delivery_engineer`
- Notes: product code is still `2a91edf235`, as reviewed in CRR-001
