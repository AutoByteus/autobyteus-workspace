# Delivery / Release / Deployment Report: autobyteus-979

## Release / Publication / Deployment Scope

Finalize into `personal` on `origin`. No release, publication or deployment. Size Medium, architectural risk High, route: independent reviews.

## Project Release Guide

- Release guide path and revision: `RELEASE.md`, last changed in `31fc108e61` (arrived with the base merge)
- Deviations from the guide and why: none
- Proposed guide fixes: none

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: Updated
- Delivery revision record: `delivery-revision-record.md`, `DR-001`

## Identity Fix Before The First Push

- Found by the privacy check on `origin/personal..HEAD`: the committer of `227e762878` carried this computer's address.
- Action: that one field became the commit's author identity (`solution-designer@localhost`). The branch was on no remote.
- Checked: 25 commits before and after; trees, authors, dates and messages identical; one committer differs; the IDs of 21 commits changed. Privacy check then passed (0 non-`@localhost` identities of 50); Secret Gate passed.
- Addresses in added lines: only invented test domains and the `anthropic.com` co-author lines; organization names in evidence are invented or redacted (QR-002).
- Effect: the reports' commit IDs are the old ones. Map: `evidence/DEL-commit-id-map.txt`.

## The Outdated Application Test (FU-002)

Fixed in this ticket, test code only, in commit `ba051d7d96`, pushed as `0c879adaaf`: the two expectations follow autobyteus-97's binding rule, and each case removes its added account also when it fails. It passed again after the merge (in the 28/28 below).

## Initial Delivery Integration Refresh

