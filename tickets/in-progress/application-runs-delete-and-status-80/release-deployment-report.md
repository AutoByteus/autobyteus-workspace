# Delivery / Release / Deployment Report — autobyteus-80

## Release / Publication / Deployment Scope

- Package: `application-runs-delete-and-status-80`, Project Task `autobyteus-80`; `task_size` `Large`, `architectural_risk` `High`, route `Reviewed`.
- Repositories: AutoByteus (`AutoByteus/autobyteus-workspace`, target `personal`) and Lead Radar (`AutoByteus/autobyteus-lead-radar`, target `main`).
- This round (DR-001): verification, base refresh, docs sync and the platform merge into `personal`. The releases DEC-004 orders (AutoByteus beta → SDK 0.1.3 → Lead Radar merge) are later rounds, each public step confirmed with the user right before it happens. The ticket therefore stays in `tickets/in-progress/`, and the worktree and branches are kept.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` on `origin/personal`, last changed by `f40cb87d18` (2026-12-07), read at `4c02f94631`.
- Deviations from the guide and why:
  - The ticket worktree is `/home/autobyteus/workspace/autobyteus-80` and its branch is `autobyteus-80-application-run-lifecycle` (bootstrap), not `codex/<ticket>`. The branch has `pushRemote = no_push`, so it is pushed by name.
  - The user's main checkout here is `/home/autobyteus/workspace/autobyteus-workspace` (Linux), not the macOS path the guide names.
- Proposed guide fixes: `None`.

## Handoff Summary

- Handoff summary artifact: `tickets/in-progress/application-runs-delete-and-status-80/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: written after the base refresh and its checks.

## Initial Delivery Integration Refresh

