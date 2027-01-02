# API/E2E Test Review Report — autobyteus-7

## Review Meta

All documents are in this ticket folder.

- Review Round: 1
- Trigger: API/E2E passed (`API-REV-001`)
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md` (read in CRR-001)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (`SR-010`)
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `evidence/api-e2e/`
- Architecture Review Revision Record Reviewed As Context: `ARCH-REV-002`
- Implementation Revision Record Reviewed As Context: `IR-001`
- Original Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (`API-REV-001`)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): `N/A`
- API/E2E Result: `Pass`
- Final Validation Confidence: 96%
- Prior unresolved test-review findings rechecked: none. Source-review findings CR-001 and CR-003 are resolved by these test changes (see `CRR-002`)
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: `TESTING.md`, `TEST-CATALOG.md`; none
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Commits `65124f9e7f` and `dd49e6e975`.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/skills/old-skill-links-after-package-move.e2e.test.ts` | `Added` (5) | UC-001 to UC-004, AC-001 to AC-007 | Old links on a real node: removal, refusal, replacement, agent in use, team member | CR-004 |
| `autobyteus-server-ts/tests/e2e/skills/old-skill-links-without-a-card.e2e.test.ts` | `Added` (2) | UC-005, AC-008 | The same refusals as text, for a delegating agent and an application | Delegation part gated, with the reason and the command in the header |
| `autobyteus-web/tests/e2e/phone/mobile-old-skill-links-cases.mjs` | `Added` (MSP-7-1) | UC-003, AC-004, AC-006 | The card and its button on the phone | CR-005 |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` | `Updated` | — | Wires the case | |
| `autobyteus-server-ts/tests/unit/agent-execution/backends/shared/skills/old-workspace-skill-links.test.ts` | `Updated` (1 case) | REQ-006, AC-006 | Relative link in a shared folder (CR-001) | Fails with the base line: `API-02-negative-control.log` |
| `autobyteus-server-ts/tests/e2e/applications/app-pages/application-update-skill-folders.e2e.test.ts` | `Updated` | UC-006 | Header comment (CR-003) | |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each title says what is refused, removed or kept |
| Assertions prove approved requirements instead of incidental implementation details | Fail | CR-005: "one card" counts only cards that have the button. Otherwise strong: whole link folders are compared before and after, a refused message must reach no runtime, an accepted one must complete its turn |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Built-server bootstrap, collaboration harness, application probe package, scripted Codex and stream helpers are the existing ones. The small package writer exists once per file |
| Test isolation and determinism are appropriate for the exercised boundary | Fail | CR-004 |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | |
| Added, updated, moved, and removed coverage agrees with the coverage investigation and execution evidence | Pass | API-02 to API-05, API-07 |
| Each test passes the reality check and enters through its scenario's real trigger | Pass | Settings mutations, prepared run plus first message, `delegate_task`, `startAgent`, phone taps. The kill stands for the forced quit; what it leaves is CR-004 |
| Test catalog: folder and name of each added test | Pass | `tests/e2e/skills/` is the `skills` group's folder; the phone case is in `phone` |
| Test catalog: changed tests within the Independent Group Pick | Pass | `skills`, `phone`, `app-pages`, all picked |
| Test catalog: the check passes | Pass | `node scripts/test-catalog/check.mjs`: `3847 test files in 83 groups, 775 folder lines; OK` |
| Test catalog: Group Evaluation has a right answer for every touched group | Pass | `skills`, `phone`, `app-pages`: still one feature; the files bear it out |

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-004 (`Medium`) | `old-skill-links-after-package-move.e2e.test.ts`, tests 1 and 2: the three `killNode()` at lines 242, 289 and 304 | These cases pass only while the killed run was open for a very short time. The node checks its open runs every 2 s and writes them on the second check (`running-run-recorder.ts`), and the next start brings recorded runs back with their links (`running-run-restorer.ts`; the API/E2E journeys API-21 and API-26 saw exactly that). Removal then rightly keeps those links, and the suite reports a failure of a correct product. The product was not changed for this check, only a pause added in a scratch copy: without a pause 5 of 5 pass; the run open 4 s longer before the first kill: test 1 fails at line 274; 6 s before the second kill and after that start: fails at line 292; the same at the third kill: test 2 fails with `EEXIST` at line 308. At kills 2 and 3 a pause before the kill alone still passed, but only because the removal overtook the restore: the order of two parallel steps. A loaded machine can reach these times; `TESTING.md` rule 12 makes that the test's to fix. Log and patch: `evidence/code-review/CRR-002-restart-record-race.txt` | Make the outcome at all three kills independent of how long the run was open and of how fast the restore is. For example: after the kill, delete the node's `restart-resume/running-runs.json`, with a comment that this is a leftover whose agent is not brought back (as the other members of a team, API-26); or leave the links with a run that is never brought back. Then run the file once as it is, and once with a temporary pause of 6 s before each kill and after each start | `Local Fix` / `api_e2e_engineer` |
| CR-005 (`Low`) | `mobile-old-skill-links-cases.mjs:128`, MSP-7-1 | The case promises "ONE card", but counts `old-skill-links-action`, which only the card with the button has. The known second card (FU-004) has no button, so this assertion could not see it. The screenshot shows one card today, so the product is right here | Count the error cards of the conversation (`.error-segment`) and expect one | `Local Fix` / `api_e2e_engineer` |

Neither finding is a product defect, and no product code needs to change. The acceptance criteria stay proven.

## API/E2E's Observations

- **6 (the "still used" refusal shows its lines run together): follow-up FU-005, not urgent.** AC-007 asks that the message names the agent and says to stop it; it does, and that sentence comes first. The design decided "Other errors look as today" for every error but the one with the button.
- **7 (a collision with a link another run holds always says "old location"): no change in this ticket.** For agents a person starts, the word is right: every skill name resolves to one copy in the catalog, and an import that would add a second copy is refused (`autobyteus-server-ts/docs/modules/skills.md`, REQ-023), so a held link to another folder comes from an earlier copy. Only an application whose own agents carry different skills of one name can get it with two current copies. That start was refused before too, and the advice is right. UC-006 is about which links are made, used and kept, and that did not change. The word is mentioned in FU-005.
- **1 (agents left open come back with their old links): for the user, at delivery.** Existing behavior; the refusal tells him what to do.

## Follow-ups

- Follow-ups this review added: FU-005

## Latest Authoritative Result

- Result: `Fail`
- Changed durable test paths reviewed: all six
- Unresolved finding IDs: CR-004, CR-005
- Recommended Recipient: `api_e2e_engineer`
- Notes: a test-only correction in two files. The desktop, live-runtime, unit and other suites need no rerun.
