# Delivery / Release / Deployment Report — autobyteus-732 (application full-mode exit)

## Release / Publication / Deployment Scope

- Scope: verify and finalize the ticket on `origin/personal`. No release, tag, publication or deployment (see Release Decision).
- `task_size`: `Large`; `architectural_risk`: `High`; route: `Code Review`.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as on `origin/personal` @ `aabfedf64a` (read after the base was merged). Finalization target section, Secret Gate, Checks Before Tagging (hygiene and licensing, which finalization also runs), "Before the merge, delivery audits; it does not redo", Application SDK packages (Dry run), Rollback.
- Deviations from the guide and why: `None`. The release gates "Release smoke check", "Extensions catalog check" and "Applications listing check" are the release's own and apply to a tag; no tag is made.
- Proposed guide fixes, and whether the user agreed: `None`.
- Two facts a future release must carry, recorded here and in `handoff-summary.md`: (1) the release script's `migrations:record-released` will record the new migration `20261204_application_short_folders` in `released-migration-order.json`; (2) the contracts package source changed (`ApplicationLaunchConfigurationView.defaultWorkspaceRootPath`), so an Application SDK release's minimum AutoByteus version will be the first `v*` release that contains this ticket.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: `docs-sync-report.md` and `release-notes.md` are in the same folder.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `0ce9abfd1c`; merged during the ticket at `b441ecbb5c` (`890ce40213`).
- Latest tracked remote base reference checked: `origin/personal` @ `aabfedf64a` (fetched 2026-12-06 09:56 CET).
- Base advanced since bootstrap or previous refresh: `Yes` (2 commits: `a650d25c4b` the beta.11 version bump, `aabfedf64a` the beta.11 record with its `RELEASE.md` correction and the ticket `tickets/done/release-lan-self-admission/`).
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed` (`e60ee1caf5`: the reviewers' and the Solution Designer's uncommitted ticket documents; before it, API/E2E's branches `-r3` and `-r4` were fast-forwarded in, head `f4863b4852`)
- Integration method: `Merge` (`git merge --no-ff origin/personal`, `5cbbabf281`, clean, no conflicts)
- Integration result: `Completed`
- Rerun plan for the integrated base commits (merged `5cbbabf281`; validated before it: `f4863b4852`, product code `aef781e599`, then `e60ee1caf5` documents only). Inputs: `evidence/delivery/rerun-plan-inputs.txt`, `incoming-changed-files-b441ecbb5c-to-aabfedf64a.txt`, `own-changed-files-vs-base-b441ecbb5c.txt`. The base changed two files outside `tickets/`: `RELEASE.md` and `autobyteus-web/package.json` (only the `version` line). The ticket changed 288 files. The one shared path is `autobyteus-web/package.json` (ticket: the script list; base: the version line).

  | Group | What it covers | Result |
  | --- | --- | --- |
  | 1. Cheap whole-tree checks | Typechecks, builds, codegen, contract dist, registry order: nothing reaches them (no source, test, lockfile, contract, migration, generated or configuration file changed on the base side; a version string and a guide text). Not rerun. The checks finalization runs on the merged tree: `python3 scripts/check_licensing.py` (exit 0, 9345 files), `python3 scripts/check_repository_artifact_hygiene.py` (exit 0, 113 291 files), Secret Gate `scripts/check_secrets.sh origin/personal..HEAD` (PASS, 37 commits) | Passed (`evidence/delivery/licensing-check.txt`, `hygiene-check.txt`, `secret-gate-ticket-range.txt`) |
  | 2. Tests of hand-resolved files | None: the merge was clean | Not needed |
  | 3. The ticket's own tests whose code, fixtures or data the base changed | Only `autobyteus-web/package.json`: the merged file parses, shows `1.5.15-beta.11`, has `test:e2e:application-full-mode` and no `test:e2e:application-setup-header`. No test reads that version (`git grep`: its readers are the release workflows, the release script, the Dockerfile, `prepare-server.mjs` and the release-script tests; the one architecture test that names the file writes its own fixture) | Passed (checked); nothing to rerun |
  | 4. Incoming tests that exercise code the ticket changed | The base added or changed no test file | Not needed |
  | Stands | Every earlier result: IMP-01…IMP-37, API-01…API-40, ARC, the upgrade E2E, AF-002, the phone probe, F-01, the Electron journey | Stands |

- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes` (docs sync started after `5cbbabf281`)
- Handoff state current with latest tracked remote base: `Yes` at the time of writing; refetched again before each push (see Repository Finalization).
- Blocker: none.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (round 4, `API-REV-004`): result `Pass`, final confidence 95%, every critical acceptance criterion directly proven, no category below 90%; the execution report's Acceptance-Criteria Proof and Cases; `api-e2e-test-review-report.md` (CRR-008 `Pass`: AT-01 and AT-02 resolved, 12 durable test paths reviewed); `code-review-report.md` (CRR-006 `Pass`, 9.5/10; C-14 not blocking); the integrated-state rerun plan above. What was mocked: a scripted Antigravity CLI stands in for a model; a fixture application (`configuration-probe`, with a counter page and a job worker) stands in for Lead Radar and Proofline. What was not tested is listed in `handoff-summary.md`.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (bar, beside the navigation, Full screen, narrow window) | FM-01…FM-10 (`round-4/at01-run2/result.json`, `FM-05-full-screen.png`, `FM-10-390-bar.png`); API-34 (`round-3/api34/workspace-responsive-probe-summary.json`); API-40 (`round-3/api40/main-01-entered.png`) | `result.json` `"result": "Pass"`, cases FM-01…FM-11, `"browserErrors": []`, `"unexpectedBrowserErrors": []`. The pictures: Electron shows the app beside the full navigation under a slim bar (tile, name, Full screen, ⋯); `FM-05-full-screen.png` shows the app alone with one floating AutoByteus button (green dot) in the top-right corner and the page's typed text kept; at 390 px (`FM-10-390-bar.png`) the strip stays and the bar fits on one line (name, "● 1", Full screen, ⋯). The responsive summary: `"ok": "Pass"`, `application-entered-route-700x700` `"failures": []` | Proven |
| AC-002 (leave and return, job continued; Back to AutoByteus) | API-40 `main-result.json`, `main-03-returned.png`; FM-03, FM-05 | After 65 s on another screen: `"sameFrame": true`, same `loadId` `vzu6cchp1xg`, note `typed in Electron`, `scrollTop` 300, `secondsCountedWhileHidden` 65, same worker pid 75958 with ticks 0 → 262. The picture shows "Seconds counted in this page: 66" and the typed text | Proven (browser and Electron) |
| AC-003 (running marks, in every window and after a reload) | ARC-02 (`round-2/arc/ARC.log`: "the running feed lists the app on connect and on change… a wrong credential gets nothing"); FM-04, FM-07, FM-08; `main-01-entered.png`, `main-05-stop-dialog.png` | Electron: green-dot row "Configuration Probe" under Applications; the collapsed strip shows a dot on the Applications icon in the Stop-dialog picture; second-window and after-reload cases pass | Proven |
| AC-004, AC-006 (enter again, same page; Reload page, same worker) | FM-02, FM-06, FM-07, FM-09, FM-10; API-40 `reloadPage` | Electron `reloadPage`: `"newLoad": true`, same pid 75958, ticks 262 → 276 | Proven (browser; Electron for the reload) |
| AC-005 (Stop, held, Enter starts a new worker, data kept) | ARC-04, ARC-05; FM-11 (`result.json` read directly); API-40 `after-restart-result.json`, `main-05-stop-dialog.png` | FM-11: dialog text "…and its working agent stop now…"; afterwards `returnedTo "/agents"`, `frameGone true`, status `stopped`, page traffic `409`, activity `STOPPED` for the working run and `DONE` for the done run, setting `"kept through Stop"`, a new worker (pid 8056, ticks 0). Electron after a restart: `"state": "stopped"`, no running row, no chip, then a new worker (pid 78133). Caveat: the "after-stop" screenshots were taken while the dialog still read "Stopping…", so the end state is proven by the JSON, not the picture | Proven |
| AC-007 (the application page, Configure, wording, folders, settings) | FM-01 (`FM-01-application-page.png`, `FM-01-unsaved-change.png`), API-31 (`round-2/api31-cfg/result.json`), the zh-CN cases FM-09 | The page picture: "Probe Team · comes with the app" with an on/off switch, Runtime, Model, Folder "Default folder / Custom folder" with `…/applications/configuration-probe/workspace`, Settings with Save and Cancel and "Saved."; no technical details, tables or chooser | Proven |
| AC-008 / ASM-001 (isolated Electron instance of the fresh-start build) | F-01 (`round-3/f01/F-01-build-tail.log`, `verify-*.log`), API-40 (`main-result.json`, `after-restart-result.json`, the pictures) | Fresh `git clone --no-local` at `47ec00244b`, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64`: `exit 0`, a `.dmg`, `[terminal-runtime] ok: node-pty spawn probe`, the Prisma engine dir named. The journey (enter → other screens 65 s → enter again with the job still counting → Stop → restart) ends `"result": "Pass"`. The hidden page counted all 65 s | Proven |
| AC-009 (short folder, `workspace/`, `-2` on a clash) | ARC-01 (`round-2/arc/ARC.log`); FM-01 picture; API-12 `application-short-folders-upgrade-receipt.json` | `✓ ARC-01 gives an imported application its own short folder, -2 to a second package with the same ID, and runs its agents in workspace/`; the application page shows Default folder `…/applications/configuration-probe/workspace`; the upgrade receipt lists folders `configuration-probe` and `configuration-probe-2` | Proven |
| AC-010 (the upgrade, on data the base build wrote) | API-12 round 4 (`round-4/at02/API-12.log`, the receipt), round 3, round 2; AF-002 files (`round-3/af002/af002-summary.txt`) | `✓ UP-01`, `✓ UP-02`, `Tests 2 passed (2)`; receipt: three base folders (`bundle-app__configuration-probe__…`, one without a database), ledger `20261204_application_short_folders` `SUCCEEDED_WITH_WARNINGS`, `attempts: 1`, `Scanned 8; migrated 7; skipped 1; failed 0`, `referencesStillOld: 0`, `secondStartSame: true`, `base.answeredTracesAtStop [1, 1]`. UP-02: a locked folder keeps its long name with a warning, the app still enters and runs. AF-002: `application-removed-never-started-restart` 1 passed, the two startup files 4 and 6 passed | Proven |
| AC-011 (app runs hidden, Agent activity, read-only, no delete) | ARC-03, ARC-06; FM-02 (`FM-02-agent-activity.png`, `FM-09-zh-CN-agent-activity.png`); `application-run-request.e2e` | The picture: bar "1 agent working"; Agent activity lists "Probe Team Working HOLD_TURN look for leads" and "Probe Team Done hello from the probe" with the line "They aren't in your run list"; Workspaces is empty; the zh-CN picture shows the same rows with the status words 工作中 and 已完成 and the same note. ARC-06 passes (run list and Workspaces hold only the user's runs; the folder appears with the switch; no delete; ordinary after removal) | Proven |

- More evidence requested (from whom, what, result): `None`
- User check needed: `No` (nothing the evidence could not reach without the user: no real account or node was needed; the founder's own data is excluded by constraint, not by a gap)
- User check reference, when needed: `N/A`
- Accepted unverified risks with `DEC-*` IDs: `None` (the requirements doc holds no evidence decision for this ticket)
- Re-verification after later re-integration: `Not needed` so far (see Repository Finalization for any later move)

## Release Decision

- Decision: `No release`
- Decided by: the release guide's default (RELEASE.md, Release Decision: "No release… is the default when the user does not ask for one") and the Solution Designer's handoff constraint "No release". No later request. A beta is available when the founder asks.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `docs/custom-application-development.md`, `autobyteus-web/docs/application-bundle-iframe-contract.md`, `autobyteus-server-ts/docs/modules/workspaces.md`
- No-impact rationale (if applicable): `N/A`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/application-full-mode-exit-732/`

