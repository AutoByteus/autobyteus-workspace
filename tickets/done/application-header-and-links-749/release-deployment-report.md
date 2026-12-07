# Delivery / Release / Deployment Report — autobyteus-749

## Release / Publication / Deployment Scope

Finalize into `origin/personal`, then release, on the founder's words (requirements-doc.md, Release, 2026-12-07: "lets include release also in this ticket please"): an AutoByteus beta, then an Application SDK release on npm.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` @ `f40cb87d18` (unchanged through `dd3ac1ea85`).
- Deviations from the guide and why: see Release / Publication / Deployment, Deviations.
- Proposed guide fixes, and whether the user agreed: one from delivery, not applied and not yet put to the founder: the SDK steps should say that `verify-packed` needs a corepack that can start the latest pnpm (0.34.0 cannot start pnpm 12.26.0; 0.37.0 can). API/E2E's TESTING.md proposal is FU-749-08.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `032c69e8e1`
- Latest tracked remote base reference checked: `origin/personal` @ `f40cb87d18`
- Base advanced since bootstrap or previous refresh: `Yes`
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed` (`2bbbfd3013`, the review documents, after fast-forwarding to API/E2E's `4a21b7f3ae`)
- Integration method: `Merge` (`d7633505e6`)
- Integration result: `Completed`. One conflict, `docs/design-cases.md`: both sides added Case 42. Resolved by the file's own rule: the later-merged case takes the next free number (44) and names its old one. No product file conflicted.
- Delivery edits started only after integrated state was current: `Yes`

### Rerun plan for the integrated base commits

Merge commit `d7633505e6`; commit validated before it `4a21b7f3ae` (`2bbbfd3013` adds documents only). Sets (outside `tickets/`): own 93 files, incoming 57, both 1 (`docs/design-cases.md`). Lists: `evidence/delivery/rerun-plan-*.txt`. The incoming change is web (composer, phone screens, run list and run history arrows, demo, stream reachability), iOS and documents: no server, SDK, contract, Electron, lockfile, dependency, config or shared test helper.

| Step (TESTING.md, after a base refresh) | What reran | Result |
| --- | --- | --- |
| 1 cheap gates | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck`; `pnpm check:contract-dist` | Pass: server 0 production errors, test errors 924/291 = baseline; web 0, 85/35 = baseline; 3 contract packages match |
| 2 both | `docs/design-cases.md` only: a document | Nothing to run |
| 3 own tests exercising incoming files | The ticket's own spec files, all: web 10 files, Electron 1, server unit and architecture 8, SDK contracts, frontend SDK, devkit | Pass: web 103/103, Electron 5/5, server 72/72, contracts 12/12, frontend SDK 19/19, devkit 102/102 |
| 3, probes | None. `AppLeftPanel` renders this ticket's running rows beside the run history the base changed, but the base changed only the history's arrow buttons, which no application probe drives | Stands |
| 4 incoming tests exercising the ticket's files | None: no incoming test names a module this ticket changed | Nothing to run |
| 5 how a layer runs | No incoming change of that kind | — |
| 6 lists both sides add to | None (no phone case ID or migration added by this ticket) | — |

Everything else stands on the commit it passed on, the whole suites on `48f3c1124e` included. The 1-minute load was 40–60 during these runs; they ran one at a time with two workers.

- Post-integration verification result: `Passed`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (round 2, Pass, 95%, no category below 90%), the files named below, and the rerun plan above. Paths are under `evidence/api-e2e/`.

| AC | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `round-2/API-10/run/result.json` HL-01, HL-03 and `HL-01-row-menu.png`; `round-1/API-40/run/result.json` DL-01 and `DL-02-box.png`; `round-1/API-20/run/result.json` | Browser and desktop app: no old bar, page top offset 0, the app's own header first; menu Full screen, Agent activity, Configure, Reload page, Stop; in browser Full screen the navigation is gone and focus returns to ⋯. The pulsing dot is asserted by the 732 probe and a component test | `Proven`; the desktop app's own Full screen part `Accepted Risk (DEC-005)` |
| AC-002 | HL-10, HL-11, `HL-10-strip-menu.png`, `HL-11-390-drawer.png`; `ApplicationControlsMenu.spec.ts` (rerun) | The strip tile opens the menu headed by the app's name and takes focus back on Esc; at 390 px the drawer row has ⋯; items per state and keyboard behavior asserted | `Proven` |
| AC-003 | HL-04, `HL-04-box.png`, `HL-05-box-plain-link.png`; DL-02; the SDK's `application-external-links.ts` | Open gives exactly one tab (no opener) and, in the desktop app, one OS request for the exact address. The plain link raises the same box with its address in both, and the app page stays (the link server never received it). No run pressed Open on the plain link's box; the SDK posts only the address for both kinds | `Proven` |
| AC-004 | HL-06, HL-07, HL-08, HL-14; DL-03, DL-04, DL-05 and the log lines | Timer and loop requests open nothing; `javascript:`, `file:`, `data:`, the window's and the node's own address are refused; two requests on one click open one; main refuses a non-web scheme; log lines carry no address | `Proven` |
| AC-005 | HL-13 | An app built with `application-sdk-v0.1.1` loads; its click makes no request, tab or box | `Proven` |
| AC-006 | HL-04, HL-05, HL-08, HL-09, `HL-09-links-off.png`; DL-02, DL-03 | Box with address and "Don't ask again"; Cancel opens nothing; after trusting, links open at once; the Links switch keeps focus while saving and the box asks again | `Proven` |
| AC-007 | `round-2/API-30-r2/receipt/owner-actions-and-link-trust-receipt.json`, `run.log`, `mutation-check/run.log` | A really paired phone gets 403 `NODE_ROUTE_NOT_PERMITTED` on all eight action routes and the app stays `stopped`; reads answer 200; the owner's calls answer 200. With forgetting disabled, LT-01 and LT-03 fail | `Proven` |

