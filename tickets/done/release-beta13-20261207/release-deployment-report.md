# Delivery / Release / Deployment Report — beta v1.5.15-beta.13 (autobyteus-748)

## Release / Publication / Deployment Scope

- Request: **Release Requested** from `/solution_designer` (autobyteus-748), 2026-12-07, relaying the founder's word to the PM, "yes release beta 13" (`handoff.md`). A release of work that is already merged; no change to the software.
- Covers this beta only: no stable release, no App Store submission, no website or SDK release. All kept.
- Base: `origin/personal` @ `1e6a528034805c626f733c5cb388c9ee3398849d`, 78 commits since `v1.5.15-beta.12`. Merged tickets: autobyteus-55 (`93d880eefb`, application setup stays usable when its default runtime cannot run) and autobyteus-60 (`ce30e78714`, the compaction card sits where the compaction happened), plus the `RELEASE.md` update `e2cc98a40a`.
- No data migration, lockfile, Docker, `scripts/` or workflow change in the range.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as on the base (file blob `5875ad831d`, last changed by `5428ed2fd8`, merged as `e2cc98a40a`). Also `TESTING.md`.
- Deviations from the guide or the request, and why:
  1. **The nodes were updated before the release was complete.** The request says "after the release". 8001 was updated at 05:42:51Z inside the PM's window (which had to close by 06:10Z), when the Server Docker Release had succeeded and the server packages were published, but the Desktop and iOS runs were still building. 8003 and 50433 were updated at 05:56–05:59Z, after Desktop succeeded and while the iOS rerun was still going; a node does not depend on the TestFlight upload (the beta.12 nodes were also updated during an iOS rerun).
  2. **No applications backup of 8001 was taken before its update** (the beta.12 procedure took one). I took it afterwards, about 05:58Z. The newest file in that folder dates from 2026-12-06 20:38Z, so the copy equals the state before the update, and this release converts no data.
  3. **Notes.** Beyond the guide's "What you need to do", the body names the two fixes and the known gaps in user words, as the request asked (the shape of the beta.11 and beta.12 notes).
- Proposed guide fixes: none.

## Handoff Summary