## Version / Tag / Release Commit

- None. No version bump, tag or release commit: no release.

## Repository Finalization

- Bootstrap context source: the Solution Designer's handoff and RELEASE.md (Finalization Target)
- Ticket branch: `codex/autobyteus-732-application-full-mode-exit`
- Ticket branch commit result: `Completed` (`afae291651`)
- Ticket branch push result: `Completed` (new remote branch; SDK verify run 47631377522 success)
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No`
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `Completed` (fetched twice; `aabfedf64a` unchanged)
- Merge into target result: `Completed` (`--no-ff`, `a53309f6f6`, tree equal to the ticket's)
- Push target branch result: `Completed` (`aabfedf64a..a53309f6f6`)
- User's checkout of the target branch (path): `Updated to a53309f6f6` (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`), then to the record commit; details in the Finalization Record
- Repository finalization status: `Completed`
- Blocker (if applicable): none

## Release / Publication / Deployment

- Applicable: `No`
- Method: `Project Release Guide` (finalize only)
- Method reference / command: `N/A`
- Pipelines triggered and their results: `Application SDK Release` (`verify` only; `publish` runs on a tag) after the ticket-branch push (run 47631377522, success) and after the push to `personal` (run 47631691030, success, `Verify the four packages` success, `Publish to npm` skipped, about 3 minutes). Nothing else started.

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| None | | | | |

