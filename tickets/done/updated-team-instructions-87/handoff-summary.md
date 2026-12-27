# Handoff Summary: autobyteus-87

- Ticket: `updated-team-instructions-87`. `task_size` Medium, `architectural_risk` High, reviewed route (architecture review, source review CRR-003, API/E2E API-REV-001, test-code review CRR-004).
- Delivery revision: DR-002.

## What Changed

- Updated instructions and members reach agents without a restart of AutoByteus: each agent reads its own and its team's texts at every start.
- Installing over a running application stops it, with its agents and teams, first. The Replace question says so.
- An application's Team run follows its Team definition. The binding lists current members and, apart, those that left (`formerMembers`); `applicationMemberOfRun` finds a run's member in both.
- A member removed or replaced while it works finishes its turn, and its result still reaches the application.

## Integrated State

- `origin/personal` `506597769465ae7502a6f2e6e91930c48d35906c` merged into the branch as `854f6a1173` (no conflicts). It brought autobyteus-784 parts B to D; autobyteus-961 was already contained.
- Built-server suites on the merged state (the three that stop and restore runs): 3 files, 11/11 passed.
- Unit and integration files of this ticket: 30 files, 393 tests passed. Both typechecks, contract dist, licensing, hygiene, test catalog, module cycles (three accepted review lines) and the Secret Gate passed. SDK workflow dry run `52049722651`: `verify` passed, nothing published.

## Verification

Evidence judged sufficient: AC-001 to AC-007 are each proven (table in `release-deployment-report.md`). No user check needed. No accepted-risk (`DEC-*`) criteria.

## Not Tested

- No real model provider or real Antigravity CLI; stand-ins were used.
- The macOS, Windows and Linux ARM64 release jobs (they run at the release).
- How Brief Studio and Socratic Math Teacher handle a former member's file: proven in process only.

## Notes For The Solution Designer

1. AC-004's example "(Brief Studio: the draft in the brief)" had no user sequence (Brief Studio works only with its own team, which cannot be saved); the Solution Designer corrected it in SR-008. The rule is proven with a team of the user's own (API-06).
2. autobyteus-98 was not merged when this was integrated (its branch went back to design). It changes 26 of the same files. Whoever takes this merge into autobyteus-98 runs the design's merge checks (`design-spec.md`, Risks): a waiting switch of a member that left is dropped or never applied; one saved for an address whose agent changed does not reach the new agent unseen; waiting switches in recovery start only after the take-up of open conversations (DS-004) has finished.
3. SDK: `applicationMemberOfRun` and `formerMembers` reach outside application authors only with a later SDK release (the packages still say 0.7.0, already published). Releasing is the release owner's decision, after an AutoByteus release that carries the change.
4. Follow-ups: `follow-ups.md`, FU-001, FU-002, FU-003 and FU-005 open, none urgent. FU-004 is fixed here.

## Release

Released as the beta `v1.5.21-beta.17` (2026-12-27), after the Project Task Manager ended its release hold and the user asked for the release. Tag on `ef92434347`; all four workflows succeeded; 30 files published; Docker `:beta` moved, `:latest` did not. No stable and no SDK publish. `release-notes.md` holds the published notes. Details: `release-deployment-report.md`.