- Handoff summary artifact: not applicable to a release request (no validated package, no docs sync). This report and `delivery-revision-record.md` stand.
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Not applicable (release request). `finalize/release-beta13-20261207` was created from `origin/personal`; `origin/personal` was unmoved before the push (`1e6a528034`, the release commit's parent).

## Verification

- Evidence judged: the release guide's checks are the verification.

| Check (guide) | Result | Evidence (`evidence/delivery/`) |
| --- | --- | --- |
| Licensing | pass (9380 tracked files) | `licensing.log` |
| Repository artifact hygiene (path length, names) | pass (longest tracked path 200, the limit) | `hygiene.log` |
| Secret Gate `v1.5.15-beta.12..HEAD` | pass (78 commits) | `secret-gate.log` |
| Secret Gate on the release commit | pass (1 commit) | `secret-gate-release-commit.log` |
| Desktop signing readiness | pass; witness `v1.5.15-beta.12`, run 47693376121, signing code `7ad305aeb0` | `signing-readiness.log`, `release-script.log` |
| Frozen install, server prebuild and build, both typechecks | pass; server tests 924 errors in 291 files and web 85 in 35 are the baselines | `prep.out`, `p-server-typecheck.log`, `p-web-typecheck.log` |
| Extensions catalog check | pass (`voice-input` 1.0.0, `private-network-tailscale` 1.1.0; built-in key equals the repository key) | `catalog-check.log` |
| Applications listing check | pass (a built node verifies the released listing: 2 entries) | `catalog-check.log`, `listing-check.log` |
| Release smoke | **PASS 13/13**: claude (haiku) 3/3, codex (gpt-5.6-luna) 3/3, grok (grok-4.7) 3/3, antigravity 2/2, autobyteus 2/2; live 97 s, antigravity 19 s, autobyteus 8 s; commit `1e6a528034`; `env -i` allowlist, no waiver | `smoke.log` |
| PN-08 (`getRunProjection`; FU-737-02, Task 745) | known red on the base, gated `RUN_AGY_FAILURE_E2E=1`, not in the default suites; not a blocker | `handoff.md` |
| Docker build-only, Windows launcher run, Python `scripts/tests` family | not run: nothing the guide ties them to changed since `v1.5.15-beta.12`; the Server Docker Release built both architectures | judgement from the diff |

- More evidence requested: none. User check needed: No.

### SDK check (the request's question)

- The range touches the SDK contracts in one place: an additive optional field, `cause?: ApplicationLaunchIssueCause`, in `autobyteus-application-sdk-contracts/src/execution-resources.ts`.
- **No `application-sdk-v*` release has to follow this beta.** The app builds the contracts from the workspace, neither the frontend nor the backend SDK reads the new field, no contract version changed, and applications built on SDK 0.1.1 keep working. Whether to publish an SDK with the new field later is the owner's decision; its minimum AutoByteus version would be `v1.5.15-beta.13`.
- **The packed-SDK check passes on a clean runner:** `release-application-sdk.yml` dispatched on `personal`, run 47755707274 on `1e6a528034`, every verify step green, "Publish to npm" skipped (it publishes only on a tag push). Evidence: `sdk-ci-verify-run.txt`, `sdk-verify.log` (`application-sdk:verify` also passed here).
- Two local failures were this computer's, not the code's: two devkit tests fail because `/Applications/AutoByteus.app` is installed (already FU-732-04), and `verify-packed` cannot run because the local corepack 0.34.0 cannot start pnpm 12.26.0. Evidence: `sdk-devkit-test-local-failures.log`, `sdk-verify-packed-local-corepack.log`.
- No SDK was released.

## Release Decision

- Decision: `Beta` (`v1.5.15-beta.13`).
- Decided by: the founder, "yes release beta 13" (to the PM; relayed by the Solution Designer).

## Docs Sync Result

- Not applicable to a release request.

## Ticket State Transition

- Ticket moved to `tickets/done/release-beta13-20261207`: Yes (in the record commit).

## Version / Tag / Release Commit

- Release commit `032c69e8e15c3040e8160600bb4aa118b148a30b` (`autobyteus-web/package.json` only). Annotated tag `v1.5.15-beta.13`. Pushed `1e6a528034..032c69e8e1` to `personal`, then the tag, at 05:25:57Z.
- Release notes: `release-notes.md` (published body). Sources: the two merged tickets and the request. No internal ticket numbers.

## Repository Finalization

- Finalization target: `personal` of `AutoByteus/autobyteus-workspace`. Release commit from `scripts/desktop-release.sh beta --branch finalize/release-beta13-20261207 --no-push`, then `git push origin HEAD:personal` and the tag.
- Record commit (this report, the revision record, follow-ups, notes, evidence): the commit that adds this file; its hash is in the `Delivery Completed` message, with the result of the fast-forward of the founder's checkout.

## Release / Publication / Deployment

- Applicable: Yes. Method: Release Script and Project Release Guide.
- Workflows of the tag:
  - Android APK Release (47756236273): success.
  - Server Docker Release (47756236321): success.
  - Desktop Release (47756236327): success.
  - iOS App Store Connect Release (47756236252): attempt 1 failed, **attempt 2 success** (06:31:59Z: build and test, publish secrets, archive and upload to App Store Connect/TestFlight).
- Published artifacts checked: 27 assets (the expected count); `isPrerelease` true; **Latest stays `v1.5.14`**; the four `latest*.yml` (05:54:36Z) are newer than all six server package files (05:34:44–05:35:01Z) (`asset-order.log`); Docker `:beta` equals `1.5.15-beta.13` (`sha256:4362fee9d133…`, amd64 and arm64); `:latest` unchanged (still 1.5.14).
- Release notes published 06:32:31Z, after all four workflows, with `gh release edit --notes-file`; the published body is `release-notes.md`.
- The iOS build of this tag is for TestFlight only. Nothing was submitted to the App Store.

### Failed jobs

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| iOS App Store Connect Release 47756236252, "Build And Test iOS App", attempt 1 (05:33–05:53Z) | Unclear → one rerun (guide). Both look like a slow simulator; no iOS code or workflow changed since `v1.5.15-beta.12`, whose iOS run passed; the other six UI tests passed | `testFirstScreen`: `Failed to terminate org.autobyteus.mobile:31370` (before the test's first step). `testScanningTheDemoCodeOpensTheDemo`: `DemoUITests.swift:48 XCTAssertTrue failed`; it waits for "Demo code found", which the app shows for 0.7 s, and its first check came about 2 s after the tap (`ios-attempt1-failures.txt`). The weakness is in our test: FU-REL13-01 | `gh run rerun 47756236252 --failed`, once, 05:55:53Z | **Success** (tests 06:21:33Z, upload 06:31:59Z): the same commit passes, so this run was the platform's; the test's weakness stays as FU-REL13-01 |

## Docker Nodes

Each was checked read-only for running work before its update (`busy-runs.json`, child processes of the server, raw-trace writes, dev or test processes). The nodes' API needs a key; I did not read or use one.

| Node | Before → after | Update | After |
| --- | --- | --- | --- |
| `autobyteus-server-0` (8001) | beta.12 → **beta.13** | 05:42:51–05:44:25Z; server restarted 05:43:21Z | health ok, no ERROR line, no new migration |
| `autobyteus-server-2` (8003) | beta.12 → **beta.13** | 05:56:24–05:57:49Z | health 200, no ERROR line, no new migration |
| `autobyteus-server-1` (50433) | beta.12 → **beta.13** | 05:57:55–05:59:20Z | health 200, no ERROR line, no new migration |

- Evidence: `node-update-server-0.log`, `-1.log`, `-2.log`, `node-status-after.log`, `node-server-0-gate-script.sh`.
- **8001, the PM's window.** The PM first said "not yet", then "go from 05:40Z". My read-only check found a third party nobody had named: a research team running experiment C057, with a detached orchestrator (`tools/run-c057.py`, pid 56581) and a member's wake timer until 06:13Z. I did not update and told the PM. The research team's owner then said "go now", and the PM gave a new go (finish before 06:10Z). Two Marketing-side runs were still working at 05:41Z, so I waited; the gate was quiet twice (05:42:31Z, 05:42:51Z): no running run, no raw-trace write, no dev or test process, no child of the orchestrator.
- **Interrupted on 8001:** no run. The orchestrator survived (the update restarts the server process, not the container). The two research members' watcher and timer ended with the restart; both resumed by themselves and started them again, and both wrote that nothing was cut off. Reported to the PM. At 06:32Z (read-only) the orchestrator log showed runs ending as completed and valid and new ones starting after the 06:12Z login refresh.
- The founder's desktop updates itself; I did not touch it. The update is published; at 06:32Z the installed app had not taken it yet (still 1.5.15-beta.12).

## Post-Finalization Cleanup

- After the record commit is pushed: the release worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/release-beta13-20261207`, its local branches `task/release-beta13-20261207` and `finalize/release-beta13-20261207` (neither was pushed), and the scratch folder `/tmp/b13` are removed; the result is in the `Delivery Completed` message.
- **Kept on purpose:** the node `applications` backups in `/Users/normy/autobyteus_org/release-backups-20261207/` (36 KB each; the founder's data, outside every repository).

## Release Notes Summary

- `release-notes.md`. Status: Updated.

## Environment Or Persisted-Data Transition Notes

- No data migration and no persisted-data change in this release. Delivery action required: `No`.

## Verification Checks

- After the rollout: the four runs, the 27 assets, `isPrerelease`, Latest unchanged, the Docker digests, the order of the updater files, the node versions, health and logs (above).

## Rollback Criteria

- Per `RELEASE.md` Rollback, a defect is fixed forward with the next beta; the tag is never moved or deleted. No data was converted.

## Known Open Items

- In the notes as known gaps: the phone's Files screen can say "Folder contents could not be loaded" right after opening; the iOS demo cannot open a team, organization or member; one out-of-date automated test (PN-08, FU-737-02, Task 745).
- FU-REL13-01 (`follow-ups.md`).

## Final Status

- Verification complete (the release guide's checks): Yes
- Repository finalization complete: Yes (release commit on `personal`; the record commit carries this report)
- Applicable release/deployment/rollout complete: Yes (four workflows green, notes published, three Docker nodes on beta.13)
- Applicable safe cleanup complete: after the record commit (see "Post-Finalization Cleanup")
- Unresolved blocker: None
- Terminal package sent to the Solution Designer: the `Delivery Completed` message that follows this commit