- Published artifacts checked against what the release should produce: `N/A`
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (written for the next release: `release-notes.md`)
- Blocker (if applicable): none.

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732` (and the finalize worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/finalize-732`)
- Worktree cleanup result: `Completed`
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (`codex/autobyteus-732-application-full-mode-exit`, `finalize/autobyteus-732-application-full-mode-exit`)
- Remote branch cleanup result: `Not required` (kept)
- Blocker (if applicable): none

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

- Not used.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `release-notes.md` (user-facing; no IDs; a Rollback sentence as RELEASE.md asks for a release that carries a data migration)
- Archived release notes artifact used for release/publication: `Not required` (no release)
- Release notes status: `Updated`

## Deployment Steps

- None. This repository deploys no hosted service.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: migration `20261204_application_short_folders` (existing application folders and the run references into them; `Migration Required`); the run lookup is rebuilt (`Discard or Rebuild`); the run-binding table's `ended_as` column is `Directly Usable — No Migration`.
- Delivery action required: `None` at finalization. The migration runs at an installed node's first start of a release that contains this ticket. It has never run on real user data and was not run on a copy of it.
- Result and evidence: API-12 UP-01 and UP-02 on data written by the base build (rounds 2, 3 and 4); the migration's unit tests on synthesized fixtures (IMP-01).
- Migration completion, validation, recovery, and rollout evidence, only when `Migration Required`: a failed rename leaves that application on its old folder, working, with a warning (UP-02); a second start changes nothing (UP-01 `secondStartSame: true`). Rollback to an older build is not supported (the design says so; `release-notes.md` says so).

