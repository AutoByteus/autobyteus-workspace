# Delivery / Release / Deployment Report: autobyteus-59

State: complete. Merged into `origin/personal`; AutoByteus 1.5.21-beta.5 and application SDK 0.6.1
released; a private application rebuilt with it.

## Release / Publication / Deployment Scope

1. Finalize into `origin/personal`.
2. AutoByteus beta (next free number; no stable).
3. Application SDK packages 0.6.1 on npm. No contract version changed since 0.6.0, so it is a patch.
4. Build a private application again with 0.6.1 (its own repository and checks; nothing public).

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` 480382a1bb
- Deviations from the guide and why: `None`. The SDK was published while the iOS job of the beta was
  still running: the guide asks for an existing `v*` release, which `v1.5.21-beta.5` was, with all
  desktop, server, Android and Docker artifacts published. The SDK does not depend on the iOS build.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` 3060fe3960
- Latest tracked remote base reference checked: `origin/personal` 090d049444
- Base advanced since bootstrap or previous refresh: `Yes`, twice
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the branch was clean)
- Integration method: `Merge` (6608f62989, then 654a286e18)
- Integration result: `Completed`, no conflicts
- Rerun plan for the integrated base commits:
  - First (13324d3376): own 8 files outside `tickets/`, shared only `autobyteus-web/package.json`.
    Web typecheck PASS (85 test-file errors, baseline 85), server typecheck PASS (773, baseline 773),
    `codegen:check` PASS, licensing, artifact hygiene, test catalog, `check:module-cycles` (0 new
    folder pairs) and `check_secrets.sh` PASS.
  - Second (090d049444): shared `TEST-CATALOG.md` and `autobyteus-web/package.json`. The same cheap
    gates PASS on 654a286e18 (module cycles: target and base 090d049444, 0 new folder pairs; secret
    gate 24 commits).
  - Stands without rerun: the probe, SDK tests and journeys of API-REV-002 on their recorded
    commits. The incoming changes touch nothing they drive.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: API-REV-002 and the files below, opened at delivery; the rerun plan above

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `API-04-R2-probe.txt`, `API-07-R2-real-scale-sweep.txt`, `DESK-02-R2-desktop-zoom.txt` and picture, `PHONE-01-R2-*` | Probe 97 of 97 pass (base fails 46); 12,636 states at 27 real scales with 0 faults (base 12,015); none of 34 zoom rows with a scrollbar; pictures show a scrollbar before and none after | `Proven` |
| AC-002 | `API-04-R2-probe.txt`, `DESK-01-R2-desktop-journey.txt`, `PHONE-01-R2-phone-journey.txt` and pictures | One line is 44 px (44.72 at the phone's scale); it grows by lines; 12 lines stop at 168 px and scroll; one line again after deleting and after sending | `Proven` |
| AC-003 | `DESK-01-R2-desktop-journey.txt`, `PHONE-01-R2-refused-while-away.txt` (Send positions) | Send and the box's x and width do not move against the base; height differs by at most 0.5 px | `Proven` |

- More evidence requested: `None`
- User check needed: `No`
- Residual, not run: a physical scaled screen, macOS, Windows, a real iPhone

## Release Decision

- Decision: `Beta`, then the application SDK publish. No stable.
- Decided by: the user on 2026-12-24, relayed by the Solution Designer: "Yeah, of course we need to
  release the scrollbar fix. Yeah, after every ticket we need to release, right? A new version."

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- At the SDK release: the compatibility row and 0.6.1 note in
  `docs/custom-application-development.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-59-chat-message-box/`

## Version / Tag / Release Commit

| What | Commit | Tag |
| --- | --- | --- |
| Merge of the ticket into `personal` | d25d9db4d3 | |
| AutoByteus 1.5.21-beta.5 (version only; no new migration) | 480382a1bb | `v1.5.21-beta.5` |
| Application SDK 0.6.1, needs AutoByteus 1.5.21-beta.5 | e3d3f8d92f, merged as 28945f94a9 | `application-sdk-v0.6.1` |

## Checks Before Tagging (on d25d9db4d3)

- Secret gate (also `v1.5.21-beta.4..HEAD`), licensing, artifact hygiene, prebuild and build,
  release trust: PASS. Applications listing 2 verified entries; extensions catalog key equal and
  voice input listed.
- Release smoke: PASS 15 of 15 (claude `haiku`, codex `gpt-5.6-luna`, grok `grok-4.7` on 2.0.25;
  Grok 1.x 1.0.116 and 2.x 2.0.25 against the local model).
- Signed-in Grok 2.x turn: PASS. Grok plan verdict: within the rule before and after.
- Two earlier smoke runs failed and are not product faults: the versioned Grok rows fail under
  umask 002, which makes the test's database group-writable (FU-007; run again with umask 022);
  the Grok 2.x installer passed the test's 150 s limit on a slow download (FU-008; one rerun).

## Repository Finalization

- Bootstrap context source: the ticket's `investigation-notes.md`
- Ticket branch: `codex/autobyteus-59-chat-message-box`
- Ticket branch commit result: `Completed` (654a286e18)
- Ticket branch push result: `Completed` (for the SDK publish's dry run)
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `Yes` (to 090d049444, integrated above)
- Delivery-owned edits protected before re-integration: `Completed`
- Re-integration before final merge result: `Completed`
- Clearance: the Project Task Manager cleared the merge on 2026-12-24
- Merge into target result: `Completed` (d25d9db4d3, 28945f94a9)
- Push target branch result: `Completed`
- User's checkout of the target branch (`/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-workspace`):
  `Updated` from f5dae14d7f to 28945f94a9, then to the commit of this record. Its untracked folders
  are as they were.
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- Method reference / command: `scripts/desktop-release.sh beta --branch finalize/... --no-push`,
  then the push of `personal` and the tag; `pnpm application-sdk:version 0.6.1`, then the merge and
  the `application-sdk-v0.6.1` tag
- Pipelines triggered and their results:

| Pipeline | Run | Result |
| --- | --- | --- |
| Android APK Release | 51618791062 | Success |
| Server Docker Release | 51618791127 | Success |
| Desktop Release | 51618791080 | Success (second attempt) |
| iOS App Store Connect Release | 51618791087 | Success (fourth attempt; TestFlight upload 17:50Z) |
| Application SDK Release, dry runs | 51616100211, 51618988517 | `verify` success, publish skipped |
| Application SDK Release, tag | 51633744016 | `verify` and `publish` success |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Desktop 51618791080, macOS Intel x64 | `Platform` | "The job was not acquired by Runner of type hosted even after multiple attempts"; no step ran | Failed jobs rerun 16:35:27Z | Success; release published 17:13Z |
| iOS 51618791087, attempt 1 | `Platform` | The same runner message; no step ran | Rerun 16:09:19Z | Ran |
| iOS 51618791087, attempt 2, implementation checks | Unclear in the log, `Platform` after the rerun | `DemoUITests.testScanningTheDemoCodeOpensTheDemo`, "Application 'org.autobyteus.mobile' does not have a process ID" (`DemoUITests.swift:140`); iOS sources unchanged since beta.3, which passed | One rerun 16:38:50Z | The same checks passed on the same commit (attempt 4) |
| iOS 51618791087, attempt 3 | `Platform` | The runner message; no step ran | Rerun 16:54:24Z | Checks passed |

- Published artifacts checked against what the release should produce:
  - `v1.5.21-beta.5` is a pre-release with 30 assets (27 and the WSL archive's 3). Every
    `latest*.yml` (17:13:31Z) is newer than the six server files (16:02 to 16:04Z).
  - Docker `autobyteus/autobyteus-server:1.5.21-beta.5` and `:beta` are one digest
    (`sha256:76c82ed1...`, amd64 and arm64). `:latest` did not move.
  - The desktop app on this computer updated to beta.5 at 17:20Z; its AppImage's sha512 equals
    `latest-linux.yml`.
  - npm: the four `@autobyteus/application-*` packages are `latest` 0.6.1; each `dist.integrity`
    equals the sha512 of the tarball the `verify` job uploaded; from the tagged commit
    `pnpm application-sdk:verify-packed --registry` passed (npm and three pnpm versions).
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Not required` (generated notes; no ticket in the range has a
  "What you need to do" section)

## The Private Application

- Its own repository, built again with SDK 0.6.1 as a new version.
- Its own check passes. Its gated suites pass on released AutoByteus servers 1.5.21-beta.5 (real
  server, phone view and AutoByteus's web page) and 1.5.20 (real server and phone view), including
  replacing the earlier package with the new one. Its paid live-model suite was not run.
- One run of the web page suite failed here because this worktree lacked a built
  `application-sdk-contracts`, so the web dev server could not load the application page. After
  building it, the suite passed 7 of 7. Not a product fault.
- Merged into its `main` and pushed (the repository is private). The user's checkout of it is up to
  date. The package file was handed to the user outside any repository. Nothing was published.
- Details are in private records outside this repository.

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `autobyteus-worktrees/autobyteus-59-chat-message-box`, and the
  private application's ticket worktree
- Worktree cleanup result: `Completed` (both removed; this record was committed from a temporary
  worktree of `origin/personal`)
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (`codex/` and `finalize/` branches)
- Remote branch cleanup result: `Completed` (the two dry-run branches, both contained in `personal`)
- Temporary servers and folders of delivery: removed. The API/E2E scratch folders are kept, as its
  report says.

## Release Notes Summary

- Release notes artifact: `release-notes.md`
- Release notes status: `Updated`. The beta's notes are generated; no user action section.

## Environment Or Persisted-Data Transition Notes

- No persisted data changes. Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal` and cut a new beta. A published SDK version is deprecated and fixed
by a new one, never unpublished.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after this record is pushed
- Terminal message/reference: `Delivery Completed` to `/solution_designer`
