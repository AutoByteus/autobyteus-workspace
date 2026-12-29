# API/E2E Revision Record · autobyteus-158 `refused-definition-saves`

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer / `implementation-handoff.md` / round 1 | SR-001, IR-001 | N/A | Pass / 96% |

## Revision Entries

### API-REV-001 — Baseline: refused saves proven on a running server, through GraphQL and on the edit pages

- Triggering role, report path, and round: Implementation Engineer, [implementation-handoff.md](implementation-handoff.md), round 1
- Triggering finding or case IDs: AC-003 and AC-004 (one kind) asked for
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, IR-001; no review (direct route)
- Why this baseline was recorded: first validation result
- Coverage decisions or durable test paths changed: TDG-007 and TDG-008 added to `autobyteus-server-ts/tests/e2e/agent-team-definitions/agent-team-definitions-graphql.e2e.test.ts`; all existing tests still valid
- Cases added: REU-01, REU-02, API-01 to API-06
- Commands, environment, fixture, or broader-validation delta: built server with its watcher (head and base control), web edit pages in headless Chromium

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log, `evidence/`
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 96%
- New or remaining failure IDs: none
- Recommended owner: Delivery Engineer
- Remaining risks, blocked evidence, or untested scope: macOS and Windows not run; desktop shell not run (no changed code); FU-001 to FU-003 stay open in [follow-ups.md](follow-ups.md)
