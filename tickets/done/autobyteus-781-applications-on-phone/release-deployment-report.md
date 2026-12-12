# Delivery / Release / Deployment Report — autobyteus-781

## Release / Publication / Deployment Scope

Applications on the phone (Project Task autobyteus-781): finalize the verified ticket into `origin/personal`, then release it as a **beta** the founder asked for (DEC-019, `release-instructions.md`): Desktop Release (macOS ×2, Linux ×2, Windows), Android APK, iOS TestFlight upload, Server Docker image and signed server packages, watched to completion; then the Windows start check of the published installer; the PM's go before the tag; no node of the founder's is updated.

- `task_size` Large, `architectural_risk` High, route `Code Review`.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root (read on the ticket branch after the base merge `daeb843e32`, so it is the `origin/personal` `39125aaa9d` copy)
- Deviations from the guide and why: one. "Beta notes with a user action" step 3 puts the `## What you need to do` section above the generated notes "after all four workflows have succeeded"; the iOS workflow failed (Release / Publication / Deployment, row iOS), so the notes were edited with the three other workflows succeeded and the iOS gap named in the notes, with the PM's explicit yes (message after the iOS report, 2026-12-11). Nothing else deviated.
- Proposed guide fixes, and whether the user agreed: see Proposed Guide Fixes at the end (proposed only; the project rule files are the founder's and were not changed)

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: written before the merge; this report's Final Status is the authority for the finalization and release state.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `0444abdec0` (the beta.4 release commit)
- Latest tracked remote base reference checked: `origin/personal` `39125aaa9d` (fetched 2026-12-11 23:34)
- Base advanced since bootstrap or previous refresh: `Yes` (16 commits: autobyteus-790's Windows start fix `1232d78433` with its tests and records, the autobyteus-774 delivery records, the SDK 0.2.0 version commits)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed` (`f17e77aeb4`: the Solution Designer's uncommitted `requirements-doc.md`, `solution-revision-record.md` and `release-instructions.md`, unchanged; the API/E2E branch `a909bf252c` was already in the branch)
- Integration method: `Merge` (`git merge --no-ff origin/personal`, merge commit `daeb843e32`)
- Integration result: `Completed`, no conflicts
- Rerun plan for the integrated base commits (TESTING.md "Rerun by impact", [reusing-test-results.md](../../../.claude/skills/delivery-engineer/references/reusing-test-results.md)): the sets were computed by file: the ticket's own changes against `0444abdec0` outside `tickets/` (105 files: server node-access, page access, configuration, feed, web phone components, stores, tests, iOS test) and the incoming changes (11 files outside `tickets/`: the SDK packages' `package.json` versions, the devkit's `MINIMUM_AUTOBYTEUS_VERSION`, `server-process-shutdown.ts` with its unit and E2E tests, `agent_execution.md`, `docs/custom-application-development.md`). Overlap: none. Read for meaning: the incoming server change is the shutdown module's readiness IPC (no reference from the ticket's files; `grep` of the ticket's server sources and tests for `server-process-shutdown`: none); the rest are version records.

| Group (reusing-test-results.md) | Result | Command / reason | Evidence |
| --- | --- | --- | --- |
| 1. Shared foundation (lockfile, `autobyteus-ts`, contract packages, migrations, harness, build config) | Cheap gate only | The contract packages' `package.json` versions changed: `pnpm check:contract-dist` → `PASS: the tracked dist/ of 3 contract packages matches their source` (3.4 s). No lockfile, `autobyteus-ts`, migration or harness file came in | `evidence/delivery/RR-1-check-contract-dist.log` |
| 2. Typechecks of the changed packages | Pass | `pnpm -C autobyteus-server-ts typecheck`: `production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)`; `[typecheck] PASS` (48 s; the server holds both sides' code). The web is untouched by the incoming files: not rerun | `evidence/delivery/RR-2-server-typecheck.log` |
| 3. Where the two changes meet | None meet; the incoming change's own checks ran | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/shutdown --no-watch --maxWorkers=1`: 3 files, 32 tests passed (the base's own new unit file runs on the merged tree) | `evidence/delivery/RR-3-server-shutdown-unit.log` |
| 4. Whole suites | Stand | Reused: API-01 whole server E2E (703 passed), API-03 whole phone probe (142 Pass; MSP-781 r8 8/8), IMP-03/04/05 units, integration and web suite. Nothing the base brought reaches them (no shared file) | `api-e2e-execution-coverage-report.md`; `implementation-handoff.md` Checks Run |

- Machine load was 143 at the start (other work on this Mac); only the narrow reruns above ran, one at a time, no wait loop (the founder's rule).
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes` (docs sync, notes and this report were written after `daeb843e32`)
- Handoff state current with latest tracked remote base: `Yes` at that time; refreshed again before the push (see Repository Finalization)
- Blocker (if applicable): None

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (Cases, Acceptance-Criteria Proof, scorecard: final confidence 95%, every category at or above 95%, no category below 90%), `api-e2e-test-review-report.md` (CRR-003 Pass), `code-review-report.md` (CRR-002 Pass, 10/10), the integrated-state rerun plan above, and the evidence files below.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-10 `API-10-781-ios-applications-list.png`; API-11 run file; MSP-781-1 | iOS list: Lead Radar with the green "Running" chip, Phone Probe and Proofline without it; no install or update control; MSP-781-1 JSON rows and `?screen=applications` | Proven |
| AC-002 | API-10 `API-10-781-ios-proofline-live-run.png`; MSP-781-2 in `r8/msp781-r8-cases.json`; API-12 | Proofline's page rendered in the WKWebView under "← Applications" with the query "KRAS" and "Model service returned HTTP 401." (its backend's answer over the page socket); MSP-781-2: `first.pass true`, `origin "null"`, `frameRequestsWithAuthorization []`, the two page sockets under `pp.…`, ping `pong true`, echo `echo:hello-781`, `notifications 1` | Proven (the dossier content needs Proofline's provider key: see the risks below) |
| AC-003 | `MSP-781/msp781-7-removal-facts.json`; API-01 log (`application-owner-actions-and-link-trust` 5 tests) | `stillOpen []`; the feed, the package-definitions socket and both page sockets closed within 3 ms of the removal; the page saw code 4403 `REMOTE_ACCESS_DEVICE_REVOKED`; the old pass then 403 | Proven |
| AC-004 | `API-01-server-e2e-excerpt.log` lines 28, 52, 55, 59, 161-162 | `node-access-model` 23, `request-origin-and-phone-routes` 11, `application-owner-actions-and-link-trust` 5, `phone-access-running-routes` 3 tests passed; the run's totals `Tests  703 passed (933 skipped)` | Proven |
| AC-005 | API-01 (same files), R-01 | Owner routes and the signed list still refuse the phone credential | Proven |
| AC-006 | API-10, API-11 run files; MSP-781-2 | Proofline and Phone Probe stopped by the owner before the test, then running after the tap (node facts `running: ["Lead Radar","Proofline","Phone Probe"]`); MSP-781-2 states `Opening Phone Probe…`, `Starting Phone Probe…`, `open` | Proven |
| AC-007 | `API-10-ios-run.txt`; `API-11-android-run.txt`; MSP-781-6 | iOS: link hit `/781-link/lead?q=phone` 928 ms after the Open tap, Mobile Safari UA; Android: logcat `START … act=android.intent.action.VIEW … cmp=com.android.chrome` from the app's uid, Cancel starts nothing; bundle: sheet title "Open links.example.test:57914 in your browser?", Cancel focused, no hit after Cancel, `linkSettings 0` | Proven |
| AC-008 | API-10/API-11 (Reload page), MSP-781-2 | New page load (`iframe-launch-1 → 2`), still running, no stop/reload/ensure-ready/link-settings request, same `pid` | Proven |
| AC-009 | MSP-781-4 (`r8/msp781-r8-cases.json`) | `stopped.title "Phone Key was stopped"`, `text "Stopped from your computer."`, row `running false`, `newLoad true` | Proven |
| AC-010 | MSP-781-3 and the `MSP-781-3-configure.png` screenshot; MSP-781-1 | Screenshot: "Phone Model can't run yet", the missing-model reason, Runtime / Model / Folder / Greeting / API key "Not set" with a lock, Save; JSON: after Save `state open`, `readinessAfterSave RUNNABLE`; the key application's "Finish setting it up in AutoByteus on your computer." and Try again keeping `not_set_up` until the owner's key | Proven |
| AC-011 | MSP-781-3; API-01 (`application-owner-actions-and-link-trust`); R-02 | The phone's saved model `gemini-3.8-flash-low` and greeting read back by the owner; the secret write refused 403 `APPLICATION_SECRET_OWNER_ONLY` with nothing saved; keys show state only | Proven (exercised on the probe's model application: Proofline declares no agent slots) |

- More evidence requested (from whom, what, result): `None`
- User check needed: `No`. The founder's own phone and nodes are not needed to prove the change: API/E2E ran the real phone apps against an isolated real node.
- User check reference, when needed: N/A
- Re-verification after later re-integration: `Not needed` so far (updated in Repository Finalization if the base moves again)
- Residual risks (not `DEC-*` rows; stated in the execution report and accepted at its Pass): Proofline's real dossier and source links need a provider key and were not run; no Tailscale origin; simulators and an emulator, not real phones; the Android steps are not a repository test; MSP-781-7 / FU-781-06.

## Release Decision

- Decision: `Beta`
- Decided by: the founder, 2026-12-11 ("for this ticket, make sure we do releases … proper releases"), recorded as DEC-019 and in `release-instructions.md` (SR-015, SR-016): a beta `1.5.16-beta.N` (the next unused number read from git tags at tag time), a stable only if the founder asks at verification (he did not), watched to completion; the PM's go before the tag; the Windows check after it; no node update.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/features/remote_access.md`, `autobyteus-server-ts/docs/modules/application_backend_api_gateway.md`, `autobyteus-web/docs/applications.md`, `autobyteus-web/docs/remote_access.md`
- No-impact rationale (if applicable): N/A

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes` (in the final commit of the ticket branch)
- Archived ticket path: `tickets/done/autobyteus-781-applications-on-phone/`

## Version / Tag / Release Commit

- Release decision: `Beta` (founder, DEC-019). Version `1.5.16-beta.5` (next unused beta number: tags `v1.5.16-beta.1`..`v1.5.16-beta.4` existed).
- Merge of the verified ticket into `origin/personal`: `ae1be23c77` (tree equal to the verified ticket tip `ea43f7eebc`).
- Release commit: `7a2d6fab58` (`chore(release): bump workspace release version to 1.5.16-beta.5`; only `autobyteus-web/package.json`), made by `scripts/desktop-release.sh beta --branch personal --no-push` with the git-config line RELEASE.md gives for the SSH remote.
- Tag: `v1.5.16-beta.5`, annotated, tag object `f22d817f17b2f201d7818a237c386735309c1008` pointing to `7a2d6fab58`; pushed after `personal`, 2026-12-11 22:52 UTC. Never moved or deleted (re-read on 2026-12-12: `git ls-remote origin refs/tags/v1.5.16-beta.5` gives the same object).

## Repository Finalization

- Ticket branch `codex/autobyteus-781-applications-on-phone`: last commit `ea43f7eebc` (docs sync, handoff summary, release notes, delivery report, archive move to `tickets/done/`); pushed to `refs/heads/codex/autobyteus-781-applications-on-phone` (a new remote branch). Application SDK Release `verify` on it (run 48891613383): success, publish skipped.
- Finalization target: `personal` (RELEASE.md). Finalize worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/finalize-autobyteus-781` (branch `finalize/autobyteus-781-applications-on-phone`) created off `origin/personal` `39125aaa9d`; `git merge --no-ff` of the ticket tip gave `ae1be23c77`; pushed `39125aaa9d..ae1be23c77` to `personal` before the release step. The target had not moved since the integration refresh (re-fetched before the push and again before the tag).
- Checks before the push (all on the finalize worktree; commands and results in `evidence/delivery/REL-2-pre-tag-checks.txt`):
  - File names on every operating system: `python3 scripts/check_repository_artifact_hygiene.py` first failed on three of the ticket's own evidence files with a `:` in the name (`evidence/implementation/audit:localization-literals.log`, `guard:localization-boundary.log`, `guard:web-boundary.log`: a GitHub-hosted Windows checkout cannot create them). Renamed with `git mv` to `audit-localization-literals.log`, `guard-localization-boundary.log` and `guard-web-boundary.log`; the one place that cites them (`implementation-handoff.md`, IMP-07) was changed to match; the check then exited 0 (116674 tracked files, longest path 200 characters, in another ticket's evidence).
  - `python3 scripts/check_licensing.py`: `Licensing is consistent.` (9552 files).
  - Secret Gate `scripts/check_secrets.sh origin/personal..HEAD`: `PASS (no secrets found)` (8 commits); over `v1.5.16-beta.4..HEAD`: PASS (26 commits).
  - Install and prebuild on the finalize worktree (`pnpm install --frozen-lockfile --offline`, prebuild, server build): OK.
  - `python3 scripts/release_smoke.py`: PASS 13/13 (`REL-1-release-smoke.log`); models haiku / gpt-5.6-luna / grok-4.7; Claude, Codex and Grok live, Antigravity and AutoByteus scripted.
  - Extensions catalog: built-in key equals the key in `AutoByteus/autobyteus-extensions` (`catalog-public-key.pem`); the catalog lists `voice-input`. Applications listing: built-in key equals `AutoByteus/autobyteus-applications` (`listing-public-key.pem`); the built node verifies the listing (`status: verified`, 2 entries).
  - `node scripts/desktop-package/check-release-trust.mjs` (login `ryan-zheng-teki`, admin): exit 0; witness tag `v1.5.16-beta.4`, run 48792171249, signing code `7ad305aeb0`.
- Records commit after the release (this report's final update, the delivery record and the evidence): see Final Status.

## Release / Publication / Deployment

- PM go before the tag: received (GO for `v1.5.16-beta.5` from `ae1be23c77`, conditions: re-fetch before the push, no waiver, notes in plain words, the Windows check, no update of the founder's nodes or apps). Re-fetched: `personal` unchanged.
- Outcome: **partial release**. Desktop, Android and Server Docker succeeded; iOS TestFlight did not (no build was uploaded for this beta).

| Workflow | Run | Result | Time (UTC, 2026-12-11) |
|---|---|---|---|
| Desktop Release | 48892893038 | success | 22:52 → 23:29 |
| Android APK Release | 48892893497 | success | 22:52 → 23:01 |
| Server Docker Release | 48892893128 | success | 22:52 → 23:01 |
| iOS App Store Connect Release | 48892893115 | **failure** (ours) | 22:52 → 23:23 |

- Release page `https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.16-beta.5`: pre-release, not draft, **27 assets** (list with sizes and times: `REL-4-assets-beta5.tsv`). The six server package files were published at 23:01:26–23:01:44, the desktop binaries at 23:28:38 and the four `latest*.yml` updater files at 23:29:07, so the updater files are the newest assets. The four ymls (`REL-6-latest-ymls/`) say `version: 1.5.16-beta.5`; `latest.yml`'s sha512 equals the published Windows installer.
- Windows installer `AutoByteus_personal_windows-1.5.16-beta.5.exe`: 275455949 bytes, SHA-256 `5e5ade786b979bdd6cd29ac12e88dfaf15f71508f2426f4d68448627be5fa0c8`.
- Docker Hub `autobyteus/autobyteus-server` (`REL-5-docker-tags.txt`): `:1.5.16-beta.5` = `:beta` = `sha256:a72dce979ce897e3c529512d2c68026e383d9c2ac20fa4418c5b840211bee0b1` (amd64 and arm64); `:latest` unchanged (`sha256:a5e0ed79…81ec9`, 2026-12-07); `:1.5.16-beta.4` unchanged.
- No update of any of the founder's nodes or apps was made.

### Failed job triage (Release Failures)

| Job | Platform or ours | Log lines | Action | Result |
|---|---|---|---|---|
| iOS App Store Connect Release, run 48892893115, job `Build And Test iOS App` (150364765943), step `Generate, build, and run implementation checks` | **Ours** | `ApplicationsRealNodeUITests.swift:125: … test0PairsAndListsTheApplications : Test skipped - Start native-apps-node.mjs and set TEST_RUNNER_AUTOBYTEUS_781_REAL_NODE_INFO and _SECRETS.` (×4 tests); `Executed 13 tests, with 4 tests skipped and 0 failures`; `** TEST SUCCEEDED **`; then `Simulator smoke failed: UI smoke tests were skipped.` and `##[error]Process completed with exit code 2.` (`REL-7-ios-run-48892893115-failed-excerpt.log`) | Cause: this ticket added the gated real-node UI test class `ApplicationsRealNodeUITests` (it skips unless `AUTOBYTEUS_781_REAL_NODE_*` is set); `autobyteus-ios/scripts/ios-simulator-smoke.sh` passes `-skip-testing` for `DemoIPadUITests`, `NativeMediaPlayerUITests`, `NativeVideoRealNodeUITests` and `NativeMediaRealNodeUITests` but not the new class, and exits 2 on any skipped test. Same commit would fail again, so not a rerun. Reported to the PM, who chose route (1): the fix runs inside ticket 781 through the Solution Designer and API/E2E (the local check that runs the script's smoke path belongs to the stage that let it through, not to the release guide). Handed to `/api_e2e_engineer` and `/solution_designer` with run id, job, log lines and `/tmp/del781/ios-failed-excerpt.log`. The workflow was not re-dispatched, and the tag was not moved or deleted. | The upload and secrets jobs of that run were skipped, so no TestFlight build exists for beta.5; the iOS app is unchanged, and the notes say so. The defect is on `personal`, so it also blocks the next iOS build until the fix is merged. |

### Windows start check of the published installer

Requested by the founder (`release-instructions.md`, SR-015/SR-016): after the tag, start the PUBLISHED Windows installer on a Windows machine. Run on a fresh GitHub-hosted Windows Server 2025 runner through a throwaway branch `diag/autobyteus-781-windows-start` (the helper, adapted from ticket 790's diagnostic; `evidence/delivery/REL-8-windows-start-check/`), pushed after telling the PM and deleted afterwards.

- Run 1 (`48898285958`): both jobs' verdicts failed, because of the helper, not the product. `app.log` is rewritten at app start, so the helper's line-count offset skipped the lines it waited for and called a start that was listening and healthy (`Server listening`, `Server health check successful`, graceful quit exit 0) a timeout. Fixed the helper to select log lines by their timestamp (`steps.ps1`, `NewLines`; `$appFrom`/`$srvFrom` set from the start time) and reran. Its artifacts are kept in `run-1-helper-artifact/` as the record of what was wrong.
- Run 2 (`48900150553`, commit `d4850c0` of the throwaway branch): **both jobs green**. Published installer `AutoByteus_personal_windows-1.5.16-beta.5.exe` sha256 `5e5ade78…fa0c8` (the same file the release page lists), installed version 1.5.16.0:
  - fresh data: start 1 `Server listening` after 15 s and health check successful, graceful quit (`taskkill` without `/F`, main exit after 1 s, server exit code 0); start 2 listening after 4 s (`No pending migrations`), graceful quit, server exit 0;
  - the founder's path: published 1.5.15 first, which exits (`Server process exited before health was available (code 1)`) as in his log, then the published beta.5 installed over it on the same data folder: `Server listening`, health check successful, graceful quit server exit 0; `.env` hash unchanged, the database kept and migrated.
  - Evidence: `run-2-helper-artifact/logs-a-fresh/` and `logs-b-upgrade/` (`summary.txt`, `logs-app.log`, `logs-server.log`).
- Result: the Windows desktop app starts again on the published beta.5 installer. This is what the notes' "The Windows desktop app starts again" line rests on.
- Cleanup: the throwaway branch `diag/autobyteus-781-windows-start` was deleted from the remote (`git ls-remote` empty), its two runs deleted with their artifacts (both run ids answer 404), and no installer was ever uploaded (the installer was downloaded on the ephemeral runners only).

### Release notes handoff

- `gh release edit v1.5.16-beta.5 --notes-file …` (only the notes changed; tag and assets did not: tag object and 27 assets re-read afterwards). The generated beta body held only the `Full Changelog` line twice; the edited body has: What's New (Applications on the phone, Application SDK 0.2.0, the Windows desktop app starts again), What you need to do (update the node; the phone apps need no update, from this ticket's `release-notes.md`), Improvements, Known gaps (no new iOS TestFlight build was made for this beta, the iOS app is unchanged; Claude, Codex and Grok release checks live, Antigravity and AutoByteus scripted) and one `Full Changelog` line. It says nothing about autobyteus-782.
- Tickets of the release whose `## What you need to do` sections were used: autobyteus-781 (autobyteus-790 has no `release-notes.md`; the SDK 0.2.0 version-file merge has no ticket section).

## Post-Finalization Cleanup

- Scratch folder `/tmp/del781` (mode data, the downloaded installer, helper artifacts, logs): removed at the end of this delivery.
- Throwaway branch, runs and artifacts of the Windows check: deleted (above).
- Finalize worktree `finalize-autobyteus-781` and its branches: removed after the last records commit is pushed.
- Ticket worktrees `autobyteus-781-applications-on-phone` and `autobyteus-781-ios-smoke-fix` and their local branches (`codex/autobyteus-781-applications-on-phone`, `codex/autobyteus-781-ios-smoke-fix`): removed after the iOS fix (DR-002) was merged; the remote branches of the same names stay as the record.
- API/E2E's own worktrees (`autobyteus-781-api-e2e` on `codex/autobyteus-781-api-e2e`, `autobyteus-781-ios-smoke` on `codex/autobyteus-781-ios-smoke-fix-api-e2e`) are theirs; their commits are in the merged branches; left in place.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `tickets/in-progress/autobyteus-781-applications-on-phone/release-notes.md` (archived as `tickets/done/autobyteus-781-applications-on-phone/release-notes.md`)
- Archived release notes artifact used for release/publication: for a beta the generated notes are used (RELEASE.md, "Beta notes with a user action"); the beta.5 body was written from this ticket's `release-notes.md` (What's New, What you need to do, Improvements) with the Windows and SDK lines and a Known gaps section added, after three of four workflows succeeded (the guide's step says all four; see Deviations and Release notes handoff). It says the phone shows applications once the node is updated and that the phone apps need no update (release-instructions point 5), and it does not describe autobyteus-782 (point 4).
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: none; the ticket stores no new record (design spec, "No stored record changes").
- Delivery action required: `None`
- Result and evidence: the page pass is derived per process; the running feed's `nodeInstanceId` is made at start; no migration and no `released-migration-order.json` change from the ticket.

## Rollback Criteria

Per RELEASE.md Rollback: revert the merge on `personal` and cut a new release; desktop updates never downgrade; `:beta` moves forward only. This ticket adds no data conversion. The phone's screens are served by the node itself, so a node on an older version simply serves its older phone screens, without the Applications button. Prior betas already carry the base's one-way `sandboxes-to-computers` conversion (notes of those betas).

## Proposed Guide Fixes

The project rule files are the founder's; nothing below was changed. Each is a proposal for the founder or the Solution Designer to take.

1. **`RELEASE.md`, Beta notes with a user action, step 3** ("after all four workflows have succeeded"): it has no case for a partial release. This delivery edited the notes with one workflow failed, with the PM's yes, and named the gap under `## Known gaps`. Proposed sentence: when a workflow failed, the section is still put above the notes once the failed job is classified and reported, and the notes say plainly which platform has no new build. The same step's command (`cat actions.md; cat generated.md`) also leaves the generated body's `Full Changelog` line twice (the generated body of beta.4 and beta.5 holds it twice); proposed: remove the duplicate line when assembling the notes.
2. **`TESTING.md` (iOS part)**: a UI test class that skips without its gate must be run once through `autobyteus-ios/scripts/ios-simulator-smoke.sh`, the script the release workflow runs, before the ticket is reviewed; its own `-only-testing` command does not show that the smoke exits 2 on a skipped test. The fix routed from this delivery (`autobyteus-781-ios-smoke-fix`) makes the smoke leave out every class whose name ends in `RealNodeUITests`; once it is merged, the rule's sentence in `TESTING.md` is the founder's to add.
3. **Windows start check of a published installer** is a condition of the founder and the PM for this release, not a step of `RELEASE.md`. The helper used (`evidence/delivery/REL-8-windows-start-check/`: the workflow and `steps.ps1`) reads `app.log` by timestamp, because the app rewrites that file at every start; run 1 failed for that reason alone. If the founder wants the check on every desktop release, it belongs in `RELEASE.md` Watching The Rollout with that helper; it is not proposed as a check before tagging, because the platform start is proven by the earlier stage's Windows runner run (ticket 790).

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes` (evidence `Sufficient`, no user check; Windows start check of the published installer passed; the iOS fix `autobyteus-781-ios-smoke-fix` verified the same way)
- Repository finalization complete: `Yes` (feature merge `ae1be23c77`, release commit `7a2d6fab58`, tag `v1.5.16-beta.5`; iOS smoke fix merge `41cfee8c5f` (DR-002, `tickets/done/autobyteus-781-ios-smoke-fix/`); both on `origin/personal`)
- Applicable release/deployment/rollout complete or not required: `Partial, accepted` — `v1.5.16-beta.5` is published: Desktop (macOS ×2, Linux ×2, Windows), Android APK and the Server Docker image with the signed server packages succeeded; the iOS TestFlight build was not made (run 48892893115, ours: the iOS smoke script). The fix is merged into `personal` and is not tagged: the PM decided (2026-12-12) that a second beta is a new release needing the founder's word (DEC-019 covered beta.5 only). The TestFlight build of this feature comes with the next beta the founder asks for, which also carries autobyteus-770 T-1 and its one-way app-data migration (`remove-docker-desktop-computers`), so it has its own gates (migration order, "no way back" notes, upgrade test); the PM tells delivery then. The phone's Applications screens are served by the node, so a phone app on the TestFlight build it already has shows them once its node is updated (beta.5's notes say so).
- Applicable safe cleanup complete or not required: `Yes` (Windows-check branch, runs and artifacts deleted; finalize worktree, ticket worktrees and local branches removed; scratch removed; API/E2E's own two worktrees and the remote ticket branches left in place and named in the terminal message)
- Unresolved blocker: `None` for the terminal return. Open for the founder: no iOS TestFlight build carries the feature until the next beta.
- Successful terminal package eligible for return: `Yes` (the PM, 2026-12-12: "after DR-002 is merged and cleaned up, send the terminal result now, recording the partial release honestly")
- Terminal package sent to the Solution Designer: sent after the records commit (the message names its hash)
- Terminal message/reference: `delivery-revision-record.md` (DR-001, DR-002)
- User's own checkout (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`, branch `personal`): fast-forwarded after each push (`ae1be23c77`, `7a2d6fab58`, `89fd40aa70`, then `41cfee8c5f` and the records commit); 0 local commits, no collision with its 48 uncommitted entries; never stashed, reset or committed there.
