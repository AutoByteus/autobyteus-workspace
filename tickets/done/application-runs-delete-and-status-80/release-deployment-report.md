# Delivery / Release / Deployment Report — autobyteus-80

## Release / Publication / Deployment Scope

- Package: `application-runs-delete-and-status-80`, Project Task `autobyteus-80`; `task_size` `Large`, `architectural_risk` `High`, route `Reviewed`.
- Repositories: AutoByteus (`AutoByteus/autobyteus-workspace`, target `personal`) and Lead Radar (`AutoByteus/autobyteus-lead-radar`, target `main`).
- DR-001: verification, base refresh, docs sync and the platform merge into `personal`. DR-002: the AutoByteus beta `v1.5.16-beta.2`, SDK 0.1.3 on npm, Lead Radar 1.1.0 merged, released and listed (DEC-004, DEC-009, DEC-010), the archive and cleanup.
- Lead Radar release guide: its `RELEASE.md` at `bbf2ced` (no deviation; the real-Tavily search waived by DEC-010).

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
- Current delivery revision ID: `DR-002`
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

- DR-001: `No release`. DEC-004 (the Solution Designer, on the user's delegation, 2026-12-09, "release order of course you plan"): AutoByteus beta → SDK 0.1.3 on npm → Lead Radar merged, each public step confirmed with the user right before it happens.
- DR-002: `Beta` (`v1.5.16-beta.2`), SDK 0.1.3 on npm, Lead Radar 1.1.0 released and listed.
  - DEC-009 (the user, relayed by `/project_task_manager` and the Solution Designer, 2026-12-09): "I think we could first release a new beta first". Codex waived in the release smoke check: "Waive codex please I have no codex tokens now". The same decision adds the Lead Radar 1.1.0 release to DEC-004's set, because a user can delete searches only with that version.
  - DEC-010 (the user to the Solution Designer, 2026-12-09): "If we need to release lead radar then do the release". So Lead Radar 1.1.0 is released without its guide's real-Tavily search, the same waiver as 1.0.1.
  - The deferred TestFlight upload (FU-015) is the user's own word to me directly, 2026-12-09, before the cancel at 18:00:26Z: "let's trigger it later, because the other release are already finished, also the ios part is not changed as well so we could do it in the future".

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-web/docs/applications.md`, `docs/design-cases.md` (DR-001); `docs/custom-application-development.md` versions table row `0.1.3 | 5 | 6 | 7 | 1 | 1.5.16-beta.2` (DR-002, the SDK release step); Lead Radar `README.md` minimum AutoByteus `v1.5.16-beta.2` (DR-002)
- No-impact rationale: —

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes` (DR-002, in the closing records commit)
- Archived ticket path: `tickets/done/application-runs-delete-and-status-80/`

## Version / Tag / Release Commit

- AutoByteus: release commit `cdf5dac896` ("chore(release): bump workspace release version to 1.5.16-beta.2", by `scripts/desktop-release.sh beta --branch finalize/… --no-push`) on the merge `9babac1d2a` (the ticket branch's DEC-009 records and the smoke evidence); annotated tag `v1.5.16-beta.2`.
- SDK: `098398976e` ("chore(application-sdk): 0.1.3, minimum AutoByteus 1.5.16-beta.2; compatibility row"), from `pnpm application-sdk:version 0.1.3` plus the table row; annotated tag `application-sdk-v0.1.3` on it. Same seven files as the 0.1.2 release commit `7a9c21cd19`.
- Lead Radar: `bbf2ced` ("build(autobyteus-80): SDK and devkit 0.1.3, version 1.1.0; README names AutoByteus v1.5.16-beta.2", the same three files as the 1.0.1 bump `246f0ca`); tag `v1.1.0` on it.

## Repository Finalization

- Bootstrap context source: the ticket worktree's branch config (`branch.autobyteus-80-application-run-lifecycle.merge = refs/heads/personal`) and RELEASE.md Finalization Target
- Ticket branch: `autobyteus-80-application-run-lifecycle` (Lead Radar: `autobyteus-80-delete-searches`, never pushed; carried into a fresh clone)
- DR-001: `7f7fe9b7c3` on the base-refresh merge `9fe7feff81`; `--no-ff` merge `fda5669b25` into `personal`; record `afc072c3d6`. `origin/personal` did not move after verification.
- DR-002, AutoByteus: `finalize/application-runs-delete-and-status-80` from `origin/personal` `afc072c3d6`; `--no-ff` merge `9babac1d2a` of the ticket branch (`41818e3977`: the Solution Designer's DEC-009 commits `5f5120406c`, `14ea52416a` and the smoke evidence); release commit `cdf5dac896`; pushed `afc072c3d6..cdf5dac896`; then `098398976e` pushed `cdf5dac896..098398976e`. Before each push: fetch, `merge-base --is-ancestor origin/personal HEAD`, Secret Gate (70 commits over `v1.5.16-beta.1..HEAD` before the tag). The ticket branch was fast-forwarded to `098398976e` (for the SDK dry run).
- DR-002, closing records commit (archive, these records, the Solution Designer's DEC-010 and FU-015 edits): on `finalize/…` over `098398976e`, pushed to `personal` and to the ticket branch the same way; its commit ID is in the terminal message.
- DR-002, Lead Radar: fresh clone `/tmp/ab80-del/lr/clone`; ticket branch fetched from the local worktree; `bbf2ced` on top; `main` fast-forwarded `246f0ca..bbf2ced` (the ticket's `932b5ca`, `f14f698`, `961567b` and `bbf2ced`); `check` workflow run `48370912685` success.
- User's checkout of the target branch (`/home/autobyteus/workspace/autobyteus-workspace`): DR-001 `Updated to afc072c3d6`. After the closing push: the terminal message gives the result.
- Repository finalization status: `Completed`
- Blocker: None

## Release / Publication / Deployment

- Applicable: `Yes` (DR-002)
- Method: `Project Release Guide`: RELEASE.md "Checks Before Tagging", "Cutting The Release" (beta), "Watching The Rollout", "Application SDK packages (npm)"; Lead Radar `RELEASE.md` "Checks Before Tagging" and "Cutting The Release" (`gh release create`); `AutoByteus/autobyteus-applications` README steps 2–4 (pull request, checks, merge, "Release the listing").

### AutoByteus beta `v1.5.16-beta.2`

- Checks before tagging, on the merged state: licensing pass; hygiene pass; Secret Gate `v1.5.16-beta.1..HEAD` pass (70 commits); desktop signing readiness (`check-release-trust.mjs`, by the release script, login `ryan-zheng-teki` with admin): witness found.
- Release smoke check (`evidence/DEL-13-release-smoke.txt`): claude 3/3 PASS (`haiku`), grok 3/3 PASS (`grok-4.7`), antigravity 2/2 PASS, autobyteus 2/2 PASS; codex 3 FAIL, all "You've hit your usage limit", waived by the user (DEC-009); the script exits 1 by design with a waived runtime. Residual: no live Codex turn on this change (FU-014's note).
- Deviation: I started the smoke as `python3 scripts/release_smoke.py --help`; the script takes no options and ran the full check, using one Grok run of the free tier's 24-hour quota. It ran on `14ea52416a`, whose tree is the tagged tree apart from the release commit's `autobyteus-web/package.json` version and this evidence file, with server builds made after `db89ac26d3` and no source change since (only tests, docs, README), so I counted it as the check rather than spending a second Grok run.
- Tag pushed 16:43:31Z; the four workflows (`evidence/DEL-21-beta-rollout.txt`): Desktop `48352663028` success (17:16:50Z), Android `48352663244` success, Server Docker `48352663159` success; iOS `48352663161` failed (below). Release https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.16-beta.2 (pre-release): 27 assets; the four `latest*.yml` (17:16:46Z) after the six `autobyteus-server-*` files (16:54:14–25Z); Docker `autobyteus/autobyteus-server:1.5.16-beta.2` digest `sha256:6c451e65…c41b8`.
- Result: `Partial`: everything but the TestFlight upload; deferred by the user (FU-015: `gh run rerun 48352663161 --failed` later; the iOS app is not changed by this ticket).
- No "What you need to do" section: this change needs no user action; generated notes stand.

### Application SDK 0.1.3 (npm)

- Dry run on the ticket branch, run `48352966796` on `098398976e`: verify success, publish skipped (`DEL-14`). Local `pnpm application-sdk:verify --tag application-sdk-v0.1.3`: consistent; the release script's tests 13/13.
- Tag pushed 18:00:50Z; run `48368649387`: "Verify the four packages" success, then "Publish to npm" success (`DEL-15`). Push run on `personal` `48368640850` (verify).
- Registry: the four packages at 0.1.3, `latest` = 0.1.3 (listed within about 3 minutes); `dist.integrity` equals the sha512 of the verify job's tarballs for all four (`DEL-19`); `pnpm application-sdk:verify-packed --registry`: "the registry packages at 0.1.3 install, create a starter, pack and validate" with npm and pnpm 10.28.2, 11.29.0, 12.28.0 (`DEL-16`).
- Result: `Completed`. This completes AC-011's version row (contract versions 5/6/7/1 unchanged).

### Lead Radar 1.1.0

- Checks in a fresh clone at `bbf2ced` (`DEL-17`): `npm ci --include=dev`, typecheck, `npm test` (189 passed, 28 skipped: the three gated real-node and browser files), build, `validate --target package`, `package:release`, `scripts/check_secrets.sh` (98 files), file-name checks clean.
- Real-node suites against the server source of `v1.5.16-beta.2` (`DEL-20`): `search-deletion.e2e` 6/6 (under `setpriv`); `lead-radar.e2e` 14 passed, 1 failed: API-17 "Timed out after 120000 ms waiting for: search … to finish", the pre-existing FU-010 hang that API-80-08 recorded on head and base alike (agreed by the Solution Designer as not a new gate failure). Not run: the browser suite (its older cases are FU-012; UI-80-01/02 passed in API/E2E) and live runs (this change does not touch the agent's prompt or tools).
- Real-Tavily search: waived, DEC-010 (above).
- Package and history (`DEL-22`): `sha256sum -c` OK; contents only `applications/lead-radar/`, `README.md`, `LICENSE`; gitleaks over the whole history: the three known `generic-api-key` hits, each read at its commit: `tvly-synthetic…` constants.
- Tag `v1.1.0` on `main`; `gh release create … --verify-tag` with the checked files and `release-notes.md`: https://github.com/AutoByteus/autobyteus-lead-radar/releases/tag/v1.1.0 (not a pre-release). Downloaded into an empty folder: checksum OK, byte-identical to the checked file; sha256 `743d710edd506c2251ad948c562768579d398addd8e9df8b82ddf932565e3d2c`.
- Listing (`DEL-23`): pull request https://github.com/AutoByteus/autobyteus-applications/pull/5 (version, packageUrl, sha256; `requires`, icon, name and description equal the released package's; local tests 15/15 and `check-listing.mjs` OK; PR `check` pass), squash-merged `36d5053`; "Release the listing" run `48373266202` (check, release) success. The published `applications-listing.json` verifies against `listing-public-key.pem` ("Signature Verified Successfully"), equals the merged file, and lists `autobyteus/lead-radar` 1.1.0 with the new sha256.
- Result: `Completed`.

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| iOS App Store Connect Release `48352663161`, "Archive And Upload To App Store Connect" (attempt 1, job `148514855828`, 17:33:48–17:48:49Z) | Platform | annotation "The job was not acquired by Runner of type hosted even after multiple attempts"; no step ran; build and tests had passed | `gh run rerun 48352663161 --failed` (attempt 2, queued from 17:49:44Z); cancelled at 18:00:26Z on the user's word | Deferred: FU-015 |
| Lead Radar `lead-radar.e2e` API-17 (pre-tag check) | Not this release's: pre-existing (FU-010, head and base) | "Timed out after 120000 ms waiting for: search … to finish" | none; recorded | Release went ahead (Solution Designer agreed) |

- Published artifacts checked against what the release should produce: yes, per subsection.
- Release/publication/deployment result: `Partial` for the AutoByteus beta (TestFlight deferred, FU-015); `Completed` for SDK 0.1.3, Lead Radar 1.1.0 and the listing.
- Release notes handoff result: `Used` for Lead Radar (`release-notes.md`); not required for the beta.

## Post-Finalization Cleanup

- Dedicated ticket worktrees: `/home/autobyteus/workspace/autobyteus-80` (AutoByteus) and `/home/autobyteus/workspace/autobyteus-lead-radar-80` (a worktree of the Lead Radar clone `/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar`, with a `node_modules` symlink into that clone).
- Plan after the closing push: remove both worktrees (untracked `dist/` folders and the `node_modules` symlink only), `git worktree prune`, delete the local branches (`autobyteus-80-application-run-lifecycle`, `finalize/…`, `autobyteus-80-delete-searches`), delete `origin/autobyteus-80-application-run-lifecycle` after a containment check, fast-forward the Lead Radar clone's `main` when clean, remove `/tmp/ab80-del`. A report inside the worktree cannot record its own removal: the terminal message gives each result.

## Escalation / Reroute

- None.

## Release Notes Summary

- Release notes artifact: `release-notes.md` (Lead Radar 1.1.0), written before the release; archived at `tickets/done/application-runs-delete-and-status-80/release-notes.md`.
- Release notes status: `Updated`. The beta uses generated notes.

## Deployment Steps

- None by delivery. Node 8001's server was updated to `v1.5.16-beta.2` by the Mac-side project manager (18:08:08Z, server process restart only).

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no migration; existing searches and bindings are deletable as they are (requirements doc, Data Continuity).
- Delivery action required: `None`

## Verification Checks

- After each push to `personal`: `release-application-sdk.yml` verify passed (`48346803424` on `fda5669b25`; `48368640850` on `098398976e`).
- After publishing: the checks in each subsection above (assets, Docker tag, npm integrity and registry install, Lead Radar download, signed listing).

## Rollback Criteria

- AutoByteus: a published tag is never moved; a regression is fixed forward with the next beta. Users can stay on or reinstall the previous version.
- SDK: a bad version is deprecated (`npm deprecate`) and fixed by 0.1.4; never unpublished.
- Lead Radar: users reinstall `lead-radar-1.0.1.tar.gz`; the listing can be pointed back to 1.0.1 by a pull request and "Release the listing". 1.1.0 adds no schema migration.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`, with the beta's TestFlight upload deferred by the user (FU-015)
- Applicable safe cleanup complete or not required: after the closing push; results in the terminal message
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`, after the closing push and cleanup
- Terminal package sent to the Solution Designer: in the terminal message
