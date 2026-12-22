# Delivery / Release / Deployment Report — runtime-accounts-498

## Release / Publication / Deployment Scope

Delivery round DR-002: finalization into `personal` and the beta `v1.5.20-beta.8`. No stable release, no deployment.

## Project Release Guide

- Release guide path and revision: `RELEASE.md`, last changed in `a8485b2853` (the merged state)
- Deviations from the guide and why: `origin` on this computer is an SSH host alias, which the release helper's and the trust check's official-remote test refuse. Both ran with a process-only Git rewrite of that alias to the official HTTPS URL; the remote configuration was not changed.
- Proposed guide fixes: none

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal`
- Latest tracked remote base reference checked: `13c0022855` (fetched again immediately before the push)
- Base advanced since bootstrap or previous refresh: `Yes` (autobyteus-896, phone Team member change)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed` (ticket files committed before the merge)
- Integration method: `Merge` (`5f5712e902`; no file resolved by hand)
- Integration result: `Completed`
- Rerun plan for the integrated base commits: below; written before running
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

### Rerun plan

The base brought web phone files and docs only; the one file both sides changed is the web `settings.md`.

| Command | Why | Result |
| --- | --- | --- |
| `check_licensing.py`, `check_repository_artifact_hygiene.py`, `pnpm check:test-catalog` | Repository gates on the merged tree | Passed |
| `pnpm check:module-cycles` (base `13c0022855`) | Folder structure of the merge | Passed: no new reciprocal pair, the same 5 advisories |
| Server and web `typecheck` | Both sides in one build | Passed: 0 production errors; test errors at baseline |
| Web `codegen:check` | Shared GraphQL types | Passed |
| The base's new `MobileRunSettings` specs | The incoming change | Passed: 2 files, 20 tests |
| Server build, `build:mobile-web`, phone probe MSP-83-1 to 6, 729-1, 896-1 to 3 | The phone page over this server | Passed, all 10 cases |

Everything else was tested on an unchanged side and stands. Run record: `evidence/DR-002-rerun.txt`.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's proof and cases (API-REV-003 to API-REV-005, final confidence 96.7% against a 95% target), the test-code review (CRR-015), the check on the user's real accounts (DEC-009)

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, 002 | `API-10-real-programs.txt`, `API-09w-page.txt`, `API-09w-stopped.png`, `DEC-009-real-accounts-with-fix.txt` | All four vendors accept a second account; accounts told apart, the one in use marked | Proven |
| AC-003, 009, 015, 016 | `API-12s-linux.txt`, `API-05-switch-suites.txt`, `API-09w-page.txt`, `DEC-009-real-accounts-with-fix.txt` | Add, Use, logout and Remove pass; Remove (step 6) ok for all four on real accounts | Proven |
| AC-004, 005, 006, 014 | `API-05-switch-suites.txt`, `API-05a-fixed.txt`, `API-10-real-programs.txt`, `API-09w-continued.png`, `DEC-009-real-accounts-with-fix.txt`, `API-REV-005-repository.txt` | Agents stop at a Switch and continue from the journal on the second real account; a stopped Claude command reads as interrupted 6 of 6; the fix's cases are red without it | Proven |
| AC-007, 008 | `API-09w-page.txt`, `API-09w-continued.png` | Limit card names each account; Switch and Continue go on | Proven |
| AC-010, 011 | `API-12s-linux.txt`, `API-05-switch-suites.txt`, `API-09w-page.txt` | An expired sign-in never switches | Proven |
| AC-012 | `API-10-journey.ts`, `API-10-codex-claude.ts`, `API-10-real-programs.txt` | The added account's turn holds the person's instruction, skill and settings links | Proven |
| AC-013 | `API-04-background-relay.txt` | Relayed rows return state only, no Add | Proven |
| Antigravity real program | `DEC-009-real-accounts-with-fix.txt` | With full paths all ok on the real account; with a relative folder `agy` 1.6.2 writes in the run's own folder (FU-014), with or without this change | Proven on macOS (DEC-004 settled there) |

- More evidence requested: `None`
- User check needed: `No` further. The check was done with the user (DEC-009), steps 1 to 6 for all four.
- Not Tested, as the user was told (DEC-011): step 7 (adding an account already in the list) and step 8 (no company workspace). Also not tested: how a sign-in ages over days; Windows, Intel and signed builds, which only the release pipeline builds. Linux was not rerun after IR-012.
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Beta`
- Decided by: the user, 2026-12-22: "This ticket needs to release a beta" (DEC-011, QR-003), relayed by the Solution Designer. No stable release.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`

## Repository Finalization