- Bootstrap base reference: `0101ce414a`
- Latest tracked remote base checked: `origin/personal` `23ac2b2fac`
- Base advanced since bootstrap: Yes, 31 commits (release v1.5.21 and autobyteus-204, which retires old data migrations)
- New base commits integrated into the ticket branch: Yes
- Local checkpoint commit: Completed (`929f12e5d1`, the reviewer's files)
- Integration method: Merge (`8569510320`), no conflicts
- Delivery edits started only after integrated state was current: Yes (the reviewer's files and the identity fix came before the merge)

### Rerun plan and results (2026-12-27, on `8569510320`, clean environment, one heavy job at a time)

- Merge commit `8569510320`; validated before it: `929f12e5d1` (source last changed in `7f33774440`, pushed as `3495fbd33c`).
- Own (merge base to ticket head): 94 files. Incoming: 741 files. Both: `docs/design-cases.md` only; no case number is used twice.
- Environment changes from the base: `tests/setup/prisma-env.ts` lost one call (step 5); the Prisma schema changed in a comment only; one e2e helper the ticket's tests don't import.

| Step | What | Result |
| --- | --- | --- |
| 1 | `pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-web typecheck` | exit 0 |
| 1 | `pnpm -C autobyteus-web codegen:check` (builds the server) | exit 0, `generated/graphql.ts is current` |
| 1 | `check_licensing.py`, `check_repository_artifact_hygiene.py` | exit 0 |
| 1 | `pnpm check:test-catalog` | OK, 3732 test files in 66 groups |
| 1 | `pnpm check:module-cycles` against `23ac2b2fac` | exit 0, no new pair of folders that import each other; 3 review findings, the same 7 edges as IMP-05: accepted, as in implementation and code review |
| 1 | `pnpm check:contract-dist` | Not needed: no contract package changed on either side |
| 3, 5 | The ticket's seven unit test files | passed (in the 243/243 below) |
| 3, 5 | The ticket's server E2E: `runtime-account-switch-by-agent` (3 files), `runtime-account-switch-restart-built-server`, `application-account-switch` | 28/28 passed; the asking agent was continued after 60429 ms |
| 4 | Incoming `server-runtime-app-data-migration-gate` unit test (names the composition) and all of `tests/architecture` (reads source by path) | passed (243/243 in 28 files with the ticket's unit files) |
| 6 | Lists both sides add to | Only design case numbers; none collide |

Stands: every other result recorded by implementation and API/E2E. The incoming data-migration and upgrade tests passed on their own base; the ticket's one-line composition change is reached only by an account switch.

- Post-integration verification result: Passed
- Handoff state current with latest tracked remote base: Yes

## Verification

- Evidence judged: Sufficient
- Evidence relied on: the execution report's proof table and cases (final confidence 95%, target met), the files below, and the post-merge rerun above.

| Acceptance Criteria | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `API-E2E-01-07-final.log`, J-01..04, J-05, J-06 | Built server lists by account; real Codex, Claude, Grok and Antigravity programs list, switch and answer; a real model listed without switching, then switched on request; the real accounts read, list unchanged | Proven |
| AC-002, QR-001 | `available-agent-runtimes-accounts.test.ts` (rerun) | A signed-out or unreadable account says so alone; a hung program ends within the caps | Proven |
| AC-003 | E2E, listing and switch case; J-01..04; E2E-03 | A node whose page was never opened switches; working runs continue | Proven with stand-ins and real programs on invented accounts |
| AC-004 | E2E-01, 02 and the own-runtime case; J-01..04 | The asking agent gets the result, ends its turn, and its next message runs on the new account | Proven |
| AC-005 | E2E-04, 05, the Codex failed-turn case; `CRR-002-claude-asking-agent-at-limit.txt` | Continued once after one minute, after a background command, and after a failed turn (Codex and Claude) | Proven |
| AC-006 | `switch-agent-runtime-account-tool.test.ts` (rerun); one refusal on the built server | Refusals change nothing and give the reason | Proven |
| AC-007 | Same unit file; E2E-07; J-01..04 | Only agents whose definition lists the tool have it; the text says when it may be used | Proven |
| AC-008 | Unit "names no account and reads no other account"; `API-REP-05`, `API-REP-06` | 176 and 113 tests passed; an agent without the switch tool is told no account | Proven |

- Only the user can check (part of AC-003): a switch of his real accounts through an agent. His accounts may only be read. It is the page's Switch underneath. The handoff asks for no check before delivery, and none is needed to finalize.
- Not checked by any stage: Windows, Linux, Intel Macs, the Docker node-installs test.
- More evidence requested: None
- User check needed: No

## Release Decision

- Decision: No release
- Decided by: the release guide's default; the user has not asked for one
- Before a release that carries this ticket: read the providers' terms again (QR-003)

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Result: Updated
- Docs updated by delivery: `autobyteus-server-ts/docs/modules/restart_resume.md`, `autobyteus-web/docs/settings.md`

## Ticket State Transition

- Ticket moved to `tickets/done/account-usage-switching-979`: Yes
- Archived ticket path: `tickets/done/account-usage-switching-979/`

## Repository Finalization

- Bootstrap context source: `solution-handoff.md` (`personal`)
- Ticket branch: `codex/account-usage-switching-979`
- Ticket branch commit / push: `eaf3885753`, pushed. Before the push, on that commit: Secret Gate passed (27 commits), privacy check passed, `check:module-cycles`, licensing and hygiene passed
- Finalization target: `origin` `personal`
- Target advanced after verification: No (`23ac2b2fac`)
- Merge into target / push: `ac4d0a881c` (`--no-ff`, tree identical to the ticket branch, Secret Gate passed again on 28 commits), pushed to `personal`; no pipeline was triggered
- User's checkout (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`): updated by fast-forward from `23ac2b2fac` to `ac4d0a881c`; its 57 uncommitted entries unchanged. Updated again after this record commit
- Repository finalization status: Completed

## Release / Publication / Deployment

- Applicable: No
- Result: Not required
- Release notes handoff: `release-notes.md` is ready for a later release

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/account-usage-switching-979`
- Worktree removed and pruned: Completed. It held only build output, generated types and test data beyond the tracked files
- Local branches `codex/…` and `finalize/…`: deleted
- Remote ticket branch: deleted, `ls-remote` shows none
- Left in place: the other roles' test scratch in `/tmp` (`979-*`, `strip979.py`)

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: Not affected (`accounts.json` is written as by the page's Switch)
- Delivery action required: None

## Verification Checks

See the rerun plan above.

## Rollback Criteria

Revert the merge commit on `personal` if an account changes without the user's word, an account's email reaches a log or a peer, or an agent is not continued or is continued twice. No stored data needs converting.

## Final Status

- Verification complete: Yes
- Repository finalization complete: Yes
- Release/deployment: Not required
- Cleanup: Completed
- Unresolved blocker: None
- Successful terminal package eligible for return: Yes
- Terminal package sent to the Solution Designer: sent after this record commit
