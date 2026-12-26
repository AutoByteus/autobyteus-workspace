# API/E2E Revision Record — autobyteus-97

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md`, CRR-002 (implementation review: Pass) | SR-005, IR-002, CRR-002 | N/A | Fail / 89% |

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