- Ticket branch commit result: `Completed` (tip `9cf1c903ad`)
- Ticket branch push result: `Completed` (`origin/codex/runtime-accounts-498`)
- Finalization target: `origin` / `personal`
- Merge into target: `Completed`, `483ee8f867` (`--no-ff`, tree identical to the ticket branch)
- Target push: `Completed`, `13c0022855..c13b29eb61`
- User's checkout: `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`, on `personal` with no local commits, fast-forwarded `13c0022855` to `c13b29eb61`; its uncommitted files are unchanged. This record's commit follows by the same fast-forward after its push.
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes` (beta)

### Terms and checks before tagging

- QR-002, providers' terms re-read 2026-12-22: nothing now forbids several accounts or a manual switch (`evidence/terms-recheck-2026-12-22.md`; the OpenAI Terms of Use and xAI AUP pages refused a direct read, so search results only for those two).
- Desktop signing readiness: passed (witness `v1.5.20-beta.7`, signing code `2be8978256`).
- Extension and application catalogues: keys match the repository; signed files present; built-node application verification `verified`, 2 entries.
- On the merged state `483ee8f867`: install with frozen lockfile, server prebuild, licensing, artifact hygiene, Secret Gate over `v1.5.20-beta.7..HEAD` (105 commits): all passed. The gate passed again over the tagged commit (106 commits) and over `origin/personal..HEAD` (96 commits).
- `release_smoke.py` on `483ee8f867`: PASS, 15 of 15 rows (claude, codex, grok 2.0.25, antigravity, autobyteus; models haiku, gpt-5.6-luna, grok-4.7; Grok real CLI 1.0.116 and 2.0.25 against a local model).
- Separate signed-in Grok 2.x check: passed (Grok 2.0.25, 1 passed). Grok plan headroom: PASS before and after; on-demand did not increase. Verdicts only; no account values recorded.

### Release

- Release commit: `c13b29eb61` (only `autobyteus-web/package.json`, `1.5.20-beta.7` to `1.5.20-beta.8`); annotated tag `v1.5.20-beta.8`
- Release notes: generated, as the guide sets for a beta. No ticket since `v1.5.20-beta.7` asks users to act. `release-notes.md` is kept for the next stable release.

### Pipelines (tag push 08:20 UTC, 2026-12-22)

| Workflow | Run | Result |
| --- | --- | --- |
| Android APK Release | 51009464649 | Success, attempt 1 |
| Server Docker Release | 51009464661 | Success, attempt 1 |
| Desktop Release | 51009464631 | Success, attempt 2 |
| iOS App Store Connect Release | 51009464712 | Success, attempt 2 |

Failed jobs, both **the platform's**; no step of ours ran:

| Job | Log line | Action | Result |
| --- | --- | --- | --- |
| Desktop, Build macOS ARM64 (cancelled 08:37 UTC) | "The job was not acquired by Runner of type hosted even after multiple attempts" | `gh run rerun 51009464631 --failed` once the run had finished | Passed; publish job succeeded 09:24 UTC |
| iOS, Archive And Upload To App Store Connect (cancelled 09:15 UTC) | Same line; no step ran, so nothing was uploaded | `gh run rerun 51009464712 --failed` | Passed; "UPLOAD SUCCEEDED with no errors" at 09:30 UTC |

The tag was not moved or deleted.

### Published

- https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.8: pre-release, not draft, 30 files (27 plus the WSL archive's `.json` and two parts). GitHub "Latest" stays `v1.5.19`.
- The four `latest*.yml` (09:24 UTC) are newer than all six `autobyteus-server-*` files (08:33 UTC) and name `1.5.20-beta.8`.
- Docker Hub `autobyteus/autobyteus-server`: `1.5.20-beta.8` and `:beta` share one digest (amd64, arm64); `:latest` unchanged (`1.5.19`).
- TestFlight: `1.5.20` build 418 uploaded (Delivery UUID `6e2f22f1-2f45-4607-966e-1bb4d6c889d0`). App Store Connect processing was not checked.
- Deployment or rollout: none beyond the publication.

## Post-Finalization Cleanup

- Done: untracked `*/dist/` build output in the ticket worktree removed before tagging; merged remote branch `codex/runtime-accounts-498` (tip `9cf1c903ad`, an ancestor of `personal`) deleted; no process of delivery's left running; the Grok check's temp folder and the private plan answers deleted.
- After this record's commit: ticket worktree removed, local branches `codex/runtime-accounts-498` and `finalize/runtime-accounts-498` deleted, delivery's work folder `/tmp/deliv498.Uvn8RK` removed. Confirmed in the `Delivery Completed` message.
- Left alone, not delivery's: `/tmp/cr498r4`, `/tmp/ra498`, and the keychain entry below.

## Escalation / Reroute

- Classification: none

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: directly usable, no migration (execution report, Persisted data)
- Delivery action required: `None`

## Notes For The Record

- `investigation-notes.md` (line 172) names other products as members of a provider's sign-in partner programme. It is committed and pushed with the ticket. It does not name any of them as a source of the work, so history was not rewritten.
- `alex@gmail.com` and `alex@company.com` in the ticket are invented sample values. No real email is in the ticket or the diff.
- A sign-in entry of a lost test instance's Claude account is still in the test computer's macOS keychain; deleting it waits for the user's word.
- FU-014 (Antigravity 1.6.2 relative paths) affects users with or without this change; sent as urgent by the Solution Designer.

## Rollback Criteria

The beta reaches only desktop installs with **Receive beta updates** on. Per the guide: revert merge `483ee8f867` on `personal` and cut a new release, or fix forward in the next beta; desktop updates never downgrade, and a published tag is never moved or deleted. The change has no app-data migration.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes` (beta `v1.5.20-beta.8`)
- Applicable safe cleanup complete or not required: `Yes`, with the steps after this record's commit as listed above
- Unresolved blocker: none
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after this record is pushed