- More evidence requested: `None`
- User check needed: `No`. DEC-005 covers exactly what API-41 did not run; FU-749-04 is a non-blocking check by the founder in the beta.
- Re-verification after later re-integration: see Repository Finalization.

## Release Decision

- Decision: `Beta`, then an Application SDK release.
- Decided by: the founder, 2026-12-07, "lets include release also in this ticket please", read by the Solution Designer as these two (requirements-doc.md, Release). No stable release.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: four server module docs, `docs/custom-application-development.md`, `docs/design-cases.md` (renumbering).

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (a new table, created empty; no row means "ask").
- Delivery action required: `None`
- Result and evidence: no app-data migration since `v1.5.15-beta.13`; API-30 LT-02 started a node on a database without the table.

## Rollback Criteria

Revert the merge on `personal` and cut a newer beta. No data is converted, and an older build ignores the new table. A published npm version is never unpublished: deprecate it and publish a fix.

## Repository Finalization

- Ticket branch `codex/autobyteus-749-application-header-and-links`: delivery documents and archive in `8e133434f0`; hygiene, licensing and the Secret Gate (22 commits) passed before its first push.
- Merge into the target: `finalize/application-header-and-links-749` from `origin/personal` `f40cb87d18`, `--no-ff`, **`4f65a2f5d1`**; its tree equals the ticket branch's (`18a162998d`). Secret Gate (23 commits), licensing and hygiene passed on the merged state; pushed to `personal`.
- The base did not move after the verification, so nothing was re-integrated.
- Release commit `d8d546d8e2` (beta.14), then the SDK 0.1.2 merge **`dd3ac1ea85`** (version commit `7a9c21cd19`), then this record commit.
- `release-application-sdk.yml` `verify` passed on the ticket branch (47834066339) and on `personal` (47835086129) with `publish` skipped.
- The user's checkout (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`, on `personal`, no local commits): `git merge --ff-only`, `f40cb87d18` -> `dd3ac1ea85`; its 48 uncommitted entries were the same before and after. It is fast-forwarded once more after this record commit.

## Release / Publication / Deployment

### AutoByteus beta `v1.5.15-beta.14` — released

Tickets in it since `v1.5.15-beta.13`: autobyteus-749, -751, -738. No app-data migration.

Checks before tagging, on `4f65a2f5d1`:

| Check | Result |
| --- | --- |
| Licensing, repository hygiene | Pass |
| Secret Gate `v1.5.15-beta.13..HEAD` | Pass (55 commits) |
| Release smoke | **Pass 13/13**: claude (haiku) 3/3, codex (gpt-5.6-luna) 3/3, grok (grok-4.7) 3/3, antigravity 2/2, autobyteus 2/2; `env -i` allowlist, no waiver (`evidence/delivery/release-smoke.log`) |
| Extensions catalog | Pass: built-in key equals the repository's; `catalog` holds both files and lists `voice-input` |
| Applications listing | Pass: keys equal; a built node verifies the released listing, 2 entries (`evidence/delivery/release-listing-check.log`) |
| Desktop signing readiness | Pass; witness `v1.5.15-beta.13`, run 47756236327 (`evidence/delivery/release-script.log`) |
| Build-only run | Not needed: since beta.13 no release workflow, packaging, runner or build step changed (two `package.json` files gained test scripts only) |

