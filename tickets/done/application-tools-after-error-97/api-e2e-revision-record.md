# API/E2E Revision Record — autobyteus-97

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md`, CRR-002 (implementation review: Pass) | SR-005, IR-002, CRR-002 | N/A | Fail / 89% |
| API-REV-002 | Code Reviewer, `code-review-report.md`, CRR-003 (failure-origin review) | CRR-003 | Fail / 89% | Pass / 94% |

## Revision Entries

### API-REV-001 — Baseline: the change is proven; a Codex run can stay refused after its program dies

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, round 2 (CRR-002); API/E2E round 1
- Triggering finding or case IDs: the two paths review named as not tested (UC-010/AC-011 native agent with an unwritable memory folder; UC-009/AC-010 team member compaction pause and retry)
- Related revision IDs: SR-005, IR-002, CRR-002
- Why this baseline was recorded: first completed validation result
- Coverage decisions or durable test paths changed: `autobyteus-server-ts/tests/e2e/applications/app-runtime/application-tools-after-error.e2e.test.ts` gains TAE-6, TAE-7 and TAE-8
- Cases added, changed, removed, or rechecked: API-01 to API-26; API-24, API-25 and API-26 added during the round; API-02 to API-05 reused
- Commands, environment, fixture, or broader-validation delta: real Codex and Claude Code with stand-in providers, upgrade from the base build, Studio web in Chrome; see the execution report

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, progress log, follow-ups (FU-004, FU-005), evidence folder
- Prior result and confidence: N/A
- Current result and confidence: `Fail`, 89%
- New or remaining failure IDs: API-25 (with API-13): after the Codex app-server dies at rest, a single agent refuses every next message; AC-004's alternate outcome; also on base
- Recommended owner: Code Reviewer for failure-origin review; then the Solution Designer decides scope. No change to this ticket's code is indicated
- Remaining risks, blocked evidence, or untested scope: FU-005; no live provider; packaged desktop, macOS and Windows not run; how often API-25's condition holds in a real installation, and whether Stop clears a refused run, are not measured

### API-REV-002 — API-25 is out of scope (FU-006); the round passes on the in-scope checks

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, CRR-003; completes API/E2E round 1
- Triggering finding or case IDs: API-25 and the failed rerun of API-13
- Related revision IDs: CRR-003 (CRR-002 stays `Pass`)
- Why this revision was recorded: the failure-origin review ruled the failure a defect of the Codex runtime from before this ticket
- Coverage decisions or durable test paths changed: none
- Cases added, changed, removed, or rechecked: none rerun; API-13 and API-25 keep their observed `Fail`, marked out of scope with FU-006; AC-004 `Proven` for what the ticket changes
- Commands, environment, fixture, or broader-validation delta: none
- Correction to API-REV-001 ("a single agent refuses every next message"): it also needs a second run on the same app-server (one in the same folder), and a Stop clears it (the reviewer's probe)

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-25 (with API-13) | `Unclear`, pre-existing | Out of scope, follow-up FU-006, not urgent (CRR-003); no product change | The ticket's part (attached again after the restart): API-13 first run, API-14, API-15 |

- Canonical artifacts and sections updated: execution coverage report, this record, the API-25 reality-check row, a closing note in its evidence file, progress log
- Prior result and confidence: `Fail`, 89%
- Current result and confidence: `Pass`, 94%
- New or remaining failure IDs: none in scope
- Recommended owner: Code Reviewer, proportional test-code review of TAE-6 to TAE-8 (`b98661f5b2`)
- Remaining risks, blocked evidence, or untested scope: FU-005 and FU-006 (older than this ticket); no live provider; packaged desktop, macOS and Windows not run
