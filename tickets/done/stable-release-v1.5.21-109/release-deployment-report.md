# Release report: stable v1.5.21 (autobyteus-109)

## Release / Publication / Deployment Scope

`Release Requested`: publish stable v1.5.21 from the latest `personal`. No software change. Docs sync, handoff
summary and verification from a validated package do not apply; the release guide's checks and the upgrade check
the Task required are the verification.

## Project Release Guide

- Guide: `RELEASE.md` at 1b316aa682.
- Deviations:
  1. The pre-tag checks ran in the release worktree before the release commit, which adds only the version number
     and the curated notes. Licensing, hygiene and the Secret Gate were run again on the release commit.
  2. The release smoke check was run twice. The first run exited 1: all 15 runtime rows passed, but delivery
     copied the upgrade evidence into the worktree while it ran, so "worktree left unchanged" failed. Nothing
     was tagged on it. The second run, with the worktree untouched, exited 0.
  3. The curated notes at the tag lack the statement about going back that the guide's Rollback section asks
     for. It was added on the release page after publication (see "Release notes").
- Proposed guide fixes (not made; need the user's agreement): name the rollback statement in "Cutting The
  Release", where the notes are written, so it is not missed.

## Verification

| Check | Result | Where |
| --- | --- | --- |
| Upgrade from v1.5.20 data, test data only | PASS | `evidence/upgrade-from-1.5.20/` |
| Release smoke check, five runtimes | PASS, exit 0, 15/15 runtime rows, no waiver | `evidence/pretag-checks.txt` |
| Separate signed-in Grok 2.x check (2.0.25) | PASS | `evidence/pretag-checks.txt` |
| Grok plan headroom before and after | PASS; on-demand use did not increase | verdict only |
| Licensing, artifact hygiene, Secret Gate (`v1.5.20..HEAD`, also on the release commit) | PASS | `evidence/pretag-checks.txt` |
| Extensions catalog | PASS | `evidence/pretag-checks.txt` |
| Applications listing | PASS | `evidence/pretag-checks.txt` |
| Desktop signing readiness | PASS | `evidence/pretag-checks.txt` |

No check was waived or left out. The Mac's checks of v1.5.21-beta.17 were not counted for this release.

## Release Decision

- Decision: `Stable`.
- Decided by: the user on 2026-12-27, passed on by the Project Task Manager (`release-request-handoff.md`).
- The Task was read again by the Solution Designer just before the push: nothing added.

## Version / Tag / Release Commit

- Version 1.5.21, annotated tag `v1.5.21` on release commit `d6fab8c979`.
- Code released: that of `0101ce414a` on `personal`. Its product code equals `v1.5.21-beta.17`
  (`ef92434347`); everything after it is ticket documents, the version number and the release notes.

## Repository Finalization

- Branch `finalize/stable-release-v1.5.21-109`, from the request branch at `0e48ed1f08` (`origin/personal`
  `0101ce414a` plus the request document). No ticket branch to merge.
- `origin/personal` had not moved since the checks. Pushed `0101ce414a..d6fab8c979` (fast-forward), then the
  tag, at 06:47:01 UTC.

## Release / Publication / Deployment

- Applicable: `Yes`. Method: project release guide; the tag push starts four workflows.
- Runs: [Desktop 52070882079](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52070882079),
  [Android 52070882134](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52070882134),
  [iOS 52070882107](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52070882107),
  [Server Docker 52070882049](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52070882049).

All four succeeded on `d6fab8c979` at their first attempt; no rerun, no failed job.

| Workflow | Finished (UTC) | Result |
| --- | --- | --- |
| Android APK | 06:54:55 | success |
| Server Docker | 06:58:20 | success |
| Desktop | 07:19:29 | success |
| iOS App Store Connect | 07:32:26 | success; TestFlight upload with no errors |

- Release/publication result: `Completed`.
- The release was on GitHub from 06:54:51 UTC with the Android files (server packages by 06:58) and got the
  desktop installers at 07:17:27 and the updater files at 07:19:25. In that window a stable desktop's update
  check would have found no update file.

### Published artifacts checked

Output of the checks: `evidence/publication-checks.txt`.

- [GitHub release v1.5.21](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.21): Latest, not
  a prerelease, not a draft, 30 uploaded files, the same set of names as v1.5.20.
- `latest*.yml` are newer than all six server package files and name 1.5.21. The files they list are on the
  release, with matching sizes where stated.
- Server packages (x64, arm64): signature verifies with the image's public key, level 4, archive digest and size
  match GitHub.
- Android: the APK's `.sha256` file matches GitHub's digest of the APK.
- Windows Linux archive: both parts match the description in bytes and SHA-256 and add up to its total.
- Docker `autobyteus/autobyteus-server`: `1.5.21`, `latest` and `beta` are one image index
  (`sha256:ac3a7793daab…`), amd64 and arm64. `latest` was 1.5.20 before. `latest-zh` was not published and is
  still 1.4.80.
- autobyteus.com downloads: the six entries are 1.5.21.

### Release notes

- Used: `.github/release-notes/release-notes.md` in the tag equalled the ticket's curated notes, and the release
  page showed them.
- One line was added on the release page after publication: do not install an older version over upgraded data,
  and contact support to go back. `release-notes.md` in this ticket has the same text as the page. The tag and
  the files are unchanged. The file in the tag lacks the line, so a rerun of the desktop publish job would
  restore the old text and the page would need the edit again.

## Environment Or Persisted-Data Transition Notes

- `Migration Required`, run by the app and server at start: one schema migration
  (`20261223120000_token_usage_runtime_models`) and one app-data migration
  (`20261223_token_usage_earlier_usage_rows`), both new since v1.5.20. Proven by the upgrade check: every old row
  kept, one earlier-usage row per run record with equal figures, a second start changes nothing.
- The computer tools left the app. An agent with them ticked still runs, without them, until the Computer Engine
  is updated and ticked (seen in the upgrade check).
- Docker system level is unchanged (4).

## Rollback Criteria

Never move or delete the tag. A defect in the release is fixed on `personal` and shipped as the next patch.
Going back to v1.5.20 on upgraded data was not checked; the notes tell users not to and to contact support.

## Not tested

- The desktop app's own upgrade from v1.5.20 (its settings and node list; its `electron/` code is unchanged).
- The upgrade on macOS, Windows, WSL and arm64.
- `autobyteus-docker upgrade` or `update` of a real node from v1.5.20 (the launcher is never run against the real
  Docker daemon).
- Installing or starting the published v1.5.21 desktop, phone and Docker files.
- The Computer Engine update with v1.5.21 itself (checked on the released v1.5.21-beta.16 files, Linux x86_64,
  autobyteus-105).
- Antigravity and AutoByteus with a real provider (the smoke check runs them scripted).
- TestFlight upload is not an App Store approval.

## Post-Finalization Cleanup

- The upgrade check's two containers and three volumes, and the two server images it downloaded, are removed.
  Containers and volumes are as before; the user's two node containers and their image were not touched.
- The release worktree and the local branches `finalize/stable-release-v1.5.21-109` and
  `release/autobyteus-109-stable-v1.5.21` are removed after the records push; confirmed in the delivery message.
  No remote ticket branch was created by delivery. The tag stays.
- The user's desktop app updated itself to 1.5.21 and restarted at 07:31 UTC. Delivery updated no app and no node.

## Final Status

- Verification complete: `Yes`.
- Release and rollout complete: `Yes`.
- Unresolved blocker: `None`.