## Verification Checks

- Licensing, artifact hygiene (Windows-safe names, path length ≤ 200), Secret Gate: pass on the merged tree (`evidence/delivery/`). Re-run on the final tree before each push (Finalization Record).

## Rollback Criteria

- Not applicable until a release carries this ticket. When it does: code moves forward with the data; revert the merge only before any release carries it. After a release, fix forward with a newer release; an installed node's data has been converted and an older build cannot read it (RELEASE.md, Rollback).

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes` (not required: no release)
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: see the terminal message (sent after this record is pushed)
- Terminal message/reference: the `send_message_to` to `/solution_designer` that follows this commit

## Finalization Record

- Verification: from the evidence, before any push (Verification section). No user check.
- Ticket moved to `tickets/done/application-full-mode-exit-732/` in the ticket commit `afae291651` (before the push).
- Ticket branch `codex/autobyteus-732-application-full-mode-exit`: committed `e60ee1caf5` (the reviewers' documents), merge `5cbbabf281` (`origin/personal` @ `aabfedf64a`), `afae291651` (docs sync, delivery documents, archive). Secret Gate `origin/personal..HEAD` PASS (38 commits); hygiene and licensing exit 0.
- Ticket branch push: `git push origin afae291651:refs/heads/codex/autobyteus-732-application-full-mode-exit` (a new remote branch; it did not exist). The push started `Application SDK Release` (its paths match the changed SDK files; RELEASE.md's Dry run): run 47631377522, `Verify the four packages` success, `Publish to npm` skipped, 2 m 58 s (`evidence/delivery/sdk-verify-runs.txt`). It ran before the merge.
- Target moved after verification: `No`. `git fetch origin personal` right before the merge and again right before the push: `aabfedf64a` both times, contained in the ticket branch. No re-integration, no second rerun plan.
- Finalize branch `finalize/autobyteus-732-application-full-mode-exit` (a separate worktree) from `origin/personal` @ `aabfedf64a`; `git merge --no-ff afae291651` → `a53309f6f6`. The merge tree equals the ticket tree (`75055ebceef4b4b3a050e29a2eb72e41c68b2b28`). Secret Gate on the merged state PASS (39 commits), hygiene exit 0, licensing exit 0 (`evidence/delivery/*-merged-state.txt`).
- Push of the target: `git push origin HEAD:personal`: `aabfedf64a..a53309f6f6`. The push started `Application SDK Release` again, on `personal`: run 47631691030, success, `Verify the four packages` success, `Publish to npm` skipped, about 3 minutes. No other workflow's path filter matches this push (`docker-launcher-windows` and `private-network-windows` filter on files this ticket does not touch; the release workflows run on tags).
- Record commit: this Finalization Record, `delivery-revision-record.md` and `handoff-summary.md`, documents only, on top of `a53309f6f6` (hash in the terminal message; a documents-only push to `tickets/` matches no workflow filter).
- User's checkout (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`): on `personal`, no commit the remote lacks, none of its 6 modified or 42 untracked entries touched by the incoming files (compared by path): `git merge --ff-only origin/personal` → `a53309f6f6`. Fast-forwarded again to the record commit after it was pushed.
- Cleanup: the ticket worktree (clean: only ignored build output and untracked `dist/` folders, no process, local tip equal to the remote branch) and the finalize worktree removed; local branches `codex/autobyteus-732-application-full-mode-exit` and `finalize/autobyteus-732-application-full-mode-exit` deleted; the remote branch `codex/autobyteus-732-application-full-mode-exit` stays. API/E2E's local branches `codex/autobyteus-732-api-e2e`, `-r2`, `-r3`, `-r4` are its own (all contained in the ticket branch) and were left. `/tmp/del732` removed by its exact name. No background task of mine is running.
- Repository finalization status: `Completed`.