Tag `v1.5.15-beta.14` (annotated) on `d8d546d8e2`. Facts: `evidence/delivery/beta-release-facts.txt`.

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 47835900380 | Success on attempt 2 (below) |
| Android APK Release | 47835900431 | Success |
| iOS App Store Connect Release | 47835900435 | Success (TestFlight upload) |
| Server Docker Release | 47835900506 | Success |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| 47835900380 attempt 1, Build macOS Intel x64 (cancelled after 15 min; publish skipped) | Platform | "The job was not acquired by Runner of type hosted even after multiple attempts" (no runner, no step) | `gh run rerun 47835900380 --failed` | Passed; publish ran |

Published: 27 assets; pre-release; GitHub Latest stays `v1.5.14`; Docker `:beta` equals `1.5.15-beta.14` (`sha256:49ecad20...`, amd64 and arm64), `:latest` unchanged; the four `latest*.yml` name `1.5.15-beta.14` and went up (14:51:02Z) after the six server package files (14:04-14:05Z). The desktop app on this Mac restarted at 14:54 UTC to update to `v1.5.15-beta.14` (platform notice).

Notes: "What you need to do" (nothing beyond matching node versions), "What changed", "Known gaps" (application Full screen not tried in a real desktop window; the phone Files screen; one out-of-date test) and one Full Changelog line.

### Application SDK `0.1.2` — released

- `pnpm application-sdk:version 0.1.2`: the four packages, the starter's ranges, minimum AutoByteus `1.5.15-beta.14`. Compatibility row `0.1.2 | 5 | 6 | 7 | 1 | 1.5.15-beta.14` (contract versions unchanged since 0.1.1).
- Dry run `verify` on the version branch (47836065442) and on the merge on `personal` (47847172596): pass.
- Tag `application-sdk-v0.1.2` (annotated) on `dd3ac1ea85`; run 47847914724: `verify` and `publish` succeeded.
- npm: all four at `0.1.2`, `latest`, visible at 15:07:44Z (publish ended 15:00:23Z); each `dist.integrity` equals the sha512 of the run's tarball.
- `pnpm application-sdk:verify-packed --registry` from the tagged commit: pass with npm, pnpm 12.26.0 and pnpm 11.29.0 (`evidence/delivery/sdk-verify-registry.log`). Facts: `evidence/delivery/sdk-release-facts.txt`.

### Deviations

- Beta notes carry "What changed" and "Known gaps" although none of the three tickets has a user action (the guide then leaves the generated notes alone): the shape of the beta.11-13 notes.
- `verify-packed --registry` first failed in this Mac's corepack 0.34.0, before any check. It passed with corepack 0.37.0 installed in a temporary folder with its own `COREPACK_HOME`; the machine's corepack was not changed.
- The SDK version commit also names SDK 0.1.2 and AutoByteus 1.5.15-beta.14 in the developer guide's "Links to outside sites".

### Docker node deployment (DR-002, the PM's request of 2026-12-07 through the Solution Designer)

- Condition: update node 50433 (`autobyteus-server-1`) only if nothing is working there. Nodes 8001 and 8003 were already on `v1.5.15-beta.14`.
- Idle, checked read-only twice at 15:15:47Z right before the update: no process under the server, no agent runtime or detached script, no busy-runs file, no data written in 60 s, no application run (`__autobyteus_application_run_lookup` empty). Its only stored runs are two Codex runs of 2026-06-28.
- Backup first: its `applications` folder, `/Users/normy/autobyteus_org/release-backups-20261207/server-1-applications-before-beta.14` (36 KB, outside every repository).
- `autobyteus-docker update --name autobyteus-server-1 --version 1.5.15-beta.14`: "Updated to 1.5.15-beta.14" (15:15:47Z to 15:17:13Z).
- Check: `autobyteus-docker status` shows `1.5.15-beta.14` on all three nodes; `GET http://localhost:50433/rest/health` 200; the server runs from `packages/1.5.15-beta.14`; no app-data migration ran; no ERROR or FATAL line in `server.log`.

## Post-Finalization Cleanup

- Deleted, each first confirmed contained in `origin/personal`: remote `codex/autobyteus-749-application-header-and-links` and `finalize/application-sdk-0.1.2-749`; local `codex/autobyteus-749-application-header-and-links`, `codex/autobyteus-749-api-e2e-r1`, `finalize/application-sdk-0.1.2-749`.
- Right after this record commit: the ticket worktree, the local `finalize/application-header-and-links-749` and delivery's `/private/tmp/del749` are removed, and a record copy is kept at `/Users/normy/autobyteus_org/autobyteus-delivery-records/application-header-and-links-749-20261207/`.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release complete: `Yes` (AutoByteus `v1.5.15-beta.14`; Application SDK `0.1.2`)
- Unresolved blocker: `None`
- Open, not blocking: the founder's check of Full screen in the desktop app (FU-749-04).