- Bootstrap base reference: merge base `dc9113da0e` (ticket head `fc7ef334b6` before delivery)
- Latest tracked remote base reference checked: `origin/personal` `4c02f94631` (fetched 2026-12-09 ~16:00Z)
- Base advanced since bootstrap or previous refresh: `Yes` (4 commits: autobyteus-757's two README merges)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (no uncommitted ticket files; only the untracked `dist/` builds, which are never committed)
- Integration method: `Merge` (`git merge --no-ff origin/personal`, merge commit `9fe7feff81`, trailer included). The first attempt stopped with `fatal: stash failed` while git refreshed the index of this large worktree, merging nothing; the retry merged cleanly.
- Integration result: `Completed`, no conflicts
- Rerun plan for the integrated base commits (TESTING.md "Rerun by impact", after a base refresh):
  - own: `git diff --name-only dc9113da0e fc7ef334b6` (the ticket's files, 251 outside `tickets/`); incoming: `git diff --name-only fc7ef334b6 9fe7feff81` = `README.md`, `docs/images/readme/agent-team-run.png`; both: none.
  - 1. Cheap gates: both typechecks (DEL-01, DEL-02). `codegen:check` not needed (no GraphQL operation or `generated/` change on the incoming side; the ticket's own run is in IMP-02); `check:contract-dist` not needed (no contract package changed by the incoming side).
  - 2. Tests of both: none. 3. Own tests exercising an incoming file: none (documents only). 4. Incoming tests exercising a ticket file: none (the incoming side has no tests). 5. Layer changes: none (documents only). 6. Shared lists: none.
  - Standing checks before any merge into `personal` (the project manager's rule): the whole `tests/architecture` folder (DEL-03), the `scripts/tests` Python family (DEL-04) and the two Dockerfile checks (DEL-05, DEL-06; the ticket adds no workspace dependency, run anyway as part of the family). Licensing (DEL-07), hygiene (DEL-08), Secret Gate (DEL-09).
  - Everything else stands with the commit it passed on (API/E2E's execution report, cases on `db89ac26d3` and round 2 on `5d4ed954e3`/`961567b`).

| Step | Command | Commit | Result | Evidence |
| --- | --- | --- | --- | --- |
| DEL-01 | `pnpm -C autobyteus-server-ts typecheck` | `9fe7feff81` | Pass: production 0; test-file 871 in 284 files (baseline 871 in 284) | `evidence/DEL-01-server-typecheck.log` |
| DEL-02 | `pnpm -C autobyteus-web typecheck` | `9fe7feff81` | Pass: production 0; test-file 85 in 35 files (baseline 85 in 35) | `evidence/DEL-02-web-typecheck.log` |
| DEL-03 | `cd autobyteus-server-ts && pnpm exec vitest run tests/architecture --no-watch --testTimeout=60000` | `9fe7feff81` | Pass: `Test Files  16 passed (16)`, `Tests  83 passed (83)` | `evidence/DEL-03-architecture.log` |
| DEL-04 | `python3 -m unittest discover -s scripts/tests` | `9fe7feff81` | 278 tests, 1 failure, 3 skipped: `test_targeted_destroy_reports_partial_cleanup_when_state_delete_fails` (it makes a folder read-only with `chmod 0o500` and expects the delete to fail; this container runs as root, uid 0, which ignores that mode). Host-only, seen on earlier tickets in this container; the ticket changes nothing under `scripts/` or the docker files | `evidence/DEL-04-scripts-tests.log` |
| DEL-05 | `python3 -m unittest discover -s scripts/tests -p 'test_install_from_lockfile.py'` | `9fe7feff81` | Pass: 8 tests OK | `evidence/DEL-05-docker-install-from-lockfile.log` |
| DEL-06 | `python3 -m unittest discover -s scripts/tests -p 'test_docker_build_context_sources.py'` | `9fe7feff81` | Pass: 9 tests OK | `evidence/DEL-06-docker-build-context.log` |
| DEL-07 | `python3 scripts/check_licensing.py` | `9fe7feff81` | Pass: "Licensing is consistent." (9468 tracked files) | `evidence/DEL-07-licensing.log` |
| DEL-08 | `python3 scripts/check_repository_artifact_hygiene.py` | `9fe7feff81` | Pass (longest tracked path 200 characters, the limit, from an older ticket) | `evidence/DEL-08-hygiene.log` |
| DEL-09 | `scripts/check_secrets.sh origin/personal..HEAD` (before the first push of the ticket branch) | `9fe7feff81` | Pass: 58 commits, "no secrets found" | `evidence/DEL-09-secret-gate.log` |
| DEL-10 | SDK dry run: push of the ticket branch, `release-application-sdk.yml` run `48345412009` (`verify`; RELEASE.md "Dry run", the change touches `autobyteus-application-sdk-contracts/src`) | `9fe7feff81` | Pass: run `48345412009` on `9fe7feff81`, job "Verify the four packages" success, "Publish to npm" skipped (branch run) | `evidence/DEL-10-sdk-verify-run.txt` |

- Post-integration verification result: `Passed` (the one `scripts/tests` failure is the root-only host limit above)
- Delivery edits started only after integrated state was current: `Yes` (docs edits after `9fe7feff81`)
- Handoff state current with latest tracked remote base: `Yes` at `4c02f94631`; re-checked before the merge into `personal` (Repository Finalization)
- Blocker: None

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-002: Acceptance-Criteria Proof, Cases, scorecard 94.6%), `api-e2e-test-review-report.md` (CRR-007 Pass), the evidence files below (opened and the named lines read), `implementation-handoff.md` Checks Run for the reused cases, and the rerun plan above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-80-01/02/03 `evidence/API-80-01-07-search-deletion.txt:11-13`; UI-80-01 `UI-80-lead-radar-ui-suite-full.txt:46,58`; LIVE-01 | ✓ done, failed and stopped searches go with leads, drafts, companies, Tavily rows and run everywhere; button states `Deleting…\|disabled` then `Delete\|enabled`; Cancel case passes | Proven |
| AC-002 | API-80-05 `API-80-01-07-search-deletion.txt:14`; UI-80-01 | ✓ running search stopped, then deleted; late reply brings nothing back | Proven |
| AC-003 | AE-R02 (IMP-08 unit `tests/search-deletion-service.test.ts`), API-80-01's second delete | no-run branch in unit tests; on a node, a repeated delete changes nothing | Proven (non-critical) |
| AC-004 | API-80-06 `R2-ARD-01-03-API-80-06-rerun.txt:25,29`; IMP-08 | refusal `status 500` whose detail names the held run `lead_radar_af94af0e…`; `1 passed`; search kept, retry completes | Proven |
| AC-005 | API-80-01/05, ARD-01 `ARD-01-04-application-run-deletion.txt:45-49`, ARD-03, UI-80-02 | `"folders": []`, `"listedTeam": false`, `"inActivity": false`, `"inMemory": false`; Agent activity re-read after delete | Proven |
| AC-006 | ARD-02 (round 2 `R2-ARD-01-03-API-80-06-rerun.txt:15`, with the 1.5 s settle) | `Tests 3 passed \| 1 skipped`; before/after snapshots equal | Proven |
| AC-007 | API-80-07 `API-80-01-07-search-deletion.txt:16`; UI-80-02 `UI-80-lead-radar-ui-suite-full.txt:59` | `workingStatus "Agent Status: Running"`, `endedStatus "Agent Status: Offline"`, `reloadedStatus` offline; working dot `bg-blue-500 animate-pulse` | Proven |
| AC-008 | UI-80-03 `UI-80-03-brief-studio-team-view.txt:12,14,22`; ARD-03 `R2-…:19` | head: team dot pulses, member Running, then Idle live; base control: `bg-gray-400`, Offline; member's own status `"running"` | Proven |
| AC-009 | UI-80-02 (`settingsState "read-only"`), UI-80-03, WS-02 | notice, no message box, no "+", Stop on the row while working | Proven |
| AC-010 | WS-01e ARC-06 `WS-01e-applications-folder.txt:33`; AE-R01 (`application-run-visibility.integration.test.ts:158`) | refusal "This run belongs to Lead Radar. Delete it in Lead Radar, or remove the application to delete its runs." | Proven |
| AC-011 | FS-02 `FS-02-sdk-verify-fresh-clone.txt:35-43`; API-80-08; AE-03/04; developer guide (read); DEL-10 | versions consistent; packed 0.1.2 install, starter, pack, validate; Lead Radar built with published SDK 0.1.1 runs. The 0.1.3 version row is a release step (DEC-004) | Proven for this round; the version row is completed at the SDK release |
| AC-012 | AE-R01 (IMP-05 factory tests per runtime), API-80-08, UI-80-03, WS-01 IC-01, AE-03, LIVE-01b | the criterion's verification intent met; LIVE-01b: the real Codex thread gets exactly the app's tools | Proven (no live-model turn; see below) |
| AC-013 | WS-01e ARC-03/04 `WS-01e-applications-folder.txt:30-31`; AE-R01 | per-app stop and platform stop | Proven |
| AC-014 | ARD-04 `ARD-01-04-application-run-deletion.txt:178,194-195`; AOC | app echo without the restart notice, user echo with it; busy record holds the user run | Proven |
| AC-015 | AOC `AOC-application-runs-outside-collaboration.txt:41,45,49` | app member and app agent `TARGET_AGENT_RUN_NOT_ACTIVE`; control `DELIVERED` | Proven |
| AC-016 | AE-R01 (IMP-05/06), WS-01 | team follows definition for user teams; app team keeps members | Proven |
| AC-017 | AE-03 (`Tests 39 passed`), AE-04 (`pnpm start` with Brief Studio) | standalone host lifecycle | Proven |
| AC-018 | AE-R01 (IMP-03 boundary test, mutation-checked); DEL-03 | architecture folder on the merged state | Proven (non-critical) |

- Confidence: 94.6% against the 95% target, every category ≥ 93%. The gap is live-model evidence only: a Codex turn (quota spent until 2026-12-10 08:49) and a Claude turn (the vault's Anthropic key is rejected, FU-014). No criterion depends on them: AC-012 is proven by the evidence its verification intent names, and LIVE-01b shows the real Codex thread receives exactly the app's tools. Accepted without a user check; the beta's release smoke runs live Codex, Claude and Grok turns before the tag.
- More evidence requested: `None`
- User check needed: `No` (every user-facing criterion proven in the browser against built nodes, with screenshots and DOM states)
- Accepted unverified risks (`DEC-*`): `None`
- Re-verification after later re-integration: `Not needed`: `origin/personal` was still `4c02f94631` at the merge (no new commits after verification)

## Release Decision

- Decision for this round: `No release` (finalize only).
- Decided by: DEC-004 (requirements doc), decided by the Solution Designer on the user's delegation (2026-12-09, "release order of course you plan"): after the platform merge, an AutoByteus beta, then SDK 0.1.3 on npm, then Lead Radar merged on `main` (no Lead Radar release). "The beta and the npm publish are public and cannot be taken back, so each is still confirmed with the user right before it happens." That confirmation has not been given yet, so no tag is made in this round.
- Next beta by the release script's rule: `v1.5.16-beta.2` (`python3 scripts/release_versions.py next-beta`; `v1.5.16-beta.1` exists).
- Prerequisites for the beta's release smoke check: `claude`, `codex`, `grok` and `agy` are on `PATH`; Codex's quota was spent until 2026-12-10 08:49 (API/E2E LIVE-01), so its rows cannot pass before then unless the user waives Codex for this beta.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-web/docs/applications.md`, `docs/design-cases.md`
- No-impact rationale: —

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `No`, deliberately: DEC-004's later rounds (beta, SDK 0.1.3, Lead Radar merge) are still to come.
- Archived ticket path: — (in `tickets/in-progress/application-runs-delete-and-status-80/` on `personal`)

## Version / Tag / Release Commit

- None in this round. The SDK stays at 0.1.2 on `personal` until the SDK release round (implementation handoff; DEC-004).

## Repository Finalization

- Bootstrap context source: the ticket worktree's branch config (`branch.autobyteus-80-application-run-lifecycle.merge = refs/heads/personal`) and RELEASE.md Finalization Target
- Ticket branch: `autobyteus-80-application-run-lifecycle`
- Ticket branch commit result: `Completed`: `7f7fe9b7c3` (docs sync, reports, evidence) on the merge `9fe7feff81`; this record commit follows on `personal` and the branch is fast-forwarded to it
- Ticket branch push result: `Completed`: `origin/autobyteus-80-application-run-lifecycle` at `9fe7feff81` (for the SDK dry run), then `7f7fe9b7c3`; Secret Gate passed before each push (58, then 59 commits)
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No` (`origin/personal` = `4c02f94631` at 16:15:48Z, contained in the ticket branch)
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `Completed`: `finalize/application-runs-delete-and-status-80` from `origin/personal` `4c02f94631`
- Merge into target result: `Completed`: `--no-ff` merge `fda5669b25`; its tree equals the ticket branch tree; Secret Gate on the merged state passed (60 commits) (`evidence/DEL-12-finalize.log`)
- Push target branch result: `Completed`: `4c02f94631..fda5669b25  HEAD -> personal`, after a fetch and a containment check; this record commit is pushed the same way
- User's checkout of the target branch (`/home/autobyteus/workspace/autobyteus-workspace`): `Updated to fda5669b25` (`git merge --ff-only origin/personal`: on `personal`, no local commits, no `.git/index.lock`, 197 commits behind before; no uncommitted tracked changes). The record commit's fast-forward is reported in the terminal message
- Repository finalization status: `Completed` for the platform change (Lead Radar's merge to `main` is a later round by DEC-004)
- Blocker: None

## Release / Publication / Deployment

- Applicable: `No` in this round (DEC-004: each public step waits for the user's confirmation right before it happens)
- Method: when confirmed: RELEASE.md "Cutting The Release" (beta), then "Application SDK packages (npm)" (0.1.3); Lead Radar: merge to `main` per its own `RELEASE.md` (no release)
- Pipelines triggered and their results: only the SDK `verify` dry run (DEL-10) and the push-triggered `verify` on `personal` after the merge: run `48346803424` on `fda5669b25`: "Verify the four packages" success, "Publish to npm" skipped (`evidence/DEL-11-sdk-verify-personal.txt`)

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| None | — | — | — | — |

- Published artifacts checked against what the release should produce: — (nothing published)
- Release/publication/deployment result: `Not required` in this round; pending the user's confirmation for the beta (DEC-004)
- Release notes handoff result: `Not required` (a beta uses generated notes; this change needs no user action, so no "What you need to do" section)

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/home/autobyteus/workspace/autobyteus-80` (Lead Radar: `/home/autobyteus/workspace/autobyteus-lead-radar-80`)
- Worktree cleanup result: `Not required` in this round (kept for the release rounds)
- Worktree prune result: `Not required`
- Local ticket branch cleanup result: `Not required` (kept)
- Remote branch cleanup result: `Not required` (the ticket branch stays on `origin` until the ticket closes)

## Escalation / Reroute

- None. The round ends in `Blocked` only because the next gate (the beta) needs the user's confirmation; nothing failed.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `Not required` (beta with generated notes; no user action)
- Release notes status: `Not required`

## Deployment Steps

- None.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no migration; existing searches and bindings are deletable as they are (requirements doc, Data Continuity).
- Delivery action required: `None`

## Verification Checks

- After the merge into `personal`: `release-application-sdk.yml` `verify` on `personal` (push-triggered) passed (run `48346803424`).

## Rollback Criteria

- A regression in application runs (start, stream, stop, restart) or in the user's own runs after the merge: revert the `personal` merge commit (`git revert -m 1 <merge>`), which restores the separate application copy of the run machinery; Lead Radar is not merged, so nothing else depends on it yet. Nothing is published, so no tag or npm version is involved.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes` for the platform change; Lead Radar's merge waits (DEC-004)
- Applicable release/deployment/rollout complete or not required: `No`: the beta, SDK 0.1.3 and the Lead Radar merge wait for the user's confirmation (DEC-004)
- Applicable safe cleanup complete or not required: `Not required` until the last round
- Unresolved blocker: the user's confirmation of the beta `v1.5.16-beta.2` (DEC-004)
- Successful terminal package eligible for return: `No`
- Terminal package sent to the Solution Designer: `No`; a `Blocked` status for the user's confirmation is sent instead
