# Delivery / Release / Deployment Report: autobyteus-959

## Release / Publication / Deployment Scope

Finalize into `personal` on `origin`. No release, publication or deployment. Size Medium, architectural risk High, route: independent reviews.

## Project Release Guide

- Release guide path and revision: `RELEASE.md`, last changed in `d8866112dd`
- Deviations from the guide and why: none
- Proposed guide fixes: none

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: Updated
- Delivery revision record: `delivery-revision-record.md`, `DR-001`

## History Rewrite Before The First Push

- Found by the privacy check on `origin/personal..HEAD`: 14 ticket commits carried a personal machine address as author, and one evidence log (`evidence/API-REP-03-rerun-failed-files.log`) added 62 lines naming the computer.
- Action: rewrote the 29 ticket commits, which were on no remote. Identities that were not `@localhost` became the team identity; the log's host values became `<host>`.
- Checked: 29 commits before and after; messages and dates identical; trees differ only in that log (62 lines); privacy check then passed. Secret Gate passed (29 commits).
- Effect: the reports' commit IDs are the old ones. Map: `evidence/DEL-commit-id-map.txt`.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `e1f0d68ee4`
- Latest tracked remote base checked: `origin/personal` `402992cdf6`
- Base advanced since bootstrap: Yes, 31 commits
- New base commits integrated into the ticket branch: Yes
- Local checkpoint commit: Completed (`d9e6f50cfa`, the reviewer's documents)
- Integration method: Merge (`bd830ed263`), no conflicts
- Delivery edits started only after integrated state was current: Yes (the history rewrite and the commit of the reviewer's documents came before the merge)

### Rerun plan and results (2026-12-26, on `daae037e37`, clean environment, one heavy job at a time)

`daae037e37` is the merge plus two sentences of documentation and the commit ID map.

- Merge commit `bd830ed263`; validated before it: `d9e6f50cfa`.
- Own (merge base to ticket head): 221 files. Incoming: 231 files (autobyteus-94 extension desktop requirement, autobyteus-935 timing tests, documents, a version bump). Both: `GLOSSARY.md`, `autobyteus-web/docs/settings.md`, `autobyteus-web/generated/graphql.ts`.

| Step | What | Result |
| --- | --- | --- |
| 1 | `pnpm -C autobyteus-server-ts typecheck` | exit 0 |
| 1 | `pnpm -C autobyteus-web typecheck` | exit 0 |
| 1 | `pnpm -C autobyteus-web codegen:check` (builds the server) | exit 0, `generated/graphql.ts is current` |
| 1 | `check_licensing.py`, `check_repository_artifact_hygiene.py` | exit 0 |
| 1 | `pnpm check:test-catalog` | OK, 3806 test files in 66 groups |
| 1 | `pnpm check:module-cycles` against `402992cdf6` | exit 0, no new pair of folders that import each other; 3 review findings, the same 18 edges as IMP-44: accepted, as in implementation and code review |
| 1 | `pnpm check:contract-dist` | Not needed: no contract package changed on either side |
| 2 | Both-sides files | generated types by `codegen:check` and both typechecks; the two documents read once, coherent |
| 3 | Ticket's built-server restart E2E `runtime-account-switch-restart-built-server` (boots the server with the incoming composition) | 2/2 passed |
| 4 | Incoming `extension-signed-catalog` E2E (boots the server with the ticket's composition) | 7 passed, 2 skipped (Linux only) |
| 5 | Environment | Not triggered: no lockfile, dependency, setup, config or Prisma change |
| 6 | Lists both sides add to | None |

Stands: every other result recorded by implementation and API/E2E. The other ticket tests drive nothing the base changed; the incoming extension unit and web tests and the interrupt-result probe use nothing the ticket changed.

- Post-integration verification result: Passed
- Handoff state current with latest tracked remote base: Yes

## Verification

- Evidence judged: Sufficient
- Evidence relied on: the execution report's proof table and cases (final confidence 95%, target met), the files below, and the post-merge rerun above. Source as reviewed at `7ffed03cd9` (pushed as `0a0106facc`); after it only one test file and ticket documents changed.

| Acceptance Criteria | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | J-01..03 `API-J-01-03-real-programs.log`; J-AGY and E2E `API-J-AGY-and-E2E-03-05.log`; `UI-02-*.png` | Real Grok, Codex and Claude programs: an agent in its turn continues once, an idle one is not woken (3/3) | Proven |
| AC-002 | J-01, J-02, J-AGY, REP-05 | Codex and Claude: an idle agent with a background command continues once | Proven |
| AC-003 | E2E-01, 02, 05, 08; `API-R2-agents-suite-final.excerpt.log` | Team and delegated cases pass, including the delegated Team's quiet member (24/24) | Proven |
| AC-004 | E2E-05, J cases | Idle agents are not woken | Proven |
| AC-005 | `API-R2-account-suites.excerpt.log`, "a message during the stop itself" | The message arrives once, for an agent and a Team member (30/30) | Proven |
| AC-006 | E2E-02, 03, 05, 06, 07, 08; UI-02 log and screenshots; post-merge restart E2E | Limit-stopped runs continue once, also after a restart; stopped ones stay stopped; "Turns started by the Switch: 2; account change notices: 2", Result: Pass | Proven |
| AC-007 | Agents suite, the sign-in cases | Sign-in by the same and by another person pass | Proven |
| AC-008 | `UI-01-*.png` and `UI-02-*.png` (15), REP-01, 15, 16 | Texts on desktop and phone, English and Chinese; only invented accounts and names | Proven |
| AC-009 | E2E-02 (first case of the restart file), `API-R2-REP-11-e2e.log` | Update restart behaves as before | Proven |

- Not proven by any stage, and not provable without the user: how each vendor treats a second real account at a switch (AC-001, AC-002). It is for his next real switch.
- Behaviour accepted by decision: after a new sign-in by the same person, if another message arrives first, the line about stopped background tasks is missing (`DEC-005`).
- REP-16 phone probe: verdict "Fail" from its teardown only, 15/15 cases pass, the same on the base (FU-008).
- More evidence requested: None
- User check needed: No

## Release Decision

- Decision: No release
- Decided by: the release guide's default; the user has not asked for one

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Result: Updated
- Docs updated by delivery: `GLOSSARY.md`, `autobyteus-web/docs/settings.md`

## Ticket State Transition

- Ticket moved to `tickets/done/switch-continues-agents-959`: Yes
- Archived ticket path: `tickets/done/switch-continues-agents-959/`

## Repository Finalization

- Bootstrap context source: `solution-handoff.md` (`personal` on `origin`)
- Ticket branch: `codex/switch-continues-agents-959`
- Ticket branch commit / push: `0043fc3474`, pushed. Before the push, on that commit: Secret Gate passed (32 commits), privacy check passed, `check:module-cycles`, licensing and hygiene passed
- Finalization target: `origin` `personal`
- Target advanced after verification: No (`402992cdf6`)
- Merge into target / push: `86f6cdb73d` (`--no-ff`, tree identical to the ticket branch, Secret Gate passed again on 33 commits), pushed to `personal`; no pipeline was triggered
- User's checkout (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`): updated by fast-forward from `22fb84a7f5` to `86f6cdb73d`; its 55 uncommitted entries unchanged. Updated again after this record commit
- Repository finalization status: Completed

## Release / Publication / Deployment

- Applicable: No
- Result: Not required
- Release notes handoff: `release-notes.md` is ready for a later release

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/switch-continues-agents-959`
- Worktree removed and pruned: Completed. It held only build and test output beyond the tracked files
- Local branches `codex/…` and `finalize/…`: deleted
- Remote ticket branch: deleted, `ls-remote` shows none
- Left in place: the other roles' test scratch in `/tmp` (`959-api`, `check-logs-959`, `959-*.txt`, `p959-*.log`)
- Listed applications (`autobyteus-lead-radar`, `autobyteus-proofline`): neither uses the removed switch field

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: Not affected (one new file per stopped failure; no stored shape changes, no migration)
- Delivery action required: None
- A desktop app older than its node can no longer switch accounts there (the switch answer lost `workingAgentsStopped`, design decision). Named in `release-notes.md`. Read from the code and design, not run.

## Verification Checks

See the rerun plan above.

## Rollback Criteria

Revert the merge commit on `personal` if agents continue that should not (stopped by the person, idle, or an application's), or if a continuation repeats. No stored data needs converting back; the new `stopped_turn_failure.json` files are ignored by older code.

## Final Status

- Verification complete: Yes
- Repository finalization complete: Yes
- Release/deployment: Not required
- Cleanup: Completed
- Unresolved blocker: None
- Successful terminal package eligible for return: Yes
- Terminal package sent to the Solution Designer: sent after this record commit
